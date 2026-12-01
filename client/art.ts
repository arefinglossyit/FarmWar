// All visuals are drawn in code for now: layout constants, generated
// textures, backgrounds and the shared text/button helpers.

import * as Phaser from 'phaser';
import { BREEDS, LANES } from '../shared/data.ts';
import type { BreedId } from '../shared/data.ts';
import { sfx } from './sfx.ts';

export const W = 720;
export const H = 1280;
export const LANE_W = W / LANES;
export const ROW_Y = [1040, 320]; // indexed by side: you at the bottom, rival at the top
export const MID = 680; // the fence
export const FONT = 'Fredoka';
export const INK = 0x2b1b12;
export const IDS = Object.keys(BREEDS) as BreedId[];
export const laneX = (lane: number) => (lane + 0.5) * LANE_W;

type G = Phaser.GameObjects.Graphics;

interface Look {
  body: number;
  wing: number;
  comb: number;
  tail: number;
  size: number;
  fluffy?: boolean;
  longTail?: boolean;
  featherFeet?: boolean;
}

export const LOOKS: Record<BreedId, Look> = {
  barnyard: { body: 0xe8b877, wing: 0xc98f4e, comb: 0xe53935, tail: 0xb87a3d, size: 1 },
  leghorn: { body: 0xffffff, wing: 0xdedede, comb: 0xff1744, tail: 0xececec, size: 0.92 },
  rhode: { body: 0xb5462f, wing: 0x8c3221, comb: 0xe53935, tail: 0x3b1d14, size: 1.05 },
  silkie: { body: 0xe4eaff, wing: 0xc3cdf5, comb: 0x7e57c2, tail: 0xc3cdf5, size: 0.9, fluffy: true },
  brahma: { body: 0xcfcfcf, wing: 0x8d8d8d, comb: 0xe53935, tail: 0x4a4a4a, size: 1.22, featherFeet: true },
  sumatra: { body: 0x2b3a67, wing: 0x1c2748, comb: 0x8e24aa, tail: 0x14b8a6, size: 1, longTail: true },
  cemani: { body: 0x24242c, wing: 0x3a3a46, comb: 0x4a4a5a, tail: 0x0c0c10, size: 1.08 },
};

/** A 200x200 cartoon chicken facing right, feet near the bottom. */
function drawChicken(g: G, look: Look) {
  const circ = (x: number, y: number, r: number, color: number) => {
    g.fillStyle(color).fillCircle(x, y, r).strokeCircle(x, y, r);
  };
  const ell = (x: number, y: number, w: number, h: number, color: number) => {
    g.fillStyle(color).fillEllipse(x, y, w, h).strokeEllipse(x, y, w, h);
  };
  g.lineStyle(5, INK);

  // Tail
  circ(40, 96, 21, look.tail);
  circ(30, 74, 19, look.tail);
  circ(46, 60, 17, look.tail);
  if (look.longTail) {
    circ(20, 112, 18, look.tail);
    circ(14, 134, 15, look.tail);
  }

  // Legs
  g.lineStyle(7, 0xf59e0b);
  for (const x of [84, 112]) {
    g.lineBetween(x, 150, x, 184);
    g.lineBetween(x - 4, 184, x + 16, 184);
  }
  g.lineStyle(5, INK);
  if (look.featherFeet) for (const x of [84, 112]) circ(x, 170, 12, look.body);

  // Comb (or a fluffy crest), drawn behind the head
  if (look.fluffy) {
    circ(124, 34, 17, look.body);
    circ(143, 24, 19, look.body);
    circ(161, 36, 16, look.body);
  } else {
    circ(126, 30, 11, look.comb);
    circ(140, 23, 12, look.comb);
    circ(154, 31, 10, look.comb);
  }

  ell(95, 116, 124, 96, look.body);
  circ(160, 88, 9, look.comb); // wattle
  circ(140, 60, 33, look.body);
  ell(84, 120, 64, 46, look.wing);

  // Beak
  g.fillStyle(0xf59e0b).fillTriangle(168, 52, 194, 63, 168, 74).strokeTriangle(168, 52, 194, 63, 168, 74);

  // Eye
  g.fillStyle(0xffffff).fillCircle(150, 52, 10);
  g.lineStyle(3, INK).strokeCircle(150, 52, 10);
  g.fillStyle(0x111111).fillCircle(153, 53, 5);
  g.fillStyle(0xffffff).fillCircle(155, 51, 2);
}

function drawPoop(g: G) {
  const tiers: [number, number, number, number][] = [
    [32, 50, 56, 24],
    [32, 36, 42, 22],
    [32, 23, 28, 18],
  ];
  g.lineStyle(3, 0x3e2412);
  for (const [x, y, w, h] of tiers) g.fillStyle(0x7a4b25).fillEllipse(x, y, w, h).strokeEllipse(x, y, w, h);
  g.fillStyle(0x7a4b25).fillCircle(34, 12, 6).strokeCircle(34, 12, 6);
  g.fillStyle(0xa9713f).fillEllipse(22, 32, 12, 5).fillEllipse(18, 46, 14, 5);
  g.fillStyle(0xffffff).fillCircle(25, 40, 6).fillCircle(40, 40, 6);
  g.fillStyle(0x111111).fillCircle(26, 41, 3).fillCircle(41, 41, 3);
}

export function makeTextures(scene: Phaser.Scene) {
  const tex = (key: string, w: number, h: number, draw: (g: G) => void) => {
    const g = scene.make.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };
  for (const id of IDS) tex('chicken-' + id, 200, 200, (g) => drawChicken(g, LOOKS[id]));
  tex('poop', 64, 64, drawPoop);
  tex('blob', 16, 16, (g) => g.fillStyle(0x7a4b25).fillCircle(8, 8, 8));
  tex('feather', 28, 12, (g) => g.fillStyle(0xffffff).fillEllipse(14, 6, 28, 12));
  tex('confetti', 14, 9, (g) => g.fillStyle(0xffffff).fillRect(0, 0, 14, 9));
  tex('shadow', 120, 44, (g) => g.fillStyle(0x000000).fillEllipse(60, 22, 120, 44));
  tex('splat', 120, 120, (g) => {
    g.fillStyle(0x6d4322, 0.85).fillCircle(60, 60, 34);
    const drops = [[28, 40, 14], [92, 48, 16], [40, 92, 15], [88, 90, 12], [60, 18, 9], [104, 74, 7], [16, 70, 7]];
    for (const [x, y, r] of drops) g.fillCircle(x, y, r);
  });
}

/** The battlefield: grass, lanes, two dirt yards and the fence between farms. */
export function drawField(scene: Phaser.Scene) {
  const g = scene.add.graphics();
  g.fillGradientStyle(0x86cc5a, 0x86cc5a, 0x4c9a3a, 0x4c9a3a, 1).fillRect(0, 0, W, H);
  g.fillStyle(0xffffff, 0.06);
  for (let l = 1; l < LANES; l += 2) g.fillRect(l * LANE_W, 0, LANE_W, H);

  const rnd = new Phaser.Math.RandomDataGenerator(['farm']); // same field every time
  for (let i = 0; i < 110; i++) {
    const x = rnd.between(0, W);
    const y = rnd.between(120, H);
    if (i % 9 === 0) {
      g.fillStyle(0xffffff, 0.9).fillCircle(x, y, 4);
      g.fillStyle(0xffd54a).fillCircle(x, y, 2);
    } else {
      g.fillStyle(0x3d8a30, 0.7);
      g.fillTriangle(x - 7, y, x - 3, y - 14, x, y).fillTriangle(x - 2, y, x + 2, y - 18, x + 5, y).fillTriangle(x + 3, y, x + 8, y - 12, x + 10, y);
    }
  }

  for (const y of ROW_Y) {
    g.fillStyle(0x8a6238, 0.45).fillRoundedRect(8, y - 72, W - 16, 190, 80);
    g.fillStyle(0xc49a66, 0.75).fillRoundedRect(16, y - 80, W - 32, 190, 80);
  }

  g.lineStyle(4, INK);
  for (const y of [MID - 22, MID + 12]) g.fillStyle(0xb07a45).fillRect(-4, y, W + 8, 14).strokeRect(-4, y, W + 8, 14);
  for (let l = 0; l <= LANES; l++) {
    const x = Phaser.Math.Clamp(l * LANE_W, 12, W - 12);
    g.fillStyle(0xc98f55).fillRoundedRect(x - 11, MID - 46, 22, 92, 8).strokeRoundedRect(x - 11, MID - 46, 22, 92, 8);
  }
  return g;
}

/** Menu backdrop: sky, a slowly turning sun, drifting clouds, hills. Returns the clouds. */
export function drawSky(scene: Phaser.Scene) {
  scene.add.graphics().fillGradientStyle(0x3fb4f0, 0x3fb4f0, 0xc8ecff, 0xc8ecff, 1).fillRect(0, 0, W, H);

  const sun = scene.add.graphics({ x: 600, y: 120 });
  sun.fillStyle(0xfff59d, 0.45);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    sun.fillTriangle(0, 0, Math.cos(a - 0.12) * 300, Math.sin(a - 0.12) * 300, Math.cos(a + 0.12) * 300, Math.sin(a + 0.12) * 300);
  }
  sun.fillStyle(0xffe24a).fillCircle(0, 0, 66);
  scene.tweens.add({ targets: sun, angle: 360, duration: 60000, repeat: -1 });

  const clouds = [[120, 90, 1], [470, 190, 0.7], [-80, 250, 0.85]].map(([x, y, s]) => {
    const c = scene.add.graphics({ x, y }).setScale(s).setAlpha(0.92);
    c.fillStyle(0xffffff).fillEllipse(0, 0, 150, 60).fillEllipse(-40, -22, 80, 56).fillEllipse(30, -30, 96, 70);
    return c;
  });

  const hills = scene.add.graphics();
  hills.fillStyle(0x7cc254).fillEllipse(170, 1330, 860, 560);
  hills.fillStyle(0x4e9a3a).fillEllipse(610, 1370, 860, 520);
  return clouds;
}

export function label(scene: Phaser.Scene, x: number, y: number, str: string, size: number, color = '#ffffff', stroke = 6) {
  return scene.add
    .text(x, y, str, { fontFamily: FONT, fontStyle: 'bold', fontSize: `${size}px`, color, stroke: '#2b1b12', strokeThickness: stroke })
    .setOrigin(0.5);
}

export function button(scene: Phaser.Scene, x: number, y: number, str: string, color: number, onClick: () => void, w = 300, h = 96) {
  const g = scene.add.graphics();
  g.fillStyle(INK).fillRoundedRect(-w / 2, -h / 2 + 10, w, h, 28);
  g.fillStyle(color).fillRoundedRect(-w / 2, -h / 2, w, h, 28);
  g.fillStyle(0xffffff, 0.22).fillRoundedRect(-w / 2 + 12, -h / 2 + 8, w - 24, h / 3, 14);
  g.lineStyle(5, INK).strokeRoundedRect(-w / 2, -h / 2, w, h, 28);
  const box = scene.add.container(x, y, [g, label(scene, 0, -2, str, h * 0.5)]).setSize(w, h).setInteractive({ useHandCursor: true });
  box.on('pointerdown', () => {
    sfx('tap');
    scene.tweens.add({ targets: box, scale: 0.92, duration: 60, yoyo: true, onComplete: onClick });
  });
  return box;
}
