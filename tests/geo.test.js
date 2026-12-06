import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mercX, mercY, metresPerMercUnit, pointInPolygon, segmentHitsPolygon } from '../js/lib/geo.js';

const square = Float64Array.from([0, 0, 10, 0, 10, 10, 0, 10]);

test('mercator: lng 0 / lat 0 is the centre of the world', () => {
  assert.equal(mercX(0), 0.5);
  assert.ok(Math.abs(mercY(0) - 0.5) < 1e-12);
});

test('mercator: y grows southwards', () => {
  assert.ok(mercY(-37.8) > mercY(-37.7));
});

test('metres per mercator unit shrinks away from the equator', () => {
  assert.ok(Math.abs(metresPerMercUnit(0) - 40075016.686) < 1e-6);
  assert.ok(metresPerMercUnit(-37.8) < metresPerMercUnit(0));
});

test('pointInPolygon', () => {
  assert.equal(pointInPolygon(square, 5, 5), true);
  assert.equal(pointInPolygon(square, 15, 5), false);
  assert.equal(pointInPolygon(square, -1, -1), false);
});

test('segmentHitsPolygon: crossing, touching from inside, and missing', () => {
  assert.equal(segmentHitsPolygon(square, -5, 5, 15, 5), true);    // passes straight through
  assert.equal(segmentHitsPolygon(square, 5, 5, 20, 20), true);    // starts inside
  assert.equal(segmentHitsPolygon(square, -5, -5, -5, 20), false); // runs beside it
});
