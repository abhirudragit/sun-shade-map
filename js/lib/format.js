// Formatting and small utilities. Pure functions, no DOM.

/** "3:40 pm" in the viewer's locale. */
export const formatTime = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** 275 → "4h 35m" */
export const formatDuration = m => `${Math.floor(m / 60)}h ${String(Math.round(m % 60)).padStart(2, '0')}m`;

/** Minutes since local midnight, including seconds as a fraction. */
export const minutesOf = d => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;

/** Local date as "YYYY-MM-DD" (never via toISOString, which is UTC). */
export const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Bearing in degrees → "N", "NE", ... */
export const compass = deg => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((deg % 360) + 360) % 360 / 45) % 8];

/** Escape text before putting it into an HTML string. */
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const debounce = (fn, ms) => {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
};
