// The time / date / sun read-out, sunrise and sunset, and the slider's day-night colouring.

import { $ } from './dom.js';
import { state, timeAt } from '../state.js';
import { sunAt, sunTimes } from '../core/sun.js';
import { RAD } from '../lib/geo.js';
import { formatTime, minutesOf, compass, ymd } from '../lib/format.js';

let dayKey = '';

export function updateLabels() {
  const t = timeAt(state.min), sun = sunAt(t);
  $('tLabel').textContent = formatTime(t);
  $('dLabel').textContent = t.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });

  const deg = Math.round(sun.alt / RAD);
  const ratio = sun.alt > 0.02 ? (1 / Math.tan(sun.alt)).toFixed(1) + '×' : 'very long';
  $('sunMeta').innerHTML = sun.alt > 0
    ? `Sun <b>${deg}°</b> up, in the <b>${compass(sun.bearing)}</b> · shadows <b>${ratio}</b> height`
    : `Sun is <b>${-deg}°</b> below the horizon`;

  // Things that only change with the day
  const key = state.day.toDateString();
  if (key !== dayKey) {
    dayKey = key;
    const times = sunTimes(timeAt(720));
    const rise = times.sunrise, set = times.sunset;
    $('riseSet').innerHTML = `Sunrise <b>${formatTime(rise)}</b> · Sunset <b>${formatTime(set)}</b>`;
    const at = d => (minutesOf(d) / 1440 * 100).toFixed(2) + '%';
    // night → golden hour → day → golden hour → night
    $('t').style.setProperty('--track', `linear-gradient(90deg,#1a2540 ${at(rise)},#ffc062 ${at(rise)},#ffe7a3 ${at(times.goldenHourEnd)},#ffe7a3 ${at(times.goldenHour)},#ffc062 ${at(set)},#1a2540 ${at(set)})`);
    $('date').value = ymd(state.day);
  }
  $('t').value = Math.round(state.min);
  $('nowBtn').classList.toggle('live', state.live);
}
