'use strict';
const ROOT = new URL('./', self.registration.scope);
const PREFIX = 'kuchnia-static:' + ROOT.pathname + ':';
const CACHE = PREFIX + 'v6.6.4-owner-pilot-20261227';
const PREVIOUS = PREFIX + 'v6.6.3-owner-pilot-20261227';
// Every release must refresh the hashes below and the versioned module URLs.
// A hash mismatch keeps the existing worker active rather than mixing releases.
const CORE = {
  "index.html": "a5c4e52cf6bfacbed698877dbc7928f79159422b646fddb5a5c2049db6fbb118",
  "app.mjs?v=6.6.4": "6146af9112619f40764a627ae135fc262f6810cbd6e57f19ac5e6c11d3101a00",
  "recipes.mjs?v=6.6.4": "be1302fca0e97dd75a3750d0a45fc0be04e90b9e23cd8d8f94d1f440ab2dd585",
  "calc.mjs?v=6.6.4": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68",
  "storage.mjs?v=6.6.4": "ba0c03857acef2096f46416ebc147d1f43388fa7ff50621c888684e7d97c18de",
  "manifest.webmanifest": "9029a1dc183b4109d11fc3efa53f2488bfb85e12016c1e886576c6a7eb16ad05",
  "icon-192.png": "ddc1c194569503a9483075537dde23888f21b8dc9738220cc1d89175843ff9fa",
  "icon-512.png": "e3543cec763fb3f9f5c9b8f190224b8539ee8645c886b0320e9569edb13a248b",
  "accounts-adapter.mjs?v=6.6.4": "d6ed1d1495d4e7048c04237a7b145c5a16903f8e8c2ddf7daad817122836ecaf",
  "accounts-client.mjs?v=6.6.4": "c1463bfe6aeba662b8d8a1f0ed558076b80bd7bf40391b56fa94d68d7bda246d",
  "accounts-config.mjs?v=6.6.4": "920b5100bf4a4b8f5c5367e2916a8c568f1f88144b15893897dbba03fc28c121",
  "accounts-panel.mjs?v=6.6.4": "6f2a6aca74c62c8852992d9b6d5ac5445628a045ce835675a5f15606497b58e0",
  "accounts-panel.css?v=6.6.4": "c2c2327dfeafa1b8894c9b515d5804994c12c54a751464db67d7e58c312cc5a0",
  "reconcile.mjs?v=6.6.4": "e3ab62c00e1018580c46a229612e70c4b4e5e9ef405fd400cdb18ca116fda11c",
  "vendor/supabase-2.121.0.js?v=6.6.4": "4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782",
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
  "tutorial-narration.mjs?v=f507d27ac91b5687": "f507d27ac91b568788ef804938f2b36b736b24baf0f1ea4c908e73e20ed97e2e",
  "app.mjs?v=6.6.3": "912900563b99c16e7d861b14faf99ce980a5224d7df9a7f52d515998f7aff0ba",
  "recipes.mjs?v=6.6.3": "24c9a753e79581b7656749ca1d3b665e35b0df5b4f45ef61a031dc90776c30bd",
  "calc.mjs?v=6.6.3": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68",
  "storage.mjs?v=6.6.3": "ba0c03857acef2096f46416ebc147d1f43388fa7ff50621c888684e7d97c18de",
  "accounts-adapter.mjs?v=6.6.3": "3c9f12f22c8acb768f5606d9e4aeff225277ee7eae6e557cde43a82893b27c9d",
  "accounts-client.mjs?v=6.6.3": "c1463bfe6aeba662b8d8a1f0ed558076b80bd7bf40391b56fa94d68d7bda246d",
  "accounts-config.mjs?v=6.6.3": "920b5100bf4a4b8f5c5367e2916a8c568f1f88144b15893897dbba03fc28c121",
  "accounts-panel.mjs?v=6.6.3": "f9caf4106961dfd3646a3f0b3c1af745359bf769f908e26304f77eeccc8f7974",
  "accounts-panel.css?v=6.6.3": "c2c2327dfeafa1b8894c9b515d5804994c12c54a751464db67d7e58c312cc5a0",
  "reconcile.mjs?v=6.6.3": "1cef8b0ca3ced9123ea9e39f3bcf61365c686641fceaf5fcfb0b79a93a3e9f8d",
  "vendor/supabase-2.121.0.js?v=6.6.3": "4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782"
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
  if([ROOT.pathname+'tutorial.mp4',ROOT.pathname+'tutorial-v664.mp4'].includes(url.pathname))return;
  const home = url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + 'index.html';
  if (request.mode === 'navigate' && home) {
    // Serve one complete verified release, independent of recipe/link query parameters.
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(HOME)) || fetch(request)));
  } else if (ASSETS.has(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || verifiedResponse(url.href, ASSETS.get(url.href))));
  } else if ([new URL('app.mjs',ROOT).href,new URL('app.mjs?v=6.1',ROOT).href,new URL('app.mjs?v=6.2',ROOT).href].includes(url.href)) {
    // Recover from legacy v5/v6 HTML and the ambiguous v6.1/v6.2 app query.
    const currentApp=new URL('app.mjs?v=6.6.4',ROOT).href;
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
