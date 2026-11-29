// Rest-of-today list: hours grouped by part of the day, one small table per group.
import { formatTemp } from './units.js';
import { rateRunning, rateHiking, LEVEL_WORD } from './ratings.js';

const $ = (id) => document.getElementById(id);

// Groups by the place's local hour (0–23), in day order.
const PARTS = [
  { name: 'Night', from: 0 },
  { name: 'Morning', from: 6 },
  { name: 'Afternoon', from: 12 },
  { name: 'Evening', from: 18 },
];

const localHour = (hour) => Number(hour.time.slice(11, 13));

function partOf(hour) {
  const h = localHour(hour);
  return PARTS.findLast((part) => h >= part.from);
}

function rating(result) {
  const word = LEVEL_WORD[result.level];
  return `<td><span class="tag level-${result.level}">${word}</span></td>`;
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

function group(part, rows) {
  return `
    <table class="hours-table">
      <caption>${part.name}</caption>
      <thead>
        <tr><th scope="col">Time</th><th scope="col">Feels like</th><th scope="col">Run</th><th scope="col">Hike</th></tr>
      </thead>
      <tbody>${rows.join('')}</tbody>
    </table>`;
}

export function renderHours({ forecast, units, loading }) {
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
  body.innerHTML = `<div class="hours">${groups.map((g) => group(g.part, g.rows)).join('')}</div>`;
}
