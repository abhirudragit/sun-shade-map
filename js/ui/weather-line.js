// The cloud-cover line in the panel and the cloud band under the time slider.

import { $ } from './dom.js';
import { state, timeAt } from '../state.js';
import { cloudAt, cloudWord, weatherStatus, isLoadingDay, dataVersion } from '../core/weather.js';
import { COLORS } from '../config.js';
import { ymd } from '../lib/format.js';

const CREDIT = '<a class="src" href="https://open-meteo.com/" target="_blank" rel="noopener">Weather by Open-Meteo</a>';
let bandKey = '';

/** CSS colour for a cloud % (more cloud → darker grey). */
export const cloudColor = c => `rgba(${COLORS.cloud},${(0.1 + 0.85 * c / 100).toFixed(2)})`;

function drawCloudBand() {
  const key = ymd(state.day) + '|' + dataVersion();
  if (key === bandKey) return;
  bandKey = key;
  const stops = [];
  for (let h = 0; h < 24; h++) {
    const c = cloudAt(timeAt(h * 60 + 30));
    const col = c === undefined ? 'transparent' : cloudColor(c);
    stops.push(`${col} ${(h / 24 * 100).toFixed(2)}%`, `${col} ${((h + 1) / 24 * 100).toFixed(2)}%`);
  }
  $('cloudbar').style.setProperty('--cloud', `linear-gradient(90deg,${stops.join(',')})`);
}

export function updateWeatherLine() {
  drawCloudBand();
  const t = timeAt(state.min), c = cloudAt(t), el = $('wx');
  const future = timeAt(0) > new Date();
  if (c !== undefined) {
    el.innerHTML = `<span>Cloud cover <b>${Math.round(c)}%</b> · ${cloudWord(c)}</span>` +
      `<span class="src">${t < new Date() ? 'past weather' : 'forecast'}</span>${CREDIT}`;
  } else if (weatherStatus() === 'loading' || isLoadingDay(state.day)) {
    el.textContent = 'Loading weather…';
  } else if (weatherStatus() === 'error') {
    el.innerHTML = '<span>Weather unavailable right now. Showing a clear sky.</span>';
  } else if (future) {
    el.innerHTML = `<span>No forecast this far ahead. Showing a clear sky.</span>${CREDIT}`;
  } else {
    el.innerHTML = `<span>No weather data for this date. Showing a clear sky.</span>${CREDIT}`;
  }
}
