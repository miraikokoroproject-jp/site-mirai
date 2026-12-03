// Retira a versão pública de teste dos navegadores que já a abriram.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  const cache = await caches.open('mirai-md-v16');
  const scope = self.registration.scope;
  const entradas = await cache.keys();
  await Promise.all(entradas.filter(req => req.url.startsWith(scope)).map(req => cache.delete(req)));
  await self.clients.claim();
  const abas = await self.clients.matchAll({ type: 'window' });
  await Promise.all(abas.filter(aba => aba.url.startsWith(scope)).map(aba => aba.navigate(scope)));
  await self.registration.unregister();
})()));
