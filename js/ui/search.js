// Search box: instant suggestions from config PLACES, plus a street search limited to the CBD.

import { $ } from './dom.js';
import { PLACES, CAMERA_BOUNDS, SOURCES } from '../config.js';
import { escapeHtml } from '../lib/format.js';

let found = [];

function show(list, note = '') {
  found = list;
  $('results').innerHTML = (note ? `<li class="note">${escapeHtml(note)}</li>` : '') +
    list.map((p, i) => `<li><button type="button" data-i="${i}">${escapeHtml(p.name)}</button></li>`).join('');
}

const matchPlaces = q => PLACES.filter(p => p.name.toLowerCase().includes(q.toLowerCase()));

/** Ask Nominatim (OpenStreetMap's geocoder), restricted to the CBD. */
async function geocode(q) {
  const [[w, s], [e, n]] = CAMERA_BOUNDS;
  const url = `${SOURCES.geocoder}?format=jsonv2&limit=6&bounded=1&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(q)}`;
  const r = await fetch(url);
  return (await r.json()).map(p => ({ name: p.display_name.split(',').slice(0, 2).join(','), lng: +p.lon, lat: +p.lat }));
}

/** @param {(place: {name, lng, lat}) => void} onPick */
export function initSearch(onPick) {
  const input = $('q'), results = $('results');

  const pick = place => { results.innerHTML = ''; input.value = place.name; onPick(place); };

  results.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (b) pick(found[+b.dataset.i]);
  });
  input.addEventListener('focus', () => { if (!input.value.trim()) show(PLACES, 'Popular spots'); });
  input.addEventListener('input', () => {
    const q = input.value.trim();
    q ? show(matchPlaces(q)) : show(PLACES, 'Popular spots');
  });

  $('search').addEventListener('submit', async e => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    const local = matchPlaces(q);
    if (local.length === 1) return pick(local[0]);
    show(local, 'Searching the CBD…');
    try {
      const all = [...local, ...await geocode(q)];
      show(all, all.length ? '' : 'Nothing found in the CBD');
    } catch (err) {
      show(local, local.length ? '' : 'Search is unavailable right now');
    }
  });

  document.addEventListener('click', e => { if (!e.target.closest('.search')) results.innerHTML = ''; });
}
