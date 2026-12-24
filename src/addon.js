export const TYPE = 'anime';
export const PAGE_SIZE = 100;
export const CATALOGS = [
  { id: 'this-season', name: 'This Season' },
  { id: 'next-season', name: 'Next Season' },
];

const SHOWN_TYPES = new Set(['TV', 'ONA', 'OVA', 'Movie', 'Special', 'TV Special']);
const WEEK = 7 * 24 * 60 * 60 * 1000;

export const manifest = {
  id: 'io.github.vojtechlahola.seasonal-anime',
  version: '1.0.0',
  name: 'Seasonal Anime',
  description: "This season's and next season's anime from MyAnimeList. No account needed.",
  // Ids that start with "tt" are opened by Stremio's own metadata addon.
  resources: ['catalog', { name: 'meta', types: ['series', 'movie'], idPrefixes: ['kitsu:', 'mal:'] }],
  types: [TYPE, 'series', 'movie'],
  catalogs: CATALOGS.map(({ id, name }) => ({ type: TYPE, id, name, extra: [{ name: 'skip' }] })),
};

export function selectAnime(anime) {
  const seen = new Set();
  return anime
    .filter((a) => SHOWN_TYPES.has(a.type) && !a.rating?.startsWith('Rx'))
    .filter((a) => !seen.has(a.mal_id) && seen.add(a.mal_id))
    .sort((a, b) => (b.members ?? 0) - (a.members ?? 0));
}

export function toPreview(anime, ids, found, label) {
  const target = found ?? {
    id: ids?.kitsu ? `kitsu:${ids.kitsu}` : `mal:${anime.mal_id}`,
    type: anime.type === 'Movie' ? 'movie' : 'series',
  };
  const synopsis = anime.synopsis?.replace(/\s*\[Written by MAL Rewrite\]\s*$/, '');
  return {
    ...target,
    name: anime.title_english || anime.title,
    poster: anime.images?.jpg?.large_image_url ?? anime.images?.jpg?.image_url,
    genres: (anime.genres ?? []).map((g) => g.name),
    releaseInfo: label,
    description: [anime.score && `MyAnimeList score: ${anime.score}`, synopsis].filter(Boolean).join('\n\n'),
  };
}

// Several entries (a season and its special, say) can share one Stremio page. Keep the most popular.
export function uniqueById(previews) {
  const seen = new Set();
  return previews.filter((p) => !seen.has(p.id) && seen.add(p.id));
}

function episodeCount(anime, now) {
  if (anime.episodes) return anime.episodes;
  const start = Date.parse(anime.aired?.from ?? '');
  // The total is unknown for some airing shows, so assume one episode a week so far.
  return start < now ? Math.floor((now - start) / WEEK) + 1 : 1;
}

// The page for anime that Stremio's own metadata addon does not know yet.
export function toMeta(anime, preview, now) {
  const released = anime.aired?.from ? new Date(anime.aired.from).toISOString() : undefined;
  const meta = { ...preview, background: preview.poster, released };
  if (preview.type === 'series') {
    meta.videos = Array.from({ length: episodeCount(anime, now) }, (_, i) => ({
      id: `${preview.id}:${i + 1}`,
      title: `Episode ${i + 1}`,
      season: 1,
      episode: i + 1,
      ...(i === 0 && released ? { released } : {}),
    }));
  }
  return meta;
}

// Stremio asks for the next page only after a full one, so a full last page needs an empty one after it.
export function catalogFiles(id, previews) {
  const files = {};
  for (let skip = 0; skip <= previews.length; skip += PAGE_SIZE) {
    const path = skip ? `catalog/${TYPE}/${id}/skip=${skip}.json` : `catalog/${TYPE}/${id}.json`;
    files[path] = { metas: previews.slice(skip, skip + PAGE_SIZE) };
  }
  return files;
}
