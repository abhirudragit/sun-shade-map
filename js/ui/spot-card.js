// The tapped spot: map pin, status, next change, sun hours and the day timeline.

import { $ } from './dom.js';
import { state, timeAt, requestRender } from '../state.js';
import { COLORS } from '../config.js';
import { sunAt } from '../core/sun.js';
import { cloudAt } from '../core/weather.js';
import { buildings } from '../core/buildings.js';
import {
  SUN, SHADE, NIGHT, makePoint, nearbyBuildings, insideBuilding, spotState,
  dayTimeline, nextChange, sunMinutes, daylightMinutes, expectedSunMinutes
} from '../core/spot-analysis.js';
import { formatTime, formatDuration } from '../lib/format.js';
import { cloudColor } from './weather-line.js';

let map = null, pin = null;
let spot = null;        // { point, candidates, inside, line }

export function initSpotCard(theMap) {
  map = theMap;
  $('spotClose').onclick = clearSpot;
}

export function setSpot({ lng, lat }) {
  spot = { point: makePoint(lng, lat) };
  if (!pin) {
    const el = document.createElement('div');
    el.className = 'pin';
    pin = new maplibregl.Marker({ element: el });
  }
  pin.setLngLat([lng, lat]).addTo(map);
  $('spot').hidden = false;
  $('tip').hidden = true;
  recomputeSpot();
}

export function clearSpot() {
  spot = null;
  pin?.remove();
  $('spot').hidden = true;
  $('tip').hidden = false;
  requestRender();
}

/** Re-run the day's analysis (new day, or new buildings loaded). */
export function recomputeSpot() {
  if (!spot) return;
  spot.candidates = nearbyBuildings(buildings, spot.point);
  spot.inside = insideBuilding(spot.candidates, spot.point);
  spot.line = dayTimeline(state.day, spot.point, spot.candidates);
  requestRender();
}

/** Status for the current time, taking cloud into account. */
function status() {
  const now = spotState(sunAt(timeAt(state.min)), spot.point, spot.candidates);
  const cloud = cloudAt(timeAt(state.min));
  let title = ['In the sun', 'In the shade', 'Sun is down'][now];
  let dot = ['var(--sun)', 'var(--shade)', 'var(--night)'][now];
  if (now === SUN && cloud >= 80) { title = 'Open to the sun, but overcast'; dot = '#b9b2a0'; }
  else if (now === SUN && cloud >= 50) { title = 'In the sun, when clouds allow'; dot = '#e6c46a'; }
  else if (now === SUN && cloud >= 20) title = 'In the sun, some cloud';
  if (spot.inside) { title = 'Inside a building'; dot = '#999'; }
  return { now, title, dot };
}

/** One-line status for the folded panel, or '' when no spot is set. */
export function spotSummary() {
  return spot?.line ? status().title : '';
}

function nextText(now) {
  const change = nextChange(spot.line, state.min);
  if (change) {
    const t = formatTime(timeAt(change.minute));
    return change.state === SUN ? `Sun reaches here at <b>${t}</b>`
      : change.state === SHADE ? `Shade from <b>${t}</b>`
      : `Sun sets on it at <b>${t}</b>`;
  }
  return now === NIGHT ? 'No more sun here today' : now === SUN ? 'Sunny for the rest of the day' : 'Shaded for the rest of today';
}

function hoursText() {
  const clear = sunMinutes(spot.line), daylight = daylightMinutes(spot.line);
  const expected = expectedSunMinutes(spot.line, m => cloudAt(timeAt(m)));
  if (!expected.known) {
    return `<b>${formatDuration(clear)}</b> of direct sun today if the sky is clear, out of ${formatDuration(daylight)} of daylight`;
  }
  const which = timeAt(0) > new Date() ? 'the forecast' : 'that day’s';
  return `<b>About ${formatDuration(expected.minutes)}</b> of sun expected with ${which} cloud. ` +
    `${formatDuration(clear)} if the sky were clear, out of ${formatDuration(daylight)} of daylight.`;
}

/** The timeline SVG: sun/shade/night bar, a cloud row, hour ticks and a "now" marker. */
function drawTimeline() {
  const svg = $('strip'), line = spot.line;
  const W = svg.clientWidth || 300, H = 52, barH = 24;
  const fills = [COLORS.sun, COLORS.shade, COLORS.night];
  let bars = '';
  for (let i = 1, start = 0; i <= line.length; i++) {
    if (i === line.length || line[i] !== line[start]) {
      bars += `<rect x="${(start / line.length * W).toFixed(1)}" y="0" width="${((i - start) / line.length * W + .5).toFixed(1)}" height="${barH}" fill="${fills[line[start]]}"/>`;
      start = i;
    }
  }
  let clouds = '';
  for (let h = 0; h < 24; h++) {
    const c = cloudAt(timeAt(h * 60 + 30));
    if (c !== undefined) clouds += `<rect x="${(h / 24 * W).toFixed(1)}" y="${barH + 3}" width="${(W / 24 + .5).toFixed(1)}" height="6" fill="${cloudColor(c)}"/>`;
  }
  const ticks = [6, 12, 18].map(h =>
    `<text x="${h / 24 * W}" y="${H - 2}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${formatTime(timeAt(h * 60)).replace(':00', '')}</text>`).join('');
  const nowX = state.min / 1440 * W;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<clipPath id="rc"><rect width="${W}" height="${barH}" rx="7"/></clipPath>` +
    `<g clip-path="url(#rc)">${bars}</g>${clouds}${ticks}` +
    `<line x1="${nowX}" x2="${nowX}" y1="-2" y2="${barH + 2}" stroke="var(--sun-deep)" stroke-width="3"/>`;
}

export function renderSpotCard() {
  if (!spot?.line) return;
  const { now, title, dot } = status();
  $('spotTitle').textContent = title;
  $('spotDot').style.background = dot;
  pin.getElement().classList.toggle('shade', now !== SUN);

  $('spotNext').innerHTML = spot.inside ? 'Tap an open spot like a footpath, laneway or park.' : nextText(now);
  $('strip').parentElement.hidden = $('spotHours').hidden = spot.inside;
  if (spot.inside) return;
  $('spotHours').innerHTML = hoursText();
  drawTimeline();
}

