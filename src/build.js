import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { CATALOGS, catalogFiles, manifest, selectAnime, toMeta, toPreview, uniqueById } from './addon.js';
import { seasonAfter, seasonLabel, seasonOf } from './season.js';
import { fetchIds, fetchSeason, findInStremio } from './sources.js';

const OUT = 'dist';

async function mapLimit(items, limit, fn) {
  const results = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

const now = new Date();
const current = seasonOf(now);
const ids = await fetchIds();
const files = { 'manifest.json': manifest };

for (const [catalog, season] of [
  [CATALOGS[0], current],
  [CATALOGS[1], seasonAfter(current)],
]) {
  const label = seasonLabel(season);
  const anime = selectAnime(await fetchSeason(season));
  // Failing here keeps the last good version online.
  if (!anime.length) throw new Error(`No anime found for ${label}`);

  const entries = await mapLimit(anime, 6, async (a) => {
    const known = ids.get(a.mal_id);
    const isMovie = a.type === 'Movie';
    const imdb = known?.imdb ?? [];
    const found = await findInStremio(imdb, isMovie).catch((err) => {
      // One broken lookup should not stop the daily update, so trust the id list for this title.
      console.warn(err.message);
      return { id: imdb[0], type: isMovie ? 'movie' : 'series' };
    });
    return { anime: a, preview: toPreview(a, known, found, label) };
  });

  const previews = uniqueById(entries.map((e) => e.preview));
  Object.assign(files, catalogFiles(catalog.id, previews));

  let own = 0;
  for (const { anime: a, preview } of entries) {
    if (preview.id.startsWith('tt')) continue;
    files[`meta/${preview.type}/${preview.id}.json`] = { meta: toMeta(a, preview, now.getTime()) };
    own++;
  }
  console.log(`${catalog.name} (${label}): ${previews.length} titles, ${own} with our own page`);
}

await rm(OUT, { recursive: true, force: true });
await cp('public', OUT, { recursive: true });
for (const [path, body] of Object.entries(files)) {
  await mkdir(dirname(join(OUT, path)), { recursive: true });
  await writeFile(join(OUT, path), JSON.stringify(body));
}
