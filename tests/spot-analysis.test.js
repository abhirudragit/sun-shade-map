import './setup.js';
import { melbourne, offset, squareRing } from './setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBuilding } from '../js/core/buildings.js';
import { sunAt } from '../js/core/sun.js';
import {
  SUN, SHADE, NIGHT, makePoint, nearbyBuildings, insideBuilding, spotState,
  nextChange, sunMinutes, daylightMinutes, expectedSunMinutes
} from '../js/core/spot-analysis.js';

// A 20 m × 20 m, 30 m tall building at the CBD centre.
const tower = makeBuilding(squareRing(0, 0, 20), 30);
const at = (east, north) => makePoint(...offset(east, north));

test('a spot just west of the tower is shaded in the evening, not in the morning', () => {
  const P = at(-20, 0);
  const cands = nearbyBuildings([tower], P);
  assert.equal(spotState(sunAt(melbourne(2026, 12, 6, 18)), P, cands), SUN);    // evening sun is in the west
  assert.equal(spotState(sunAt(melbourne(2026, 12, 6, 9)), P, cands), SHADE);   // morning shadow points west
});

test('midday summer shadow is short: 20 m south is in the sun, 3 m south is shaded', () => {
  const noon = sunAt(melbourne(2026, 12, 6, 13, 20));
  assert.equal(spotState(noon, at(0, -20), [tower]), SUN);
  assert.equal(spotState(noon, at(0, -13), [tower]), SHADE);
});

test('after sunset everything is NIGHT', () => {
  assert.equal(spotState(sunAt(melbourne(2026, 12, 6, 22)), at(0, -20), [tower]), NIGHT);
});

test('insideBuilding and nearbyBuildings', () => {
  assert.equal(insideBuilding([tower], at(0, 0)), true);
  assert.equal(insideBuilding([tower], at(0, -20)), false);
  // a 30 m tower can cast at most 30 × 25 = 750 m of shadow
  assert.equal(nearbyBuildings([tower], at(0, -700)).length, 1);
  assert.equal(nearbyBuildings([tower], at(0, -900)).length, 0);
});

test('timeline helpers', () => {
  const line = [NIGHT, NIGHT, SUN, SUN, SHADE, SUN, NIGHT];   // 5-minute samples
  assert.deepEqual(nextChange(line, 10), { minute: 20, state: SHADE });
  assert.equal(nextChange([SUN, SUN], 0), null);
  assert.equal(sunMinutes(line), 15);
  assert.equal(daylightMinutes(line), 20);
  const half = expectedSunMinutes(line, () => 50);
  assert.deepEqual(half, { minutes: 7.5, known: true });
  assert.deepEqual(expectedSunMinutes(line, () => undefined), { minutes: 15, known: false });
});
