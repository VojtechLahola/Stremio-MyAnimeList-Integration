const SEASONS = ['winter', 'spring', 'summer', 'fall'];

export function seasonOf(date) {
  return { year: date.getUTCFullYear(), season: SEASONS[Math.floor(date.getUTCMonth() / 3)] };
}

export function seasonAfter({ year, season }) {
  const i = SEASONS.indexOf(season) + 1;
  return i === SEASONS.length ? { year: year + 1, season: SEASONS[0] } : { year, season: SEASONS[i] };
}

export function seasonLabel({ year, season }) {
  return `${season[0].toUpperCase()}${season.slice(1)} ${year}`;
}
