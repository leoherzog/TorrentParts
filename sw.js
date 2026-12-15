// Service worker for offline use. It precaches the site's own files and the jsDelivr
// module graph they import, serves both cache-first, and refreshes them in the
// background on every page load.

const VERSION = 'v5';
const SHELL_CACHE = `torrent-parts-shell-${VERSION}`;
const CDN_CACHE = 'torrent-parts-cdn';
const CDN_ORIGIN = 'https://cdn.jsdelivr.net';

// '/index.html' is left out because Cloudflare Pages redirects it to '/'.
const SHELL = [
  '/',
  '/404.html',
  '/src/parse.js',
  '/src/style.css',
  '/ext/alata-v12-latin-regular.woff2',
  '/ext/fa.min.js',
  '/ext/jj2008-06-14.mk4_archive.torrent',
  '/favicon.ico',
  '/manifest.webmanifest',
  '/img/TorrentParts-Icon-.5x.png',
  '/img/TorrentParts-Icon-1x.png',
  '/img/TorrentParts-Icon-192.png',
  '/img/TorrentParts-Icon-2x.png',
  '/img/TorrentParts-Icon-3x.png',
  '/img/TorrentParts-Icon-Maskable.png',
  '/img/TorrentParts-Favicon.svg',
];

const CDN_URL = /https:\/\/cdn\.jsdelivr\.net\/[^\s'"()<>]+/g;
const IMPORT = /(?:from|import)\s*\(?\s*["']((?:\/|\.\.?\/|https:\/\/cdn\.jsdelivr\.net\/)[^"']+)["']/g;
// A URL with a full x.y.z version never changes; a range like @6 does.
const EXACT_VERSION = /@\d+\.\d+\.\d+[^/]*\//;

/**
 * Fetches a URL and fails on any non-2xx status.
 * @returns {Promise<Response>} A response that is safe to serve to a navigation.
 */
async function fetchOk(url, init) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  // A redirected response cannot answer a navigation request, so it is rebuilt without the flag.
  if (!response.redirected) return response;
  return new Response(await response.blob(), { status: response.status, statusText: response.statusText, headers: response.headers });
}

/**
 * Fetches every shell file and every jsDelivr file the shell reaches, then writes them
 * to the caches. Nothing is written unless every fetch succeeds.
 */
async function update() {
  const shell = new Map();
  const cdn = new Map();
  const cdnCache = await caches.open(CDN_CACHE);
  const roots = new Set();

  const visit = async (url) => {
    if (cdn.has(url)) return;
    cdn.set(url, null);
    const cached = EXACT_VERSION.test(url) && (await cdnCache.match(url, { ignoreVary: true }));
    const response = cached || (await fetchOk(url, { mode: 'cors', credentials: 'omit' }));
    if (!cached) cdn.set(url, response.clone());
    if (!/javascript/.test(response.headers.get('content-type'))) return;
    const text = await response.text();
    await Promise.all(Array.from(text.matchAll(IMPORT), (match) => visit(new URL(match[1], url).href)));
  };

  await Promise.all(
    SHELL.map(async (path) => {
      // 'no-cache' revalidates with the server, which otherwise allows hours of browser caching.
      const response = await fetchOk(path, { cache: 'no-cache' });
      shell.set(path, response.clone());
      if (!/html|javascript|css/.test(response.headers.get('content-type'))) return;
      for (const url of (await response.text()).match(CDN_URL) || []) roots.add(url);
    })
  );
  await Promise.all(Array.from(roots, visit));

  const shellCache = await caches.open(SHELL_CACHE);
  await Promise.all(Array.from(cdn, ([url, response]) => response && cdnCache.put(url, response)));
  await Promise.all(Array.from(shell, ([path, response]) => shellCache.put(path, response)));
  for (const request of await cdnCache.keys()) {
    if (!cdn.has(request.url)) await cdnCache.delete(request);
  }
}

async function fromCdn(url) {
  const cache = await caches.open(CDN_CACHE);
  const cached = await cache.match(url, { ignoreVary: true });
  if (cached) return cached;
  // Fetched by URL in CORS mode because a stylesheet's no-cors request would yield an opaque response.
  const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (response.ok) await cache.put(url, response.clone());
  return response;
}

async function fromShell(request) {
  const url = new URL(request.url);
  const isNavigation = request.mode === 'navigate';
  const isHome = url.pathname === '/' || url.pathname === '/index.html';
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(isNavigation && isHome ? '/' : request);
  if (cached) return cached;
  try {
    return await fetch(request);
  } catch (error) {
    const notFound = isNavigation && (await cache.match('/404.html'));
    if (!notFound) throw error;
    return new Response(notFound.body, { status: 404, statusText: 'Not Found', headers: notFound.headers });
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(update());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = [SHELL_CACHE, CDN_CACHE];
      const names = await caches.keys();
      await Promise.all(names.filter((name) => !keep.includes(name)).map((name) => caches.delete(name)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === CDN_ORIGIN) {
    event.respondWith(fromCdn(url.href));
  } else if (url.origin === self.location.origin) {
    event.respondWith(fromShell(request));
    if (request.mode === 'navigate') event.waitUntil(update().catch(() => {}));
  }
});
