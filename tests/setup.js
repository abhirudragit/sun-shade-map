// Test setup: the browser loads SunCalc as a global from a CDN; in Node we load it from npm.
import SunCalc from 'suncalc';
globalThis.SunCalc = SunCalc;

import { CBD } from '../js/config.js';
import { metresPerMercUnit, mercX, mercY } from '../js/lib/geo.js';

/** Melbourne is UTC+11 in summer (AEDT). Build a Date for a local Melbourne time. */
export const melbourne = (y, mo, d, h, mi = 0) => new Date(Date.UTC(y, mo - 1, d, h - 11, mi));

/** [lng, lat] of a point `east` / `north` metres from the CBD centre. */
export function offset(east, north) {
  const k = 1 / metresPerMercUnit(CBD.lat);
  const x = mercX(CBD.lng) + east * k, y = mercY(CBD.lat) - north * k;
  const lng = x * 360 - 180;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;
  return [lng, lat];
}

/** A closed GeoJSON ring for a square building `size` metres wide, centred `east`/`north` metres from the CBD centre. */
export function squareRing(east, north, size) {
  const h = size / 2;
  return [offset(east - h, north - h), offset(east + h, north - h), offset(east + h, north + h), offset(east - h, north + h), offset(east - h, north - h)];
}
