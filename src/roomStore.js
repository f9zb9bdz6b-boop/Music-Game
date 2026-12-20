// Real-time multiplayer room store.
// Uses Firebase Firestore (onSnapshot) when firebaseConfig.js is configured,
// otherwise falls back seamlessly to BroadcastChannel + localStorage so two tabs
// on the same device can play immediately without setup.

import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig.js';
import { STAGES, pickRandomSongIds } from './songs.js';

const STORAGE_PREFIX = 'bvd_room_';
const PLAYER_ID_KEY = 'bvd_player_id';
const PLAYER_NAME_KEY = 'bvd_player_name';
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

let firestoreApi = null;
let db = null;
const localChannel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('bollywood_vinyl_duel') : null;
// In-memory listeners so updates also fire inside the same tab (BroadcastChannel/storage skip sender tab)
const localSubscribers = new Map();

function notifyLocalSubscribers(code, data) {
  const listeners = localSubscribers.get(code);
  if (!listeners) return;
  listeners.forEach((fn) => fn(data));
}

export function getBackendMode() {
  return isFirebaseConfigured() ? 'firebase' : 'local';
}

export function getOrCreatePlayerId() {
  let id = sessionStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    sessionStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export function getSavedPlayerName() {
  return localStorage.getItem(PLAYER_NAME_KEY) || '';
}

export function savePlayerName(name) {
  localStorage.setItem(PLAYER_NAME_KEY, name.trim());
}

export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
  }
  return code;
}

async function ensureFirestore() {
  if (!isFirebaseConfigured()) return null;
  if (db && firestoreApi) return { db, ...firestoreApi };

  const [appMod, fsMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'),
  ]);

  const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
  db = fsMod.getFirestore(app);
  firestoreApi = fsMod;
  return { db, ...firestoreApi };
}

function makeFreshPlayer(playerId, name) {
  return {
    id: playerId,
    name: name.trim().slice(0, 24) || 'Player',
    score: 0,
    stage: 0,
    roundStatus: 'playing', // 'playing' | 'correct' | 'missed'
    wrongGuesses: [],
    lastRoundPoints: 0,
    lastRoundStage: null,
    history: [],
    joinedAt: Date.now(),
  };
}

function readLocalRoom(code) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + code);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalRoom(code, data) {
  localStorage.setItem(STORAGE_PREFIX + code, JSON.stringify(data));
  notifyLocalSubscribers(code, data);
  if (localChannel) {
    localChannel.postMessage({ type: 'room_update', code, data });
  }
}

export async function createRoom({ playerId, playerName, totalRounds = 10 }) {
  const code = generateRoomCode();
  const safeRounds = [5, 10, 15].includes(Number(totalRounds)) ? Number(totalRounds) : 10;
  const room = {
    code,
    status: 'lobby', // 'lobby' | 'playing' | 'reveal' | 'finished'
    totalRounds: safeRounds,
    currentRound: 0,
    songIds: pickRandomSongIds(safeRounds),
    hostId: playerId,
    updatedAt: Date.now(),
    players: {
      [playerId]: makeFreshPlayer(playerId, playerName),
    },
  };

  const fs = await ensureFirestore();
  if (fs) {
    await fs.setDoc(fs.doc(fs.db, 'rooms', code), room);
  } else {
    writeLocalRoom(code, room);
  }
  return room;
}

export async function joinRoom({ code, playerId, playerName }) {
  const roomCode = code.trim().toUpperCase();
  if (roomCode.length !== 4) {
    throw new Error('Room code must be 4 characters.');
  }

  const fs = await ensureFirestore();
  if (fs) {
    const ref = fs.doc(fs.db, 'rooms', roomCode);
    const snap = await fs.getDoc(ref);
    if (!snap.exists()) {
      throw new Error(`Room "${roomCode}" not found. Check the code and try again.`);
    }
    const room = snap.data();
    const existingPlayers = Object.keys(room.players || {});
    if (!room.players?.[playerId] && existingPlayers.length >= 2) {
      throw new Error('This room already has 2 players.');
    }
    const playerData = room.players?.[playerId] || makeFreshPlayer(playerId, playerName);
    if (playerName.trim()) {
      playerData.name = playerName.trim().slice(0, 24);
    }
    await fs.updateDoc(ref, {
      [`players.${playerId}`]: playerData,
      updatedAt: Date.now(),
    });
    return { ...room, players: { ...room.players, [playerId]: playerData } };
  }

  const room = readLocalRoom(roomCode);
  if (!room) {
    throw new Error(`Room "${roomCode}" not found (local mode only sees tabs in this browser).`);
  }
  const existingPlayers = Object.keys(room.players || {});
  if (!room.players?.[playerId] && existingPlayers.length >= 2) {
    throw new Error('This room already has 2 players.');
  }
  const playerData = room.players?.[playerId] || makeFreshPlayer(playerId, playerName);
  if (playerName.trim()) {
    playerData.name = playerName.trim().slice(0, 24);
  }
  room.players[playerId] = playerData;
  room.updatedAt = Date.now();
  writeLocalRoom(roomCode, room);
  return room;
}

export function subscribeToRoom(code, callback, onError) {
  const roomCode = code.trim().toUpperCase();
  let unsubFirestore = null;
  let cancelled = false;

  if (isFirebaseConfigured()) {
    ensureFirestore()
      .then((fs) => {
        if (cancelled || !fs) return;
        const ref = fs.doc(fs.db, 'rooms', roomCode);
        unsubFirestore = fs.onSnapshot(
          ref,
          (snap) => {
            if (snap.exists()) {
              callback(snap.data());
            } else if (onError) {
              onError(new Error('Room no longer exists.'));
            }
          },
          (err) => {
            if (onError) onError(err);
          }
        );
      })
      .catch((err) => {
        if (onError) onError(err);
      });

    return () => {
      cancelled = true;
      if (unsubFirestore) unsubFirestore();
    };
  }

  // Local mode subscription (same-tab + cross-tab)
  if (!localSubscribers.has(roomCode)) {
    localSubscribers.set(roomCode, new Set());
  }
  localSubscribers.get(roomCode).add(callback);

  const current = readLocalRoom(roomCode);
  if (current) callback(current);

  const onStorage = (e) => {
    if (e.key === STORAGE_PREFIX + roomCode && e.newValue) {
      callback(JSON.parse(e.newValue));
    }
  };
  const onMessage = (e) => {
    if (e.data?.type === 'room_update' && e.data.code === roomCode) {
      callback(e.data.data);
    }
  };

  window.addEventListener('storage', onStorage);
  if (localChannel) localChannel.addEventListener('message', onMessage);

  return () => {
    cancelled = true;
    const set = localSubscribers.get(roomCode);
    if (set) {
      set.delete(callback);
      if (set.size === 0) localSubscribers.delete(roomCode);
    }
    window.removeEventListener('storage', onStorage);
    if (localChannel) localChannel.removeEventListener('message', onMessage);
  };
}

async function applyRoomPatch(code, updater, firestorePatchBuilder) {
  const fs = await ensureFirestore();
  if (fs) {
    const ref = fs.doc(fs.db, 'rooms', code);
    const patch = firestorePatchBuilder();
    await fs.updateDoc(ref, { ...patch, updatedAt: Date.now() });
    return;
  }
  const room = readLocalRoom(code);
  if (!room) return;
  updater(room);
  room.updatedAt = Date.now();
  writeLocalRoom(code, room);
}

export async function startGame(room) {
  const resetPlayers = {};
  Object.values(room.players || {}).forEach((p) => {
    resetPlayers[p.id] = {
      ...p,
      score: 0,
      stage: 0,
      roundStatus: 'playing',
      wrongGuesses: [],
      lastRoundPoints: 0,
      lastRoundStage: null,
      history: [],
    };
  });

  await applyRoomPatch(
    room.code,
    (draft) => {
      draft.status = 'playing';
      draft.currentRound = 0;
      draft.players = resetPlayers;
    },
    () => ({
      status: 'playing',
      currentRound: 0,
      players: resetPlayers,
    })
  );
}

export async function revealNextClip(room, playerId) {
  const player = room.players?.[playerId];
  if (!player || player.roundStatus !== 'playing') return;

  const maxStage = STAGES.length - 1;
  if (player.stage >= maxStage) return;

  const nextStage = player.stage + 1;
  const updatedPlayer = { ...player, stage: nextStage };

  await applyRoomPatch(
    room.code,
    (draft) => {
      draft.players[playerId] = updatedPlayer;
    },
    () => ({ [`players.${playerId}`]: updatedPlayer })
  );
}

export async function submitGuess(room, playerId, guessedSongId) {
  const player = room.players?.[playerId];
  if (!player || player.roundStatus !== 'playing') return { outcome: 'ignored' };

  const targetSongId = room.songIds[room.currentRound];
  const isCorrect = guessedSongId === targetSongId;
  const maxStage = STAGES.length - 1;

  let updatedPlayer;
  let outcome;

  if (isCorrect) {
    const pts = STAGES[player.stage].points;
    updatedPlayer = {
      ...player,
      score: (player.score || 0) + pts,
      roundStatus: 'correct',
      lastRoundPoints: pts,
      lastRoundStage: player.stage,
      history: [
        ...(player.history || []),
        {
          round: room.currentRound,
          songId: targetSongId,
          correct: true,
          stage: player.stage,
          points: pts,
        },
      ],
    };
    outcome = 'correct';
  } else if (player.stage >= maxStage) {
    updatedPlayer = {
      ...player,
      roundStatus: 'missed',
      wrongGuesses: [...(player.wrongGuesses || []), guessedSongId],
      lastRoundPoints: 0,
      lastRoundStage: null,
      history: [
        ...(player.history || []),
        {
          round: room.currentRound,
          songId: targetSongId,
          correct: false,
          stage: player.stage,
          points: 0,
        },
      ],
    };
    outcome = 'missed';
  } else {
    updatedPlayer = {
      ...player,
      stage: player.stage + 1,
      wrongGuesses: [...(player.wrongGuesses || []), guessedSongId],
    };
    outcome = 'wrong';
  }

  // Check if all players in the room have now finished this round
  const simulatedPlayers = { ...room.players, [playerId]: updatedPlayer };
  const playerList = Object.values(simulatedPlayers);
  const allDone =
    playerList.length > 0 && playerList.every((p) => p.roundStatus !== 'playing');

  await applyRoomPatch(
    room.code,
    (draft) => {
      draft.players[playerId] = updatedPlayer;
      if (allDone) {
        draft.status = 'reveal';
      }
    },
    () => {
      const patch = { [`players.${playerId}`]: updatedPlayer };
      if (allDone) patch.status = 'reveal';
      return patch;
    }
  );

  return { outcome, points: updatedPlayer.lastRoundPoints, nextStage: updatedPlayer.stage };
}

export async function giveUpRound(room, playerId) {
  const player = room.players?.[playerId];
  if (!player || player.roundStatus !== 'playing') return;

  const targetSongId = room.songIds[room.currentRound];
  const updatedPlayer = {
    ...player,
    roundStatus: 'missed',
    lastRoundPoints: 0,
    lastRoundStage: null,
    history: [
      ...(player.history || []),
      {
        round: room.currentRound,
        songId: targetSongId,
        correct: false,
        stage: player.stage,
        points: 0,
      },
    ],
  };

  const simulatedPlayers = { ...room.players, [playerId]: updatedPlayer };
  const allDone = Object.values(simulatedPlayers).every((p) => p.roundStatus !== 'playing');

  await applyRoomPatch(
    room.code,
    (draft) => {
      draft.players[playerId] = updatedPlayer;
      if (allDone) draft.status = 'reveal';
    },
    () => {
      const patch = { [`players.${playerId}`]: updatedPlayer };
      if (allDone) patch.status = 'reveal';
      return patch;
    }
  );
}

export async function advanceRound(room) {
  const nextRound = room.currentRound + 1;
  if (nextRound >= room.songIds.length) {
    await applyRoomPatch(
      room.code,
      (draft) => {
        draft.status = 'finished';
      },
      () => ({ status: 'finished' })
    );
    return;
  }

  const resetPlayers = {};
  Object.values(room.players || {}).forEach((p) => {
    resetPlayers[p.id] = {
      ...p,
      stage: 0,
      roundStatus: 'playing',
      wrongGuesses: [],
      lastRoundPoints: 0,
      lastRoundStage: null,
    };
  });

  await applyRoomPatch(
    room.code,
    (draft) => {
      draft.currentRound = nextRound;
      draft.status = 'playing';
      draft.players = resetPlayers;
    },
    () => ({
      currentRound: nextRound,
      status: 'playing',
      players: resetPlayers,
    })
  );
}

export async function rematchRoom(room) {
  const newSongIds = pickRandomSongIds(room.totalRounds);
  const resetPlayers = {};
  Object.values(room.players || {}).forEach((p) => {
    resetPlayers[p.id] = {
      ...p,
      score: 0,
      stage: 0,
      roundStatus: 'playing',
      wrongGuesses: [],
      lastRoundPoints: 0,
      lastRoundStage: null,
      history: [],
    };
  });

  await applyRoomPatch(
    room.code,
    (draft) => {
      draft.songIds = newSongIds;
      draft.currentRound = 0;
      draft.status = 'playing';
      draft.players = resetPlayers;
    },
    () => ({
      songIds: newSongIds,
      currentRound: 0,
      status: 'playing',
      players: resetPlayers,
    })
  );
}
