// Startup: reads storage, wires events, calls the rest.
import { initNav } from './nav.js';
import { initSearch } from './search.js';
import { loadLastLocation, saveLastLocation } from './location.js';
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
  render();
}

initNav();
initSearch({ onSelect: setPlace });

state.place = loadLastLocation();
render();
