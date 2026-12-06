// Geometry helpers. Pure functions, no DOM — safe to use in tests.
//
// Positions are kept in Web Mercator "world units": x and y both run 0..1 across the
// world, with y increasing southwards. Shadow maths is done in these units because the
// map, the tiles and the shadow canvas all share that projection.

export const RAD = Math.PI / 180;
export const EARTH_CIRCUMFERENCE = 40075016.686; // metres

export const mercX = lng => (lng + 180) / 360;
export const mercY = lat => (1 - Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) / Math.PI) / 2;

/** Metres in one mercator unit at a given latitude. */
export const metresPerMercUnit = lat => EARTH_CIRCUMFERENCE * Math.cos(lat * RAD);

/** Even-odd test: is (x, y) inside the polygon? `pts` is a flat [x0, y0, x1, y1, ...] ring. */
export function pointInPolygon(pts, x, y) {
  let inside = false;
  for (let i = 0, n = pts.length / 2, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Does the segment (ax, ay)–(bx, by) touch the polygon (an end inside, or crossing an edge)? */
export function segmentHitsPolygon(pts, ax, ay, bx, by) {
  if (pointInPolygon(pts, ax, ay) || pointInPolygon(pts, bx, by)) return true;
  const cross = (ox, oy, px, py, qx, qy) => (px - ox) * (qy - oy) - (py - oy) * (qx - ox);
  for (let i = 0, n = pts.length / 2, j = n - 1; i < n; j = i++) {
    const cx = pts[j * 2], cy = pts[j * 2 + 1], dx = pts[i * 2], dy = pts[i * 2 + 1];
    if (cross(cx, cy, dx, dy, ax, ay) * cross(cx, cy, dx, dy, bx, by) < 0 &&
        cross(ax, ay, bx, by, cx, cy) * cross(ax, ay, bx, by, dx, dy) < 0) return true;
  }
  return false;
}
