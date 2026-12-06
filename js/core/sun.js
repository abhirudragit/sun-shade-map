// Sun position and shadow direction, via the SunCalc library (global `SunCalc`).
//
// The CBD is small enough (~3 km across) that one sun position, taken at its centre,
// is used for the whole area.

import { CBD, MAX_SHADOW_RATIO } from '../config.js';
import { RAD, metresPerMercUnit } from '../lib/geo.js';

const sunCalc = () => globalThis.SunCalc;

/**
 * Sun position at a moment.
 * @returns {{alt: number, az: number, bearing: number}}
 *   alt     – altitude above the horizon, radians (negative = below)
 *   az      – SunCalc azimuth, radians, measured from SOUTH towards west
 *   bearing – compass bearing of the sun, degrees clockwise from north
 */
export function sunAt(date, lat = CBD.lat, lng = CBD.lng) {
  const p = sunCalc().getPosition(date, lat, lng);
  return { alt: p.altitude, az: p.azimuth, bearing: ((p.azimuth / RAD) + 180 + 360) % 360 };
}

/**
 * Where a shadow falls, per metre of building height, in mercator units.
 * The shadow points away from the sun; its compass bearing equals SunCalc's azimuth.
 * Length is height / tan(altitude), capped at MAX_SHADOW_RATIO × height.
 */
export function shadowVector(sun, lat = CBD.lat) {
  const k = Math.min(1 / Math.tan(sun.alt), MAX_SHADOW_RATIO) / metresPerMercUnit(lat);
  return { ux: Math.sin(sun.az) * k, uy: -Math.cos(sun.az) * k };
}

/** Sunrise, sunset, golden hour etc. for the day containing `date`. */
export function sunTimes(date) {
  return sunCalc().getTimes(date, CBD.lat, CBD.lng);
}
