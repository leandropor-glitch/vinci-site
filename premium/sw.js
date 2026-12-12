const cacheName='vinci-premium-assets-v1';
const assets=['/premium/club.css','/premium/auth.js','/premium/landing.js','/premium/app/icon-192.png','/premium/app/icon-512.png','/premium/manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('dashvinci-club-assets-')&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const {request}=event;
 const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!assets.includes(url.pathname))return;
 event.respondWith(fetch(request).catch(()=>caches.match(request)));
});
