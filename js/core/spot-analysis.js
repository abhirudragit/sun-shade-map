// Is a single point in sun or shade? Pure functions, no DOM.
//
// A point is shaded when the line from it towards the sun passes through a building.
// In 2D that's: the segment from P, back along the shadow direction by the building's
// base and top heights, crosses the building's footprint.

import { CBD, MAX_SHADOW_RATIO, SAMPLE_MINUTES } from '../config.js';
import { mercX, mercY, metresPerMercUnit, pointInPolygon, segmentHitsPolygon } from '../lib/geo.js';
import { sunAt, shadowVector } from './sun.js';

export const SUN = 0, SHADE = 1, NIGHT = 2;

/** A point in the form the functions below expect. */
export const makePoint = (lng, lat) => ({ lng, lat, x: mercX(lng), y: mercY(lat) });

/** Buildings tall enough, and close enough, to ever shade point P. */
export function nearbyBuildings(list, P) {
  const m = metresPerMercUnit(CBD.lat);
  return list.filter(b => {
    const r = b.h * MAX_SHADOW_RATIO / m;
    return b.x1 > P.x - r && b.x0 < P.x + r && b.y1 > P.y - r && b.y0 < P.y + r;
  });
}

/** Is P inside a ground-level building footprint? */
export function insideBuilding(list, P) {
  return list.some(b => b.mh === 0 && P.x >= b.x0 && P.x <= b.x1 && P.y >= b.y0 && P.y <= b.y1 && pointInPolygon(b.pts, P.x, P.y));
}

/** SUN, SHADE or NIGHT for point P with the sun at `sun`. */
export function spotState(sun, P, candidates) {
  if (sun.alt <= 0) return NIGHT;
  const { ux, uy } = shadowVector(sun);
  for (const b of candidates) {
    const ax = P.x - b.mh * ux, ay = P.y - b.mh * uy, bx = P.x - b.h * ux, by = P.y - b.h * uy;
    if (Math.max(ax, bx) < b.x0 || Math.min(ax, bx) > b.x1 || Math.max(ay, by) < b.y0 || Math.min(ay, by) > b.y1) continue;
    if (segmentHitsPolygon(b.pts, ax, ay, bx, by)) return SHADE;
  }
  return SUN;
}

/** State every SAMPLE_MINUTES through `day`: an array of SUN / SHADE / NIGHT. */
export function dayTimeline(day, P, candidates) {
  const line = [];
  for (let t = 0; t < 1440; t += SAMPLE_MINUTES) {
    const when = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, t);
    line.push(spotState(sunAt(when), P, candidates));
  }
  return line;
}

/** First sample after `minute` whose state differs from the state at `minute`, or null. */
export function nextChange(line, minute) {
  const idx = Math.floor(minute / SAMPLE_MINUTES);
  for (let i = idx + 1; i < line.length; i++) {
    if (line[i] !== line[idx]) return { minute: i * SAMPLE_MINUTES, state: line[i] };
  }
  return null;
}

export const sunMinutes = line => line.filter(v => v === SUN).length * SAMPLE_MINUTES;
export const daylightMinutes = line => line.filter(v => v !== NIGHT).length * SAMPLE_MINUTES;

/**
 * Expected minutes of actual sunshine: each open-sky sample counts in proportion to the
 * clear part of the sky. `cloudAtMinute(m)` returns cloud % or undefined.
 * @returns {{minutes: number, known: boolean}} known = any cloud data was available
 */
export function expectedSunMinutes(line, cloudAtMinute) {
  let minutes = 0, known = false;
  line.forEach((v, i) => {
    if (v !== SUN) return;
    const c = cloudAtMinute(i * SAMPLE_MINUTES);
    if (c !== undefined) known = true;
    minutes += SAMPLE_MINUTES * (1 - (c ?? 0) / 100);
  });
  return { minutes, known };
}
