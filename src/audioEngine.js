// Audio & metadata engine backed by the iTunes Search API + Web Audio API.
// Uses AudioBuffer slicing for sample-accurate 0.1s / 0.5s / 2s / 8s / 15s playback,
// with a graceful HTML5 <audio> fallback if decoding is ever blocked by browser policy.

const metadataCache = new Map();
const bufferCache = new Map();

let audioCtx = null;
let activeSource = null;
let activeHtmlAudio = null;
let activeTimer = null;
let activeRaf = null;
let playbackStateListeners = new Set();

function ensureAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function onPlaybackChange(listener) {
  playbackStateListeners.add(listener);
  return () => playbackStateListeners.delete(listener);
}

function emitPlayback(state) {
  playbackStateListeners.forEach((fn) => fn(state));
}

export function stopPlayback() {
  if (activeTimer) {
    clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (activeRaf) {
    cancelAnimationFrame(activeRaf);
    activeRaf = null;
  }
  if (activeSource) {
    try {
      activeSource.onended = null;
      activeSource.stop();
    } catch {
      // already stopped
    }
    activeSource = null;
  }
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }
  emitPlayback({ isPlaying: false, progress: 0, mode: 'idle', duration: 0 });
}

function normalize(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function scoreTrack(result, song) {
  const track = normalize(result.trackName);
  const collection = normalize(result.collectionName);
  const artist = normalize(result.artistName);
  const targetTitle = normalize(song.title);
  const targetMovie = normalize(song.movie);
  const targetArtistFirst = normalize(song.artist.split(',')[0]);

  let score = 0;
  if (track === targetTitle) score += 60;
  else if (track.includes(targetTitle)) score += 35;

  if (collection.includes(targetMovie)) score += 30;
  if (artist.includes(targetArtistFirst)) score += 15;

  // Prefer originals over karaoke / remix / lofi / cover versions
  if (/remix|karaoke|instrumental|cover|lofi|reprise|unplugged|dj /i.test(result.trackName)) {
    score -= 25;
  }
  if (result.previewUrl) score += 10;
  return score;
}

function upgradeArtwork(url) {
  if (!url) return null;
  return url.replace(/\/\d+x\d+bb\./, '/600x600bb.');
}

export async function fetchTrackMetadata(song) {
  if (metadataCache.has(song.id)) {
    return metadataCache.get(song.id);
  }

  // Fast path: catalog.json already ships verified previewUrl & artworkUrl100
  if (song.previewUrl) {
    const meta = {
      previewUrl: song.previewUrl,
      artworkUrl: upgradeArtwork(song.artworkUrl100),
      artistName: song.artist,
      trackName: song.title,
      collectionName: song.movie,
      releaseYear: song.year,
    };
    metadataCache.set(song.id, meta);
    return meta;
  }

  const query = encodeURIComponent(`${song.title} ${song.movie}`);
  const urls = [
    `https://itunes.apple.com/search?term=${query}&entity=song&limit=10&country=IN`,
    `https://itunes.apple.com/search?term=${encodeURIComponent(song.title + ' bollywood')}&entity=song&limit=10&country=US`,
  ];

  let best = null;
  let bestScore = -999;

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const results = (data.results || []).filter((r) => Boolean(r.previewUrl));
      for (const r of results) {
        const s = scoreTrack(r, song);
        if (s > bestScore) {
          bestScore = s;
          best = r;
        }
      }
      if (best && bestScore >= 40) break;
    } catch {
      // Try next endpoint
    }
  }

  if (!best) {
    throw new Error(`Could not find audio preview for "${song.title}".`);
  }

  const meta = {
    previewUrl: best.previewUrl,
    artworkUrl: upgradeArtwork(best.artworkUrl100),
    artistName: best.artistName || song.artist,
    trackName: best.trackName || song.title,
    collectionName: best.collectionName || song.movie,
    releaseYear: best.releaseDate ? new Date(best.releaseDate).getFullYear() : song.year,
  };
  metadataCache.set(song.id, meta);
  return meta;
}

export async function preloadTrackBuffer(song) {
  const meta = await fetchTrackMetadata(song);
  if (bufferCache.has(song.id)) {
    return { meta, buffer: bufferCache.get(song.id) };
  }

  const ctx = ensureAudioContext();
  if (!ctx) {
    return { meta, buffer: null };
  }

  try {
    const res = await fetch(meta.previewUrl, { mode: 'cors' });
    if (!res.ok) throw new Error('Preview download failed');
    const arrayBuffer = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    bufferCache.set(song.id, decoded);
    return { meta, buffer: decoded };
  } catch {
    // Fallback to HTML5 Audio element if CORS decoding is unavailable
    return { meta, buffer: null };
  }
}

export async function playSnippet(song, durationSeconds, mode = 'snippet') {
  stopPlayback();
  const ctx = ensureAudioContext();
  const { meta, buffer } = await preloadTrackBuffer(song);

  if (buffer && ctx) {
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }

    const playDuration =
      durationSeconds === 'full' ? buffer.duration : Math.min(durationSeconds, buffer.duration);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    // Gentle 15ms fade-out at the very end to avoid an audio pop on short clips
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(1, now);
    if (playDuration > 0.06) {
      gain.gain.setValueAtTime(1, now + playDuration - 0.02);
      gain.gain.linearRampToValueAtTime(0.001, now + playDuration);
    }

    source.connect(gain);
    gain.connect(ctx.destination);

    activeSource = source;
    const startedAt = performance.now();

    const tick = () => {
      if (activeSource !== source) return;
      const elapsed = (performance.now() - startedAt) / 1000;
      const progress = Math.min(1, elapsed / playDuration);
      emitPlayback({ isPlaying: true, progress, mode, duration: playDuration });
      if (progress < 1) {
        activeRaf = requestAnimationFrame(tick);
      }
    };

    source.onended = () => {
      if (activeSource === source) {
        stopPlayback();
      }
    };

    emitPlayback({ isPlaying: true, progress: 0, mode, duration: playDuration });
    source.start(0, 0, playDuration);
    activeRaf = requestAnimationFrame(tick);
    return meta;
  }

  // HTML5 Audio fallback
  const audio = new Audio(meta.previewUrl);
  audio.crossOrigin = 'anonymous';
  activeHtmlAudio = audio;

  await audio.play();
  const playDuration =
    durationSeconds === 'full' ? (audio.duration || 30) : Math.min(durationSeconds, 30);
  const startedAt = performance.now();

  const tick = () => {
    if (activeHtmlAudio !== audio) return;
    const elapsed = (performance.now() - startedAt) / 1000;
    const progress = Math.min(1, elapsed / playDuration);
    emitPlayback({ isPlaying: true, progress, mode, duration: playDuration });
    if (progress < 1) {
      activeRaf = requestAnimationFrame(tick);
    }
  };

  activeRaf = requestAnimationFrame(tick);
  activeTimer = setTimeout(() => {
    if (activeHtmlAudio === audio) {
      stopPlayback();
    }
  }, playDuration * 1000);

  audio.onended = () => {
    if (activeHtmlAudio === audio) {
      stopPlayback();
    }
  };

  return meta;
}
