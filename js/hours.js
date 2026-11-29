// Rest-of-today list: hours grouped by part of the day, one small table per group.
// Narrower than the wide layout, the groups become tabs so phones don't scroll through all 24 hours.
import { formatTemp } from './units.js';
import { rateRunning, rateHiking, LEVEL_WORD } from './ratings.js';

const $ = (id) => document.getElementById(id);

// Matches the wide breakpoint in styles.css, where every group fits on screen.
const wide = window.matchMedia('(min-width: 1440px)');

// Groups by the place's local hour (0–23), in day order.
const PARTS = [
  { name: 'Night', from: 0 },
  { name: 'Morning', from: 6 },
  { name: 'Afternoon', from: 12 },
  { name: 'Evening', from: 18 },
];

let lastState = null;
let selected = null; // part name of the open tab; kept across refresh and unit changes
let wired = false;

const localHour = (hour) => Number(hour.time.slice(11, 13));
const partOf = (hour) => PARTS.findLast((part) => localHour(hour) >= part.from);
const slug = (part) => part.name.toLowerCase();

function rating(result) {
  return `<td><span class="tag level-${result.level}">${LEVEL_WORD[result.level]}</span></td>`;
}

function row(hour, index, hours, now, units) {
  const base = index === 0 ? now : hour; // the first row is "now": use live conditions
  const isNow = index === 0;
  const time = isNow ? 'Now' : hour.time.slice(11, 16);
  return `
    <tr${isNow ? ' class="is-now" aria-current="time"' : ''}>
      <th scope="row">${time}</th>
      <td class="hours-feels">${formatTemp(base.apparent_temperature, units)}</td>
      ${rating(rateRunning(base))}
      ${rating(rateHiking(base, hours.slice(index + 1)))}
    </tr>`;
}

// In tab mode the tab already names the group, so the caption is for screen readers only.
function table(group, tabbed) {
  return `
    <table class="hours-table">
      <caption${tabbed ? ' class="sr-only"' : ''}>${group.part.name}</caption>
      <thead>
        <tr><th scope="col">Time</th><th scope="col">Feels like</th><th scope="col">Run</th><th scope="col">Hike</th></tr>
      </thead>
      <tbody>${group.rows.join('')}</tbody>
    </table>`;
}

function tabs(groups) {
  const open = groups.some((g) => g.part.name === selected) ? selected : groups[0].part.name;
  const tabButtons = groups.map((g) => {
    const on = g.part.name === open;
    return `<button type="button" class="btn" role="tab" id="hours-tab-${slug(g.part)}"
      aria-controls="hours-panel-${slug(g.part)}" aria-selected="${on}" tabindex="${on ? 0 : -1}"
      data-part="${g.part.name}">${g.part.name}</button>`;
  });
  const panels = groups.map((g) => `
    <div class="hours-panel" role="tabpanel" id="hours-panel-${slug(g.part)}"
      aria-labelledby="hours-tab-${slug(g.part)}" tabindex="0"${g.part.name === open ? '' : ' hidden'}>
      ${table(g, true)}
    </div>`);
  return `<div class="hours-tabbed">
    <div class="hours-tabs" role="tablist" aria-label="Part of the day">${tabButtons.join('')}</div>
    ${panels.join('')}
  </div>`;
}

function select(tab, focus) {
  for (const t of $('today-body').querySelectorAll('[role="tab"]')) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  selected = tab.dataset.part;
  if (focus) tab.focus();
}

function wire() {
  const body = $('today-body');
  body.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) select(tab, false);
  });
  body.addEventListener('keydown', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    const all = [...body.querySelectorAll('[role="tab"]')];
    const i = all.indexOf(tab);
    const n = all.length;
    const target = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(all[target], true);
  });
  wide.addEventListener('change', () => lastState && renderHours(lastState));
  wired = true;
}

export function renderHours(state) {
  const { forecast, units, loading } = state;
  if (!wired) wire();
  lastState = state;
  const body = $('today-body');
  $('today').setAttribute('aria-busy', String(loading));
  if (!forecast) {
    body.innerHTML = loading ? '<p class="loading">Loading the hours…</p>' : '';
    return;
  }
  const { hours, now } = forecast;
  const groups = [];
  hours.forEach((hour, i) => {
    const part = partOf(hour);
    if (groups.at(-1)?.part !== part) groups.push({ part, rows: [] });
    groups.at(-1).rows.push(row(hour, i, hours, now, units));
  });
  body.innerHTML = wide.matches || groups.length < 2
    ? `<div class="hours">${groups.map((g) => table(g, false)).join('')}</div>`
    : tabs(groups);
}
