'use strict';
const ROOT = new URL('./', self.registration.scope);
const PREFIX = 'kuchnia-static:' + ROOT.pathname + ':';
const CACHE = PREFIX + 'v6.6.2-owner-pilot-20261226';
const PREVIOUS = PREFIX + 'v6.6.1-owner-pilot-20261226';
// Every release must refresh the hashes below and the versioned module URLs.
// A hash mismatch keeps the existing worker active rather than mixing releases.
const CORE = {
  "index.html": "fc46022da837629283e82572936daf7c1f63a4c3501c0282164ca02336344b06",
  "app.mjs?v=6.6.2": "1a440eaf2873f023db57a6ed39fca7d5a680a4866f714b8dbe16a6ab29d0c109",
  "recipes.mjs?v=6.6.2": "5f6506e5263983b24213acd748b2e3868255ebc5a199d831dabd3cbd0fe403dc",
  "calc.mjs?v=6.6.2": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68",
  "storage.mjs?v=6.6.2": "ba0c03857acef2096f46416ebc147d1f43388fa7ff50621c888684e7d97c18de",
  "manifest.webmanifest": "9029a1dc183b4109d11fc3efa53f2488bfb85e12016c1e886576c6a7eb16ad05",
  "icon-192.png": "ddc1c194569503a9483075537dde23888f21b8dc9738220cc1d89175843ff9fa",
  "icon-512.png": "e3543cec763fb3f9f5c9b8f190224b8539ee8645c886b0320e9569edb13a248b",
  "accounts-adapter.mjs?v=6.6.2": "30c2adfdd589574a09562f362d99534649b5464af26ff4e5500162f41abefd2b",
  "accounts-client.mjs?v=6.6.2": "c1463bfe6aeba662b8d8a1f0ed558076b80bd7bf40391b56fa94d68d7bda246d",
  "accounts-config.mjs?v=6.6.2": "920b5100bf4a4b8f5c5367e2916a8c568f1f88144b15893897dbba03fc28c121",
  "accounts-panel.mjs?v=6.6.2": "fbc8f3d7c8cf78e0bb391eaa816a78cf26f9b6e6be7e3ff9716cc6bf60723790",
  "accounts-panel.css?v=6.6.2": "8c2f95b6d606ff03ba694700fc03552e552939458f959626309c666577871f7b",
  "reconcile.mjs?v=6.6.2": "14b57b7cc25c36ccd2a7e7b8acedef417cb97c84290daf10b3ce9be1855dfeae",
  "vendor/supabase-2.121.0.js?v=6.6.2": "4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782",
  "vendor/SUPABASE-LICENSE.txt": "334dd6820e2eaeab2064e7c59001b810566728a28a41a7c1dbf69bbee17d0936"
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
  "app.mjs?v=6.6.1": "8c4410256a8af68544ebcd072bbbb207b4c89e42626a20fea0912724d5de02b8",
  "recipes.mjs?v=6.6.1": "2cec84b20e6cb77d16d270c9c4e0f6e4a04c1e9ba047756c038c2541e5f4e6fd",
  "calc.mjs?v=6.6.1": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68",
  "storage.mjs?v=6.6.1": "ba0c03857acef2096f46416ebc147d1f43388fa7ff50621c888684e7d97c18de",
  "accounts-adapter.mjs?v=6.6.1": "397cdc62065974bb42807332ff0b3676837091c03401affae56e6352ec157bf8",
  "accounts-client.mjs?v=6.6.1": "d9e72f1f51ae1a22d836d0794bd291edb2e0bffe7ef5e2c5c84228faa564cba4",
  "accounts-config.mjs?v=6.6.1": "920b5100bf4a4b8f5c5367e2916a8c568f1f88144b15893897dbba03fc28c121",
  "accounts-panel.mjs?v=6.6.1": "9df8f43a3060fee407538323672c585c4f5d6a9146ac4f09bbbf76ae5eb7e5b8",
  "accounts-panel.css?v=6.6.1": "8c2f95b6d606ff03ba694700fc03552e552939458f959626309c666577871f7b",
  "reconcile.mjs?v=6.6.1": "6b16f66ee2d2edc1203e1e1dbed7d591213c5aeb7696eaacc79c148f0791fc30",
  "vendor/supabase-2.121.0.js?v=6.6.1": "4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782"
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
  // The tutorial is optional media. Leave its requests (including Range) to the browser.
  if(url.pathname===ROOT.pathname+'tutorial.mp4')return;
  const home = url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + 'index.html';
  if (request.mode === 'navigate' && home) {
    // Serve one complete verified release, independent of recipe/link query parameters.
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(HOME)) || fetch(request)));
  } else if (ASSETS.has(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || verifiedResponse(url.href, ASSETS.get(url.href))));
  } else if ([new URL('app.mjs',ROOT).href,new URL('app.mjs?v=6.1',ROOT).href,new URL('app.mjs?v=6.2',ROOT).href].includes(url.href)) {
    // Recover from legacy v5/v6 HTML and the ambiguous v6.1/v6.2 app query.
    const currentApp=new URL('app.mjs?v=6.6.2',ROOT).href;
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
