'use strict';
const ROOT = new URL('./', self.registration.scope);
const PREFIX = 'kuchnia-static:' + ROOT.pathname + ':';
const CACHE = PREFIX + 'v6.4-20261226';
const PREVIOUS = PREFIX + 'v6.3-20261226';
// Every release must refresh the hashes below and the versioned module URLs.
// A hash mismatch keeps the existing worker active rather than mixing releases.
const CORE = {
  "index.html": "a2ce5eeffd39f2808e8cac3bb370212a156627c0988fa3d04487b725e153df0a",
  "app.mjs?v=6.4": "80e05e2769594a0353844a98b31ed3b5209ba5360bdb748a6b6cde5e84529d92",
  "recipes.mjs?v=6.4": "6f4d80779bc6fa65385963ffbdc9887bf1735cde5b868cf6e0ce8514b26f5a7e",
  "calc.mjs?v=6.4": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68",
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
const PREVIOUS_MODULES = new Map(entries({
  "app.mjs?v=6.3": "407346ea5711a35d56c9500c18242e72de3b74368a639a68f9a853dfdb4ea3fd",
  "recipes.mjs?v=6.3": "6f4d80779bc6fa65385963ffbdc9887bf1735cde5b868cf6e0ce8514b26f5a7e",
  "calc.mjs?v=6.3": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68"
}));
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
  await Promise.all(oldKeys.filter(key=>key!==PREVIOUS).map(key => caches.delete(key)));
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
  } else if ([new URL('app.mjs',ROOT).href,new URL('app.mjs?v=6.1',ROOT).href,new URL('app.mjs?v=6.2',ROOT).href].includes(url.href)) {
    // Recover from legacy v5/v6 HTML and the ambiguous v6.1/v6.2 app query.
    const currentApp=new URL('app.mjs?v=6.4',ROOT).href;
    event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(currentApp))||verifiedResponse(currentApp,ASSETS.get(currentApp))));
  } else if (PREVIOUS_MODULES.has(url.href)) {
    // A previous shell may have started loading before activation. Serve its
    // verified predecessor modules if available, never the older HTTP cache.
    event.respondWith((async () => {
      const havePrevious=(await caches.keys()).includes(PREVIOUS);
      if(havePrevious){
        const cache=await caches.open(PREVIOUS);
        const hit=await cache.match(request);
        if(hit){try{return await verifiedResponse(url.href,PREVIOUS_MODULES.get(url.href),hit);}catch(_){}}
      }
      // When no predecessor cache exists, bypass the HTTP cache. The newer app
      // detects the stale shell before touching storage and offers recovery.
      return fetch(new Request(request,{cache:'reload'}));
    })());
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
