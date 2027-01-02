// Kintsu service worker. The app files (cache V) are replaced on every release;
// the big libraries (cache L) are kept between releases, so updates stay small.
const V='kintsu-v190',L='kintsu-libs-1',
  SHELL=['./','index.html','app.js','manifest.json','icon-192.png','icon-512.png'],
  LIBS=['sql-wasm.js','sql-wasm.wasm','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{
  const c=await caches.open(V);
  await Promise.all(SHELL.map(async u=>{const r=await fetch(new Request(u,{cache:'reload'}));if(!r.ok)throw Error('Could not download '+u);await c.put(u,r)}));
  const l=await caches.open(L);
  await Promise.all(LIBS.map(async u=>{try{if(!await l.match(u))await l.add(u)}catch{}}))})())});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V&&n!==L).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&/cdnjs\.cloudflare\.com|sql-wasm/.test(e.request.url))caches.open(L).then(c=>c.put(e.request,res.clone()));return res})))});
