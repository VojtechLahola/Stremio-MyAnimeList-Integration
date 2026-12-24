import test from 'node:test';
import assert from 'node:assert/strict';
import { selectAnime, toPreview, toMeta, uniqueById, catalogFiles } from '../src/addon.js';

const show = {
  mal_id: 5,
  type: 'TV',
  title: 'Romaji',
  title_english: 'English',
  episodes: 3,
  score: 8.1,
  synopsis: 'Story. [Written by MAL Rewrite]',
  aired: { from: '2027-01-05T00:00:00+00:00' },
  genres: [{ name: 'Action' }],
  images: { jpg: { large_image_url: 'https://img/l.jpg' } },
};
const now = Date.parse('2027-01-20T00:00:00Z');

test('drops music videos, adult titles and repeats, most popular first', () => {
  const picked = selectAnime([
    { mal_id: 1, type: 'TV', members: 5 },
    { mal_id: 2, type: 'Music', members: 99 },
    { mal_id: 3, type: 'OVA', members: 50, rating: 'Rx - Hentai' },
    { mal_id: 4, type: 'Movie', members: 10 },
    { mal_id: 1, type: 'TV', members: 5 },
  ]);
  assert.deepEqual(picked.map((a) => a.mal_id), [4, 1]);
});

test('uses the page Stremio already has, then Kitsu, then MyAnimeList', () => {
  assert.equal(toPreview(show, { kitsu: 9 }, { id: 'tt1', type: 'series' }, 'x').id, 'tt1');
  assert.equal(toPreview(show, { kitsu: 9 }, null, 'x').id, 'kitsu:9');
  assert.equal(toPreview(show, undefined, null, 'x').id, 'mal:5');
});

test('preview has the text and poster shown in Stremio', () => {
  const p = toPreview(show, undefined, null, 'Winter 2027');
  assert.equal(p.name, 'English');
  assert.equal(p.poster, 'https://img/l.jpg');
  assert.equal(p.description, 'MyAnimeList score: 8.1\n\nStory.');
  assert.equal(p.releaseInfo, 'Winter 2027');
});

test('fallback page lists the episodes', () => {
  const meta = toMeta(show, toPreview(show, { kitsu: 9 }, null, 'x'), now);
  assert.deepEqual(meta.videos.map((v) => v.id), ['kitsu:9:1', 'kitsu:9:2', 'kitsu:9:3']);
  assert.equal(meta.videos[0].released, '2027-01-05T00:00:00.000Z');
  assert.equal('released' in meta.videos[1], false);
});

test('episode count is estimated only when unknown', () => {
  const count = (a) => toMeta(a, toPreview(a, undefined, null, 'x'), now).videos.length;
  assert.equal(count({ ...show, episodes: null }), 3);
  assert.equal(count({ ...show, episodes: null, aired: { from: '2027-03-01' } }), 1);
  assert.equal(count({ ...show, episodes: null, aired: {} }), 1);
});

test('movies have no episode list', () => {
  const film = { ...show, type: 'Movie' };
  assert.equal(toMeta(film, toPreview(film, undefined, null, 'x'), now).videos, undefined);
});

test('keeps the first entry for each Stremio page', () => {
  assert.deepEqual(uniqueById([{ id: 'a', n: 1 }, { id: 'a', n: 2 }, { id: 'b' }]), [{ id: 'a', n: 1 }, { id: 'b' }]);
});

test('splits catalogs into pages of 100', () => {
  const files = catalogFiles('this-season', Array.from({ length: 200 }, (_, id) => ({ id })));
  assert.deepEqual(Object.values(files).map((f) => f.metas.length), [100, 100, 0]);
  assert.ok(files['catalog/anime/this-season/skip=100.json']);
});
