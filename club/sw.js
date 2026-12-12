self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(
 caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dashvinci-club-assets-')).map(k=>caches.delete(k))))
 .then(()=>self.registration.unregister())
));
