import { STAGES, getCatalogCount, getSongById, loadCatalog, searchCatalog } from './songs.js';
import {
  fetchTrackMetadata,
  onPlaybackChange,
  playSnippet,
  preloadTrackBuffer,
  stopPlayback,
} from './audioEngine.js';
import {
  advanceRound,
  createRoom,
  getBackendMode,
  getOrCreatePlayerId,
  getSavedPlayerName,
  giveUpRound,
  joinRoom,
  rematchRoom,
  revealNextClip,
  savePlayerName,
  startGame,
  subscribeToRoom,
  submitGuess,
} from './roomStore.js';

const appEl = document.getElementById('app');
const toastEl = document.getElementById('toast');

const state = {
  playerId: getOrCreatePlayerId(),
  playerName: getSavedPlayerName(),
  selectedRounds: 10,
  joinCode: new URLSearchParams(window.location.search).get('room')?.toUpperCase().slice(0, 4) || '',
  room: null,
  unsub: null,
  error: '',
  busy: false,
  searchQuery: '',
  selectedSuggestionIdx: 0,
  showSuggestions: false,
  playback: { isPlaying: false, progress: 0, mode: 'idle', duration: 0 },
  metadataBySongId: {},
  audioLoading: false,
  audioError: '',
  lastRoundKey: null,
  shakeDeck: false,
};

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2200);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getPlayers() {
  const map = state.room?.players || {};
  const list = Object.values(map);
  const self = map[state.playerId] || null;
  const opp = list.find((p) => p.id !== state.playerId) || null;
  return { self, opp, list };
}

function currentSong() {
  if (!state.room) return null;
  const songId = state.room.songIds?.[state.room.currentRound];
  return songId ? getSongById(songId) : null;
}

async function ensureSongLoaded(song) {
  if (!song || state.metadataBySongId[song.id]) return;
  state.audioLoading = true;
  state.audioError = '';
  render();
  try {
    const { meta } = await preloadTrackBuffer(song);
    state.metadataBySongId[song.id] = meta;
  } catch (err) {
    state.audioError = err.message || 'Audio preview unavailable for this track.';
  } finally {
    state.audioLoading = false;
    render();
  }
}

async function preloadNextSong() {
  if (!state.room) return;
  const nextId = state.room.songIds?.[state.room.currentRound + 1];
  const nextSong = nextId ? getSongById(nextId) : null;
  if (nextSong && !state.metadataBySongId[nextSong.id]) {
    try {
      const meta = await fetchTrackMetadata(nextSong);
      state.metadataBySongId[nextSong.id] = meta;
    } catch {
      // silent background preload
    }
  }
}

function connectRoom(code) {
  if (state.unsub) {
    state.unsub();
    state.unsub = null;
  }
  state.unsub = subscribeToRoom(
    code,
    (room) => {
      const prevRoundKey = state.lastRoundKey;
      const nextRoundKey = `${room.code}_${room.currentRound}_${room.status}`;
      state.room = room;
      state.error = '';

      if (prevRoundKey !== nextRoundKey) {
        state.lastRoundKey = nextRoundKey;
        if (room.status === 'playing') {
          stopPlayback();
          state.searchQuery = '';
          state.showSuggestions = false;
          state.selectedSuggestionIdx = 0;
          state.audioError = '';
          const song = currentSong();
          if (song) {
            ensureSongLoaded(song);
            preloadNextSong();
          }
        } else if (room.status === 'reveal') {
          stopPlayback();
          const song = currentSong();
          if (song && !state.metadataBySongId[song.id]) {
            ensureSongLoaded(song);
          }
        }
      }
      render();
    },
    (err) => {
      state.error = err.message || 'Lost connection to room.';
      render();
    }
  );
}

// Keep live turntable, tonearm, waveform, and progress bar smooth without full DOM re-render
onPlaybackChange((pb) => {
  state.playback = pb;
  const vinyl = document.querySelector('.vinyl-record');
  const arm = document.querySelector('.tonearm');
  const eq = document.querySelector('.eq-strip');
  const prog = document.querySelector('.clip-progress');
  const playBtn = document.querySelector('[data-action="play-clip"], [data-action="play-full"]');

  if (vinyl) vinyl.classList.toggle('spinning', pb.isPlaying);
  if (arm) arm.classList.toggle('engaged', pb.isPlaying);
  if (eq) eq.classList.toggle('is-playing', pb.isPlaying);
  if (prog) {
    const { self } = getPlayers();
    const maxUnlockedPct = self
      ? (STAGES[self.stage].duration / 15) * 100
      : 100;
    const widthPct = pb.mode === 'full' ? pb.progress * 100 : pb.progress * maxUnlockedPct;
    prog.style.width = `${Math.min(100, widthPct)}%`;
  }
  if (playBtn && pb.mode !== 'idle') {
    const isFull = playBtn.getAttribute('data-action') === 'play-full';
    if (isFull) {
      playBtn.innerHTML = pb.isPlaying ? '■ Stop Preview' : '▶ Play Song Preview';
    }
  } else if (playBtn && !pb.isPlaying) {
    const isFull = playBtn.getAttribute('data-action') === 'play-full';
    if (isFull) {
      playBtn.innerHTML = '▶ Play Song Preview';
    } else {
      const { self } = getPlayers();
      const stage = self ? STAGES[self.stage] : STAGES[0];
      playBtn.innerHTML = `▶ Play ${stage.label} Clip`;
    }
  }
});

function renderHeader() {
  const isLive = getBackendMode() === 'firebase';
  return `
    <header class="brand-header">
      <div class="brand-mark">
        <div class="brand-dot" aria-hidden="true"></div>
        <span class="brand-title">Taal &amp; Turntable</span>
      </div>
      <div class="mode-pill ${isLive ? 'is-live' : ''}">
        <span class="status-led"></span>
        ${isLive ? 'Live Sync' : 'Local Test Mode'}
      </div>
    </header>
  `;
}

function renderLobby() {
  const isLocal = getBackendMode() === 'local';
  return `
    ${renderHeader()}
    <section class="lobby-hero">
      <div class="eyebrow">2000s &amp; 2010s Bollywood Duel · ${getCatalogCount().toLocaleString()} Songs</div>
      <h1 class="hero-title">Name the track in <em>0.1 seconds</em>.</h1>
      <p class="hero-sub">
        Spin the vinyl on two devices at once. Guess early for 1,000 points—or reveal the next clip from 0.1s up to 15s.
      </p>
    </section>

    <div class="lobby-grid">
      <div class="card">
        <label class="field-label" for="player-name-input">Your Name</label>
        <input
          id="player-name-input"
          class="input"
          type="text"
          maxlength="24"
          placeholder="e.g. Shlok or Diya"
          value="${escapeHtml(state.playerName)}"
        />

        <div style="margin-top: 16px;">
          <span class="field-label">Songs per Match</span>
          <div class="round-pills">
            ${[5, 10, 15]
              .map(
                (n) => `
                  <button
                    class="round-pill ${state.selectedRounds === n ? 'active' : ''}"
                    type="button"
                    data-action="select-rounds"
                    data-rounds="${n}"
                  >
                    ${n} Songs
                  </button>
                `
              )
              .join('')}
          </div>
        </div>

        <button
          class="btn btn-primary"
          style="width: 100%; margin-top: 18px;"
          type="button"
          data-action="create-room"
          ${state.busy ? 'disabled' : ''}
        >
          ${state.busy ? 'Setting up table…' : 'Create Room & Invite'}
        </button>
      </div>

      <div class="card" style="display:flex; flex-direction:column; justify-content:space-between;">
        <div>
          <label class="field-label" for="room-code-input">Have a Room Code?</label>
          <input
            id="room-code-input"
            class="input code-input"
            type="text"
            maxlength="4"
            placeholder="ABCD"
            value="${escapeHtml(state.joinCode)}"
          />
        </div>

        <button
          class="btn btn-secondary"
          style="width: 100%; margin-top: 18px;"
          type="button"
          data-action="join-room"
          ${state.busy ? 'disabled' : ''}
        >
          Join Room →
        </button>
      </div>
    </div>

    ${state.error ? `<div class="error-banner">${escapeHtml(state.error)}</div>` : ''}

    ${
      isLocal
        ? `
      <div class="local-notice">
        Running in <strong>Local Test Mode</strong> — open this page in a second browser tab to test both players live.
        Add your Firebase config in <code>src/firebaseConfig.js</code> to play across two phones anywhere.
      </div>
    `
        : ''
    }
  `;
}

function renderWaitingRoom() {
  const { self, opp } = getPlayers();
  const isHost = state.room.hostId === state.playerId;

  return `
    ${renderHeader()}
    <div class="card" style="max-width: 520px; margin: 16px auto 0; width: 100%;">
      <div style="text-align:center;">
        <div class="eyebrow">Room Ready · ${state.room.totalRounds} Songs</div>
        <h2 style="font-size: 1.7rem; color: var(--cream);">Share this code with your sister</h2>
      </div>

      <div class="room-code-display">
        <span class="field-label" style="margin-bottom:0;">Room Code</span>
        <div class="room-code-value">${escapeHtml(state.room.code)}</div>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" type="button" data-action="copy-code">Copy Code</button>
          <button class="btn btn-secondary btn-sm" type="button" data-action="copy-link">Copy Invite Link</button>
        </div>
      </div>

      <div class="players-roster">
        <div class="roster-slot">
          <div class="avatar-circle">${escapeHtml((self?.name || 'Y')[0].toUpperCase())}</div>
          <div style="font-weight:700;">${escapeHtml(self?.name || 'You')}</div>
          <div class="mono" style="font-size:0.72rem; color:var(--brass); margin-top:2px;">You · Ready</div>
        </div>
        ${
          opp
            ? `
          <div class="roster-slot">
            <div class="avatar-circle opp">${escapeHtml((opp.name || 'S')[0].toUpperCase())}</div>
            <div style="font-weight:700;">${escapeHtml(opp.name)}</div>
            <div class="mono" style="font-size:0.72rem; color:var(--sage); margin-top:2px;">Connected</div>
          </div>
        `
            : `
          <div class="roster-slot waiting">
            <div class="avatar-circle" style="background:rgba(244,234,217,0.12); color:var(--text-muted);">?</div>
            <div style="font-weight:700;">Waiting…</div>
            <div class="mono" style="font-size:0.7rem; margin-top:2px;">Enter ${escapeHtml(state.room.code)}</div>
          </div>
        `
        }
      </div>

      ${
        isHost
          ? `
        <button class="btn btn-primary" style="width:100%;" type="button" data-action="start-game">
          ${opp ? 'Drop the Needle — Start Game' : 'Start Now (Solo Test)'}
        </button>
      `
          : `
        <p style="text-align:center; color:var(--text-muted); margin:0;">
          Waiting for the host to start the match…
        </p>
      `
      }

      <div style="text-align:center; margin-top:12px;">
        <button class="btn btn-ghost" type="button" data-action="leave-room">← Leave Room</button>
      </div>
    </div>
  `;
}

function renderPlayerChip(player, isSelf) {
  if (!player) {
    return `
      <div class="player-chip" style="opacity:0.6;">
        <div class="player-chip-left">
          <div class="chip-avatar opp">?</div>
          <div>
            <div class="chip-name">Waiting…</div>
            <div class="chip-meta">Opponent</div>
          </div>
        </div>
        <div class="chip-score">—</div>
      </div>
    `;
  }

  let statusLabel = STAGES[player.stage].label;
  if (player.roundStatus === 'correct') statusLabel = `Got it (${STAGES[player.stage].label})`;
  if (player.roundStatus === 'missed') statusLabel = 'Missed';

  const dots = STAGES.map((_, idx) => {
    let cls = '';
    if (player.roundStatus === 'correct' && idx === player.stage) cls = 'done';
    else if (idx < player.stage) cls = 'wrong';
    else if (idx === player.stage && player.roundStatus === 'playing') cls = 'reached';
    return `<span class="mini-dot ${cls}"></span>`;
  }).join('');

  return `
    <div class="player-chip ${isSelf ? 'is-self' : ''}">
      <div class="player-chip-left">
        <div class="chip-avatar ${isSelf ? '' : 'opp'}">${escapeHtml((player.name || 'P')[0].toUpperCase())}</div>
        <div style="min-width:0;">
          <div class="chip-name">${escapeHtml(player.name)}${isSelf ? ' (You)' : ''}</div>
          <div class="chip-meta">
            <span class="mini-dots">${dots}</span>
            <span>${escapeHtml(statusLabel)}</span>
          </div>
        </div>
      </div>
      <div class="chip-score">${player.score || 0}</div>
    </div>
  `;
}

function renderEqBars() {
  return Array.from({ length: 22 })
    .map((_, idx) => {
      const delay = ((idx * 73) % 450) / 1000;
      const dur = 0.42 + ((idx * 37) % 28) / 100;
      return `<span class="eq-bar" style="animation-delay:${delay}s; animation-duration:${dur}s;"></span>`;
    })
    .join('');
}

function renderPlaying() {
  const { self, opp } = getPlayers();
  const stageIdx = self?.stage ?? 0;
  const stage = STAGES[stageIdx];
  const nextStage = STAGES[stageIdx + 1] || null;
  const isFinishedSelf = self?.roundStatus !== 'playing';
  const wrongSet = new Set(self?.wrongGuesses || []);
  const unlockedPct = (stage.duration / 15) * 100;
  const matches = searchCatalog(state.searchQuery, wrongSet);
  const clampedIdx = Math.min(state.selectedSuggestionIdx, Math.max(0, matches.length - 1));

  return `
    ${renderHeader()}
    <div class="hud-bar">
      <div class="round-badge">Song ${state.room.currentRound + 1} / ${state.room.songIds.length}</div>
      <div style="display:flex; align-items:center; gap:8px;">
        <span class="mono" style="font-size:0.78rem; color:var(--text-muted);">Room ${escapeHtml(state.room.code)}</span>
        <button class="btn btn-ghost btn-sm" type="button" data-action="leave-room">Exit</button>
      </div>
    </div>

    <div class="score-duel">
      ${renderPlayerChip(self, true)}
      ${renderPlayerChip(opp, false)}
    </div>

    <div class="deck-card ${state.shakeDeck ? 'shake' : ''}">
      <div class="turntable-stage">
        <div class="platter-ring">
          <div class="vinyl-record ${state.playback.isPlaying ? 'spinning' : ''}">
            <div class="vinyl-sheen"></div>
            <div class="vinyl-label">
              <span class="vinyl-q">?</span>
            </div>
            <span class="spindle"></span>
          </div>
        </div>
        <div class="tonearm ${state.playback.isPlaying ? 'engaged' : ''}">
          <div class="arm-pivot"></div>
          <div class="arm-shaft"></div>
          <div class="arm-head"></div>
        </div>
      </div>

      <div class="eq-strip ${state.playback.isPlaying ? 'is-playing' : ''}">
        ${renderEqBars()}
      </div>

      <div class="clip-track">
        <div class="clip-unlocked" style="width:${unlockedPct}%"></div>
        <div class="clip-progress" style="width:${state.playback.isPlaying ? state.playback.progress * unlockedPct : 0}%"></div>
      </div>

      <div class="stage-strip">
        ${STAGES.map((st, idx) => {
          let cls = '';
          if (idx < stageIdx) cls = 'past-wrong';
          else if (idx === stageIdx) cls = 'current';
          return `
            <div class="stage-tab ${cls}">
              <span class="st-time">${st.label}</span>
              <span class="st-pts">${st.points}</span>
            </div>
          `;
        }).join('')}
      </div>

      ${
        isFinishedSelf
          ? `
        <div class="locked-banner ${self.roundStatus === 'missed' ? 'missed' : ''}">
          <div class="eyebrow" style="color:${self.roundStatus === 'correct' ? 'var(--sage)' : '#f2a18f'}; margin-bottom:4px;">
            ${self.roundStatus === 'correct' ? 'Locked In!' : 'Out of Chances'}
          </div>
          <h3 style="font-size:1.35rem; color:var(--cream); margin-bottom:6px;">
            ${
              self.roundStatus === 'correct'
                ? `You nailed it at ${stage.label} (+${self.lastRoundPoints} pts)`
                : 'Better luck on the next record!'
            }
          </h3>
          <p style="margin:0; font-size:0.9rem; color:var(--text-muted);">
            Waiting for ${escapeHtml(opp?.name || 'your sister')} to finish this round…
          </p>
        </div>
      `
          : `
        <div class="transport-row">
          <button
            class="btn btn-primary"
            type="button"
            data-action="play-clip"
            ${state.audioLoading ? 'disabled' : ''}
          >
            ${state.audioLoading ? 'Loading vinyl…' : `▶ Play ${stage.label} Clip`}
          </button>

          ${
            nextStage
              ? `
            <button class="btn btn-secondary" type="button" data-action="reveal-next">
              Reveal ${nextStage.label} →
            </button>
          `
              : `
            <button class="btn btn-vermilion btn-sm" type="button" data-action="give-up">
              Give Up
            </button>
          `
          }
        </div>

        ${state.audioError ? `<div class="error-banner">${escapeHtml(state.audioError)}</div>` : ''}

        <div class="picker-card" style="margin-top:16px;">
          <label class="field-label" for="song-search-input">
            Guess the Song · ${stage.points} pts at ${stage.label}
          </label>
          <div class="picker-input-wrap">
            <input
              id="song-search-input"
              class="input"
              type="text"
              autocomplete="off"
              placeholder="Search song title, movie, or singer…"
              value="${escapeHtml(state.searchQuery)}"
            />
          </div>

          ${
            state.showSuggestions
              ? `
            <div class="picker-suggestions" role="listbox">
              ${
                matches.length
                  ? matches
                      .map(
                        (s, idx) => `
                    <button
                      class="suggestion-item ${idx === clampedIdx ? 'selected' : ''}"
                      type="button"
                      data-action="pick-song"
                      data-song-id="${escapeHtml(s.id)}"
                    >
                      <div class="sug-left">
                        ${
                          s.artworkUrl100
                            ? `<img class="sug-cover" src="${escapeHtml(s.artworkUrl100)}" alt="" loading="lazy" />`
                            : `<div class="sug-cover sug-cover-fallback" aria-hidden="true">♪</div>`
                        }
                        <div class="sug-info">
                          <div class="sug-title">${escapeHtml(s.title)}</div>
                          <div class="sug-sub">${escapeHtml(s.movie)} · ${escapeHtml(s.artist)}</div>
                        </div>
                      </div>
                      <span class="sug-year">${s.year}</span>
                    </button>
                  `
                      )
                      .join('')
                  : `
                <div style="padding:14px; text-align:center; color:var(--text-muted); font-size:0.88rem;">
                  No matching Bollywood songs found.
                </div>
              `
              }
            </div>
          `
              : ''
          }

          ${
            wrongSet.size > 0
              ? `
            <div class="wrong-pills">
              ${[...wrongSet]
                .map((id) => getSongById(id))
                .filter(Boolean)
                .map((s) => `<span class="wrong-pill">${escapeHtml(s.title)}</span>`)
                .join('')}
            </div>
          `
              : ''
          }
        </div>
      `
      }
    </div>
  `;
}

function renderReveal() {
  const { self, opp } = getPlayers();
  const song = currentSong();
  const meta = song ? state.metadataBySongId[song.id] : null;
  const artworkUrl = meta?.artworkUrl || null;
  const displayArtist = meta?.artistName || song?.artist || '';
  const isLastRound = state.room.currentRound + 1 >= state.room.songIds.length;

  const renderBox = (p, label) => {
    if (!p) return '';
    const ok = p.roundStatus === 'correct';
    const stageTxt = ok && p.lastRoundStage !== null ? STAGES[p.lastRoundStage].label : 'Missed';
    return `
      <div class="breakdown-box">
        <div class="mono" style="font-size:0.72rem; color:var(--ink-muted); text-transform:uppercase;">
          ${escapeHtml(label)} · ${escapeHtml(stageTxt)}
        </div>
        <div class="breakdown-pts ${ok ? 'ok' : 'miss'}">
          ${ok ? `+${p.lastRoundPoints} pts` : '0 pts'}
        </div>
        <div class="mono" style="font-size:0.74rem; color:var(--ink-muted); margin-top:2px;">
          Total: ${p.score || 0}
        </div>
      </div>
    `;
  };

  return `
    ${renderHeader()}
    <div class="hud-bar">
      <div class="round-badge">Reveal · Song ${state.room.currentRound + 1} / ${state.room.songIds.length}</div>
      <div class="mono" style="font-size:0.78rem; color:var(--text-muted);">Room ${escapeHtml(state.room.code)}</div>
    </div>

    <div class="sleeve-stage">
      <div class="sleeve-art">
        ${
          artworkUrl
            ? `<img src="${escapeHtml(artworkUrl)}" alt="${escapeHtml(song?.title || 'Album cover')}" />`
            : `<div class="sleeve-fallback">${escapeHtml(song?.title || 'Bollywood Classic')}</div>`
        }
      </div>
      <div class="sleeve-vinyl" aria-hidden="true"></div>
    </div>

    <div class="cream-card" style="text-align:center;">
      <div class="mono" style="font-size:0.74rem; color:var(--vermilion); font-weight:700; letter-spacing:0.1em; text-transform:uppercase; margin-bottom:6px;">
        ${escapeHtml(song?.movie || '')} · ${escapeHtml(song?.year || '')}
      </div>
      <h2 class="reveal-title">${escapeHtml(song?.title || '')}</h2>
      <p class="reveal-artist">${escapeHtml(displayArtist)}</p>

      <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin-bottom:6px;">
        <button class="btn btn-secondary btn-sm" style="background:rgba(31,20,15,0.08); color:var(--ink); border-color:rgba(31,20,15,0.2);" type="button" data-action="play-full">
          ${state.playback.isPlaying && state.playback.mode === 'full' ? '■ Stop Preview' : '▶ Play Song Preview'}
        </button>
      </div>

      <div class="reveal-breakdown">
        ${renderBox(self, self?.name || 'You')}
        ${renderBox(opp, opp?.name || 'Opponent')}
      </div>

      <button class="btn btn-primary" style="width:100%;" type="button" data-action="next-round">
        ${isLastRound ? 'See Final Scoreboard →' : 'Next Song →'}
      </button>
    </div>
  `;
}

function renderFinished() {
  const { self, opp } = getPlayers();
  const selfScore = self?.score || 0;
  const oppScore = opp?.score || 0;
  const isTie = opp && selfScore === oppScore;
  const selfWon = !opp || selfScore > oppScore;

  const heading = isTie
    ? 'It’s a Golden Tie!'
    : selfWon
    ? `${escapeHtml(self?.name || 'You')} Takes the Crown!`
    : `${escapeHtml(opp?.name || 'Opponent')} Takes the Crown!`;

  const historyRows = state.room.songIds
    .map((songId, idx) => {
      const song = getSongById(songId);
      const sH = (self?.history || []).find((h) => h.round === idx);
      const oH = (opp?.history || []).find((h) => h.round === idx);
      return `
        <div class="history-row">
          <div class="history-song">
            <strong>${idx + 1}. ${escapeHtml(song?.title || songId)}</strong>
            <span style="color:var(--text-muted);"> · ${escapeHtml(song?.movie || '')}</span>
          </div>
          <div class="history-scores">
            <span style="color:${sH?.correct ? 'var(--sage)' : '#eb9e8c'};">
              ${sH?.correct ? `+${sH.points} (${STAGES[sH.stage].label})` : '0'}
            </span>
            ${
              opp
                ? `
              <span style="color:var(--text-muted);">/</span>
              <span style="color:${oH?.correct ? 'var(--brass)' : '#eb9e8c'};">
                ${oH?.correct ? `+${oH.points}` : '0'}
              </span>
            `
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  return `
    ${renderHeader()}
    <div class="card">
      <div class="winner-banner">
        <div class="eyebrow">Final Scoreboard · ${state.room.songIds.length} Songs</div>
        <h1 style="font-size:clamp(1.85rem, 5vw, 2.5rem); color:var(--cream);">${heading}</h1>
      </div>

      <div class="final-scores">
        <div class="final-card ${selfWon && !isTie ? 'winner' : ''}">
          <div class="chip-name">${escapeHtml(self?.name || 'You')}</div>
          <div class="final-num">${selfScore}</div>
          <div class="mono" style="font-size:0.72rem; color:var(--text-muted);">
            ${(self?.history || []).filter((h) => h.correct).length}/${state.room.songIds.length} guessed
          </div>
        </div>
        ${
          opp
            ? `
          <div class="final-card ${!selfWon && !isTie ? 'winner' : ''}">
            <div class="chip-name">${escapeHtml(opp.name)}</div>
            <div class="final-num">${oppScore}</div>
            <div class="mono" style="font-size:0.72rem; color:var(--text-muted);">
              ${(opp.history || []).filter((h) => h.correct).length}/${state.room.songIds.length} guessed
            </div>
          </div>
        `
            : ''
        }
      </div>

      <div class="history-list">${historyRows}</div>

      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button class="btn btn-primary" style="flex:1;" type="button" data-action="rematch">
          Play Again (Fresh Songs)
        </button>
        <button class="btn btn-secondary" type="button" data-action="leave-room">
          Lobby
        </button>
      </div>
    </div>
  `;
}

let isRestoringFocus = false;

function render() {
  const activeEl = document.activeElement;
  const activeId = activeEl?.id || null;
  const selStart = activeEl?.selectionStart ?? null;
  const selEnd = activeEl?.selectionEnd ?? null;

  if (!state.room) {
    appEl.innerHTML = renderLobby();
  } else if (state.room.status === 'lobby') {
    appEl.innerHTML = renderWaitingRoom();
  } else if (state.room.status === 'playing') {
    appEl.innerHTML = renderPlaying();
  } else if (state.room.status === 'reveal') {
    appEl.innerHTML = renderReveal();
  } else {
    appEl.innerHTML = renderFinished();
  }

  // Preserve typing focus across real-time Firestore opponent updates without re-triggering focusin loop
  if (activeId) {
    const next = document.getElementById(activeId);
    if (next) {
      isRestoringFocus = true;
      next.focus();
      if (typeof selStart === 'number' && typeof next.setSelectionRange === 'function') {
        try {
          next.setSelectionRange(selStart, selEnd);
        } catch {
          // ignore
        }
      }
      isRestoringFocus = false;
    }
  }
}

// Event delegation
appEl.addEventListener('click', async (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.getAttribute('data-action');

  if (action === 'select-rounds') {
    state.selectedRounds = Number(target.getAttribute('data-rounds'));
    render();
    return;
  }

  if (action === 'create-room') {
    const nameInput = document.getElementById('player-name-input');
    const name = (nameInput?.value || state.playerName || '').trim();
    if (!name) {
      state.error = 'Enter your name first so your sister knows who she is playing!';
      render();
      nameInput?.focus();
      return;
    }
    state.playerName = name;
    savePlayerName(name);
    state.busy = true;
    state.error = '';
    render();
    try {
      const room = await createRoom({
        playerId: state.playerId,
        playerName: name,
        totalRounds: state.selectedRounds,
      });
      state.room = room;
      connectRoom(room.code);
    } catch (err) {
      state.error = err.message || 'Could not create room.';
    } finally {
      state.busy = false;
      render();
    }
    return;
  }

  if (action === 'join-room') {
    const nameInput = document.getElementById('player-name-input');
    const codeInput = document.getElementById('room-code-input');
    const name = (nameInput?.value || state.playerName || '').trim();
    const code = (codeInput?.value || state.joinCode || '').trim().toUpperCase();
    if (!name) {
      state.error = 'Enter your name before joining.';
      render();
      nameInput?.focus();
      return;
    }
    state.playerName = name;
    state.joinCode = code;
    savePlayerName(name);
    state.busy = true;
    state.error = '';
    render();
    try {
      const room = await joinRoom({
        code,
        playerId: state.playerId,
        playerName: name,
      });
      state.room = room;
      connectRoom(room.code);
    } catch (err) {
      state.error = err.message || 'Could not join room.';
    } finally {
      state.busy = false;
      render();
    }
    return;
  }

  if (action === 'copy-code' && state.room) {
    navigator.clipboard?.writeText(state.room.code).catch(() => {});
    showToast(`Copied room code ${state.room.code}`);
    return;
  }

  if (action === 'copy-link' && state.room) {
    const url = `${window.location.origin}${window.location.pathname}?room=${state.room.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Invite link copied!');
    return;
  }

  if (action === 'start-game' && state.room) {
    await startGame(state.room);
    return;
  }

  if (action === 'play-clip' && state.room) {
    const song = currentSong();
    const { self } = getPlayers();
    if (!song || !self) return;
    const dur = STAGES[self.stage].duration;
    try {
      const meta = await playSnippet(song, dur, 'snippet');
      state.metadataBySongId[song.id] = meta;
    } catch (err) {
      state.audioError = err.message || 'Audio playback failed.';
      render();
    }
    return;
  }

  if (action === 'play-full' && state.room) {
    if (state.playback.isPlaying && state.playback.mode === 'full') {
      stopPlayback();
      return;
    }
    const song = currentSong();
    if (!song) return;
    try {
      const meta = await playSnippet(song, 'full', 'full');
      state.metadataBySongId[song.id] = meta;
    } catch {
      showToast('Could not play full preview.');
    }
    return;
  }

  if (action === 'reveal-next' && state.room) {
    stopPlayback();
    await revealNextClip(state.room, state.playerId);
    showToast('Next clip unlocked!');
    return;
  }

  if (action === 'pick-song' && state.room) {
    const songId = target.getAttribute('data-song-id');
    if (!songId) return;
    stopPlayback();
    state.searchQuery = '';
    state.showSuggestions = false;
    const result = await submitGuess(state.room, state.playerId, songId);
    if (result.outcome === 'wrong') {
      state.shakeDeck = true;
      showToast(`Nope! Unlocked ${STAGES[result.nextStage].label} clip`);
      render();
      setTimeout(() => {
        state.shakeDeck = false;
        render();
      }, 360);
    } else if (result.outcome === 'correct') {
      showToast(`Spot on! +${result.points} pts`);
    } else if (result.outcome === 'missed') {
      showToast('Out of chances for this song!');
    }
    return;
  }

  if (action === 'give-up' && state.room) {
    stopPlayback();
    await giveUpRound(state.room, state.playerId);
    return;
  }

  if (action === 'next-round' && state.room) {
    stopPlayback();
    await advanceRound(state.room);
    return;
  }

  if (action === 'rematch' && state.room) {
    stopPlayback();
    await rematchRoom(state.room);
    return;
  }

  if (action === 'leave-room') {
    stopPlayback();
    if (state.unsub) {
      state.unsub();
      state.unsub = null;
    }
    state.room = null;
    state.lastRoundKey = null;
    state.error = '';
    render();
  }
});

appEl.addEventListener('input', (e) => {
  if (e.target.id === 'player-name-input') {
    state.playerName = e.target.value;
    return;
  }
  if (e.target.id === 'room-code-input') {
    state.joinCode = e.target.value.toUpperCase().slice(0, 4);
    e.target.value = state.joinCode;
    return;
  }
  if (e.target.id === 'song-search-input') {
    state.searchQuery = e.target.value;
    state.showSuggestions = true;
    state.selectedSuggestionIdx = 0;
    render();
  }
});

appEl.addEventListener('focusin', (e) => {
  if (isRestoringFocus) return;
  if (e.target.id === 'song-search-input' && !state.showSuggestions) {
    state.showSuggestions = true;
    render();
  }
});

appEl.addEventListener('keydown', (e) => {
  if (e.target.id !== 'song-search-input') return;
  const { self } = getPlayers();
  const wrongSet = new Set(self?.wrongGuesses || []);
  const matches = searchCatalog(state.searchQuery, wrongSet);

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    state.selectedSuggestionIdx = Math.min(matches.length - 1, state.selectedSuggestionIdx + 1);
    render();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    state.selectedSuggestionIdx = Math.max(0, state.selectedSuggestionIdx - 1);
    render();
  } else if (e.key === 'Enter' && matches.length > 0) {
    e.preventDefault();
    const chosen = matches[Math.min(state.selectedSuggestionIdx, matches.length - 1)];
    if (chosen) {
      const btn = appEl.querySelector(`[data-action="pick-song"][data-song-id="${chosen.id}"]`);
      btn?.click();
    }
  } else if (e.key === 'Escape') {
    state.showSuggestions = false;
    render();
  }
});

// Close suggestion dropdown when tapping outside
document.addEventListener('click', (e) => {
  if (!state.showSuggestions) return;
  if (!e.target.closest('.picker-card')) {
    state.showSuggestions = false;
    render();
  }
});

loadCatalog()
  .then(() => {
    render();
  })
  .catch((err) => {
    state.error = err.message || 'Could not load Bollywood song catalog.';
    render();
  });
