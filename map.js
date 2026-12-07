import './vendor/maplibre/maplibre-gl.js';

const cities = {
  toronto: { label: 'Toronto', coordinates: [-79.3832, 43.6532] },
  montreal: { label: 'Montréal', coordinates: [-73.5673, 45.5019] },
};

export async function mountMap(container, card) {
  const maplibre = globalThis.maplibregl;
  if (!maplibre) return;
  const response = await fetch('./media/service-area.geojson');
  if (!response.ok) return;
  const geography = await response.json();
  const cityPoints = Object.entries(cities).map(([name, { coordinates }]) => ({
    type: 'Feature', properties: { name }, geometry: { type: 'Point', coordinates },
  }));
  let map;
  try {
    map = new maplibre.Map({
      container,
      interactive: false,
      attributionControl: false,
      renderWorldCopies: false,
      fadeDuration: 0,
      bounds: [[-81, 42.8], [-72.2, 46.4]],
      fitBoundsOptions: { padding: 24 },
      style: {
        version: 8,
        sources: {
          geography: { type: 'geojson', data: geography },
          cities: { type: 'geojson', data: { type: 'FeatureCollection', features: cityPoints } },
        },
        layers: [
          { id: 'land', type: 'background', paint: { 'background-color': '#ecebe3' } },
          { id: 'water', type: 'fill', source: 'geography', filter: ['==', '$type', 'Polygon'], paint: { 'fill-color': '#b8d5e7', 'fill-outline-color': '#93bfd7' } },
          { id: 'pins', type: 'circle', source: 'cities', paint: { 'circle-color': '#3340ff', 'circle-radius': 6, 'circle-stroke-width': 3, 'circle-stroke-color': '#ffffff' } },
        ],
      },
    });
  } catch { return; }

  const loaded = await new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(false), 6500);
    map.once('load', () => { clearTimeout(timeout); resolve(true); });
    map.once('error', () => { clearTimeout(timeout); resolve(false); });
  });
  if (!loaded) { map.remove(); return; }
  for (const { label, coordinates } of Object.values(cities)) {
    const tag = document.createElement('span');
    tag.className = 'map-city-tag';
    tag.textContent = label;
    new maplibre.Marker({ element: tag, offset: [10, 0], anchor: 'left' }).setLngLat(coordinates).addTo(map);
  }
  card.dataset.mapReady = 'true';
  return {
    select(name) {
      if (!Object.hasOwn(cities, name)) return;
      map.easeTo({ center: cities[name].coordinates, zoom: 6.4, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 600 });
    },
  };
}
