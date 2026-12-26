'use strict';
const ROOT = new URL('./', self.registration.scope);
const PREFIX = 'kuchnia-static:' + ROOT.pathname + ':';
const CACHE = PREFIX + 'v6.1-20261226';
// Every release must refresh the hashes below and the versioned module URLs.
// A hash mismatch keeps the existing worker active rather than mixing releases.
const CORE = {
  "index.html": "5a5f888934ba4d221a9c332aefe5e3ef811e47786872c631bca01e3bf808491e",
  "app.mjs?v=6.1": "c339ed0fe5b363e6e62b0036ae58f2f7ffbe6b3f0790279360f182f60b81c7e3",
  "recipes.mjs?v=6.1": "6f4d80779bc6fa65385963ffbdc9887bf1735cde5b868cf6e0ce8514b26f5a7e",
  "calc.mjs?v=6.1": "1fbfab5d66743dc53ef0860b707f57f03c07cff706efa01b2e8afb9e36578eee",
  "manifest.webmanifest": "9029a1dc183b4109d11fc3efa53f2488bfb85e12016c1e886576c6a7eb16ad05",
  "icon-192.png": "ddc1c194569503a9483075537dde23888f21b8dc9738220cc1d89175843ff9fa",
  "icon-512.png": "e3543cec763fb3f9f5c9b8f190224b8539ee8645c886b0320e9569edb13a248b"
};
const OPTIONAL = {
  "pdf.min.mjs": "0d29c4871eff0b72f3896825f2673ddf7dfbccf815a7095a5d14f5aa68fab0e5",
  "pdf.worker.min.mjs": "7fc442c268d107d656755252cf38c422a88e825b7f0caaac6a5f58364dff4179",
  "PDFJS-LICENSE.txt": "0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594"
};
const entries = obj => Object.entries(obj).map(([name, hash]) => [new URL(name, ROOT).href, hash]);
const ASSETS = new Map(entries(CORE));
const EXTRAS = new Map(entries(OPTIONAL));
const HOME = new URL('index.html', ROOT).href;

async function verifiedResponse(url, expected, response) {
  const res = response || await fetch(new Request(url, {cache: 'reload'}));
  if (!res.ok) throw new Error('Asset fetch failed: ' + url);
  const bytes = await res.clone().arrayBuffer();
  const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  if (actual !== expected) throw new Error('Asset version mismatch: ' + url);
  return res;
}
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  try {
    await Promise.all([...ASSETS].map(async ([url, hash]) => cache.put(url, await verifiedResponse(url, hash))));
  } catch (err) {
    await caches.delete(CACHE);
    throw err;
  }
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  const current = await caches.open(CACHE);
  const oldKeys = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE);
  // Preserve any already downloaded offline PDF resources if they are the same assets.
  for (const [url, hash] of EXTRAS) {
    try {
      for (const key of oldKeys) {
        const previous = await (await caches.open(key)).match(url);
        if (!previous) continue;
        await current.put(url, await verifiedResponse(url, hash, previous));
        break;
      }
    } catch (_) { /* Optional, re-download lazily when online. */ }
  }
  await Promise.all(oldKeys.map(key => caches.delete(key)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  const home = url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + 'index.html';
  if (request.mode === 'navigate' && home) {
    // Serve one complete verified release, independent of recipe/link query parameters.
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(HOME)) || fetch(request)));
  } else if (ASSETS.has(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || verifiedResponse(url.href, ASSETS.get(url.href))));
  } else if (EXTRAS.has(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => {
      const hit = await cache.match(request);
      if (hit) return hit;
      const response = await verifiedResponse(url.href, EXTRAS.get(url.href));
      await cache.put(request, response.clone());
      return response;
    }));
  }
});
