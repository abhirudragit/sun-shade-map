// App-wide settings. Change the area, data sources or tuning here.

/** Centre of the Melbourne CBD; also where sun position and weather are calculated. */
export const CBD = { lng: 144.9631, lat: -37.8136 };

/** How far the camera may go: the Hoddle Grid plus a margin. [[west, south], [east, north]] */
export const CAMERA_BOUNDS = [[144.938, -37.828], [144.988, -37.800]];

/** Area the shadow layer covers. A little larger than CAMERA_BOUNDS so shadows cast by
 *  buildings just outside the view still show. [[west, south], [east, north]] */
export const SHADE_BOUNDS = [[144.932, -37.832], [144.994, -37.796]];

/** Initial camera when nothing is saved from a previous visit. */
export const DEFAULT_VIEW = { zoom: 16.2, pitch: 45, bearing: -20 };

/** Shadow length is capped at this many times a building's height (sun below ~2.3°),
 *  otherwise sunrise/sunset shadows would stretch for kilometres. */
export const MAX_SHADOW_RATIO = 25;

/** Resolution of the day timeline for a tapped spot, in minutes. */
export const SAMPLE_MINUTES = 5;

/** Width in pixels of the shadow canvas; ~2 m per pixel across SHADE_BOUNDS. */
export const SHADE_CANVAS_WIDTH = 2560;

/** Buildings without a height tag in OpenStreetMap are treated as this tall (metres). */
export const DEFAULT_BUILDING_HEIGHT = 8;

export const SOURCES = {
  mapStyle: 'https://tiles.openfreemap.org/styles/positron',
  vectorSource: 'openmaptiles',    // source id inside that style
  buildingLayer: 'building',       // source-layer holding building footprints
  forecast: 'https://api.open-meteo.com/v1/forecast',
  weatherArchive: 'https://archive-api.open-meteo.com/v1/archive',
  geocoder: 'https://nominatim.openstreetmap.org/search'
};

export const STORAGE_KEYS = {
  view: 'sunshade:cbd',
  folded: 'sunshade:folded',
  basemap: 'sunshade:basemap',          // 'map' or 'satellite'
  satelliteKey: 'sunshade:satkey'       // an ArcGIS key pasted into the app (this browser only)
};

/** Satellite photos: Esri World Imagery via ArcGIS Location Platform (free tier: 2 million tiles/month).
 *  Put a key in `apiKey` to turn satellite on for everyone who visits the site, or leave it
 *  empty and paste a key into the app, which keeps it in that browser only.
 *  If you put a key here, restrict it to your site's address in the ArcGIS developer portal,
 *  because anything in this file is public. */
export const SATELLITE = {
  apiKey: '',
  tiles: 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token={key}',
  maxzoom: 19,
  attribution: 'Powered by <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> | Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  signUpUrl: 'https://location.arcgis.com/',
  keyGuideUrl: 'https://developers.arcgis.com/documentation/security-and-authentication/api-key-authentication/tutorials/create-an-api-key/location-platform/'
};

export const COLORS = {
  sun: '#ffe7a3',
  shade: '#2b4c7e',
  night: '#101a2e',
  shadowFill: '#1f3d6b',     // painted on the shadow canvas, shown at partial opacity
  nightFill: '#0b1630',
  cloud: '112,122,142'       // rgb used for the cloud bands
};

/** Quick-pick places shown in search. Approximate centre points. */
export const PLACES = [
  { name: 'Federation Square', lng: 144.9691, lat: -37.8180 },
  { name: 'Flinders Street Station', lng: 144.9671, lat: -37.8183 },
  { name: 'Degraves Street', lng: 144.9655, lat: -37.8170 },
  { name: 'Hosier Lane', lng: 144.9692, lat: -37.8164 },
  { name: 'Block Arcade', lng: 144.9647, lat: -37.8155 },
  { name: 'City Square', lng: 144.9670, lat: -37.8155 },
  { name: 'Bourke Street Mall', lng: 144.9645, lat: -37.8136 },
  { name: 'Melbourne Central', lng: 144.9628, lat: -37.8102 },
  { name: 'State Library Victoria', lng: 144.9652, lat: -37.8098 },
  { name: 'Queen Victoria Market', lng: 144.9568, lat: -37.8076 },
  { name: 'Flagstaff Gardens', lng: 144.9545, lat: -37.8105 },
  { name: 'Southern Cross Station', lng: 144.9525, lat: -37.8184 },
  { name: 'Parliament House', lng: 144.9738, lat: -37.8110 },
  { name: 'Treasury Gardens', lng: 144.9770, lat: -37.8143 },
  { name: 'Collins Street (Paris End)', lng: 144.9715, lat: -37.8140 },
  { name: 'Chinatown, Little Bourke St', lng: 144.9685, lat: -37.8115 }
];
