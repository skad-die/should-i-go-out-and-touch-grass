// Place search: debounced combobox with a keyboard-selectable results list.
import { searchPlaces } from './api.js';
import { esc, placeDetail } from './ui.js';

const DEBOUNCE_MS = 300;
const MIN_CHARS = 2;

export function initSearch({ onSelect }) {
  const form = document.getElementById('search-form');
  const input = document.getElementById('search-input');
  const list = document.getElementById('search-results');
  const status = document.getElementById('search-status');

  let results = [];
  let active = -1;
  let timer = 0;
  let controller = null;
  let lastQuery = '';

  function render() {
    list.innerHTML = results
      .map((p, i) => `
        <li role="option" id="search-option-${i}" data-index="${i}" aria-selected="${i === active}">
          <span class="result-name">${esc(p.name)}</span>
          <span class="result-detail">${esc(placeDetail(p))}</span>
        </li>`)
      .join('');
    const open = results.length > 0;
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', `search-option-${active}`);
      list.children[active]?.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function hideList() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function reset() {
    clearTimeout(timer);
    controller?.abort();
    results = [];
    active = -1;
    render();
  }

  async function run(query) {
    clearTimeout(timer);
    controller?.abort();
    controller = new AbortController();
    lastQuery = query;
    status.textContent = 'Searching…';
    try {
      results = await searchPlaces(query, controller.signal);
      active = -1;
      status.textContent = results.length
        ? `${results.length} ${results.length === 1 ? 'place' : 'places'} found.`
        : `No places match '${query}'.`;
    } catch (err) {
      if (err.name === 'AbortError') return;
      results = [];
      status.textContent = "Couldn't search right now. Check your connection and try again.";
    }
    render();
  }

  function choose(index) {
    const place = results[index];
    if (!place) return;
    reset();
    input.value = '';
    lastQuery = '';
    status.textContent = '';
    onSelect(place);
  }

  input.addEventListener('input', () => {
    const query = input.value.trim();
    if (query.length < MIN_CHARS) {
      reset();
      lastQuery = '';
      status.textContent = '';
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => run(query), DEBOUNCE_MS);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!results.length) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const n = results.length;
      active = active < 0 ? (step > 0 ? 0 : n - 1) : (active + step + n) % n;
      render();
    } else if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      hideList();
    }
  });

  input.addEventListener('focus', () => {
    if (results.length) render();
  });

  input.addEventListener('blur', hideList);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (results.length && query === lastQuery) {
      choose(active >= 0 ? active : 0);
    } else if (query.length >= MIN_CHARS) {
      run(query);
    }
  });

  // Keep focus in the input so blur doesn't close the list before the click lands.
  list.addEventListener('mousedown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    const option = event.target.closest('[role="option"]');
    if (option) choose(Number(option.dataset.index));
  });

  return {
    focus: () => input.focus(),
  };
}
