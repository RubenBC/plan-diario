/* Primero la red; si no hay conexión, la última copia guardada. */
const C='plan-v15';
const BASE=['./','index.html','estilos.css?v=15','app.js?v=15','data.js?v=15','art.js?v=15','vendor/supabase.js?v=15','manifest.json','img/curl.webp','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('plan-v')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(new URL('./',location).pathname)||u.searchParams.has('chk'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!u.searchParams.has('r')){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r})
    .catch(()=>caches.match(e.request).then(m=>m||(e.request.mode==='navigate'?caches.match('./'):Response.error()))))});
