'use strict';
const ROOT = new URL('./', self.registration.scope);
const PREFIX = 'kuchnia-preview-7.1.0:' + ROOT.pathname + ':';
const CACHE = PREFIX + 'preview-335aa7ab6092d32d';
const PREVIOUS = PREFIX + 'none';
// Every release must refresh the hashes below and the versioned module URLs.
// A hash mismatch keeps the existing worker active rather than mixing releases.
const CORE = {
  "index.html": "a6d2540cad907028d4883c4ebf5155e7b349d944aea56fc969f2ff1559f5dd57",
  "app.mjs?v=7.1.0": "dd35c3bfeb16142fe020a2afc152276cc67dd068f725b40b4ce684ec1df791a1",
  "recipes.mjs?v=7.1.0": "5f99e65e57fdeffd1f31c9b1c1ce3b41587b1fedde2c9b080da6dc533b71a4d1",
  "calc.mjs?v=7.1.0": "d95e971f4c2e8f6a1acefb0444471b926b46052257645b5cb0e7d77a4bddad68",
  "storage.mjs?v=7.1.0": "f01906802ededf912fb7f11d5dfb7ec2ff1d658fbf72a061567274d5652f0dce",
  "manifest.webmanifest": "05138f6cc2f98b93a6492605dca65ea476b3bc36e28c980caf0a8b95a3722478",
  "icon-192.png": "ddc1c194569503a9483075537dde23888f21b8dc9738220cc1d89175843ff9fa",
  "icon-512.png": "e3543cec763fb3f9f5c9b8f190224b8539ee8645c886b0320e9569edb13a248b",
  "accounts-adapter.mjs?v=7.1.0": "a69f1b01b76f91a82549bd1c2c2f19616911be9f8487b182633b28766586443d",
  "accounts-config.mjs?v=7.1.0": "4fb520ee2c9466c4d9cd2b0598db903fcb8ae71b1404524c2f97be42cc23e57c",
  "accounts-v2.mjs?v=7.1.0": "303b8d581d02f0e58dc7b835b7ab9c0a3e2f051fe899f4ab178f3240db075f28",
  "accounts-v2.css?v=7.1.0": "6ab3076999d2fdd34dc78d55510b0f800b946ad8426c89e9cf5bd9f2e2b017c1",
  "reconcile.mjs?v=7.1.0": "869b914088ace66eb86570e45817d4dbad9f7b3d86f7b69e0a6807e8fbb76aca",
  "kitchen-sync.mjs?v=7.1.0": "a060261aaae98fc78dbac2de0bac9eb5a10e42b02b914c619eb0a12be186767a",
  "ai-recipe.mjs?v=7.1.0": "d28d72d937869c48860186f5398feff49cc490f6e2a043817c79c882bb6c4683",
  "recipe-templates.mjs?v=7.1.0": "c86c091c8018250e21cfd31953868ed1d145df14cbbdb6ec297e5ec4e24b1f40",
  "vendor/supabase-2.121.0.js?v=7.1.0": "4ec3b7e87b1e41c3b11e62ff3a5a066bb8f35cc18a9f06ea97e03ed58952b782",
  "vendor/SUPABASE-LICENSE.txt": "334dd6820e2eaeab2064e7c59001b810566728a28a41a7c1dbf69bbee17d0936",
  "INSTRUKCJA.md": "0df542f33565c8ed98a36de0764e75226c741122efb3305739abae0e59a08758",
  "kuchnia-ai-recipe.schema.json": "fc84c28b2bc987d2a1c2038466be6ad12f45ae70ab18b1816f912312ec837c07",
  "kuchnia-ai-przyklad.json": "329eb751610e8f6a97f29c311807aeb32739c8b329275be5cf58b24bbc98780c",
  "preview-storage.mjs?v=7.1.0": "0053987ed71f5876f3189d35174900aacfdb1bfda5dec6ce122fa3e1827b027c"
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
    const currentApp=new URL('app.mjs?v=7.1.0',ROOT).href;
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
