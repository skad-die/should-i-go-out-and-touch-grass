const STORAGE_KEY = 'tg.units';
const IMPERIAL_REGIONS = new Set(['US', 'LR', 'MM']);
const UNIT_SYSTEMS = new Set(['metric', 'imperial']);

export function detectUnits(language = navigator.language) {
  let region;
  try {
    region = new Intl.Locale(language).region;
  } catch {
    region = /[-_]([A-Za-z]{2})\b/.exec(language || '')?.[1];
  }
  return IMPERIAL_REGIONS.has(String(region).toUpperCase()) ? 'imperial' : 'metric';
}

export function loadUnits() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (UNIT_SYSTEMS.has(saved)) return saved;
  } catch {
    // storage blocked
  }
  return detectUnits();
}

export function saveUnits(units) {
  try {
    localStorage.setItem(STORAGE_KEY, units);
  } catch {
    // storage blocked
  }
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const DASH = '—';

export function formatTemp(celsius, units) {
  if (!isNum(celsius)) return DASH;
  return units === 'imperial'
    ? `${Math.round((celsius * 9) / 5 + 32)}°F`
    : `${Math.round(celsius)}°C`;
}

export function formatSpeed(kmh, units) {
  if (!isNum(kmh)) return DASH;
  return units === 'imperial' ? `${Math.round(kmh / 1.609344)} mph` : `${Math.round(kmh)} km/h`;
}

export function formatRain(mm, units) {
  if (!isNum(mm)) return DASH;
  if (units === 'imperial') {
    const inches = mm / 25.4;
    return `${inches < 0.005 ? '0' : inches.toFixed(2)} in/h`;
  }
  return `${mm < 0.05 ? '0' : mm.toFixed(1)} mm/h`;
}

export function formatPercent(value) {
  return isNum(value) ? `${Math.round(value)}%` : DASH;
}

export function formatUv(value) {
  return isNum(value) ? String(Math.round(value)) : DASH;
}
