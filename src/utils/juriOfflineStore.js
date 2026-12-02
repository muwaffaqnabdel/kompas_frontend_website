/**
 * KOMPAS Juri Offline-Resilient Storage Utility
 * 1. Auto-save draft nilai per pasukan (localStorage) agar tidak hilang saat refresh/mati layar.
 * 2. Antrean offline submit skor (localStorage) + auto-sync saat koneksi kembali.
 * 3. Penyimpanan sementara rekaman audio evaluasi (IndexedDB) jika sinyal putus saat upload AI.
 */

const DRAFT_STORAGE_KEY = 'kompas_juri_score_drafts_v1';
const QUEUE_STORAGE_KEY = 'kompas_juri_offline_score_queue_v1';
const IDB_NAME = 'kompas_juri_offline_db_v1';
const IDB_STORE = 'pending_voice_notes';

function makeKey(eventId, participantId) {
  return `${eventId || 'evt'}::${participantId || 'team'}`;
}

export function isLikelyNetworkError(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (!err) return false;
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    err?.name === 'TypeError' ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('offline')
  );
}

// ============================================================================
// 1. SCORE DRAFTS (AUTO-SAVE PER KLIK ABA-ABA)
// ============================================================================
function readDraftMap() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeDraftMap(map) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export function saveScoreDraft(eventId, participantId, scores, currentIndex = 0) {
  if (!eventId || !participantId || !scores || typeof scores !== 'object') return;
  const filledKeys = Object.keys(scores).filter(
    (k) => scores[k] !== undefined && scores[k] !== null && scores[k] !== ''
  );
  const map = readDraftMap();
  const key = makeKey(eventId, participantId);
  if (filledKeys.length === 0) {
    delete map[key];
  } else {
    map[key] = {
      eventId,
      participantId,
      scores,
      currentIndex: Number(currentIndex) || 0,
      updatedAt: Date.now(),
    };
  }
  writeDraftMap(map);
}

export function getScoreDraft(eventId, participantId) {
  if (!eventId || !participantId) return null;
  const map = readDraftMap();
  return map[makeKey(eventId, participantId)] || null;
}

export function clearScoreDraft(eventId, participantId) {
  if (!eventId || !participantId) return;
  const map = readDraftMap();
  const key = makeKey(eventId, participantId);
  if (key in map) {
    delete map[key];
    writeDraftMap(map);
  }
}

export function getDraftParticipantIds(eventId) {
  if (!eventId) return new Set();
  const map = readDraftMap();
  const ids = new Set();
  Object.values(map).forEach((entry) => {
    if (entry?.eventId === eventId && entry?.participantId) {
      ids.add(entry.participantId);
    }
  });
  return ids;
}

// ============================================================================
// 2. OFFLINE SCORE SUBMISSION QUEUE (OUTBOX + AUTO-SYNC)
// ============================================================================
function readQueueList() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueueList(list) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export function getOfflineScoreQueue(eventId = null) {
  const all = readQueueList();
  if (!eventId) return all;
  return all.filter((item) => item.eventId === eventId);
}

export function enqueueOfflineScore(item) {
  if (!item?.eventId || !item?.participantId || !item?.scores) return [];
  const list = readQueueList();
  const filtered = list.filter(
    (entry) => !(entry.eventId === item.eventId && entry.participantId === item.participantId)
  );
  const next = [
    ...filtered,
    {
      eventId: item.eventId,
      participantId: item.participantId,
      school: item.school || item.teamName || 'Pasukan',
      teamName: item.teamName || item.school || 'Pasukan',
      scores: item.scores,
      totalScore: Number(item.totalScore) || 0,
      queuedAt: Date.now(),
    },
  ];
  writeQueueList(next);
  return next;
}

export function removeOfflineScore(eventId, participantId) {
  const list = readQueueList();
  const next = list.filter(
    (entry) => !(entry.eventId === eventId && entry.participantId === participantId)
  );
  writeQueueList(next);
  return next;
}

// ============================================================================
// 3. OFFLINE VOICE AUDIO QUEUE (INDEXEDDB — UNTUK BLOB REKAMAN SUARA)
// ============================================================================
function openAudioDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB'));
  });
}

export async function savePendingVoiceAudio(record) {
  if (!record?.eventId || !record?.participantId || !record?.blob) return false;
  try {
    const db = await openAudioDb();
    const key = makeKey(record.eventId, record.participantId);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({
        key,
        eventId: record.eventId,
        participantId: record.participantId,
        teamName: record.teamName || '',
        schoolName: record.schoolName || '',
        judgeCategory: record.judgeCategory || '',
        blob: record.blob,
        mimeType: record.mimeType || 'audio/webm',
        markers: Array.isArray(record.markers) ? record.markers : [],
        abaAbaNames: Array.isArray(record.abaAbaNames) ? record.abaAbaNames : [],
        savedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (err) {
    console.warn('[juriOfflineStore] Failed saving audio blob:', err);
    return false;
  }
}

export async function getPendingVoiceAudios(eventId = null) {
  try {
    const db = await openAudioDb();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!eventId) return rows;
    return rows.filter((r) => r.eventId === eventId);
  } catch {
    return [];
  }
}

export async function removePendingVoiceAudio(eventId, participantId) {
  try {
    const db = await openAudioDb();
    const key = makeKey(eventId, participantId);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

