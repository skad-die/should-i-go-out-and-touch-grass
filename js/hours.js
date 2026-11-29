// Rest-of-today list: hours grouped by part of the day, one tab per group, at every width.
import { formatTemp } from './units.js';
import { rateRunning, rateHiking, LEVEL_WORD } from './ratings.js';
import { enter, stagger } from './motion.js';

const $ = (id) => document.getElementById(id);

// Groups by the place's local hour (0–23), in day order.
const PARTS = [
  { name: 'Night', from: 0 },
  { name: 'Morning', from: 6 },
  { name: 'Afternoon', from: 12 },
  { name: 'Evening', from: 18 },
];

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

// The tab already names the group on screen, so the caption is for screen readers only.
function table(group) {
  return `
    <table class="hours-table">
      <caption class="sr-only">${group.part.name}</caption>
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
      ${table(g)}
    </div>`);
  return `<div class="hours">
    <div class="hours-tabs" role="tablist" aria-label="Part of the day">${tabButtons.join('')}</div>
    ${panels.join('')}
  </div>`;
}

function showPanel(panel, direction = 0) {
  enter(panel, { x: 8 * direction, duration: 200 });
  stagger(panel.querySelectorAll('tbody tr'));
}

function select(tab, focus) {
  const all = [...$('today-body').querySelectorAll('[role="tab"]')];
  const from = all.findIndex((t) => t.getAttribute('aria-selected') === 'true');
  const to = all.indexOf(tab);
  for (const t of all) {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  selected = tab.dataset.part;
  if (focus) tab.focus();
  // Later part of the day slides in from the right, earlier from the left.
  if (to !== from) showPanel($(tab.getAttribute('aria-controls')), Math.sign(to - from));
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
  wired = true;
}

// `arrived`: new weather just loaded, so fade the visible rows in. Not on re-renders (e.g. units).
export function renderHours(state, { arrived = false } = {}) {
  const { forecast, units, loading } = state;
  if (!wired) wire();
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
  body.innerHTML = tabs(groups);
  if (arrived) stagger(body.querySelectorAll('[role="tabpanel"]:not([hidden]) tbody tr'));
}
