// Service worker d'Alentours : l'appli s'ouvre vite et même sans réseau (avec les lieux déjà vus).
const VERSION = 'alentours-v1';
const COQUILLE = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(COQUILLE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Réseau d'abord (pour avoir toujours la dernière version), cache si hors-ligne.
async function reseauDabord(req) {
  const c = await caches.open(VERSION);
  try {
    const r = await fetch(req, {cache: 'no-cache'});
    if (r.ok) c.put(req, r.clone());
    return r;
  } catch (e) {
    return (await c.match(req, {ignoreSearch: true})) || Response.error();
  }
}
// Cache d'abord, mis à jour en arrière-plan (bibliothèques, polices, tuiles de lieux).
async function cacheDabord(req) {
  const c = await caches.open(VERSION);
  const deja = await c.match(req);
  const frais = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => deja);
  return deja || frais;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const ici = u.origin === location.origin && u.pathname.startsWith(new URL(self.registration.scope).pathname);
  if (ici && (req.mode === 'navigate' || /(index\.html|config\.js|meta\.json)$/.test(u.pathname) || u.pathname.endsWith('/'))) return e.respondWith(reseauDabord(req));
  if (ici) return e.respondWith(cacheDabord(req));
  if (/^(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com)$/.test(u.hostname)) return e.respondWith(cacheDabord(req));
  // Le reste (carte, avis, Vélib, itinéraire…) passe directement par le réseau.
});
