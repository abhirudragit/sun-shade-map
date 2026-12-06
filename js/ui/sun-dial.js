// The round sun dial: the day's sun path, the sun now, and N/E/S/W, turned to match the map.
// The path is cached per day; rotating the map only turns the drawing.

import { $ } from './dom.js';
import { state, timeAt } from '../state.js';
import { sunAt } from '../core/sun.js';
import { RAD } from '../lib/geo.js';

const R = 50, C = 60;    // dial radius and centre, in the SVG's 120×120 viewBox
let pathKey = '', pathD = '';

/** Sky position → dial position: horizon at the rim, overhead at the centre. */
function toDial(sun) {
  const r = R * (1 - Math.max(sun.alt, 0) / (Math.PI / 2)), a = sun.bearing * RAD;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
}

function sunPath() {
  const key = state.day.toDateString();
  if (key !== pathKey) {
    pathKey = key;
    pathD = '';
    for (let m = 0; m <= 1440; m += 10) {
      const s = sunAt(timeAt(m));
      if (s.alt > 0) { const [x, y] = toDial(s); pathD += `${pathD ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
    }
  }
  return pathD;
}

export function drawDial(bearing) {
  const sun = sunAt(timeAt(state.min)), up = sun.alt > 0;
  const [sx, sy] = toDial(sun);
  const labels = ['N', 'E', 'S', 'W'].map((t, i) => {
    const a = i * 90 * RAD, x = C + R * Math.sin(a), y = C - R * Math.cos(a);
    return `<text class="dl" data-x="${x}" data-y="${y}" x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" opacity="${t === 'N' ? 1 : .55}">${t}</text>`;
  }).join('');
  $('dial').innerHTML = `
    <circle cx="${C}" cy="${C}" r="56" fill="${up ? '#fff6dd' : '#18233b'}"/>
    <g id="dialRot">
      <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".15"/>
      <circle cx="${C}" cy="${C}" r="${R / 2}" fill="none" stroke="currentColor" stroke-opacity=".1" stroke-dasharray="2 3"/>
      <path d="${sunPath()}" fill="none" stroke="#f0a400" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 5"/>
      ${up ? `<line x1="${C}" y1="${C}" x2="${sx}" y2="${sy}" stroke="#f08a00" stroke-width="1.5" opacity=".5"/>` : ''}
      ${labels}
      <circle cx="${sx}" cy="${sy}" r="${up ? 8 : 6}" fill="${up ? '#ffb400' : '#7b88a8'}" stroke="#fff" stroke-width="2"/>
    </g>`;
  $('dial').style.color = up ? '#3a2b00' : '#dfe6f5';
  rotateDial(bearing);
}

/** Turn the dial so it lines up with the map; letters stay upright. */
export function rotateDial(bearing) {
  const g = $('dialRot');
  if (!g) return;
  const rot = -bearing;
  g.setAttribute('transform', `rotate(${rot} ${C} ${C})`);
  for (const t of g.querySelectorAll('.dl')) t.setAttribute('transform', `rotate(${-rot} ${t.dataset.x} ${t.dataset.y})`);
}
