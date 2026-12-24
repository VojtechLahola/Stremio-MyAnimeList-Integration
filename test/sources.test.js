import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchSeason, fetchIds, findInStremio } from '../src/sources.js';

test('reads every page of a season', async () => {
  const get = async (url) => {
    const page = Number(new URL(url).searchParams.get('page'));
    return { data: [{ mal_id: page }], pagination: { has_next_page: page < 3 } };
  };
  const anime = await fetchSeason({ year: 2027, season: 'winter' }, get, 0);
  assert.deepEqual(anime.map((a) => a.mal_id), [1, 2, 3]);
});

test('indexes ids by MyAnimeList id', async () => {
  const ids = await fetchIds(async () => [
    { mal_id: 1, imdb_id: ['tt1', 'tt2'], kitsu_id: 10 },
    { mal_id: 2, kitsu_id: 20 },
    { imdb_id: ['tt3'] },
  ]);
  assert.deepEqual(ids.get(1), { imdb: ['tt1', 'tt2'], kitsu: 10 });
  assert.deepEqual(ids.get(2), { imdb: [], kitsu: 20 });
  assert.equal(ids.size, 2);
});

test('only accepts an IMDb id that Stremio can open', async () => {
  const get = async (url) => (url.endsWith('/movie/tt2.json') ? { meta: { name: 'Film' } } : {});
  assert.deepEqual(await findInStremio(['tt1', 'tt2'], false, get), { id: 'tt2', type: 'movie' });
  assert.equal(await findInStremio(['tt1'], false, get), null);
  assert.equal(await findInStremio([], false, get), null);
});
