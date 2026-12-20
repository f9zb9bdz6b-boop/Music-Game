// Bollywood hits catalog from the 2000s & 2010s (2000–2019).
// Full 6,200+ verified catalog is loaded from ./catalog.json on startup.

export const STAGES = [
  { duration: 0.1, label: '0.1s', points: 1000 },
  { duration: 0.5, label: '0.5s', points: 750 },
  { duration: 2, label: '2s', points: 500 },
  { duration: 8, label: '8s', points: 250 },
  { duration: 15, label: '15s', points: 100 },
];

export let CATALOG = [];
let catalogById = new Map();
let catalogPromise = null;

function hydrateRow(row) {
  if (Array.isArray(row)) {
    const [id, title, movie, artist, year, previewUrl, artworkUrl100] = row;
    return {
      id: String(id),
      title,
      movie,
      artist,
      year: Number(year),
      previewUrl: previewUrl || null,
      artworkUrl100: artworkUrl100 || null,
      _search: `${title} ${movie} ${artist} ${year}`.toLowerCase(),
    };
  }
  return {
    ...row,
    id: String(row.id),
    _search: `${row.title} ${row.movie} ${row.artist} ${row.year}`.toLowerCase(),
  };
}

export async function loadCatalog() {
  if (CATALOG.length > 0) return CATALOG;
  if (!catalogPromise) {
    catalogPromise = fetch(new URL('./catalog.json', import.meta.url))
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load song catalog');
        return res.json();
      })
      .then((rows) => {
        CATALOG = rows.map(hydrateRow).filter((s) => s.year >= 2000 && s.year <= 2019);
        catalogById = new Map(CATALOG.map((s) => [s.id, s]));
        return CATALOG;
      });
  }
  return catalogPromise;
}

export function getCatalogCount() {
  return CATALOG.length;
}

export function getSongById(id) {
  return catalogById.get(String(id)) || null;
}

export function pickRandomSongIds(count) {
  const pool = CATALOG;
  const n = Math.min(count, pool.length);
  const chosen = new Set();
  while (chosen.size < n) {
    const idx = Math.floor(Math.random() * pool.length);
    chosen.add(pool[idx].id);
  }
  return [...chosen];
}

export function searchCatalog(query, excludedIds = new Set()) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    const out = [];
    for (let i = 0; i < CATALOG.length && out.length < 8; i += 1) {
      if (!excludedIds.has(CATALOG[i].id)) out.push(CATALOG[i]);
    }
    return out;
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const matches = [];
  for (let i = 0; i < CATALOG.length; i += 1) {
    const song = CATALOG[i];
    if (excludedIds.has(song.id)) continue;
    let ok = true;
    for (let t = 0; t < tokens.length; t += 1) {
      if (!song._search.includes(tokens[t])) {
        ok = false;
        break;
      }
    }
    if (ok) {
      matches.push(song);
      if (matches.length >= 10) break;
    }
  }
  return matches;
}
