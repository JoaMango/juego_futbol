// Service worker mínimo: Chrome lo pide para ofrecer "Instalar juego".
// No guarda nada: el servidor de LAN ya sirve todo al toque.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
