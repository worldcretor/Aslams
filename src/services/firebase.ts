import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  initializeFirestore,
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy,
  getDocFromServer,
  increment,
  Firestore
} from 'firebase/firestore';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { Song, SongRequest, SongDedication, UserPlaylist, LivePresenceStats, WhatsAppSyncConfig } from '../types';
import { saveCustomSong, getAllCustomSongs, getCustomSongBlob, formatBytes } from './dbStorage';
import { compressAudioForRadio } from '../utils/audioCompressor';

export const ADMIN_EMAIL = 'aslamktmohammed40@gmail.com';

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore safely with database ID and auto-detect long polling
let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
  }, firebaseConfig.firestoreDatabaseId);
} catch {
  firestoreInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db: Firestore = firestoreInstance;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.info('Firestore Info: ', JSON.stringify(errInfo));
  return errInfo;
}

/**
 * Validate Connection to Firestore safely without blocking app startup
 */
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch {
    // Offline or connection in progress - Firestore will transparently use offline cache and sync
    return false;
  }
}

/**
 * Check if the given user is the designated super admin
 */
export function isUserAdmin(user: User | null): boolean {
  if (!user) return false;
  if (user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  return false;
}

// Convert Blob to pure Base64 string
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = (reader.result as string) || '';
      const base64Data = res.includes(',') ? res.split(',')[1] : res;
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function inferAudioMimeType(fileName?: string, explicitType?: string): string {
  if (explicitType && explicitType.startsWith('audio/')) return explicitType;
  const ext = (fileName || '').toLowerCase().split('.').pop() || '';
  switch (ext) {
    case 'm4a':
    case 'mp4':
      return 'audio/mp4';
    case 'aac':
      return 'audio/aac';
    case 'ogg':
    case 'oga':
    case 'opus':
      return 'audio/ogg';
    case 'wav':
      return 'audio/wav';
    case 'webm':
      return 'audio/webm';
    case 'flac':
      return 'audio/flac';
    case 'mp3':
    default:
      return 'audio/mpeg';
  }
}

function sniffAudioMimeType(head: Uint8Array, fallback: string): string {
  if (head.length < 4) return fallback;
  // "ID3" or MP3 frame sync
  if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) return 'audio/mpeg';
  if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return 'audio/mpeg';
  // "OggS"
  if (head[0] === 0x4f && head[1] === 0x67 && head[2] === 0x67 && head[3] === 0x53) return 'audio/ogg';
  // "RIFF" (WAV)
  if (head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46) return 'audio/wav';
  // "fLaC"
  if (head[0] === 0x66 && head[1] === 0x4c && head[2] === 0x61 && head[3] === 0x43) return 'audio/flac';
  // WebM / Matroska EBML header
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return 'audio/webm';
  // MP4 / M4A ("ftyp" at offset 4)
  if (
    head.length >= 8 &&
    head[4] === 0x66 &&
    head[5] === 0x74 &&
    head[6] === 0x79 &&
    head[7] === 0x70
  ) {
    return 'audio/mp4';
  }
  return fallback;
}

// Convert Base64 string to Blob safely with robust padding, MIME sniffing & error fallback
function base64ToBlob(base64String: string, mimeType: string = 'audio/mpeg'): Blob {
  try {
    if (!base64String || typeof base64String !== 'string') {
      return new Blob([], { type: mimeType });
    }

    let cleanB64 = base64String.trim();
    let type = mimeType;

    if (cleanB64.startsWith('data:')) {
      const match = cleanB64.match(/^data:([^;]+);base64,(.*)$/s);
      if (match) {
        type = match[1];
        cleanB64 = match[2];
      } else {
        const idx = cleanB64.indexOf(',');
        if (idx !== -1) {
          cleanB64 = cleanB64.slice(idx + 1);
        }
      }
    }

    // Replace URL-safe base64 chars and remove all non-base64 characters
    cleanB64 = cleanB64
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .replace(/[^A-Za-z0-9+/=]/g, '');

    // Correct missing base64 padding '='
    const remainder = cleanB64.length % 4;
    if (remainder === 2) {
      cleanB64 += '==';
    } else if (remainder === 3) {
      cleanB64 += '=';
    } else if (remainder === 1) {
      cleanB64 = cleanB64.slice(0, -1);
    }

    if (!cleanB64) {
      return new Blob([], { type: type || 'audio/mpeg' });
    }

    let byteCharacters = '';
    try {
      byteCharacters = atob(cleanB64);
    } catch {
      // Decode character by character if string is partially irregular
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      let buffer = 0;
      let bits = 0;
      const bytes: number[] = [];

      for (let i = 0; i < cleanB64.length; i++) {
        const val = chars.indexOf(cleanB64.charAt(i));
        if (val >= 0) {
          buffer = (buffer << 6) | val;
          bits += 6;
          if (bits >= 8) {
            bits -= 8;
            bytes.push((buffer >> bits) & 0xff);
          }
        }
      }
      const arr = new Uint8Array(bytes);
      const detectedType = sniffAudioMimeType(arr.subarray(0, 12), type || 'audio/mpeg');
      return new Blob([arr], { type: detectedType });
    }

    const sliceSize = 1024 * 256; // 256KB chunks
    const byteArrays: Uint8Array[] = [];

    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
      const slice = byteCharacters.slice(offset, offset + sliceSize);
      const byteNumbers = new Uint8Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i) & 0xff;
      }
      byteArrays.push(byteNumbers);
    }

    const detectedType =
      byteArrays.length > 0
        ? sniffAudioMimeType(byteArrays[0].subarray(0, 12), type || 'audio/mpeg')
        : type || 'audio/mpeg';

    return new Blob(byteArrays, { type: detectedType });
  } catch (err) {
    console.warn('base64ToBlob recovery notice:', err);
    return new Blob([], { type: mimeType });
  }
}

// 900KB per Firestore chunk — safe headroom under 1MiB limit with fewer round trips
const CHUNK_SIZE = 900 * 1024;
// 3 parallel HTTP/2 REST streams upload chunks concurrently without SDK long-polling head-of-line blocking
const UPLOAD_CONCURRENCY = 3;
const COMPRESS_THRESHOLD_BYTES = 900 * 1024;
const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

function formatSpeed(bytesPerSec: number): string {
  if (!isFinite(bytesPerSec) || bytesPerSec <= 0) return '';
  if (bytesPerSec >= 1024 * 1024) {
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
  }
  return `${Math.round(bytesPerSec / 1024)} KB/s`;
}

function formatEta(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0.5) return '';
  const rounded = Math.ceil(seconds);
  if (rounded >= 60) {
    const mins = Math.floor(rounded / 60);
    const secs = rounded % 60;
    return `~${mins}m ${secs}s`;
  }
  return `~${rounded}s`;
}

function formatDurationMMSS(seconds: number): string {
  const safe = Math.max(1, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Resilient Firestore write helper with fast transient retry and safe backoff for resource-exhausted
 */
async function writeWithRetry<T>(fn: () => Promise<T>, maxRetries = 5, initialDelay = 200): Promise<T> {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await fn();
    } catch (err: any) {
      attempt++;
      const isResourceExhausted =
        err?.code === 'resource-exhausted' ||
        err?.message?.includes('resource-exhausted') ||
        err?.message?.includes('Write stream exhausted');

      if (attempt >= maxRetries) {
        throw err;
      }

      const delay = isResourceExhausted
        ? 1200 * Math.pow(1.6, attempt - 1)
        : initialDelay * Math.pow(1.8, attempt - 1);

      console.warn(`Firestore write attempt ${attempt} paused (${Math.round(delay)}ms):`, err?.message || err);
      await new Promise(res => setTimeout(res, delay));
    }
  }
  throw new Error('Write failed after retries');
}

/**
 * Upload a single audio chunk document via direct Firestore REST API using XMLHttpRequest
 * for true parallel HTTP/2 transport and live byte-level upload progress.
 * Automatically falls back to the Firestore JS SDK if REST fails for any reason.
 */
async function uploadChunkViaRest(
  documentPath: string,
  index: number,
  chunkData: string,
  ownerField: 'songId' | 'requestId',
  ownerId: string,
  idToken: string | null,
  onBytesUploaded: (loadedBytes: number) => void
): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const url = `${FIRESTORE_REST_BASE}/${documentPath}`;
      const body = JSON.stringify({
        fields: {
          index: { integerValue: String(index) },
          data: { stringValue: chunkData },
          [ownerField]: { stringValue: ownerId }
        }
      });

      const xhr = new XMLHttpRequest();
      xhr.open('PATCH', url, true);
      xhr.timeout = 45000;
      xhr.setRequestHeader('Content-Type', 'application/json');
      if (idToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);
      }

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && evt.loaded >= 0) {
          onBytesUploaded(evt.loaded);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onBytesUploaded(body.length);
          resolve(true);
        } else {
          console.warn(`REST chunk write returned HTTP ${xhr.status}, falling back to SDK`);
          resolve(false);
        }
      };

      xhr.onerror = () => resolve(false);
      xhr.ontimeout = () => resolve(false);
      xhr.send(body);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Upload base64 audio chunks concurrently over direct HTTP/2 REST streams with live
 * byte-level speed & ETA reporting, falling back transparently to Firestore SDK writes.
 */
async function uploadChunksFastParallel(
  parentCollection: 'songs' | 'song_requests',
  ownerField: 'songId' | 'requestId',
  ownerId: string,
  base64Data: string,
  totalRawBytes: number,
  onProgress: (info: { fraction: number; bytesPerSec: number; etaSec: number; doneChunks: number; totalChunks: number }) => void
): Promise<number> {
  const totalLength = base64Data.length;
  const totalChunks = Math.max(1, Math.ceil(totalLength / CHUNK_SIZE));
  const chunkSizes = Array.from({ length: totalChunks }, (_, i) => {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, totalLength);
    return end - start + 180;
  });
  const totalPayloadBytes = chunkSizes.reduce((acc, s) => acc + s, 0);
  const loadedPerChunk = new Array<number>(totalChunks).fill(0);

  let idToken: string | null = null;
  try {
    if (auth.currentUser) {
      idToken = await auth.currentUser.getIdToken();
    }
  } catch {
    idToken = null;
  }

  let nextIndex = 0;
  let completedChunks = 0;
  let lastEmitAt = 0;
  const startedAt = performance.now();

  const emitProgress = (force = false) => {
    const now = performance.now();
    if (!force && now - lastEmitAt < 120) return;
    lastEmitAt = now;

    const loadedPayload = loadedPerChunk.reduce((acc, v, idx) => acc + Math.min(v, chunkSizes[idx]), 0);
    const fraction = Math.max(0, Math.min(1, loadedPayload / Math.max(1, totalPayloadBytes)));
    const elapsedSec = Math.max(0.1, (now - startedAt) / 1000);
    const bytesPerSec = (fraction * totalRawBytes) / elapsedSec;
    const remainingBytes = (1 - fraction) * totalRawBytes;
    const etaSec = bytesPerSec > 0 ? remainingBytes / bytesPerSec : 0;

    onProgress({
      fraction,
      bytesPerSec,
      etaSec,
      doneChunks: completedChunks,
      totalChunks
    });
  };

  const workerCount = Math.min(UPLOAD_CONCURRENCY, totalChunks);

  const worker = async () => {
    while (true) {
      const idx = nextIndex++;
      if (idx >= totalChunks) return;

      const start = idx * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, totalLength);
      const chunkData = base64Data.slice(start, end);
      const docPath = `${parentCollection}/${ownerId}/chunks/chunk_${idx}`;

      const uploadedViaRest = await uploadChunkViaRest(
        docPath,
        idx,
        chunkData,
        ownerField,
        ownerId,
        idToken,
        (loaded) => {
          loadedPerChunk[idx] = Math.max(loadedPerChunk[idx], loaded);
          emitProgress(false);
        }
      );

      if (!uploadedViaRest) {
        const chunkDocRef = doc(db, parentCollection, ownerId, 'chunks', `chunk_${idx}`);
        await writeWithRetry(async () => {
          await setDoc(chunkDocRef, {
            index: idx,
            data: chunkData,
            [ownerField]: ownerId
          });
        });
      }

      loadedPerChunk[idx] = chunkSizes[idx];
      completedChunks++;
      emitProgress(true);
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return totalChunks;
}

/**
 * Upload song metadata and audio binary to Cloud Firestore
 */
export async function uploadSongToCloud(
  song: Song,
  audioFile: Blob,
  uploaderEmail: string,
  onProgress?: (msg: string) => void
): Promise<void> {
  // Fast adaptive client-side radio compression (e.g. 10 MB -> ~0.9-1.5 MB = 1-2 chunks!)
  let uploadBlob = audioFile;
  let sizeSummary = '';
  let resolvedDurationSec = song.durationSec || 180;
  let resolvedDurationFormatted = song.durationFormatted || formatDurationMMSS(resolvedDurationSec);
  let finalMime = inferAudioMimeType(song.fileName, audioFile.type || song.mimeType);

  if (audioFile.size > COMPRESS_THRESHOLD_BYTES) {
    onProgress?.(`Optimizing ${formatBytes(audioFile.size)}... (4%)`);
    const result = await compressAudioForRadio(audioFile, (pct) => {
      const scaled = Math.max(4, Math.min(28, Math.round(pct * 0.28)));
      onProgress?.(`Optimizing ${scaled}%...`);
    });
    uploadBlob = result.blob;
    if (result.durationSec && result.durationSec > 0) {
      resolvedDurationSec = result.durationSec;
      resolvedDurationFormatted = formatDurationMMSS(result.durationSec);
    }
    if (result.wasCompressed) {
      finalMime = 'audio/mpeg';
      sizeSummary = `${formatBytes(result.originalBytes)} → ${formatBytes(result.finalBytes)} · `;
    }
  }

  // Instantly cache compressed blob locally in memory & IndexedDB in parallel
  try {
    const localUrl = URL.createObjectURL(uploadBlob);
    cloudAudioUrlCache.set(song.id, localUrl);
  } catch {}
  const updatedFileSizeFormatted = formatBytes(uploadBlob.size);
  const songForCache: Song = {
    ...song,
    durationSec: resolvedDurationSec,
    durationFormatted: resolvedDurationFormatted,
    fileSizeFormatted: updatedFileSizeFormatted,
    mimeType: finalMime,
  };
  const localCachePromise = saveCustomSong(songForCache, uploadBlob, song.fileName || 'audio.mp3').catch((err) => {
    console.warn('Local caching skipped:', err);
  });

  const base64 = await blobToBase64(uploadBlob);
  const rawBytes = uploadBlob.size || Math.round(base64.length * 0.75);
  const uploadStartPct = audioFile.size > COMPRESS_THRESHOLD_BYTES ? 28 : 5;
  const uploadSpanPct = 96 - uploadStartPct;

  // Upload audio chunks in parallel FIRST so listeners never see an incomplete unplayable song
  onProgress?.(`${sizeSummary}Uploading ${uploadStartPct}%`);
  let totalChunks = 1;
  try {
    totalChunks = await uploadChunksFastParallel(
      'songs',
      'songId',
      song.id,
      base64,
      rawBytes,
      ({ fraction, bytesPerSec, etaSec }) => {
        const percent = Math.min(96, Math.round(uploadStartPct + fraction * uploadSpanPct));
        const speedText = formatSpeed(bytesPerSec);
        const etaText = formatEta(etaSec);
        const parts = [`${sizeSummary}${percent}%`];
        if (speedText) parts.push(speedText);
        if (etaText && percent < 95) parts.push(`${etaText} left`);
        onProgress?.(parts.join(' · '));
      }
    );
  } catch (err: any) {
    handleFirestoreError(err, OperationType.WRITE, `songs/${song.id}/chunks`);
    throw new Error(`Cloud audio chunk upload failed: ${err?.message || err}`);
  }

  // Publish metadata once all audio chunks are safely stored
  onProgress?.(`${sizeSummary}Finalizing (98%)`);
  const songDocRef = doc(db, 'songs', song.id);

  try {
    await writeWithRetry(async () => {
      await setDoc(songDocRef, {
        id: song.id,
        titleMl: song.titleMl || 'മദ്ഹ് ഗാനം',
        titleEn: song.titleEn || 'Madh Song',
        munshid: song.munshid || 'മുൻഷിദ്',
        munshidEn: song.munshidEn || 'Munshid',
        category: song.category || 'classic-madh',
        durationSec: resolvedDurationSec,
        durationFormatted: resolvedDurationFormatted,
        lyrics: song.lyrics || [{ ml: song.titleMl, en: song.titleEn }],
        spiritualMeaning: song.spiritualMeaning || '',
        spiritualMeaningEn: song.spiritualMeaningEn || '',
        scaleType: song.scaleType || 'bayati',
        tempoBpm: song.tempoBpm || 90,
        rhythmStyle: song.rhythmStyle || 'daff_fast',
        notesSequence: song.notesSequence || [60, 62, 64, 65, 67, 69, 71, 72],
        tags: song.tags || ['admin', 'madh'],
        fileName: song.fileName || `${song.titleEn}.mp3`,
        fileSizeFormatted: updatedFileSizeFormatted,
        mimeType: finalMime,
        totalChunks,
        uploadedBy: uploaderEmail || ADMIN_EMAIL,
        uploadedAt: song.uploadedAt || Date.now(),
        isCustomUploaded: true
      }, { merge: true });
    });
  } catch (err: any) {
    handleFirestoreError(err, OperationType.WRITE, `songs/${song.id}`);
    throw new Error(`Cloud metadata upload failed: ${err?.message || err}`);
  }

  await localCachePromise;
  onProgress?.('Upload complete (100%)');
}

// In-memory cache of resolved audio Object URLs from Cloud
export const cloudAudioUrlCache = new Map<string, string>();

/**
 * Fetch and assemble audio Blob for a cloud song (checks Memory & IndexedDB first, then Firestore)
 */
export async function getCloudSongAudioUrl(song: Song, forceRefresh: boolean = false): Promise<string | undefined> {
  if (forceRefresh) {
    cloudAudioUrlCache.delete(song.id);
  }

  // 1. If already in memory cache
  if (!forceRefresh && cloudAudioUrlCache.has(song.id)) {
    return cloudAudioUrlCache.get(song.id);
  }

  // 2. If already has direct audioUrl (skip blob URL when force-refreshing)
  if (song.audioUrl && (!forceRefresh || !song.audioUrl.startsWith('blob:'))) {
    cloudAudioUrlCache.set(song.id, song.audioUrl);
    return song.audioUrl;
  }

  // 3. Check local IndexedDB first (instant on same device)
  if (!forceRefresh) {
    try {
      const local = await getCustomSongBlob(song.id);
      if (local && local.url) {
        cloudAudioUrlCache.set(song.id, local.url);
        return local.url;
      }
    } catch (err) {
      console.warn('IndexedDB check notice:', err);
    }
  }

  // 4. Fetch chunks from Firestore
  try {
    const chunksRef = collection(db, 'songs', song.id, 'chunks');
    const chunkSnapshots = await getDocs(chunksRef);
    if (chunkSnapshots.empty) {
      console.warn('No audio chunks found in Firestore for song:', song.id);
      return undefined;
    }

    const chunksList: { index: number; data: string }[] = [];
    chunkSnapshots.forEach(snap => {
      const d = snap.data() as { index?: number | string; data?: string };
      if (typeof d.data === 'string' && d.data.length > 0) {
        chunksList.push({
          index: Number.isFinite(Number(d.index)) ? Number(d.index) : 0,
          data: d.data
        });
      }
    });

    if (chunksList.length === 0) return undefined;
    chunksList.sort((a, b) => a.index - b.index);
    const fullBase64 = chunksList.map(c => c.data).join('');
    if (!fullBase64) return undefined;

    const preferredMime = inferAudioMimeType(song.fileName, song.mimeType);
    const blob = base64ToBlob(fullBase64, preferredMime);
    if (!blob || blob.size === 0) return undefined;
    const objectUrl = URL.createObjectURL(blob);

    cloudAudioUrlCache.set(song.id, objectUrl);

    // Save to IndexedDB for offline and fast reloads
    try {
      await saveCustomSong({ ...song, audioUrl: undefined, mimeType: blob.type || preferredMime }, blob, song.fileName || `${song.titleEn}.mp3`);
    } catch {}

    return objectUrl;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `songs/${song.id}/chunks`);
    return undefined;
  }
}

/**
 * Delete a song and its chunks from Firestore
 */
export async function deleteSongFromCloud(songId: string): Promise<void> {
  // Delete chunks
  try {
    const chunksRef = collection(db, 'songs', songId, 'chunks');
    const chunkSnapshots = await getDocs(chunksRef);
    for (const snap of chunkSnapshots.docs) {
      await deleteDoc(snap.ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `songs/${songId}/chunks`);
  }

  // Delete song doc
  const songDocRef = doc(db, 'songs', songId);
  try {
    await deleteDoc(songDocRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `songs/${songId}`);
  }

  // Clear memory cache
  if (cloudAudioUrlCache.has(songId)) {
    const url = cloudAudioUrlCache.get(songId);
    if (url) URL.revokeObjectURL(url);
    cloudAudioUrlCache.delete(songId);
  }
}

/**
 * Update metadata in Firestore
 */
export async function updateSongInCloud(song: Song): Promise<void> {
  const songDocRef = doc(db, 'songs', song.id);
  try {
    await setDoc(songDocRef, {
      titleMl: song.titleMl,
      titleEn: song.titleEn,
      munshid: song.munshid,
      munshidEn: song.munshidEn,
      category: song.category,
      lyrics: song.lyrics || [],
      spiritualMeaning: song.spiritualMeaning || '',
      spiritualMeaningEn: song.spiritualMeaningEn || '',
      tags: song.tags || []
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `songs/${song.id}`);
  }
}

/**
 * Subscribe to Cloud Songs real-time updates with resilient error and offline handling
 */
export function subscribeToCloudSongs(onUpdate: (songs: Song[]) => void): () => void {
  const songsPath = 'songs';
  // Query all songs in the collection without forcing a composite index
  const q = query(collection(db, songsPath));
  
  return onSnapshot(q, (snapshot) => {
    const cloudSongs: Song[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      const song: Song = {
        id: data.id || docSnap.id,
        titleMl: data.titleMl || 'മദ്ഹ് ഗാനം',
        titleEn: data.titleEn || 'Madh Song',
        munshid: data.munshid || 'മുൻഷിദ്',
        munshidEn: data.munshidEn || 'Munshid',
        category: data.category || 'classic-madh',
        durationSec: data.durationSec || 180,
        durationFormatted: data.durationFormatted || '03:00',
        scaleType: data.scaleType || 'bayati',
        tempoBpm: data.tempoBpm || 90,
        rhythmStyle: data.rhythmStyle || 'daff_fast',
        notesSequence: data.notesSequence || [60, 62, 64, 65, 67, 69, 71, 72],
        lyrics: data.lyrics || [{ ml: data.titleMl, en: data.titleEn }],
        spiritualMeaning: data.spiritualMeaning || '',
        spiritualMeaningEn: data.spiritualMeaningEn || '',
        tags: data.tags || ['admin', 'madh'],
        isCustomUploaded: true,
        audioUrl: typeof data.audioUrl === 'string' && data.audioUrl.length > 0 ? data.audioUrl : undefined,
        mimeType: typeof data.mimeType === 'string' && data.mimeType.length > 0 ? data.mimeType : undefined,
        fileName: data.fileName || '',
        fileSizeFormatted: data.fileSizeFormatted || '',
        uploadedAt: data.uploadedAt || Date.now(),
        playCount: typeof data.playCount === 'number' && isFinite(data.playCount) && data.playCount >= 0
          ? Math.floor(data.playCount)
          : 0,
      };
      cloudSongs.push(song);
    });

    // Sort by upload date descending in memory
    cloudSongs.sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0));

    onUpdate(cloudSongs);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, songsPath);
  });
}

// Throttle per-song play increments to avoid double-counting rapid restarts/switches
const lastSongPlayRecordedAt = new Map<string, number>();

/**
 * Atomically increment a song's total play/view count in Firestore.
 * Uses a 10-second per-song cooldown so accidental double-taps don't inflate counts or waste writes.
 */
export async function recordSongPlay(songId: string): Promise<void> {
  if (!songId) return;
  const now = Date.now();
  const prev = lastSongPlayRecordedAt.get(songId) || 0;
  if (now - prev < 10000) return;
  lastSongPlayRecordedAt.set(songId, now);

  try {
    const songRef = doc(db, 'songs', songId);
    await setDoc(songRef, { playCount: increment(1) }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `songs/${songId}`);
  }
}

// Helper to split a large base64 string into chunk array
function splitIntoChunks(str: string, size: number): string[] {
  const numChunks = Math.ceil(str.length / size);
  const chunks = new Array(numChunks);
  for (let i = 0, o = 0; i < numChunks; ++i, o += size) {
    chunks[i] = str.substr(o, size);
  }
  return chunks;
}

/**
 * =========================================================================
 * User Song Requests & Submissions to Admin
 * =========================================================================
 */

/**
 * Save user song request & optional audio chunks to Firestore
 */
export async function saveSongRequestToCloud(
  request: SongRequest,
  audioBlob?: Blob | null,
  onProgress?: (percent: number) => void
): Promise<void> {
  const reqDocRef = doc(db, 'song_requests', request.id);

  let chunkCount = 0;
  let finalFileSizeFormatted = request.fileSizeFormatted || '';
  if (audioBlob) {
    let uploadBlob = audioBlob;
    const willCompress = audioBlob.size > COMPRESS_THRESHOLD_BYTES;
    if (willCompress) {
      const result = await compressAudioForRadio(audioBlob, (pct) => {
        if (onProgress) onProgress(Math.round(pct * 0.25));
      });
      uploadBlob = result.blob;
      finalFileSizeFormatted = formatBytes(uploadBlob.size);
    }

    const base64Data = await blobToBase64(uploadBlob);
    const rawBytes = uploadBlob.size || Math.round(base64Data.length * 0.75);
    const startPct = willCompress ? 25 : 5;
    const spanPct = 94 - startPct;

    try {
      chunkCount = await uploadChunksFastParallel(
        'song_requests',
        'requestId',
        request.id,
        base64Data,
        rawBytes,
        ({ fraction }) => {
          if (onProgress) {
            onProgress(Math.min(94, Math.round(startPct + fraction * spanPct)));
          }
        }
      );
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `song_requests/${request.id}/chunks`);
      throw new Error(`Failed to upload audio chunk: ${err?.message || err}`);
    }
  }

  // Save metadata
  try {
    await writeWithRetry(async () => {
      await setDoc(reqDocRef, {
        id: request.id,
        requesterName: request.requesterName || 'Anonymous Listener',
        requesterContact: request.requesterContact || '',
        songTitle: request.songTitle || 'Madh Song Request',
        munshid: request.munshid || '',
        message: request.message || '',
        createdAt: request.createdAt || Date.now(),
        status: request.status || 'pending',
        hasAudioFile: !!audioBlob || request.hasAudioFile,
        fileName: request.fileName || '',
        fileSizeFormatted: finalFileSizeFormatted,
        durationSec: request.durationSec || 180,
        durationFormatted: request.durationFormatted || '03:00',
        audioChunkCount: chunkCount
      });
    });
    if (onProgress) onProgress(100);
  } catch (err: any) {
    handleFirestoreError(err, OperationType.WRITE, `song_requests/${request.id}`);
    throw new Error(`Failed to submit song request: ${err?.message || err}`);
  }
}

/**
 * Subscribe to all song requests submitted by listeners
 */
export function subscribeToSongRequests(onUpdate: (requests: SongRequest[]) => void): () => void {
  const reqPath = 'song_requests';
  const q = query(collection(db, reqPath));

  return onSnapshot(q, (snapshot) => {
    const list: SongRequest[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      const req: SongRequest = {
        id: data.id || docSnap.id,
        requesterName: data.requesterName || 'Listener',
        requesterContact: data.requesterContact || '',
        songTitle: data.songTitle || 'Requested Song',
        munshid: data.munshid || '',
        message: data.message || '',
        createdAt: data.createdAt || Date.now(),
        status: data.status || 'pending',
        hasAudioFile: !!data.hasAudioFile,
        fileName: data.fileName || '',
        fileSizeFormatted: data.fileSizeFormatted || '',
        durationSec: data.durationSec || 180,
        durationFormatted: data.durationFormatted || '03:00',
        audioChunkCount: data.audioChunkCount || 0
      };
      list.push(req);
    });

    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    onUpdate(list);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, reqPath);
  });
}

/**
 * Fetch and assemble audio URL for a submitted song request
 */
export async function getSongRequestAudioUrl(requestId: string): Promise<string | undefined> {
  if (cloudAudioUrlCache.has(`req_${requestId}`)) {
    return cloudAudioUrlCache.get(`req_${requestId}`);
  }

  try {
    const chunksRef = collection(db, 'song_requests', requestId, 'chunks');
    const chunkSnapshots = await getDocs(chunksRef);
    if (chunkSnapshots.empty) return undefined;

    const chunksList: { index: number; data: string }[] = [];
    chunkSnapshots.forEach(snap => {
      const d = snap.data() as { index: number; data: string };
      chunksList.push(d);
    });

    chunksList.sort((a, b) => a.index - b.index);
    const fullBase64 = chunksList.map(c => c.data).join('');
    if (!fullBase64) return undefined;
    const blob = base64ToBlob(fullBase64);
    if (!blob || blob.size === 0) return undefined;
    const objectUrl = URL.createObjectURL(blob);

    cloudAudioUrlCache.set(`req_${requestId}`, objectUrl);
    return objectUrl;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `song_requests/${requestId}/chunks`);
    return undefined;
  }
}

/**
 * Update request status (e.g. approved / declined)
 */
export async function updateSongRequestStatus(requestId: string, status: 'approved' | 'declined'): Promise<void> {
  const reqDocRef = doc(db, 'song_requests', requestId);
  try {
    await setDoc(reqDocRef, { status }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `song_requests/${requestId}`);
  }
}

/**
 * Delete a user song request and its audio chunks from Firestore
 */
export async function deleteSongRequestFromCloud(requestId: string): Promise<void> {
  try {
    const chunksRef = collection(db, 'song_requests', requestId, 'chunks');
    const chunkSnapshots = await getDocs(chunksRef);
    for (const snap of chunkSnapshots.docs) {
      await deleteDoc(snap.ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `song_requests/${requestId}/chunks`);
  }

  const reqDocRef = doc(db, 'song_requests', requestId);
  try {
    await deleteDoc(reqDocRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `song_requests/${requestId}`);
  }

  if (cloudAudioUrlCache.has(`req_${requestId}`)) {
    const url = cloudAudioUrlCache.get(`req_${requestId}`);
    if (url) URL.revokeObjectURL(url);
    cloudAudioUrlCache.delete(`req_${requestId}`);
  }
}

/**
 * Real-time subscription to community song dedications / Du'a Wall
 */
export function subscribeToDedications(onUpdate: (dedications: SongDedication[]) => void): () => void {
  const collRef = collection(db, 'song_dedications');
  const q = query(collRef, orderBy('createdAt', 'desc'));

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const list: SongDedication[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data() as SongDedication;
      list.push({ ...data, id: docSnap.id });
    });
    onUpdate(list);
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, 'song_dedications');
    // Fallback from localStorage if offline
    try {
      const saved = localStorage.getItem('madh_dedications_local');
      if (saved) {
        onUpdate(JSON.parse(saved));
      }
    } catch {}
  });

  return unsubscribe;
}

/**
 * Create a new Song Dedication
 */
export async function createSongDedication(dedication: Omit<SongDedication, 'id'>): Promise<string> {
  const collRef = collection(db, 'song_dedications');
  const newDocRef = doc(collRef);
  const dedicationData: SongDedication = {
    ...dedication,
    id: newDocRef.id,
    likesCount: dedication.likesCount || 0,
    createdAt: dedication.createdAt || Date.now()
  };

  try {
    await setDoc(newDocRef, dedicationData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `song_dedications/${newDocRef.id}`);
  }

  // Also save locally
  try {
    const saved = localStorage.getItem('madh_dedications_local');
    const list: SongDedication[] = saved ? JSON.parse(saved) : [];
    list.unshift(dedicationData);
    localStorage.setItem('madh_dedications_local', JSON.stringify(list.slice(0, 100)));
  } catch {}

  return newDocRef.id;
}

/**
 * Increment Ameen / Like count on a dedication
 */
export async function incrementDedicationAmeen(dedicationId: string, currentCount: number): Promise<void> {
  const docRef = doc(db, 'song_dedications', dedicationId);
  try {
    await setDoc(docRef, { likesCount: currentCount + 1 }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `song_dedications/${dedicationId}`);
  }

  // Update locally as well
  try {
    const saved = localStorage.getItem('madh_dedications_local');
    if (saved) {
      const list: SongDedication[] = JSON.parse(saved);
      const updated = list.map(item => item.id === dedicationId ? { ...item, likesCount: item.likesCount + 1 } : item);
      localStorage.setItem('madh_dedications_local', JSON.stringify(updated));
    }
  } catch {}
}

/**
 * Subscribe to cloud user playlists
 */
export function subscribeToUserPlaylists(onUpdate: (playlists: UserPlaylist[]) => void): () => void {
  const collRef = collection(db, 'user_playlists');
  const q = query(collRef, orderBy('createdAt', 'desc'));

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const list: UserPlaylist[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data() as UserPlaylist;
      list.push({ ...data, id: docSnap.id });
    });
    onUpdate(list);
  }, (err) => {
    handleFirestoreError(err, OperationType.LIST, 'user_playlists');
    try {
      const saved = localStorage.getItem('madh_user_playlists');
      if (saved) {
        onUpdate(JSON.parse(saved));
      }
    } catch {}
  });

  return unsubscribe;
}

/**
 * Save / Update User Playlist
 */
export async function saveUserPlaylistCloud(playlist: UserPlaylist): Promise<void> {
  const docRef = doc(db, 'user_playlists', playlist.id);
  try {
    await setDoc(docRef, playlist, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `user_playlists/${playlist.id}`);
  }
}

/**
 * Delete User Playlist from Cloud
 */
export async function deleteUserPlaylistCloud(playlistId: string): Promise<void> {
  const docRef = doc(db, 'user_playlists', playlistId);
  try {
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `user_playlists/${playlistId}`);
  }
}

// Unique session ID per browser tab/session for accurate live user count
const SESSION_STORAGE_KEY = 'madh_radio_session_id';
export function getOrCreateSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!id) {
      id = 'user_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
      sessionStorage.setItem(SESSION_STORAGE_KEY, id);
    }
    return id;
  } catch {
    return 'user_' + Math.random().toString(36).substring(2, 9);
  }
}

let lastHeartbeatTime = 0;
let lastHeartbeatData = '';
let isHeartbeatPending = false;

/**
 * Register / Heartbeat presence in Firestore with intelligent throttling & stream protection
 */
export async function sendPresenceHeartbeat(songId?: string, songTitle?: string, isPlaying?: boolean): Promise<void> {
  const now = Date.now();
  const dataKey = `${songId || ''}_${isPlaying ? '1' : '0'}`;

  // Throttle: avoid spamming writes - max once per 25 seconds unless state changed, and min 4 seconds even on state change
  const timeSinceLast = now - lastHeartbeatTime;
  if (dataKey === lastHeartbeatData && timeSinceLast < 25000) {
    return;
  }
  if (timeSinceLast < 4000) {
    return;
  }
  if (isHeartbeatPending) {
    return;
  }

  const sessionId = getOrCreateSessionId();
  const presenceRef = doc(db, 'presence', sessionId);
  isHeartbeatPending = true;

  try {
    lastHeartbeatTime = now;
    lastHeartbeatData = dataKey;
    await setDoc(presenceRef, {
      id: sessionId,
      lastSeen: now,
      isPlaying: Boolean(isPlaying),
      songId: songId || '',
      songTitle: songTitle || '',
      updatedAt: now
    }, { merge: true });
  } catch {
    // Non-blocking, presence is best-effort
  } finally {
    isHeartbeatPending = false;
  }
}

/**
 * Clean up presence on page unload
 */
export async function removePresence(): Promise<void> {
  const sessionId = getOrCreateSessionId();
  const presenceRef = doc(db, 'presence', sessionId);
  try {
    await deleteDoc(presenceRef);
  } catch {}
}

/**
 * Record a visit once per session to increment total visitors counter
 */
export async function recordAppVisit(): Promise<void> {
  try {
    const visited = sessionStorage.getItem('madh_visited_recorded');
    if (!visited) {
      sessionStorage.setItem('madh_visited_recorded', 'true');
      const statsRef = doc(db, 'stats', 'app_summary');
      await setDoc(statsRef, {
        totalVisits: increment(1),
        lastVisitAt: Date.now()
      }, { merge: true });
    }
  } catch {}
}

/**
 * Real-time subscription to Live Active Users / Listeners Count & Total App Users
 */
export function subscribeToLivePresence(onUpdate: (stats: LivePresenceStats) => void): () => void {
  // Record visit once
  recordAppVisit();

  const presenceColl = collection(db, 'presence');
  const statsDoc = doc(db, 'stats', 'app_summary');

  let totalVisitsFromStats = 0;

  // Listen to stats summary for total visits
  const unsubStats = onSnapshot(statsDoc, (snap) => {
    if (snap.exists()) {
      const data = snap.data();
      totalVisitsFromStats = data.totalVisits || 0;
    }
  }, () => {});

  const unsubPresence = onSnapshot(presenceColl, (snapshot) => {
    const now = Date.now();
    const activeThreshold = 60 * 1000; // active in last 60 seconds
    let activeListeners = 0;
    let activePlaying = 0;
    const liveBySong: Record<string, number> = {};

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.lastSeen && (now - data.lastSeen) < activeThreshold) {
        activeListeners++;
        if (data.isPlaying) {
          activePlaying++;
          if (typeof data.songId === 'string' && data.songId.length > 0) {
            liveBySong[data.songId] = (liveBySong[data.songId] || 0) + 1;
          }
        }
      }
    });

    // Baseline minimum 1 (current user)
    const finalActive = Math.max(1, activeListeners);
    const finalTotal = Math.max(finalActive, totalVisitsFromStats);

    onUpdate({
      activeListenersCount: finalActive,
      totalVisitsCount: finalTotal,
      activePlayingCount: Math.max(1, activePlaying),
      liveListenersBySong: liveBySong
    });
  }, () => {
    // If offline or initial connecting, fallback safely
    onUpdate({
      activeListenersCount: 1,
      totalVisitsCount: Math.max(1, totalVisitsFromStats),
      activePlayingCount: 1,
      liveListenersBySong: {}
    });
  });

  return () => {
    unsubStats();
    unsubPresence();
  };
}

/**
 * Default WhatsApp Sync Configuration
 */
export const DEFAULT_WHATSAPP_CONFIG: WhatsAppSyncConfig = {
  isEnabled: true,
  autoApproveToLive: true,
  defaultCategory: 'classic-madh',
  defaultMunshid: 'വാട്സാപ്പ് ഗ്രൂപ്പ് മുൻഷിദ്',
  webhookSecret: 'madh_wa_' + Math.random().toString(36).substring(2, 10),
  groupName: 'Madh Songs WhatsApp Group',
  lastSyncedAt: Date.now(),
  totalSyncedCount: 0,
};

/**
 * Save / Update WhatsApp Sync Configuration in Firestore
 */
export async function saveWhatsAppSyncConfig(config: Partial<WhatsAppSyncConfig>): Promise<void> {
  try {
    const configDoc = doc(db, 'config', 'whatsapp_sync');
    await setDoc(configDoc, {
      ...config,
      updatedAt: Date.now()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'config/whatsapp_sync');
  }
}

/**
 * Subscribe to WhatsApp Sync Configuration
 */
export function subscribeToWhatsAppSyncConfig(
  onUpdate: (config: WhatsAppSyncConfig) => void
): () => void {
  const configDoc = doc(db, 'config', 'whatsapp_sync');
  return onSnapshot(configDoc, (snap) => {
    if (snap.exists()) {
      const data = snap.data() as WhatsAppSyncConfig;
      onUpdate({
        ...DEFAULT_WHATSAPP_CONFIG,
        ...data
      });
    } else {
      onUpdate(DEFAULT_WHATSAPP_CONFIG);
    }
  }, (err) => {
    console.warn('WhatsApp sync config listener notice:', err);
    onUpdate(DEFAULT_WHATSAPP_CONFIG);
  });
}

/**
 * Ingest an audio file shared from WhatsApp directly into Cloud Radio Rotation
 */
export async function ingestWhatsAppAudioDirect(
  file: Blob,
  metadata: {
    titleMl: string;
    titleEn?: string;
    munshid?: string;
    munshidEn?: string;
    groupName?: string;
    senderName?: string;
    category?: any;
    durationSec?: number;
    durationFormatted?: string;
  },
  uploaderEmail: string = ADMIN_EMAIL,
  onProgress?: (msg: string) => void
): Promise<Song> {
  const songId = `wa_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const cleanTitleMl = metadata.titleMl.trim() || 'വാട്സാപ്പ് മദ്ഹ് ഗാനം';
  const cleanTitleEn = metadata.titleEn?.trim() || cleanTitleMl;

  const newSong: Song = {
    id: songId,
    titleMl: cleanTitleMl,
    titleEn: cleanTitleEn,
    munshid: metadata.munshid?.trim() || 'വാട്സാപ്പ് ഗ്രൂപ്പ് മുൻഷിദ്',
    munshidEn: metadata.munshidEn?.trim() || 'WhatsApp Group Munshid',
    category: metadata.category || 'classic-madh',
    durationSec: metadata.durationSec || 180,
    durationFormatted: metadata.durationFormatted || '03:00',
    scaleType: 'bayati',
    tempoBpm: 90,
    rhythmStyle: 'daff_fast',
    notesSequence: [60, 62, 64, 65, 67, 69, 71, 72],
    lyrics: [{ ml: cleanTitleMl, en: cleanTitleEn }],
    spiritualMeaning: `${metadata.groupName || 'WhatsApp Group'} വഴി തത്സമയം സിങ്ക് ചെയ്ത മദ്ഹ് ഗാനം`,
    spiritualMeaningEn: `Spiritual Madh song synced live from WhatsApp Group (${metadata.groupName || 'Community'})`,
    tags: ['whatsapp', 'auto-sync', 'live-group', metadata.category || 'classic-madh'],
    isPopular: true,
    isCustomUploaded: true,
    fileName: `WA_${Date.now()}_${cleanTitleEn.replace(/[^a-zA-Z0-9]/g, '_')}.mp3`,
    uploadedAt: Date.now(),
    source: 'whatsapp_sync',
    whatsappSender: metadata.senderName || 'Group Member',
    whatsappGroupName: metadata.groupName || 'Madh Songs WhatsApp Group',
    syncedAt: Date.now()
  };

  // Upload to Cloud Firestore
  await uploadSongToCloud(newSong, file, uploaderEmail, onProgress);

  // Increment total synced count in config
  try {
    const configDoc = doc(db, 'config', 'whatsapp_sync');
    await setDoc(configDoc, {
      totalSyncedCount: increment(1),
      lastSyncedAt: Date.now()
    }, { merge: true });
  } catch {}

  return newSong;
}

