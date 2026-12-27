// Page : réseau d'abord (dernière version), sinon copie locale. Police et icônes : copie locale d'abord.
const C='souffle',F=['./','manifest.webmanifest','lexend.woff2','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const fresh=async q=>{const r=await fetch(q,{cache:'no-cache'});if(r.ok)(await caches.open(C)).put(q,r.clone());return r};
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
  if(q.mode==='navigate')e.respondWith((async()=>{const old=await caches.match('./'),net=fetch('./',{cache:'no-cache'}).then(async r=>{if(r.ok)await (await caches.open(C)).put('./',r.clone());return r.ok||!old?r:old});
    if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(k=>setTimeout(k,3000,old))])})());
  else e.respondWith(caches.match(q).then(r=>r||fresh(q)))});
