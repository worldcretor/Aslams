import { Song, CategoryId } from '../types';

const DB_NAME = 'ThirunabiMadhRadioDB';
const DB_VERSION = 1;
const STORE_NAME = 'custom_songs';

export interface StoredSongRecord {
  id: string;
  song: Song;
  audioBlob: Blob;
  fileName: string;
  fileSize: number;
  uploadedAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

// Track active Object URLs to prevent memory leaks and revoke when updated
const activeObjectUrls = new Map<string, string>();

function getDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      resolve((event.target as IDBOpenDBRequest).result);
    };

    request.onerror = (event) => {
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbPromise;
}

/**
 * Format bytes to readable string (e.g. 3.4 MB)
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Format seconds to MM:SS
 */
export function formatSeconds(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Read duration from an audio File / Blob using HTML5 Audio element
 */
export function getAudioDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    let settled = false;

    const finish = (secs: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(secs);
    };

    const timer = window.setTimeout(() => finish(180), 2500);

    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      if (duration && !isNaN(duration) && isFinite(duration) && duration > 0) {
        finish(Math.round(duration));
      } else {
        finish(180);
      }
    };

    audio.onerror = () => {
      finish(180);
    };

    audio.src = url;
  });
}

/**
 * Fetch all custom uploaded songs from IndexedDB
 */
export async function getAllCustomSongs(): Promise<Song[]> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const records: StoredSongRecord[] = request.result || [];
        const songs: Song[] = records.map((rec) => {
          let objectUrl = activeObjectUrls.get(rec.id);
          if (!objectUrl && rec.audioBlob) {
            try {
              objectUrl = URL.createObjectURL(rec.audioBlob);
              activeObjectUrls.set(rec.id, objectUrl);
            } catch (err) {
              console.error('Failed to create Object URL for blob:', err);
            }
          }

          return {
            ...rec.song,
            audioUrl: objectUrl,
            isCustomUploaded: true,
            fileName: rec.fileName,
            fileSizeFormatted: formatBytes(rec.fileSize),
            uploadedAt: rec.uploadedAt,
          };
        });

        // Sort by upload date newest first
        songs.sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0));
        resolve(songs);
      };

      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to load custom songs from IndexedDB:', err);
    return [];
  }
}

/**
 * Get a specific custom song audio Blob and Object URL from IndexedDB
 */
export async function getCustomSongBlob(songId: string): Promise<{ blob: Blob; url: string } | null> {
  try {
    const db = await getDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(songId);

      req.onsuccess = () => {
        const record: StoredSongRecord | undefined = req.result;
        if (record && record.audioBlob && record.audioBlob.size > 0) {
          let objectUrl = activeObjectUrls.get(songId);
          if (!objectUrl) {
            try {
              objectUrl = URL.createObjectURL(record.audioBlob);
              activeObjectUrls.set(songId, objectUrl);
            } catch (e) {
              console.error('Failed to create URL for record blob:', e);
            }
          }
          if (objectUrl) {
            resolve({ blob: record.audioBlob, url: objectUrl });
            return;
          }
        }
        resolve(null);
      };

      req.onerror = () => resolve(null);
    });
  } catch (err) {
    console.warn('Error fetching custom song blob:', err);
    return null;
  }
}

/**
 * Save a custom uploaded song with its audio blob to IndexedDB
 */
export async function saveCustomSong(song: Song, audioBlob: Blob, fileName: string): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    // Clean up old Object URL if replacing
    if (activeObjectUrls.has(song.id)) {
      URL.revokeObjectURL(activeObjectUrls.get(song.id)!);
      activeObjectUrls.delete(song.id);
    }

    const record: StoredSongRecord = {
      id: song.id,
      song: {
        ...song,
        isCustomUploaded: true,
        audioUrl: undefined // do not serialize ephemeral URL
      },
      audioBlob,
      fileName,
      fileSize: audioBlob.size,
      uploadedAt: song.uploadedAt || Date.now(),
    };

    const request = store.put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Update metadata (title, singer, category, lyrics) of an existing custom song
 */
export async function updateCustomSongMetadata(updatedSong: Song): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(updatedSong.id);

    getReq.onsuccess = () => {
      const record: StoredSongRecord | undefined = getReq.result;
      if (!record) {
        reject(new Error('Song not found in storage'));
        return;
      }

      record.song = {
        ...updatedSong,
        audioUrl: undefined
      };

      const putReq = store.put(record);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    };

    getReq.onerror = () => reject(getReq.error);
  });
}

/**
 * Delete a custom song from IndexedDB
 */
export async function deleteCustomSong(songId: string): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    if (activeObjectUrls.has(songId)) {
      URL.revokeObjectURL(activeObjectUrls.get(songId)!);
      activeObjectUrls.delete(songId);
    }

    const request = store.delete(songId);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Clear all custom songs
 */
export async function clearAllCustomSongs(): Promise<void> {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    activeObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    activeObjectUrls.clear();

    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * Revoke all cached audio Object URLs
 */
export function revokeAllCachedAudioUrls(): void {
  activeObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  activeObjectUrls.clear();
}

/**
 * Get storage stats
 */
export async function getStorageUsage(): Promise<{ songCount: number; totalBytes: number; totalFormatted: string }> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const records: StoredSongRecord[] = request.result || [];
        const songCount = records.length;
        const totalBytes = records.reduce((sum, r) => sum + (r.fileSize || 0), 0);
        resolve({
          songCount,
          totalBytes,
          totalFormatted: formatBytes(totalBytes)
        });
      };

      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    return { songCount: 0, totalBytes: 0, totalFormatted: '0 B' };
  }
}
