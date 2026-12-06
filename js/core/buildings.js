// Building footprints and heights, collected from the map's vector tiles.
//
// The area is fixed, so buildings are gathered once and kept: each time the map goes
// idle, any newly loaded tiles are scanned and new buildings are added.

import { SHADE_BOUNDS, DEFAULT_BUILDING_HEIGHT, SOURCES } from '../config.js';
import { mercX, mercY } from '../lib/geo.js';

/**
 * @typedef {object} Building
 * @property {Float64Array} pts  outer ring, flat [x0, y0, x1, y1, ...] in mercator units
 * @property {number} h          top height, metres
 * @property {number} mh         base height, metres (non-zero for raised parts, e.g. overhangs)
 * @property {number} x0 @property {number} y0 @property {number} x1 @property {number} y1  bounding box
 */

/** @type {Building[]} */
export const buildings = [];
const seen = new Set();

const AREA = {
  x0: mercX(SHADE_BOUNDS[0][0]), x1: mercX(SHADE_BOUNDS[1][0]),
  y0: mercY(SHADE_BOUNDS[1][1]), y1: mercY(SHADE_BOUNDS[0][1])
};

/** Build a Building from a GeoJSON ring of [lng, lat] (closing point included). */
export function makeBuilding(ring, h, mh = 0) {
  const n = ring.length - 1, pts = new Float64Array(n * 2);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = mercX(ring[i][0]), y = mercY(ring[i][1]);
    pts[i * 2] = x; pts[i * 2 + 1] = y;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { pts, h, mh, x0, y0, x1, y1 };
}

/**
 * Scan the map's loaded tiles for buildings we don't have yet.
 * Tiles overlap and clip buildings at their edges; duplicates are skipped, and clipped
 * pieces are fine because the union of their shadows is the whole building's shadow.
 * @returns {number} how many were added
 */
export function collectBuildings(map) {
  let added = 0;
  const features = map.querySourceFeatures(SOURCES.vectorSource, { sourceLayer: SOURCES.buildingLayer });
  for (const f of features) {
    const g = f.geometry;
    const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const h = +f.properties.render_height || DEFAULT_BUILDING_HEIGHT;
    const mh = +f.properties.render_min_height || 0;
    if (h <= mh) continue;
    for (const polygon of polygons) {
      const ring = polygon[0];                       // outer ring only; courtyards count as solid
      if (!ring || ring.length < 4) continue;
      const key = `${f.id}|${ring.length}|${ring[0][0].toFixed(6)},${ring[0][1].toFixed(6)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const b = makeBuilding(ring, h, mh);
      if (b.x1 < AREA.x0 || b.x0 > AREA.x1 || b.y1 < AREA.y0 || b.y0 > AREA.y1) continue;
      buildings.push(b);
      added++;
    }
  }
  return added;
}
