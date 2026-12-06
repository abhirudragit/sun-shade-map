// The shadow layer: one canvas covering the whole CBD, shown on the map as a raster.
//
// It is redrawn only when the time, date, weather or building set changes. Panning,
// zooming and rotating cost nothing extra, because the canvas is fixed to SHADE_BOUNDS.
// The 3D buildings' lighting is also turned to match the sun.

import { SHADE_BOUNDS, SHADE_CANVAS_WIDTH, COLORS } from '../config.js';
import { RAD, mercX, mercY } from '../lib/geo.js';
import { state, timeAt } from '../state.js';
import { sunAt, shadowVector } from '../core/sun.js';
import { cloudAt } from '../core/weather.js';
import { buildings } from '../core/buildings.js';
import { paintShadows } from '../core/shadows.js';
import { isSatellite } from './basemap.js';

const [[WEST, SOUTH], [EAST, NORTH]] = SHADE_BOUNDS;
const X0 = mercX(WEST), X1 = mercX(EAST), Y0 = mercY(NORTH), Y1 = mercY(SOUTH);

export function createShadeLayer(map) {
  const canvas = document.createElement('canvas');
  canvas.width = SHADE_CANVAS_WIDTH;
  canvas.height = Math.round(SHADE_CANVAS_WIDTH * (Y1 - Y0) / (X1 - X0));
  const ctx = canvas.getContext('2d');
  const frame = { x0: X0, y0: Y0, px: canvas.width / (X1 - X0), py: canvas.height / (Y1 - Y0) };
  let lastLight = '';

  function add(beforeId) {
    map.addSource('shade', {
      type: 'canvas', canvas, animate: false,
      coordinates: [[WEST, NORTH], [EAST, NORTH], [EAST, SOUTH], [WEST, SOUTH]]
    });
    map.addLayer({
      id: 'shade', type: 'raster', source: 'shade',
      paint: { 'raster-opacity': 0.4, 'raster-fade-duration': 0, 'raster-resampling': 'linear' }
    }, beforeId);
  }

  function matchLighting(sun) {
    const key = `${Math.round(sun.bearing)}|${Math.round(sun.alt / RAD)}`;
    if (key === lastLight) return;
    lastLight = key;
    map.setLight({
      anchor: 'map',
      position: [1.3, sun.bearing, Math.min(88, 90 - Math.max(sun.alt / RAD, 2))],
      intensity: sun.alt > 0 ? 0.45 : 0.15,
      color: sun.alt > 0.15 ? '#ffffff' : '#ffd9a8'
    });
  }

  function draw() {
    const source = map.getSource('shade');
    if (!source) return;                      // map not loaded yet
    const now = timeAt(state.min);
    const sun = sunAt(now);
    const night = sun.alt <= 0;
    matchLighting(sun);

    // Under heavy cloud there's little direct sun, so building shadows soften.
    const cloud = cloudAt(now) ?? 0;
    const base = isSatellite() ? 0.5 : 0.4;             // photos are busier, so shadows need a bit more weight
    const opacity = night ? 0.55 : base * (1 - 0.65 * Math.max(0, (cloud - 20) / 80));
    map.setPaintProperty('shade', 'raster-opacity', opacity);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = night ? COLORS.nightFill : COLORS.shadowFill;
    if (night) ctx.fillRect(0, 0, canvas.width, canvas.height);
    else paintShadows(ctx, buildings, shadowVector(sun), frame);

    // Upload the canvas to the GPU exactly once (play + pause re-reads it a single time).
    source.play();
    source.pause();
    map.triggerRepaint();
  }

  return { add, draw };
}
