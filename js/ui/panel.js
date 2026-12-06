// Folding the panel so the map gets the screen, and the one-line summary shown when folded.

import { $ } from './dom.js';
import { state, timeAt } from '../state.js';
import { STORAGE_KEYS } from '../config.js';
import { sunAt } from '../core/sun.js';
import { cloudAt, cloudWord } from '../core/weather.js';
import { formatTime, escapeHtml } from '../lib/format.js';
import { spotSummary, renderSpotCard } from './spot-card.js';

export function updateMini() {
  const t = timeAt(state.min), c = cloudAt(t), sun = sunAt(t);
  const sky = sun.alt <= 0 ? 'Sun down' : c === undefined ? 'Clear sky' : `${cloudWord(c)} ${Math.round(c)}%`;
  const spot = spotSummary();
  $('mini').innerHTML = `<b>${formatTime(t)}</b> <span>· ${sky}${spot ? ' · ' + escapeHtml(spot) : ''}</span>`;
}

function setFolded(folded) {
  $('panel').classList.toggle('collapsed', folded);
  $('fold').setAttribute('aria-expanded', String(!folded));
  $('fold').setAttribute('aria-label', folded ? 'Show details' : 'Hide details');
  try { localStorage.setItem(STORAGE_KEYS.folded, folded ? '1' : '0'); } catch (e) {}
  updateMini();
  if (!folded) renderSpotCard();      // the timeline needs its real width once visible
}

/** Starts folded on phones, open on larger screens, unless the viewer chose before. */
export function initPanel() {
  $('fold').onclick = () => setFolded(!$('panel').classList.contains('collapsed'));
  let pref = null;
  try { pref = localStorage.getItem(STORAGE_KEYS.folded); } catch (e) {}
  setFolded(pref === null ? matchMedia('(max-width: 640px)').matches : pref === '1');
}
