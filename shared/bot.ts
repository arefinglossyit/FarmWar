// A simple opponent. Call it a few times a second and feed the result to
// applyIntent, which rejects anything illegal.

import { BREEDS, LANES } from './data.ts';
import type { Battle, Intent, Side } from './battle.ts';

const DODGE_CHANCE = 0.35; // per think, so slower thinking = easier bot
const FIRE_CHANCE = 0.8;
const HUNT_CHANCE = 0.5;

export function botIntents(b: Battle, side: Side, rnd: () => number = Math.random): Intent[] {
  const out: Intent[] = [];
  const mine = b.chickens.filter((c) => c.side === side && c.hp > 0);
  const foes = b.chickens.filter((c) => c.side !== side && c.hp > 0);
  if (!foes.length) return out;
  const incoming = b.shots.filter((s) => s.side !== side);
  const taken = new Set(mine.flatMap((c) => [c.lane, c.toLane]));

  for (const c of mine) {
    if (c.lane !== c.toLane) continue;
    const free = [c.lane - 1, c.lane + 1].filter((l) => l >= 0 && l < LANES && !taken.has(l));
    const go = (lane: number) => {
      taken.add(lane);
      out.push({ type: 'move', chicken: c.id, lane });
    };

    // Dodge a shot coming down our lane, if we are quick enough to make it.
    const threat = incoming.find((s) => s.lane === c.lane);
    if (threat && BREEDS[c.breed].move < threat.landsAt - b.time && rnd() < DODGE_CHANCE) {
      const safe = free.filter((l) => !incoming.some((s) => s.lane === l));
      if (safe.length) {
        go(safe[Math.floor(rnd() * safe.length)]);
        continue;
      }
    }

    if (foes.some((f) => f.lane === c.lane || f.toLane === c.lane)) {
      if (b.time >= c.readyAt && rnd() < FIRE_CHANCE) out.push({ type: 'fire', chicken: c.id });
    } else if (rnd() < HUNT_CHANCE) {
      // Nobody to shoot at: step toward the nearest enemy.
      const near = foes.reduce((a, f) => (Math.abs(f.lane - c.lane) < Math.abs(a.lane - c.lane) ? f : a));
      const lane = c.lane + Math.sign(near.lane - c.lane);
      if (free.includes(lane)) go(lane);
    }
  }
  return out;
}
