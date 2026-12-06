// Map / Satellite switch.
//
// Satellite mode adds Esri World Imagery under the shadow layer and makes the 3D buildings
// semi-transparent so the photo shows through. It needs a free ArcGIS key: from
// config.SATELLITE.apiKey (site-wide) or pasted into the app (saved in this browser only).

import { SATELLITE, STORAGE_KEYS } from '../config.js';
import { requestRender } from '../state.js';
import { $ } from '../ui/dom.js';
import { setBuildingLook } from './create-map.js';

let map = null, button = null;
let satellite = false;
let failed = false;

const store = {
  get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} }
};

const currentKey = () => SATELLITE.apiKey || store.get(STORAGE_KEYS.satelliteKey);
export const isSatellite = () => satellite;

/** (Re)create the imagery source for a key, beneath the shadow layer. */
function addImagery(key) {
  if (map.getLayer('satellite')) map.removeLayer('satellite');
  if (map.getSource('satellite')) map.removeSource('satellite');
  map.addSource('satellite', {
    type: 'raster', tileSize: 256, maxzoom: SATELLITE.maxzoom, attribution: SATELLITE.attribution,
    tiles: [SATELLITE.tiles.replace('{key}', encodeURIComponent(key))]
  });
  map.addLayer({ id: 'satellite', type: 'raster', source: 'satellite',
    layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 150 } }, 'shade');
  failed = false;
}

function apply(on) {
  satellite = on;
  if (map.getLayer('satellite')) map.setLayoutProperty('satellite', 'visibility', on ? 'visible' : 'none');
  setBuildingLook(map, on ? 'satellite' : 'map');
  button.textContent = on ? 'Map' : 'Satellite';
  button.setAttribute('aria-label', on ? 'Switch to map view' : 'Switch to satellite view');
  button.setAttribute('aria-pressed', String(on));
  store.set(STORAGE_KEYS.basemap, on ? 'satellite' : 'map');
  requestRender();                       // shadow strength differs per mode
}

/* ---------- key dialog ---------- */
function askForKey(message = '') {
  const dlg = $('satKey');
  $('satKeyInput').value = store.get(STORAGE_KEYS.satelliteKey);
  $('satKeyMsg').textContent = message;
  $('satKeyMsg').hidden = !message;
  dlg.showModal();
}

function initDialog() {
  $('satKeySignup').href = SATELLITE.signUpUrl;
  $('satKeyGuide').href = SATELLITE.keyGuideUrl;
  $('satKeyCancel').onclick = () => $('satKey').close();
  $('satKeyForm').addEventListener('submit', e => {
    e.preventDefault();
    const key = $('satKeyInput').value.trim();
    if (!key) { $('satKeyMsg').textContent = 'Paste a key first.'; $('satKeyMsg').hidden = false; return; }
    store.set(STORAGE_KEYS.satelliteKey, key);
    $('satKey').close();
    addImagery(key);
    apply(true);
  });
  $('satKeyForget').onclick = () => {
    store.set(STORAGE_KEYS.satelliteKey, '');
    $('satKeyInput').value = '';
    $('satKey').close();
    if (!SATELLITE.apiKey) apply(false);
  };
}

/* ---------- the button on the map ---------- */
class BasemapControl {
  onAdd() {
    const box = document.createElement('div');
    box.className = 'maplibregl-ctrl maplibregl-ctrl-group basemap-ctrl';
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'basemap-btn';
    button.onclick = () => {
      if (satellite) return apply(false);
      const key = currentKey();
      if (!key) return askForKey();
      if (!map.getSource('satellite') || failed) addImagery(key);
      apply(true);
    };
    // long-press / right-click opens the key settings
    button.oncontextmenu = e => { e.preventDefault(); askForKey(); };
    box.appendChild(button);
    return box;
  }
  onRemove() {}
}

/** Call once the map style has loaded and the 'shade' layer exists. */
export function initBasemap(theMap) {
  map = theMap;
  initDialog();
  map.addControl(new BasemapControl(), 'top-right');

  // A bad or expired key shows up as failing imagery tiles.
  map.on('error', e => {
    if (e.sourceId !== 'satellite' || failed) return;
    failed = true;
    apply(false);
    askForKey("The satellite imagery didn't load. Check that the key is correct and has the Basemaps privilege, then try again.");
  });

  const key = currentKey();
  if (key) addImagery(key);
  apply(Boolean(key) && store.get(STORAGE_KEYS.basemap) === 'satellite');
}
