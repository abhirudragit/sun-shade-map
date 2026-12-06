import './setup.js';
import { melbourne } from './setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sunAt, shadowVector, sunTimes } from '../js/core/sun.js';
import { RAD, metresPerMercUnit } from '../js/lib/geo.js';
import { CBD, MAX_SHADOW_RATIO } from '../js/config.js';

const shadowBearing = v => (Math.atan2(v.ux, -v.uy) / RAD + 360) % 360;   // degrees clockwise from north

test('summer midday: sun high in the north, short shadow pointing south', () => {
  const sun = sunAt(melbourne(2026, 12, 6, 13, 20));    // around solar noon in AEDT
  assert.ok(sun.alt / RAD > 70, `altitude ${sun.alt / RAD}`);
  const b = shadowBearing(shadowVector(sun));
  assert.ok(b > 150 && b < 210, `shadow bearing ${b}`);
});

test('morning sun in the east casts shadows west; evening the reverse', () => {
  const am = shadowBearing(shadowVector(sunAt(melbourne(2026, 12, 6, 9))));
  const pm = shadowBearing(shadowVector(sunAt(melbourne(2026, 12, 6, 18))));
  assert.ok(am > 220 && am < 300, `9am shadow bearing ${am}`);
  assert.ok(pm > 60 && pm < 140, `6pm shadow bearing ${pm}`);
});

test('shadow length is height / tan(altitude), capped near the horizon', () => {
  const sun = sunAt(melbourne(2026, 12, 6, 10));
  const v = shadowVector(sun);
  const metres = Math.hypot(v.ux, v.uy) * metresPerMercUnit(CBD.lat);   // per metre of height
  assert.ok(Math.abs(metres - 1 / Math.tan(sun.alt)) < 1e-9);

  const low = shadowVector({ alt: 0.001, az: 0 });
  assert.ok(Math.abs(Math.hypot(low.ux, low.uy) * metresPerMercUnit(CBD.lat) - MAX_SHADOW_RATIO) < 1e-9);
});

test('sunrise before sunset, December days are long', () => {
  const t = sunTimes(melbourne(2026, 12, 6, 12));
  const hours = (t.sunset - t.sunrise) / 3600000;
  assert.ok(hours > 14 && hours < 15, `day length ${hours}`);
});
