// Hourly cloud cover from Open-Meteo (free, no API key).
//
// One forecast request covers the last 92 days and the next 16. Older dates come from
// Open-Meteo's historical archive, which runs about 5 days behind. Times are stored as
// unix seconds, so lookups are correct whatever time zone the browser is in.
// Emits 'weather-change' whenever new data arrives or loading finishes.

import { CBD, SOURCES } from '../config.js';
import { ymd } from '../lib/format.js';
import { emit } from '../state.js';

const QUERY = `latitude=${CBD.lat}&longitude=${CBD.lng}&hourly=cloud_cover&timeformat=unixtime`;
const REFRESH_MS = 3 * 3600 * 1000;

const store = {
  hours: new Map(),        // unix hour (seconds) -> cloud cover %
  status: 'loading',       // 'loading' | 'ok' | 'error' (status of the forecast request)
  asked: new Set(),        // days already requested from the archive
  pending: new Set()       // archive requests in flight
};

/** Cloud cover % at a moment (nearest hour), or undefined if unknown. */
export function cloudAt(date) {
  return store.hours.get(Math.round(date.getTime() / 3600000) * 3600);
}

export const cloudWord = c => c < 20 ? 'Clear' : c < 50 ? 'Partly cloudy' : c < 80 ? 'Mostly cloudy' : 'Overcast';

export const weatherStatus = () => store.status;
export const isLoadingDay = day => store.pending.has(ymd(day));
/** Changes whenever data is added; handy as a cache key. */
export const dataVersion = () => store.hours.size;

function addHours(hourly) {
  if (!hourly?.time) return;
  hourly.time.forEach((t, i) => {
    const c = hourly.cloud_cover[i];
    if (c != null) store.hours.set(t, c);
  });
}

export async function loadForecast() {
  try {
    const r = await fetch(`${SOURCES.forecast}?${QUERY}&past_days=92&forecast_days=16`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    addHours((await r.json()).hourly);
    store.status = 'ok';
  } catch (e) {
    store.status = 'error';
  }
  emit('weather-change');
}

/** Make sure we have data for `day`, fetching it from the archive if it's older than the forecast covers. */
export async function ensureDayWeather(day) {
  const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12);
  if (store.status === 'loading' || cloudAt(noon) !== undefined) return;
  if (new Date(day.getFullYear(), day.getMonth(), day.getDate()) > new Date()) return; // future: nothing to fetch
  const key = ymd(day);
  if (store.asked.has(key)) return;
  store.asked.add(key);
  store.pending.add(key);
  emit('weather-change');

  // ask for a day either side so every local hour is covered, whatever the time zone
  const from = new Date(day), to = new Date(day);
  from.setDate(from.getDate() - 1);
  to.setDate(to.getDate() + 1);
  try {
    const r = await fetch(`${SOURCES.weatherArchive}?${QUERY}&start_date=${ymd(from)}&end_date=${ymd(to)}`);
    if (r.ok) addHours((await r.json()).hourly);
  } catch (e) { /* leave the day unknown; the UI says so */ }
  store.pending.delete(key);
  emit('weather-change');
}

/** Load the forecast now and refresh it every few hours. */
export function startWeather() {
  loadForecast();
  setInterval(loadForecast, REFRESH_MS);
}
