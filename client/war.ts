// The fight screen. Rules live in shared/battle.ts; this file only draws
// the battle state and turns taps and swipes into intents.

import * as Phaser from 'phaser';
import { BREEDS, LANES, SHOT_TRAVEL, SQUAD, WAR_SECONDS } from '../shared/data.ts';
import type { BreedId } from '../shared/data.ts';
import { applyIntent, createBattle, step } from '../shared/battle.ts';
import type { Battle, Chicken, Intent, Shot, Side } from '../shared/battle.ts';
import { botIntents } from '../shared/bot.ts';
import { H, IDS, INK, LANE_W, LOOKS, MID, ROW_Y, W, button, drawField, label, laneX } from './art.ts';
import { sfx } from './sfx.ts';

const ME = 0;
const BOT = 1;
const BOT_THINK = 0.3; // seconds between bot decisions
const SWIPE_PX = 40;
const CHICKEN_SCALE = 0.62;
const TEAM_COLOR = [0x4aa3ff, 0xff5a4f];
const clamp = Phaser.Math.Clamp;

interface ChickenView {
  box: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Graphics;
  hp: Phaser.GameObjects.Rectangle;
  hpShown: number;
  flashUntil: number;
  dead: boolean;
}

interface ShotView {
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
}

export class War extends Phaser.Scene {
  battle!: Battle;
  squad!: BreedId[];
  views!: ChickenView[];
  shots!: Map<number, ShotView>;
  danger!: Phaser.GameObjects.Rectangle[];
  teamBars!: Phaser.GameObjects.Rectangle[];
  clock!: Phaser.GameObjects.Text;
  splatFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  featherFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  trailFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  botClock = 0;
  started = false;
  grabbed: { id: number; x: number } | null = null;

  constructor() {
    super('war');
  }

  create(data: { squad: BreedId[] }) {
    // Scene instances are reused between fights, so reset everything here.
    this.squad = data.squad;
    this.battle = createBattle([data.squad, Phaser.Utils.Array.Shuffle([...IDS]).slice(0, SQUAD)]);
    this.shots = new Map();
    this.botClock = 0;
    this.started = false;
    this.grabbed = null;

    drawField(this);
    // Red warning over your half of a lane while a shot is coming down it.
    this.danger = Array.from({ length: LANES }, (_, l) =>
      this.add.rectangle(laneX(l), (MID + H) / 2, LANE_W, H - MID, 0xff3b30).setAlpha(0).setDepth(1),
    );

    const burst = { angle: { min: 0, max: 360 }, emitting: false };
    this.splatFx = this.add
      .particles(0, 0, 'blob', { ...burst, speed: { min: 120, max: 430 }, scale: { start: 1.5, end: 0 }, lifespan: { min: 300, max: 600 }, gravityY: 500 })
      .setDepth(30);
    this.featherFx = this.add
      .particles(0, 0, 'feather', { ...burst, speed: { min: 150, max: 520 }, rotate: { min: 0, max: 360 }, scale: { start: 1.3, end: 0.4 }, alpha: { start: 1, end: 0 }, lifespan: 1100, gravityY: 320 })
      .setDepth(30);
    this.trailFx = this.add
      .particles(0, 0, 'blob', { ...burst, speed: 20, scale: { start: 0.8, end: 0 }, alpha: { start: 0.6, end: 0 }, lifespan: 350 })
      .setDepth(19);

    this.views = this.battle.chickens.map((c) => this.makeChicken(c));
    this.makeHud();

    // Touch a lane to grab your chicken in it. Swipe sideways to dodge, release in place to fling.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const lane = Math.floor(p.x / LANE_W);
      const c = this.battle.chickens.find((c) => c.side === ME && c.hp > 0 && (c.lane === lane || c.toLane === lane));
      this.grabbed = c ? { id: c.id, x: p.x } : null;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const g = this.grabbed;
      if (!g || Math.abs(p.x - g.x) < SWIPE_PX) return;
      this.grabbed = null;
      this.act(ME, { type: 'move', chicken: g.id, lane: this.battle.chickens[g.id].lane + Math.sign(p.x - g.x) });
    });
    this.input.on('pointerup', () => {
      const g = this.grabbed;
      this.grabbed = null;
      if (g) this.act(ME, { type: 'fire', chicken: g.id });
    });

    const hint = label(this, W / 2, H - 50, 'Tap to fling    Swipe to dodge', 28).setDepth(40);
    this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 1000 });

    const banner = label(this, W / 2, MID, 'READY?', 120, '#ffe9a8', 14).setDepth(45).setScale(0);
    this.tweens.add({ targets: banner, scale: 1, duration: 300, delay: 300, ease: 'Back.out' });
    this.time.delayedCall(1300, () => {
      banner.setText('WAR!');
      sfx('go');
      this.tweens.add({ targets: banner, scale: 1.7, alpha: 0, duration: 500, onComplete: () => banner.destroy() });
      this.started = true;
    });
  }

  makeChicken(c: Chicken): ChickenView {
    const size = LOOKS[c.breed].size;
    const top = 44 - 185 * CHICKEN_SCALE * size; // roughly the top of the comb
    const sprite = this.add
      .image(0, 44, 'chicken-' + c.breed)
      .setOrigin(0.5, 0.925)
      .setScale(CHICKEN_SCALE * size)
      .setFlipX(c.side === BOT);
    this.tweens.add({ targets: sprite, y: 38, duration: Phaser.Math.Between(420, 620), delay: Phaser.Math.Between(0, 400), yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const pad = this.add.image(0, 46, 'shadow').setTint(TEAM_COLOR[c.side]).setAlpha(0.55).setScale(1.15 * size);
    const ring = this.add.graphics({ x: 0, y: 46 }).setScale(1, 0.38); // squashed so it lies on the ground
    const hp = this.add.rectangle(-48, top - 16, 96, 12, 0x43d14f).setOrigin(0, 0.5);
    const box = this.add
      .container(laneX(c.lane), ROW_Y[c.side] + (c.side === ME ? 320 : -420), [
        pad,
        ring,
        sprite,
        this.add.rectangle(0, top - 16, 104, 20, INK).setStrokeStyle(2, 0xffffff, 0.5),
        hp,
        label(this, 0, 84, BREEDS[c.breed].name, 17, '#ffffff', 4),
      ])
      .setDepth(10);
    this.tweens.add({ targets: box, y: ROW_Y[c.side], duration: 500, delay: 100 * (c.id % SQUAD), ease: 'Back.out' });
    return { box, sprite, ring, hp, hpShown: c.hp, flashUntil: 0, dead: false };
  }

  makeHud() {
    const g = this.add.graphics().setDepth(40);
    g.fillStyle(INK, 0.88).fillRoundedRect(10, 10, W - 20, 92, 26);
    g.fillStyle(0x000000, 0.5).fillRoundedRect(28, 58, 264, 28, 10).fillRoundedRect(428, 58, 264, 28, 10);
    g.fillStyle(0xffe9a8).fillCircle(W / 2, 56, 50);
    g.lineStyle(6, INK).strokeCircle(W / 2, 56, 50);
    label(this, 30, 36, 'YOU', 24, '#9fd0ff', 0).setOrigin(0, 0.5).setDepth(41);
    label(this, W - 30, 36, 'RIVAL', 24, '#ffb0aa', 0).setOrigin(1, 0.5).setDepth(41);
    this.teamBars = [
      this.add.rectangle(32, 72, 256, 20, TEAM_COLOR[ME]).setOrigin(0, 0.5).setDepth(41),
      this.add.rectangle(W - 32, 72, 256, 20, TEAM_COLOR[BOT]).setOrigin(1, 0.5).setDepth(41),
    ];
    this.clock = label(this, W / 2, 56, '', 46, '#3b2414', 0).setDepth(41);
  }

  /** Sends an intent through the rules and animates it if it was accepted. */
  act(side: Side, intent: Intent) {
    if (!this.started || !applyIntent(this.battle, side, intent)) return;
    const v = this.views[intent.chicken];
    if (intent.type === 'fire') {
      sfx('fling');
      this.punch(v, { scaleX: 1.25, scaleY: 0.75 });
    } else {
      sfx('hop');
      this.punch(v, { scaleX: 0.88, scaleY: 1.14 });
    }
  }

  /** A quick there-and-back tween on the whole chicken. */
  punch(v: ChickenView, to: Record<string, number>) {
    this.tweens.killTweensOf(v.box);
    v.box.setScale(1).setAngle(0);
    this.tweens.add({ targets: v.box, ...to, duration: 80, yoyo: true });
  }

  popup(x: number, y: number, str: string, size: number, color: string) {
    const t = label(this, x, y, str, size, color).setDepth(35).setScale(0.3);
    this.tweens.add({ targets: t, scale: 1, duration: 130, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: y - 120, alpha: 0, duration: 850, ease: 'Cubic.in', onComplete: () => t.destroy() });
  }

  flown(s: Shot) {
    return clamp(1 - (s.landsAt - this.battle.time) / SHOT_TRAVEL, 0, 1);
  }

  update(_time: number, ms: number) {
    const b = this.battle;
    if (!this.started || b.winner !== null) return;
    const dt = Math.min(ms / 1000, 0.1); // a background tab must not fast-forward the fight

    if ((this.botClock += dt) >= BOT_THINK) {
      this.botClock = 0;
      for (const intent of botIntents(b, BOT)) this.act(BOT, intent);
    }

    for (const e of step(b, dt)) {
      const x = laneX(e.shot.lane);
      const y = ROW_Y[1 - e.shot.side];
      this.splatFx.explode(e.shot.big ? 30 : 14, x, y);
      if (e.type === 'miss') {
        sfx('miss');
        const decal = this.add.image(x, y + Phaser.Math.Between(-10, 30), 'splat').setDepth(2).setAngle(Phaser.Math.Between(0, 360)).setScale(0.3);
        this.tweens.add({ targets: decal, scale: e.shot.big ? 1.4 : 1, duration: 160, ease: 'Back.out' });
        this.tweens.add({ targets: decal, alpha: 0, delay: 2500, duration: 1500, onComplete: () => decal.destroy() });
        continue;
      }
      const target = b.chickens[e.target];
      const v = this.views[e.target];
      sfx('splat');
      v.flashUntil = this.time.now + 100;
      this.popup(x, y - 90, `-${e.shot.dmg}`, e.shot.big ? 70 : 48, e.shot.big ? '#ffd54a' : '#ffffff');
      if (target.side === ME || e.shot.big) this.cameras.main.shake(140, e.shot.big ? 0.012 : 0.007);
      if (target.hp > 0) this.punch(v, { angle: target.side === ME ? 14 : -14, scaleX: 0.9 });
      else this.knockOut(v);
    }

    const now = this.time.now;
    b.chickens.forEach((c, i) => {
      const v = this.views[i];
      if (v.dead) return;
      const breed = BREEDS[c.breed];
      const moved = c.lane === c.toLane ? 0 : clamp(1 - (c.moveEnds - b.time) / breed.move, 0, 1);
      v.box.x = laneX(c.lane + (c.toLane - c.lane) * moved);
      v.sprite.angle = (c.toLane - c.lane) * 14 * Math.sin(moved * Math.PI); // lean into the dodge

      v.hpShown += (c.hp - v.hpShown) * Math.min(1, dt * 10);
      const left = v.hpShown / breed.hp;
      v.hp.scaleX = left;
      v.hp.setFillStyle(left > 0.5 ? 0x43d14f : left > 0.25 ? 0xffc107 : 0xff3b30);

      // Reload ring on the ground: fills up yellow, glows green when ready.
      const ready = 1 - clamp((c.readyAt - b.time) / c.lastCd, 0, 1);
      v.ring.clear();
      if (ready >= 1) {
        v.ring.lineStyle(12, 0xa6ff4d, 0.65 + 0.35 * Math.sin(now / 110)).strokeCircle(0, 0, 76);
      } else {
        v.ring.lineStyle(12, 0x000000, 0.25).strokeCircle(0, 0, 76);
        v.ring.lineStyle(12, 0xffd54a).beginPath().arc(0, 0, 76, -Math.PI / 2, -Math.PI / 2 + ready * Math.PI * 2).strokePath();
      }

      if (now < v.flashUntil) v.sprite.setTintFill(0xffffff);
      else if (b.time < c.slowUntil) v.sprite.setTint(0x7fa8ff);
      else v.sprite.clearTint();
    });

    const live = new Set(b.shots.map((s) => s.id));
    for (const [id, v] of this.shots) {
      if (live.has(id)) continue;
      v.img.destroy();
      v.shadow.destroy();
      this.shots.delete(id);
    }
    const dangerNow = new Array<number>(LANES).fill(0);
    for (const s of b.shots) {
      let v = this.shots.get(s.id);
      if (!v) {
        v = { img: this.add.image(0, 0, 'poop').setDepth(20), shadow: this.add.image(0, 0, 'shadow').setDepth(9).setAlpha(0.35) };
        this.shots.set(s.id, v);
      }
      const flown = this.flown(s);
      const arc = Math.sin(Math.PI * flown); // 0 on the ground, 1 at the top of the lob
      const x = laneX(s.lane);
      const y = ROW_Y[s.side] + (ROW_Y[1 - s.side] - ROW_Y[s.side]) * flown;
      v.shadow.setPosition(x, y + 40).setScale(0.55 - 0.25 * arc);
      v.img.setPosition(x, y - arc * 80).setScale((s.big ? 1.6 : 1) * (0.9 + 0.8 * arc)).setAngle(flown * 540 * (s.side === ME ? 1 : -1));
      if (Math.random() < 0.5) this.trailFx.emitParticleAt(x, y - arc * 80, 1);
      if (s.side === BOT) dangerNow[s.lane] = Math.max(dangerNow[s.lane], flown);
    }
    this.danger.forEach((rect, l) => rect.setAlpha(dangerNow[l] * 0.32));

    this.drawTeamBars(Math.min(1, dt * 8));
    const secs = Math.max(0, Math.ceil(WAR_SECONDS - b.time));
    this.clock.setText(String(secs)).setColor(secs <= 15 ? '#d32f2f' : '#3b2414').setScale(secs <= 15 ? 1 + 0.12 * Math.sin(now / 90) : 1);

    if (b.winner !== null) this.finish();
  }

  drawTeamBars(ease: number) {
    const hp = [0, 0];
    const max = [0, 0];
    for (const c of this.battle.chickens) {
      hp[c.side] += c.hp;
      max[c.side] += BREEDS[c.breed].hp;
    }
    this.teamBars.forEach((bar, side) => (bar.scaleX += (hp[side] / max[side] - bar.scaleX) * ease));
  }

  knockOut(v: ChickenView) {
    v.dead = true;
    sfx('ko');
    this.featherFx.explode(22, v.box.x, v.box.y);
    this.tweens.killTweensOf(v.box);
    this.tweens.add({
      targets: v.box,
      y: v.box.y - 260,
      x: v.box.x + Phaser.Math.Between(-160, 160),
      angle: 720,
      scale: 0.2,
      alpha: 0,
      duration: 750,
      ease: 'Cubic.in',
      onComplete: () => v.box.setVisible(false),
    });
  }

  finish() {
    const winner = this.battle.winner;
    const won = winner === ME;
    this.drawTeamBars(1);
    this.danger.forEach((rect) => rect.setAlpha(0));
    sfx(won ? 'win' : 'lose');

    const shade = this.add.rectangle(W / 2, H / 2, W, H, 0x000000).setAlpha(0).setDepth(50);
    this.tweens.add({ targets: shade, alpha: 0.65, duration: 400 });
    const title = label(this, W / 2, 470, winner === 'draw' ? 'DRAW' : won ? 'YOU WIN!' : 'YOU LOSE', 110, won ? '#ffe24a' : '#ffffff', 14)
      .setDepth(51)
      .setScale(0);
    this.tweens.add({ targets: title, scale: 1, duration: 500, delay: 200, ease: 'Back.out' });
    const timedOut = this.battle.time >= WAR_SECONDS;
    const line = winner === 'draw' ? 'Dead even. Nobody is clean.' : timedOut ? "Time's up" : won ? 'The rival coop is plastered' : 'Your coop got plastered';
    const sub = label(this, W / 2, 570, line, 34).setDepth(51).setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, delay: 600, duration: 300 });

    if (won) {
      this.add
        .particles(0, 0, 'confetti', {
          x: { min: 0, max: W },
          y: -20,
          speedY: { min: 250, max: 600 },
          speedX: { min: -90, max: 90 },
          rotate: { start: 0, end: 720 },
          scale: { min: 0.8, max: 1.7 },
          tint: [0xff5a4f, 0xffd54a, 0x4aa3ff, 0x43d14f, 0xffffff],
          lifespan: 3200,
          frequency: 35,
          quantity: 2,
        })
        .setDepth(52);
    }

    // Short delay so a tap meant for the fight does not press a button.
    this.time.delayedCall(900, () => {
      const again = button(this, W / 2, 740, 'REMATCH', 0x43a047, () => this.scene.restart({ squad: this.squad }), 360, 104).setDepth(53);
      const menu = button(this, W / 2, 870, 'CHANGE SQUAD', 0x1e88e5, () => this.scene.start('menu'), 360, 84).setDepth(53);
      this.tweens.add({ targets: [again, menu], scale: { from: 0, to: 1 }, duration: 300, ease: 'Back.out' });
    });
  }
}
