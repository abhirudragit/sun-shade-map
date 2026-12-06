// Entry point: creates the map and wires the modules together through state.js events.
//
//   time / date / weather / building changes ──► requestRender() ──► 'render' (once per frame)
//                                                                     └► every view below redraws

import { state, on, emit, requestRender } from './state.js';
import { debounce } from './lib/format.js';
import { collectBuildings } from './core/buildings.js';
import { startWeather, ensureDayWeather } from './core/weather.js';
import { createMap, prepareStyle, addBuildingLayer, saveView } from './map/create-map.js';
import { createShadeLayer } from './map/shade-layer.js';
import { initBasemap } from './map/basemap.js';
import { updateLabels } from './ui/labels.js';
import { updateWeatherLine } from './ui/weather-line.js';
import { drawDial, rotateDial } from './ui/sun-dial.js';
import { initSpotCard, setSpot, recomputeSpot, renderSpotCard } from './ui/spot-card.js';
import { initTimeControls } from './ui/time-controls.js';
import { initSearch } from './ui/search.js';
import { initPanel, updateMini } from './ui/panel.js';

const map = createMap('map');
const shade = createShadeLayer(map);

/* ---------- what happens on each event ---------- */
on('render', () => {
  updateLabels();
  updateWeatherLine();
  drawDial(map.getBearing());
  shade.draw();
  renderSpotCard();
  updateMini();
});
on('day-change', () => { recomputeSpot(); ensureDayWeather(state.day); requestRender(); });
on('weather-change', () => { ensureDayWeather(state.day); requestRender(); });
on('buildings-change', () => { recomputeSpot(); requestRender(); });

/* ---------- UI ---------- */
initSpotCard(map);
initTimeControls();
initPanel();
initSearch(place => {
  map.flyTo({ center: [place.lng, place.lat], zoom: 17.6, pitch: 50, speed: 1.4 });
  setSpot(place);
});
addEventListener('resize', debounce(renderSpotCard, 200));

/* ---------- map ---------- */
map.on('load', () => {
  const beforeLabels = prepareStyle(map);
  shade.add(beforeLabels);
  addBuildingLayer(map, beforeLabels);
  initBasemap(map);                  // Map / Satellite switch; imagery goes beneath the shadows
  requestRender();

  // Collect buildings only when the map is still, never during a pan or zoom.
  map.on('idle', () => { if (collectBuildings(map)) emit('buildings-change'); });
  map.on('moveend', () => saveView(map));
  map.on('rotate', () => rotateDial(map.getBearing()));
  map.on('click', e => setSpot(e.lngLat));
});

/* ---------- start ---------- */
startWeather();
requestRender();
