// MADH MADEENA - Service Worker for Offline Playlist & Audio Caching
const STATIC_CACHE_NAME = 'madh-madeena-static-v1';
const AUDIO_CACHE_NAME = 'madh-madeena-audio-v1';
const ASSET_CACHE_NAME = 'madh-madeena-assets-v1';

const STATIC_ASSETS_TO_PRECACHE = [
  '/',
  '/index.html',
  '/manifest.json'
];

// Helper to determine if a request is for an audio file
function isAudioRequest(request) {
  const url = request.url.toLowerCase();
  const isAudioExt = url.includes('.mp3') || url.includes('.m4a') || url.includes('.wav') || url.includes('.ogg') || url.includes('.aac');
  const isAudioDestination = request.destination === 'audio';
  const isAudioHeader = (request.headers.get('accept') || '').includes('audio');
  const isFirebaseAudio = url.includes('firebasestorage.googleapis.com') && (url.includes('audio') || url.includes('songs') || url.includes('.mp3'));
  
  return isAudioExt || isAudioDestination || isAudioHeader || isFirebaseAudio;
}

// Helper to handle Range Requests for cached audio so HTML5 <audio> tag can seek & buffer smoothly
async function handleRangeAudioRequest(request, cachedResponse) {
  const rangeHeader = request.headers.get('Range');
  if (!rangeHeader) {
    return cachedResponse;
  }

  try {
    const arrayBuffer = await cachedResponse.arrayBuffer();
    const bytes = rangeHeader.replace(/bytes=/, '').split('-');
    const totalLength = arrayBuffer.byteLength;
    
    let start = parseInt(bytes[0], 10);
    let end = bytes[1] ? parseInt(bytes[1], 10) : totalLength - 1;

    if (isNaN(start)) {
      start = totalLength - parseInt(bytes[1], 10);
      end = totalLength - 1;
    }
    if (isNaN(end)) {
      end = totalLength - 1;
    }

    start = Math.max(0, start);
    end = Math.min(end, totalLength - 1);

    const slicedBuffer = arrayBuffer.slice(start, end + 1);
    
    const responseHeaders = new Headers(cachedResponse.headers);
    responseHeaders.set('Content-Range', `bytes ${start}-${end}/${totalLength}`);
    responseHeaders.set('Content-Length', `${slicedBuffer.byteLength}`);
    responseHeaders.set('Accept-Ranges', 'bytes');
    if (!responseHeaders.has('Content-Type')) {
      responseHeaders.set('Content-Type', 'audio/mpeg');
    }

    return new Response(slicedBuffer, {
      status: 206,
      statusText: 'Partial Content',
      headers: responseHeaders
    });
  } catch (err) {
    console.warn('[SW] Range request slicing fallback:', err);
    return cachedResponse;
  }
}

// Install Event - Pre-cache core shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS_TO_PRECACHE).catch((err) => {
        console.warn('[SW] Pre-cache initial files notice:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate Event - Clean old caches & claim clients
self.addEventListener('activate', (event) => {
  const currentCaches = [STATIC_CACHE_NAME, AUDIO_CACHE_NAME, ASSET_CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (!currentCaches.includes(cacheName)) {
            console.log('[SW] Removing old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Handle audio & static caching
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignore non-GET requests and chrome-extension/internal schemes
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
    return;
  }

  // 1. Audio Request Handling (Cache-First with Range Support & Offline Playback)
  if (isAudioRequest(request)) {
    event.respondWith(
      (async () => {
        const audioCache = await caches.open(AUDIO_CACHE_NAME);
        
        // Strip Range header for cache lookup
        const cleanRequest = new Request(request.url, { method: 'GET' });
        const cachedResponse = await audioCache.match(cleanRequest);

        if (cachedResponse) {
          return handleRangeAudioRequest(request, cachedResponse);
        }

        // Fetch from network, cache full response in background
        try {
          // If range header was sent, fetch full audio without range for caching
          const networkResponse = await fetch(request.clone());
          
          if (networkResponse && (networkResponse.status === 200 || networkResponse.status === 206)) {
            // If it's a 200 full response, store it
            if (networkResponse.status === 200) {
              audioCache.put(cleanRequest, networkResponse.clone());
            } else {
              // If partial response, fetch complete copy in background without range
              fetch(cleanRequest).then((fullRes) => {
                if (fullRes && fullRes.status === 200) {
                  audioCache.put(cleanRequest, fullRes);
                }
              }).catch(() => {});
            }
          }
          return networkResponse;
        } catch (networkError) {
          // If network failed, check if we have it in cache anyway
          const fallbackCached = await audioCache.match(cleanRequest);
          if (fallbackCached) {
            return handleRangeAudioRequest(request, fallbackCached);
          }
          throw networkError;
        }
      })()
    );
    return;
  }

  // 2. Google Fonts & Static CDN assets (Cache-First)
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    event.respondWith(
      caches.open(ASSET_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch (e) {
          return cached || new Response('', { status: 408, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 3. App Navigation (HTML) - Network First with Cache Fallback for SPA
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => {
        return caches.match('/index.html') || caches.match('/');
      })
    );
    return;
  }

  // 4. Other static assets (Stale-While-Revalidate)
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && request.url.startsWith(self.location.origin)) {
          caches.open(ASSET_CACHE_NAME).then((cache) => {
            cache.put(request, networkResponse.clone());
          });
        }
        return networkResponse;
      }).catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

// Message Listener for explicit Playlist Caching and Cache Invalidation
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  // Pre-cache an array of audio URLs for the current playlist
  if (data.type === 'CACHE_AUDIO_URLS' && Array.isArray(data.urls)) {
    event.waitUntil(
      caches.open(AUDIO_CACHE_NAME).then(async (audioCache) => {
        const fetchPromises = data.urls.map(async (audioUrl) => {
          if (!audioUrl || typeof audioUrl !== 'string' || !audioUrl.startsWith('http')) return;
          try {
            const req = new Request(audioUrl, { method: 'GET' });
            const existing = await audioCache.match(req);
            if (!existing) {
              const res = await fetch(req);
              if (res && (res.status === 200 || res.status === 206)) {
                await audioCache.put(req, res);
              }
            }
          } catch (err) {
            console.warn('[SW] Could not pre-cache audio URL:', audioUrl, err);
          }
        });

        await Promise.allSettled(fetchPromises);
        
        // Notify clients about updated cached count
        const allKeys = await audioCache.keys();
        const clients = await self.clients.matchAll();
        clients.forEach((client) => {
          client.postMessage({
            type: 'AUDIO_CACHE_UPDATED',
            cachedCount: allKeys.length,
            cachedUrls: allKeys.map(k => k.url)
          });
        });
      })
    );
  }

  // Get list of cached audio URLs
  if (data.type === 'GET_CACHED_AUDIO_LIST') {
    event.waitUntil(
      caches.open(AUDIO_CACHE_NAME).then(async (audioCache) => {
        const keys = await audioCache.keys();
        const urls = keys.map(k => k.url);
        if (event.source) {
          event.source.postMessage({
            type: 'CACHED_AUDIO_LIST_RESULT',
            cachedUrls: urls,
            cachedCount: urls.length
          });
        }
      })
    );
  }

  // Clear Audio Cache
  if (data.type === 'CLEAR_AUDIO_CACHE') {
    event.waitUntil(
      caches.delete(AUDIO_CACHE_NAME).then(() => {
        if (event.source) {
          event.source.postMessage({
            type: 'AUDIO_CACHE_CLEARED'
          });
        }
      })
    );
  }
});
