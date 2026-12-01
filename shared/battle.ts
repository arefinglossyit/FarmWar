// The battle rules. Pure and deterministic: the server runs this as the
// authority, the client runs the same code to play against the bot.

import { BREEDS, LANES, SQUAD, SHOT_TRAVEL, SLOW_FACTOR, SLOW_SECONDS, WAR_SECONDS } from './data.ts';
import type { Breed, BreedId } from './data.ts';

export type Side = 0 | 1;

export interface Chicken {
  id: number; // index into Battle.chickens
  side: Side;
  breed: BreedId;
  hp: number;
  lane: number; // lane it occupies (stays the old lane until a move finishes)
  toLane: number; // differs from lane while moving
  moveEnds: number;
  readyAt: number; // time it can fire again
  lastCd: number; // length of the current cooldown, for drawing the reload bar
  slowUntil: number;
  shots: number;
}

export interface Shot {
  id: number;
  side: Side; // who fired it
  lane: number;
  dmg: number;
  landsAt: number;
  slow: boolean;
  big: boolean;
}

export interface Battle {
  time: number;
  chickens: Chicken[];
  shots: Shot[];
  winner: Side | 'draw' | null;
  nextShot: number;
}

export type Intent =
  | { type: 'fire'; chicken: number }
  | { type: 'move'; chicken: number; lane: number };

export type BattleEvent = { type: 'hit'; shot: Shot; target: number } | { type: 'miss'; shot: Shot };

export function createBattle(squads: [BreedId[], BreedId[]]): Battle {
  const chickens = squads.flatMap((squad, side) =>
    squad.map((breed, i): Chicken => ({
      id: side * SQUAD + i,
      side: side as Side,
      breed,
      hp: BREEDS[breed].hp,
      lane: i * 2, // lanes 0, 2, 4
      toLane: i * 2,
      moveEnds: 0,
      readyAt: 0,
      lastCd: BREEDS[breed].cooldown,
      slowUntil: 0,
      shots: 0,
    })),
  );
  return { time: 0, chickens, shots: [], winner: null, nextShot: 0 };
}

/** Applies a player's intent if it is legal. Returns false if it was rejected. */
export function applyIntent(b: Battle, side: Side, intent: Intent): boolean {
  const c = b.chickens[intent.chicken];
  if (b.winner !== null || !c || c.side !== side || c.hp <= 0 || c.lane !== c.toLane) return false;
  const breed: Breed = BREEDS[c.breed];

  if (intent.type === 'fire') {
    if (b.time < c.readyAt) return false;
    c.shots++;
    const big = breed.special === 'double' && c.shots % 4 === 0;
    c.lastCd = breed.cooldown * (b.time < c.slowUntil ? SLOW_FACTOR : 1);
    c.readyAt = b.time + c.lastCd;
    b.shots.push({
      id: b.nextShot++,
      side,
      lane: c.lane,
      dmg: breed.dmg * (big ? 2 : 1),
      landsAt: b.time + SHOT_TRAVEL,
      slow: breed.special === 'slow',
      big,
    });
    return true;
  }

  const lane = intent.lane;
  if (!Number.isInteger(lane) || lane < 0 || lane >= LANES || Math.abs(lane - c.lane) !== 1) return false;
  const blocked = b.chickens.some((o) => o.side === side && o.hp > 0 && (o.lane === lane || o.toLane === lane));
  if (blocked) return false;
  c.toLane = lane;
  c.moveEnds = b.time + breed.move;
  return true;
}

/** Advances the battle by dt seconds. Returns what happened, for effects. */
export function step(b: Battle, dt: number): BattleEvent[] {
  if (b.winner !== null) return [];
  b.time += dt;
  for (const c of b.chickens) if (c.lane !== c.toLane && b.time >= c.moveEnds) c.lane = c.toLane;

  const events: BattleEvent[] = [];
  b.shots = b.shots.filter((s) => {
    if (b.time < s.landsAt) return true;
    const t = b.chickens.find((c) => c.side !== s.side && c.hp > 0 && c.lane === s.lane);
    if (!t) events.push({ type: 'miss', shot: s });
    else {
      t.hp = Math.max(0, t.hp - s.dmg);
      if (s.slow) t.slowUntil = b.time + SLOW_SECONDS;
      events.push({ type: 'hit', shot: s, target: t.id });
    }
    return false;
  });

  const hp = [0, 0];
  for (const c of b.chickens) hp[c.side] += c.hp;
  if (hp[0] === 0 || hp[1] === 0 || b.time >= WAR_SECONDS) {
    b.winner = hp[0] === hp[1] ? 'draw' : hp[0] > hp[1] ? 0 : 1;
  }
  return events;
}
