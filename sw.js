'use strict';
const ROOT=new URL('./',self.registration.scope),PREFIX='kuchnia-static:'+ROOT.pathname+':',CACHE=PREFIX+'v1-40c6cde948baf5fb';
const ASSETS=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(x=>new URL(x,ROOT).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname))return;const home=u.pathname===ROOT.pathname||u.pathname===ROOT.pathname+'index.html';if(r.mode==='navigate'&&home){event.respondWith(caches.open(CACHE).then(async c=>(await c.match(ASSETS[0]))||fetch(r)));return;}if(ASSETS.includes(u.href)){event.respondWith(caches.open(CACHE).then(async c=>(await c.match(r))||fetch(r)));}});
