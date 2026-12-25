// Service Worker Registration and Audio Cache Controller

const AUDIO_CACHE_NAME = 'madh-madeena-audio-v1';

export interface ServiceWorkerState {
  isRegistered: boolean;
  isOffline: boolean;
  cachedAudioUrls: Set<string>;
  isCachingPlaylist: boolean;
  cachedCount: number;
}

type CacheUpdateListener = (state: { cachedCount: number; cachedUrls: string[] }) => void;
const cacheUpdateListeners: Set<CacheUpdateListener> = new Set();

/**
 * Register Service Worker for offline playback & caching
 */
export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  // If in dev / preview / iframe environment, clean up any stale workers that might intercept Vite modules
  if (window.location.hostname.includes('run.app') || window.location.hostname === 'localhost') {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister().catch(() => {});
      }
    }).catch(() => {});
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        console.log('[ServiceWorker] Registered successfully with scope:', registration.scope);
      })
      .catch((error) => {
        console.warn('[ServiceWorker] Registration failed:', error);
      });
  });
}

/**
 * Subscribe to cache update events
 */
export function subscribeToCacheUpdates(listener: CacheUpdateListener): () => void {
  cacheUpdateListeners.add(listener);
  // Trigger immediate query
  getCachedAudioUrls().then((urls) => {
    listener({ cachedCount: urls.length, cachedUrls: urls });
  });

  return () => {
    cacheUpdateListeners.delete(listener);
  };
}

/**
 * Get all cached audio URLs from Cache Storage
 */
export async function getCachedAudioUrls(): Promise<string[]> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return [];
  }

  try {
    const audioCache = await caches.open(AUDIO_CACHE_NAME);
    const requests = await audioCache.keys();
    return requests.map((req) => req.url);
  } catch (err) {
    console.warn('[Cache] Could not retrieve cached audio URLs:', err);
    return [];
  }
}

/**
 * Check if a specific URL is in the audio cache
 */
export async function isAudioUrlCached(url: string): Promise<boolean> {
  if (!url || typeof window === 'undefined' || !('caches' in window)) {
    return false;
  }

  try {
    const audioCache = await caches.open(AUDIO_CACHE_NAME);
    const match = await audioCache.match(new Request(url, { method: 'GET' }));
    return Boolean(match);
  } catch {
    return false;
  }
}

/**
 * Pre-cache audio URLs in the service worker cache
 */
export async function cacheAudioUrls(urls: string[]): Promise<void> {
  const validUrls = urls.filter((u) => u && typeof u === 'string' && u.startsWith('http'));
  if (validUrls.length === 0) return;

  // 1. If service worker is active, send message
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'CACHE_AUDIO_URLS',
      urls: validUrls
    });
  }

  // 2. Also directly populate Cache Storage from window for immediate consistency
  if ('caches' in window) {
    try {
      const audioCache = await caches.open(AUDIO_CACHE_NAME);
      const fetchPromises = validUrls.map(async (url) => {
        try {
          const req = new Request(url, { method: 'GET' });
          const existing = await audioCache.match(req);
          if (!existing) {
            const res = await fetch(req);
            if (res && (res.status === 200 || res.status === 206)) {
              await audioCache.put(req, res);
            }
          }
        } catch (e) {
          console.warn('[Cache] Audio prefetch notice:', url, e);
        }
      });

      await Promise.allSettled(fetchPromises);
      const keys = await audioCache.keys();
      const allUrls = keys.map((k) => k.url);
      cacheUpdateListeners.forEach((listener) =>
        listener({ cachedCount: allUrls.length, cachedUrls: allUrls })
      );
    } catch (err) {
      console.warn('[Cache] Direct caching notice:', err);
    }
  }
}

/**
 * Automatically prefetch and cache the active playlist window:
 * - Current playing song
 * - Previous 2 songs (recently played)
 * - Next 3 songs (upcoming queue)
 */
export async function cachePlaylistWindow(
  songs: Array<{ id: string; audioUrl?: string }>,
  currentIndex: number
): Promise<void> {
  if (!songs || songs.length === 0) return;

  const targetUrls: string[] = [];
  const total = songs.length;

  // Collect indices: current, +1, +2, +3, -1, -2
  const indicesToCache = [
    currentIndex,
    (currentIndex + 1) % total,
    (currentIndex + 2) % total,
    (currentIndex + 3) % total,
    (currentIndex - 1 + total) % total,
    (currentIndex - 2 + total) % total
  ];

  const uniqueIndices = Array.from(new Set(indicesToCache));
  for (const idx of uniqueIndices) {
    const song = songs[idx];
    if (song && song.audioUrl && song.audioUrl.startsWith('http')) {
      targetUrls.push(song.audioUrl);
    }
  }

  if (targetUrls.length > 0) {
    await cacheAudioUrls(targetUrls);
  }
}

/**
 * Cache entire playlist of songs
 */
export async function cacheFullPlaylist(
  songs: Array<{ id: string; audioUrl?: string }>
): Promise<{ successCount: number; totalCount: number }> {
  const urls = songs
    .map((s) => s.audioUrl)
    .filter((u): u is string => Boolean(u && u.startsWith('http')));

  if (urls.length === 0) {
    return { successCount: 0, totalCount: 0 };
  }

  await cacheAudioUrls(urls);
  return { successCount: urls.length, totalCount: songs.length };
}

/**
 * Clear Audio Cache
 */
export async function clearAudioCache(): Promise<void> {
  if ('caches' in window) {
    try {
      await caches.delete(AUDIO_CACHE_NAME);
      cacheUpdateListeners.forEach((listener) => listener({ cachedCount: 0, cachedUrls: [] }));
    } catch (e) {
      console.warn('[Cache] Clear error:', e);
    }
  }
}
