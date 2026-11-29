import { initNav } from './nav.js';
import { initAbout } from './about.js';
import { initSearch } from './search.js';
import { fetchForecast } from './api.js';
import {
  canGeolocate, getPosition, placeFromCoords, loadLastLocation, saveLastLocation,
} from './location.js';
import { loadUnits, saveUnits } from './units.js';
import * as ui from './ui.js';

const state = {
  place: null,
  forecast: null,
  units: loadUnits(),
  loading: false,
  stale: false, // last request failed
};

let requestId = 0;

function render() {
  ui.render(state);
}

async function loadWeather() {
  const id = ++requestId;
  const { lat, lon } = state.place;
  state.loading = true;
  render();
  try {
    const forecast = await fetchForecast(lat, lon);
    if (id !== requestId) return; // superseded
    state.forecast = forecast;
    state.stale = false;
  } catch (err) {
    if (id !== requestId) return;
    console.error(err);
    state.stale = true;
  }
  state.loading = false;
  render();
}

function setPlace(place) {
  state.place = place;
  state.forecast = null;
  state.stale = false;
  saveLastLocation(place);
  ui.locateMessage('');
  loadWeather();
}

function initLocate(search) {
  const button = document.getElementById('locate');
  const retry = document.getElementById('locate-retry');

  if (!canGeolocate()) {
    button.hidden = true;
    ui.locateMessage("Location isn't available here — search instead.");
    return;
  }

  let busy = false;

  // aria-disabled, not disabled, so keyboard focus stays on the button.
  async function locate() {
    if (busy) return;
    busy = true;
    button.setAttribute('aria-disabled', 'true');
    ui.locateMessage('Finding your location…');
    try {
      const { lat, lon } = await getPosition();
      setPlace(placeFromCoords(lat, lon));
    } catch (err) {
      if (err && err.code === 1) {
        ui.locateMessage('Location access is off. Search for a place instead.');
        search.focus();
      } else {
        ui.locateMessage("Couldn't get your location. Try again or search.", { retry: true });
        retry.focus();
      }
    } finally {
      busy = false;
      button.removeAttribute('aria-disabled');
    }
  }

  button.addEventListener('click', locate);
  retry.addEventListener('click', locate);
}

initNav();
initAbout();

// Hide icon ligature text until the icon font loads.
document.fonts?.load('1.5rem "Material Symbols Outlined"', 'rainy')
  .then((faces) => {
    if (faces.length) document.documentElement.classList.add('icons-ready');
  })
  .catch(() => {});
const search = initSearch({ onSelect: setPlace });
initLocate(search);

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="refresh"]') && state.place && !state.loading) loadWeather();
});

document.querySelectorAll('[data-units]').forEach((button) => {
  button.addEventListener('click', () => {
    state.units = button.dataset.units;
    saveUnits(state.units);
    render();
  });
});

const saved = loadLastLocation();
if (saved) {
  state.place = saved;
  loadWeather();
} else {
  render();
}
