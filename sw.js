// L'app parte sempre dalla copia salvata (subito, anche con rete debole o assente).
// A ogni aggiornamento cambia VERSIONE: i file nuovi si scaricano tutti insieme in sottofondo
// e l'app mostra «Nuova versione»: così non si mescolano mai file di versioni diverse.
const VERSIONE='electricus-v13';
const FILE=['./','index.html','stanze.js','inserimento.js','lavori.js','documenti.js','dxf-parser.js','manifest.webmanifest','icona-180.png','icona-192.png','icona-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(VERSIONE);
  await Promise.all(FILE.map(async f=>{const r=await fetch(f+'?v='+VERSIONE,{cache:'reload'});if(!r.ok||r.redirected)throw new Error('file non scaricato: '+f);await c.put(f,r)}));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==VERSIONE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(VERSIONE).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
