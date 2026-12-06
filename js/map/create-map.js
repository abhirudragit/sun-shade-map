// Creates the MapLibre map, locked to the CBD, and adds the 3D building layer.

import { CBD, CAMERA_BOUNDS, DEFAULT_VIEW, DEFAULT_BUILDING_HEIGHT, SOURCES, STORAGE_KEYS } from '../config.js';

const LOAD_TIMEOUT_MS = 15000;

function savedView() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.view)); } catch (e) { return null; }
}

export function saveView(map) {
  const c = map.getCenter();
  try {
    localStorage.setItem(STORAGE_KEYS.view, JSON.stringify({ c: [c.lng, c.lat], z: map.getZoom(), p: map.getPitch(), b: map.getBearing() }));
  } catch (e) { /* private mode etc. */ }
}

export function createMap(container) {
  if (typeof maplibregl === 'undefined' || typeof SunCalc === 'undefined') {
    showErr("The map couldn't start", 'The map libraries did not load.');
    throw new Error('libraries missing');
  }
  const saved = savedView();
  const map = new maplibregl.Map({
    container,
    style: SOURCES.mapStyle,
    center: saved?.c || [CBD.lng, CBD.lat],
    zoom: saved?.z ?? DEFAULT_VIEW.zoom,
    pitch: saved?.p ?? DEFAULT_VIEW.pitch,
    bearing: saved?.b ?? DEFAULT_VIEW.bearing,
    minZoom: 14.8, maxZoom: 19.5, maxPitch: 60, maxBounds: CAMERA_BOUNDS,
    attributionControl: { compact: true },
    fadeDuration: 0,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2)   // 3x phone screens cost a lot for little visible gain
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), 'top-right');

  // Say so clearly if the map data never arrives.
  let loaded = false;
  const timer = setTimeout(() => {
    if (!loaded) showErr("The map data didn't load", `No response from ${new URL(SOURCES.mapStyle).host} after 15 seconds.`);
  }, LOAD_TIMEOUT_MS);
  map.once('load', () => { loaded = true; clearTimeout(timer); });
  map.on('error', e => {
    const msg = String(e?.error?.message || e?.error || '');
    if (!loaded && /fetch|load|NetworkError|CORS|Failed/i.test(msg)) showErr("The map data didn't load", msg);
    console.warn(msg);
  });
  return map;
}

/** Hide the style's flat buildings; returns the id of the first label layer, so our layers can go beneath labels. */
export function prepareStyle(map) {
  const layers = map.getStyle().layers;
  for (const l of layers) {
    if (l['source-layer'] === SOURCES.buildingLayer) map.setLayoutProperty(l.id, 'visibility', 'none');
  }
  return layers.find(l => l.type === 'symbol')?.id;
}

const HEIGHT = ['coalesce', ['get', 'render_height'], DEFAULT_BUILDING_HEIGHT];

/** 3D building colours for each basemap. On satellite they're paler and see-through,
 *  so the photo's streets and rooftops still show. */
const BUILDING_LOOKS = {
  map: {
    'fill-extrusion-color': ['interpolate', ['linear'], HEIGHT, 0, '#f4efe6', 60, '#ece4d6', 200, '#e2d6c2'],
    'fill-extrusion-opacity': 0.92
  },
  satellite: {
    'fill-extrusion-color': ['interpolate', ['linear'], HEIGHT, 0, '#e9e4dc', 100, '#dcd6cc', 250, '#cfd3d8'],
    'fill-extrusion-opacity': 0.72
  }
};

export function addBuildingLayer(map, beforeId) {
  map.addLayer({
    id: 'buildings-3d', type: 'fill-extrusion',
    source: SOURCES.vectorSource, 'source-layer': SOURCES.buildingLayer, minzoom: 14,
    paint: {
      ...BUILDING_LOOKS.map,
      'fill-extrusion-height': HEIGHT,
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0]
    }
  }, beforeId);
}

/** Switch the 3D buildings between the 'map' and 'satellite' looks. */
export function setBuildingLook(map, look) {
  for (const [prop, value] of Object.entries(BUILDING_LOOKS[look])) map.setPaintProperty('buildings-3d', prop, value);
}
