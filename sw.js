const cacheName = 'corpo-forte-v7';
const paths = ['./','./index.html','./style.css','./plano.js','./app.js','./sync.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
const urls = new Set(paths.map(path=>new URL(path,self.location.href).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(paths)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('corpo-forte-')&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if (event.request.method!=='GET'||!urls.has(url.origin+url.pathname)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    const cached=await cache.match(url.origin+url.pathname);
    return cached||fetch(event.request);
  })());
});
