// Startup: reads storage, wires events, calls the rest.
import { initNav } from './nav.js';
import { initSearch } from './search.js';
import {
  canGeolocate, getPosition, placeFromCoords, loadLastLocation, saveLastLocation,
} from './location.js';
import * as ui from './ui.js';

const state = {
  place: null,
};

function render() {
  ui.render(state);
}

function setPlace(place) {
  state.place = place;
  saveLastLocation(place);
  ui.locateMessage('');
  render();
}

function initLocate(search) {
  const button = document.getElementById('locate');
  const retry = document.getElementById('locate-retry');

  if (!canGeolocate()) {
    button.hidden = true;
    ui.locateMessage("Location isn't available here — search instead.");
    return;
  }

  async function locate() {
    button.disabled = true;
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
      button.disabled = false;
    }
  }

  button.addEventListener('click', locate);
  retry.addEventListener('click', locate);
}

initNav();
const search = initSearch({ onSelect: setPlace });
initLocate(search);

state.place = loadLastLocation();
render();
