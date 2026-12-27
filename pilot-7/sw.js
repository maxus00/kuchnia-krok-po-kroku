'use strict';
const ROOT = new URL('./', self.registration.scope);
const PREFIX = 'kuchnia-pilot-7-static:' + ROOT.pathname + ':';
const CACHE = PREFIX + 'pilot-7-cec401360f990fba';
const PREVIOUS = PREFIX + 'v6.6.5-owner-pilot-20261227';
// Every release must refresh the hashes below and the versioned module URLs.
// A hash mismatch keeps the existing worker active rather than mixing releases.
const CORE = {
  "index.html": "ce77fff2b8e354613a1d97e3eb9fddf3e8dcff71da3667a8c315a9ccd3f819cd",
  "app.mjs?v=7.0.0": "e8a6c6ab809f7aa01d719b86288b0866e2e6fff892a0b6eb55abccc117f853f8",
  "recipes.mjs?v=7.0.0": "ed6803aa560e22693f3d7c1f1a8462eb18133adc09b6ba5d8d8c62c7d2cdbadd",
  "calc.mjs?v=7.0.0": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68",
  "storage.mjs?v=7.0.0": "f01906802ededf912fb7f11d5dfb7ec2ff1d658fbf72a061567274d5652f0dce",
  "manifest.webmanifest": "523da02eebf2b19abd81ededb1b75aff669c56148fab9080ef1d857d44604faa",
  "icon-192.png": "ddc1c194569503a9483075537dde23888f21b8dc9738220cc1d89175843ff9fa",
  "icon-512.png": "e3543cec763fb3f9f5c9b8f190224b8539ee8645c886b0320e9569edb13a248b",
  "accounts-adapter.mjs?v=7.0.0": "8c3828f52174494981fbf11130d9ff19f413a5bb8e0568f870c520f0cf51bd95",
  "accounts-config.mjs?v=7.0.0": "e8278d8d3f724099b92c3f343e77adc3a4de2d691285fedd7dc18a373d0189a6",
  "accounts-v2.mjs?v=7.0.0": "0e8de47a13881b1b349753e052c54879b62dda2089f49c996da4933ef95d1e92",
  "accounts-v2.css?v=7.0.0": "26dcfa6177f6f1f6225221cf1280187e871a9c5d08d8e9080d8551e57d64c69b",
  "reconcile.mjs?v=7.0.0": "869b914088ace66eb86570e45817d4dbad9f7b3d86f7b69e0a6807e8fbb76aca",
  "kitchen-sync.mjs?v=7.0.0": "74592b5bfa6ea2287eff8b00d028cef163dd143683c28662afcf1a3bc49b36b6",
  "ai-recipe.mjs?v=7.0.0": "4249ad74e9342660b4afc090d8fa8529c3cf77a5df00611aafd36b04510122b1",
  "vendor/supabase-2.121.0.js?v=7.0.0": "4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782",
  "vendor/SUPABASE-LICENSE.txt": "334dd6820e2eaeab2064e7c59001b810566728a28a41a7c1dbf69bbee17d0936",
  "INSTRUKCJA.md": "018648a4e93c9b0f04729e9f5fe04bac0d10dfff03ff42e211c35572bfed0c9a",
  "kuchnia-ai-recipe.schema.json": "fc84c28b2bc987d2a1c2038466be6ad12f45ae70ab18b1816f912312ec837c07",
  "kuchnia-ai-przyklad.json": "329eb751610e8f6a97f29c311807aeb32739c8b329275be5cf58b24bbc98780c",
  "pilot-storage.mjs?v=7.0.0": "8b0048574c36bb0d8c32372a029bd73495798893f33d0ea618cfe023f74bfe29"
};
const OPTIONAL = {
  "pdf.min.mjs": "0d29c4871eff0b72f3896825f2673ddf7dfbccf815a7095a5d14f5aa68fab0e5",
  "pdf.worker.min.mjs": "7fc442c268d107d656755252cf38c422a88e825b7f0caaac6a5f58364dff4179",
  "PDFJS-LICENSE.txt": "0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594"
};
const entries = obj => Object.entries(obj).map(([name, hash]) => [new URL(name, ROOT).href, hash]);
const ASSETS = new Map(entries(CORE));
const EXTRAS = new Map(entries(OPTIONAL));
const PREVIOUS_MODULES = new Map();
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
  if([ROOT.pathname+'tutorial.mp4',ROOT.pathname+'tutorial-v664.mp4',ROOT.pathname+'tutorial-v665.mp4'].includes(url.pathname))return;
  const home = url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + 'index.html';
  if (request.mode === 'navigate' && home) {
    // Serve one complete verified release, independent of recipe/link query parameters.
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(HOME)) || fetch(request)));
  } else if (ASSETS.has(url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(request)) || verifiedResponse(url.href, ASSETS.get(url.href))));
  } else if ([new URL('app.mjs',ROOT).href,new URL('app.mjs?v=6.1',ROOT).href,new URL('app.mjs?v=6.2',ROOT).href].includes(url.href)) {
    // Recover from legacy v5/v6 HTML and the ambiguous v6.1/v6.2 app query.
    const currentApp=new URL('app.mjs?v=7.0.0',ROOT).href;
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
