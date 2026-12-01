// Squad select: pick 3 chickens, then fight.

import * as Phaser from 'phaser';
import { BREEDS, SQUAD } from '../shared/data.ts';
import type { BreedId } from '../shared/data.ts';
import { FONT, IDS, INK, LOOKS, W, button, drawSky, label } from './art.ts';
import { sfx } from './sfx.ts';

const CARD_W = 336;
const CARD_H = 178;

export class Menu extends Phaser.Scene {
  clouds!: Phaser.GameObjects.Graphics[];

  constructor() {
    super('menu');
  }

  create() {
    this.clouds = drawSky(this);
    const picked = new Set<BreedId>(IDS.slice(0, SQUAD));

    const title = label(this, W / 2, 105, 'FARM WAR', 104, '#ffe9a8', 16).setShadow(0, 10, '#2b1b12', 0, true, true);
    this.tweens.add({ targets: title, angle: { from: -2, to: 2 }, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const counter = label(this, W / 2, 200, '', 30);

    const fight = button(this, W / 2, 1150, 'FIGHT!', 0xe53935, () => {
      if (picked.size === SQUAD) this.scene.start('war', { squad: [...picked] });
    }, 380, 120);
    const pulse = this.tweens.add({ targets: fight, scale: 1.06, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const paints: (() => void)[] = [];
    const refresh = () => {
      paints.forEach((paint) => paint());
      counter.setText(`Pick your squad  ${picked.size}/${SQUAD}`);
      const ready = picked.size === SQUAD;
      fight.setAlpha(ready ? 1 : 0.45);
      if (ready) pulse.resume();
      else pulse.pause();
    };

    IDS.forEach((id, i) => {
      const breed = BREEDS[id];
      const last = i === IDS.length - 1 && IDS.length % 2 === 1; // odd one out sits centred
      const x = last ? W / 2 : 16 + CARD_W / 2 + (i % 2) * (CARD_W + 16);
      const y = 250 + CARD_H / 2 + Math.floor(i / 2) * (CARD_H + 16);

      const bg = this.add.graphics();
      const chicken = this.add.image(-100, 8, 'chicken-' + id).setScale(0.62 * LOOKS[id].size);
      const check = label(this, -CARD_W / 2 + 28, -CARD_H / 2 + 28, '✓', 34, '#ffffff', 0);
      const badge = this.add.circle(check.x, check.y, 22, 0x43a047).setStrokeStyle(4, INK);
      const name = label(this, -24, -64, breed.name, 25, '#3b2414', 0).setOrigin(0, 0.5);
      const role = this.add.text(-24, -46, breed.role, { fontFamily: FONT, fontSize: '16px', color: '#7a5a3a' });

      const stats: [string, number][] = [
        ['HP', breed.hp / 220],
        ['HIT', breed.dmg / 45],
        ['RATE', 1.4 / breed.cooldown],
        ['SPEED', 0.4 / breed.move],
      ];
      const bars = stats.flatMap(([text, value], row) => {
        const by = -8 + row * 21;
        return [
          this.add.text(-24, by, text, { fontFamily: FONT, fontStyle: 'bold', fontSize: '14px', color: '#3b2414' }).setOrigin(0, 0.5),
          this.add.rectangle(32, by, 118, 11, 0x3b2414, 0.2).setOrigin(0, 0.5),
          this.add.rectangle(32, by, 118 * value, 11, 0xf57c00).setOrigin(0, 0.5),
        ];
      });

      const card = this.add
        .container(x, y, [bg, chicken, name, role, ...bars, badge, check])
        .setSize(CARD_W, CARD_H)
        .setInteractive({ useHandCursor: true })
        .setScale(0);
      this.tweens.add({ targets: card, scale: 1, duration: 320, delay: 80 + i * 60, ease: 'Back.out' });
      this.tweens.add({ targets: chicken, y: 2, duration: 520 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

      paints.push(() => {
        const on = picked.has(id);
        bg.clear();
        bg.fillStyle(INK, 0.35).fillRoundedRect(-CARD_W / 2, -CARD_H / 2 + 8, CARD_W, CARD_H, 26);
        bg.fillStyle(on ? 0xeaffd6 : 0xfff6e0).fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 26);
        bg.lineStyle(on ? 8 : 4, on ? 0x43a047 : INK).strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 26);
        badge.setVisible(on);
        check.setVisible(on);
      });

      card.on('pointerdown', () => {
        if (!picked.delete(id) && picked.size < SQUAD) picked.add(id);
        sfx('tap');
        this.tweens.add({ targets: card, scale: 0.94, duration: 70, yoyo: true });
        refresh();
      });
    });
    refresh();
  }

  update(_time: number, ms: number) {
    for (const c of this.clouds) {
      c.x += (ms / 1000) * 14 * c.scaleX;
      if (c.x > W + 160) c.x = -160;
    }
  }
}
