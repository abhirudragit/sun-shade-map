// Shared app state and a tiny event bus.
//
// Events:
//   'render'           once per animation frame after requestRender(); UI modules redraw
//   'day-change'       the selected date changed
//   'weather-change'   new cloud-cover data arrived
//   'buildings-change' new buildings were collected from the map tiles

const now = new Date();

export const state = {
  /** Selected day, at local midnight. */
  day: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
  /** Selected time of day, in minutes since midnight (may be fractional). */
  min: now.getHours() * 60 + now.getMinutes(),
  /** Following the real clock (the "Now" button is on). */
  live: true,
  /** The day is animating. */
  playing: false
};

/** A Date for `min` minutes into `day` (defaults to the selected day). */
export function timeAt(min, day = state.day) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, min);
}

/** Change the selected day; emits 'day-change' only if it actually changed. */
export function setDay(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const changed = d.getTime() !== state.day.getTime();
  state.day = d;
  if (changed) emit('day-change');
}

/* ---------- event bus ---------- */
const listeners = new Map();

export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, []);
  listeners.get(event).push(fn);
}

export function emit(event, ...args) {
  for (const fn of listeners.get(event) || []) fn(...args);
}

/* Batch redraws into one animation frame, so dragging the slider never queues up work. */
let frameQueued = false;
export function requestRender() {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => { frameQueued = false; emit('render'); });
}
