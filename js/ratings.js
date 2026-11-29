// PURE: weather hour -> { level, reasons[] }. No DOM, no fetch.
//
// An hour is an object with Open-Meteo field names, all metric:
//   apparent_temperature (°C), precipitation (mm/h), precipitation_probability (%),
//   weather_code (WMO), wind_gusts_10m (km/h), uv_index, is_day (0/1).
//
// Each factor rates good / fair / poor and the overall level is the worst one.
// Reasons are the factors that pulled the level down, worst first, at most 3:
//   { factor: 'storm' | 'feels' | 'rain' | 'chance' | 'gust' | 'uv', level, value }
// `value` is the raw metric number; ui.js formats it in the chosen units.
// For 'storm' the value is how many hours ahead it is (0 = now).

// ---------- Thresholds (starting values; tune here) ----------

export const LEVEL_WORD = { good: 'Good', fair: 'Fair', poor: 'Poor' };

export const STORM_CODES = [95, 96, 99];

export const RUNNING = {
  feelsGoodMin: 5, // below this is fair (cold)
  feelsGoodMax: 28, // above this is fair (warm)
  feelsPoorFrom: 35, // at or above is poor (heat)
  feelsPoorBelow: -5, // below is poor (cold)
  rainFairFrom: 0.5, // mm/h, at or above is fair
  rainPoorAbove: 4, // mm/h, above is poor
  chanceFairFrom: 40, // %
  chancePoorFrom: 70, // %, and only poor when rain is also at least chancePoorMinRain
  chancePoorMinRain: 0.5, // mm/h
  gustFairFrom: 35, // km/h
  gustPoorFrom: 55, // km/h
  uvFairFrom: 8, // daytime only
};

// Stricter on storms, wind and sun: out longer and farther from shelter.
export const HIKING = {
  feelsGoodMin: 5,
  feelsGoodMax: 29,
  feelsPoorFrom: 35,
  feelsPoorBelow: -5,
  rainFairFrom: 0.2,
  rainPoorAbove: 2,
  chanceFairFrom: 30,
  chancePoorFrom: 60,
  gustFairFrom: 30,
  gustPoorFrom: 50,
  uvFairFrom: 6,
  uvPoorFrom: 11,
  stormPoorWithinHours: 3, // storm now or within this many hours is poor; later today is fair
};

// ---------- Helpers ----------

const RANK = { good: 0, fair: 1, poor: 2 };
const FACTOR_ORDER = ['storm', 'feels', 'rain', 'chance', 'gust', 'uv'];
const MAX_REASONS = 3;

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export const isStorm = (code) => STORM_CODES.includes(code);

const reason = (factor, level, value) => ({ factor, level, value });

function rateFeels(t, T) {
  if (t >= T.feelsPoorFrom || t < T.feelsPoorBelow) return 'poor';
  if (t > T.feelsGoodMax || t < T.feelsGoodMin) return 'fair';
  return 'good';
}

// Factors scored the same way for both activities (only thresholds differ).
function sharedFactors(hour, T) {
  const out = [];

  const feels = num(hour.apparent_temperature);
  if (feels !== null) out.push(reason('feels', rateFeels(feels, T), feels));

  const rain = num(hour.precipitation) ?? 0;
  const rainLevel = rain > T.rainPoorAbove ? 'poor' : rain >= T.rainFairFrom ? 'fair' : 'good';
  out.push(reason('rain', rainLevel, rain));

  const chance = num(hour.precipitation_probability);
  if (chance !== null) {
    let level = chance >= T.chancePoorFrom ? 'poor' : chance >= T.chanceFairFrom ? 'fair' : 'good';
    if (level === 'poor' && T.chancePoorMinRain !== undefined && rain < T.chancePoorMinRain) {
      level = 'fair';
    }
    out.push(reason('chance', level, chance));
  }

  const gust = num(hour.wind_gusts_10m);
  if (gust !== null) {
    out.push(reason('gust', gust >= T.gustPoorFrom ? 'poor' : gust >= T.gustFairFrom ? 'fair' : 'good', gust));
  }

  return out;
}

function summarize(factors) {
  const bad = factors
    .filter((f) => f.level !== 'good')
    .sort((a, b) => RANK[b.level] - RANK[a.level]
      || FACTOR_ORDER.indexOf(a.factor) - FACTOR_ORDER.indexOf(b.factor));
  return {
    level: bad.length ? bad[0].level : 'good',
    reasons: bad.slice(0, MAX_REASONS),
  };
}

// ---------- Ratings ----------

export function rateRunning(hour) {
  const T = RUNNING;
  const factors = sharedFactors(hour, T);

  if (isStorm(hour.weather_code)) factors.push(reason('storm', 'poor', 0));

  const uv = num(hour.uv_index);
  if (uv !== null && uv >= T.uvFairFrom && hour.is_day !== 0) factors.push(reason('uv', 'fair', uv));

  return summarize(factors);
}

// nextHours: the hours after `hour` for the rest of today, in order.
export function rateHiking(hour, nextHours = []) {
  const T = HIKING;
  const factors = sharedFactors(hour, T);

  const ahead = isStorm(hour.weather_code) ? 0 : nextHours.findIndex((h) => isStorm(h.weather_code)) + 1;
  if (isStorm(hour.weather_code) || ahead > 0) {
    factors.push(reason('storm', ahead <= T.stormPoorWithinHours ? 'poor' : 'fair', ahead));
  }

  const uv = num(hour.uv_index);
  if (uv !== null) {
    factors.push(reason('uv', uv >= T.uvPoorFrom ? 'poor' : uv >= T.uvFairFrom ? 'fair' : 'good', uv));
  }

  return summarize(factors);
}
