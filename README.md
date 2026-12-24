# Seasonal Anime for Stremio

A Stremio addon that shows this season's and next season's anime from MyAnimeList. Click a title to open it like any other series. It needs no account and no API key.

**Install:** open https://vojtechlahola.github.io/Stremio-MyAnimeList-Integration/ and click **Install in Stremio**.

In Stremio, go to **Discover** and pick **Anime**. "This Season" and "Next Season" also show on the home screen.

## How it works

Once a day, GitHub Actions builds the addon as plain JSON files and publishes them on GitHub Pages, so there is no server to run.

- Season lists come from [Tenrai](https://tenrai.org), a public MyAnimeList API.
- [Fribb/anime-lists](https://github.com/Fribb/anime-lists) matches each title to its IMDb id, which opens the normal Stremio page.
- Titles without a Stremio page yet, mostly upcoming ones, get a page from this addon.

The addon lists anime. It does not provide video streams.

## Develop

Needs Node.js 22 or newer. There are no packages to install.

```
npm test
npm run build
```

The build writes the addon to `dist/`.
