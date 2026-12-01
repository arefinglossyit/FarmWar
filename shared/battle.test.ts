import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyIntent, createBattle, step } from './battle.ts';
import { botIntents } from './bot.ts';
import { WAR_SECONDS } from './data.ts';

const fresh = () => createBattle([['barnyard', 'barnyard', 'barnyard'], ['barnyard', 'barnyard', 'barnyard']]);

test('a shot hits the enemy standing in its lane', () => {
  const b = fresh();
  assert.equal(applyIntent(b, 0, { type: 'fire', chicken: 0 }), true);
  assert.deepEqual(step(b, 0.5), []);
  const events = step(b, 0.6);
  assert.equal(events[0].type, 'hit');
  assert.equal(b.chickens[3].hp, 80);
});

test('moving out of the lane in time dodges the shot', () => {
  const b = fresh();
  applyIntent(b, 0, { type: 'fire', chicken: 0 });
  assert.equal(applyIntent(b, 1, { type: 'move', chicken: 3, lane: 1 }), true);
  step(b, 0.7);
  assert.equal(step(b, 0.4)[0].type, 'miss');
  assert.equal(b.chickens[3].hp, 100);
});

test('illegal intents are rejected', () => {
  const b = fresh();
  assert.equal(applyIntent(b, 0, { type: 'fire', chicken: 3 }), false, "enemy's chicken");
  assert.equal(applyIntent(b, 0, { type: 'fire', chicken: 99 }), false, 'no such chicken');
  applyIntent(b, 0, { type: 'fire', chicken: 0 });
  assert.equal(applyIntent(b, 0, { type: 'fire', chicken: 0 }), false, 'on cooldown');
  assert.equal(applyIntent(b, 0, { type: 'move', chicken: 0, lane: -1 }), false, 'off the field');
  assert.equal(applyIntent(b, 0, { type: 'move', chicken: 0, lane: 2 }), false, 'two lanes away');
  assert.equal(applyIntent(b, 0, { type: 'move', chicken: 0, lane: 0.5 }), false, 'not a lane');
  applyIntent(b, 0, { type: 'move', chicken: 0, lane: 1 });
  assert.equal(applyIntent(b, 0, { type: 'move', chicken: 1, lane: 1 }), false, 'lane already claimed');
  assert.equal(applyIntent(b, 0, { type: 'fire', chicken: 0 }), false, 'busy moving');
});

test('knocking out the whole squad wins', () => {
  const b = fresh();
  for (const c of b.chickens) if (c.side === 1) c.hp = 1;
  for (const chicken of [0, 1, 2]) applyIntent(b, 0, { type: 'fire', chicken });
  step(b, 1.1);
  assert.equal(b.winner, 0);
  assert.equal(applyIntent(b, 0, { type: 'move', chicken: 0, lane: 1 }), false, 'battle is over');
});

test('on timeout the side with more HP wins, equal HP is a draw', () => {
  const draw = fresh();
  step(draw, WAR_SECONDS);
  assert.equal(draw.winner, 'draw');

  const b = fresh();
  b.chickens[0].hp = 50;
  step(b, WAR_SECONDS);
  assert.equal(b.winner, 1);
});

test('bot vs bot always finishes', () => {
  const b = createBattle([['leghorn', 'silkie', 'cemani'], ['brahma', 'sumatra', 'rhode']]);
  for (let tick = 0; b.winner === null; tick++) {
    assert.ok(tick < WAR_SECONDS * 20 + 20, 'battle ran past the time limit');
    if (tick % 6 === 0) for (const side of [0, 1] as const) for (const i of botIntents(b, side)) applyIntent(b, side, i);
    step(b, 0.05);
  }
  assert.ok(b.chickens.every((c) => c.hp >= 0 && c.lane >= 0 && c.lane < 5));
});
