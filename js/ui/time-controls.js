// Time slider, date picker, Now button, play/pause, keyboard shortcuts and the live clock.

import { $ } from './dom.js';
import { state, setDay, requestRender } from '../state.js';
import { sunTimes } from '../core/sun.js';
import { minutesOf } from '../lib/format.js';

const ICON_PLAY = '<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z" fill="currentColor"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor"/></svg>';
const PLAY_STEP_MIN = 3;        // minutes advanced per step
const PLAY_STEP_MS = 40;        // ~25 steps a second: a full day in about 25 s
const LIVE_TICK_MS = 30000;

let raf = 0, last = 0, from = 0, to = 1439;

function setTime(min) {
  state.min = Math.min(1439, Math.max(0, min));
  state.live = false;
  requestRender();
}

function stopPlay() {
  cancelAnimationFrame(raf);
  state.playing = false;
  $('play').innerHTML = ICON_PLAY;
  $('play').setAttribute('aria-label', 'Play the day');
}

function step(ts) {
  if (!state.playing) return;
  if (ts - last > PLAY_STEP_MS) {
    last = ts;
    state.min += PLAY_STEP_MIN;
    if (state.min > to) state.min = from;
    requestRender();
  }
  raf = requestAnimationFrame(step);
}

function startPlay() {
  // play from just before sunrise to just after sunset
  const t = sunTimes(new Date(state.day.getFullYear(), state.day.getMonth(), state.day.getDate(), 12));
  from = minutesOf(t.sunrise) - 20;
  to = minutesOf(t.sunset) + 20;
  if (state.min < from || state.min >= to) state.min = from;
  state.playing = true;
  state.live = false;
  $('play').innerHTML = ICON_PAUSE;
  $('play').setAttribute('aria-label', 'Pause');
  raf = requestAnimationFrame(step);
}

function goLive() {
  const now = new Date();
  setDay(now);
  state.min = minutesOf(now);
  state.live = true;
  requestRender();
}

export function initTimeControls() {
  $('play').innerHTML = ICON_PLAY;
  $('play').onclick = () => (state.playing ? stopPlay() : startPlay());

  $('t').addEventListener('input', e => { stopPlay(); setTime(+e.target.value); });

  $('date').addEventListener('change', e => {
    const [y, m, d] = e.target.value.split('-').map(Number);
    if (!y) return;
    state.live = false;
    setDay(new Date(y, m - 1, d));
    requestRender();
  });

  $('nowBtn').onclick = () => { stopPlay(); goLive(); };

  // [ and ] step 15 minutes
  document.addEventListener('keydown', e => {
    if (e.target.matches('input[type=search],input[type=date]')) return;
    if (e.key === '[' || e.key === ']') setTime(state.min + (e.key === ']' ? 15 : -15));
  });

  // follow the real clock while "Now" is on
  setInterval(() => { if (state.live) goLive(); }, LIVE_TICK_MS);
}
