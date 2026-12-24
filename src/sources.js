import { getJson } from './http.js';

const JIKAN = 'https://api.jikan.moe/v4';
const ID_LIST = 'https://raw.githubusercontent.com/Fribb/anime-lists/master/anime-list-full.json';
const CINEMETA = 'https://v3-cinemeta.strem.io';

// Jikan is a public mirror of MyAnimeList that needs no API key.
export async function fetchSeason({ year, season }, get = getJson, pause = 1100) {
  const anime = [];
  for (let page = 1; ; page++) {
    const body = await get(`${JIKAN}/seasons/${year}/${season}?sfw=true&page=${page}`);
    anime.push(...(body?.data ?? []));
    // Jikan allows 60 requests a minute.
    await new Promise((resolve) => setTimeout(resolve, pause));
    if (!body?.pagination?.has_next_page) return anime;
  }
}

// MyAnimeList id -> { imdb: [...], kitsu }
export async function fetchIds(get = getJson) {
  const list = await get(ID_LIST);
  if (!Array.isArray(list)) throw new Error('The anime id list is missing or has a new format');
  const ids = new Map();
  for (const row of list) {
    if (row.mal_id) ids.set(row.mal_id, { imdb: [row.imdb_id ?? []].flat(), kitsu: row.kitsu_id });
  }
  return ids;
}

// Finds which IMDb id Stremio's own metadata addon can open, and whether it is a series or a movie.
export async function findInStremio(imdbIds, isMovie, get = getJson) {
  const types = isMovie ? ['movie', 'series'] : ['series', 'movie'];
  for (const id of imdbIds) {
    for (const type of types) {
      const body = await get(`${CINEMETA}/meta/${type}/${id}.json`);
      if (body?.meta?.name) return { id, type };
    }
  }
  return null;
}
