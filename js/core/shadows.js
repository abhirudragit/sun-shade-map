// Paints building shadows onto a 2D canvas.
//
// A building is a prism, so its shadow is the union of:
//   - its roof outline pushed along the shadow direction, and
//   - one quad per wall, swept from the wall's base to its top.
// Every shape is added to ONE path, all wound the same way, so a single 'nonzero' fill
// merges overlaps into one solid shape (no darker patches where shadows overlap).

const buf = new Float64Array(4096);

function addShape(ctx, n) {
  let area = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) area += buf[j * 2] * buf[i * 2 + 1] - buf[i * 2] * buf[j * 2 + 1];
  if (Math.abs(area) < 0.01) return;               // degenerate (e.g. a wall facing the sun)
  const forward = area > 0;
  for (let k = 0; k < n; k++) {
    const i = forward ? k : n - 1 - k;
    if (k) ctx.lineTo(buf[i * 2], buf[i * 2 + 1]); else ctx.moveTo(buf[i * 2], buf[i * 2 + 1]);
  }
  ctx.closePath();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./buildings.js').Building[]} list
 * @param {{ux: number, uy: number}} shadow   offset per metre of height (mercator units)
 * @param {{x0: number, y0: number, px: number, py: number}} frame  canvas origin and pixels per mercator unit
 */
export function paintShadows(ctx, list, shadow, frame) {
  const { x0, y0, px, py } = frame;
  const Ux = shadow.ux * px, Uy = shadow.uy * py;
  ctx.beginPath();
  for (const b of list) {
    const p = b.pts, n = p.length / 2;
    if (n * 2 > buf.length) continue;
    const bx = b.mh * Ux, by = b.mh * Uy, tx = b.h * Ux, ty = b.h * Uy;
    for (let i = 0; i < n; i++) {
      buf[i * 2] = (p[i * 2] - x0) * px + tx;
      buf[i * 2 + 1] = (p[i * 2 + 1] - y0) * py + ty;
    }
    addShape(ctx, n);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ax = (p[i * 2] - x0) * px, ay = (p[i * 2 + 1] - y0) * py;
      const cx = (p[j * 2] - x0) * px, cy = (p[j * 2 + 1] - y0) * py;
      buf[0] = ax + bx; buf[1] = ay + by; buf[2] = cx + bx; buf[3] = cy + by;
      buf[4] = cx + tx; buf[5] = cy + ty; buf[6] = ax + tx; buf[7] = ay + ty;
      addShape(ctx, 4);
    }
  }
  ctx.fill('nonzero');
}
