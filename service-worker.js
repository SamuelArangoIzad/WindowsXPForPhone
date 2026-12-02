const VERSION = "4d93e457e7979119";
const ASSETS = [
  "./src/js/services/quota-service.js",
  "./src/js/services/trash-service.js",
  "./src/js/services/transfer-service.js",
  "./src/js/services/file-service.js",
  "./src/js/services/directory-service.js",
  "./src/js/services/legacy-migration.js",
  "./src/js/services/persistence-adapter.js",
  "./src/js/services/indexeddb-engine.js",
  "./apps/system-diagnostics/system-diagnostics.js",
  "./src/css/diagnostics98.css",
  "./apps/task-manager/task-manager.js",
  "./src/css/task-manager98.css",
  "./src/js/core/error-manager.js",
  "./src/js/core/service-registry.js",
  "./src/js/core/resource-manager.js",
  "./src/js/core/event-bus.js",
  "./src/js/core/process-manager.js",
  "./src/js/core/application-catalog.js",
  "./src/js/core/application-registry.js",
  "./src/js/core/kernel-runtime.js",
  "./src/css/mobile98.css",
  "./src/css/power98.css",
  "./src/css/effects98.css",
  "./assets/icons/cursor98-arrow.svg",
  "./assets/icons/cursor98-wait.svg",
  "./src/css/context98.css",
  "./src/css/explorer98.css",
  "./src/css/windows98-manager.css",
  "./",
  "./apps/calculator/calculator.js",
  "./apps/explorer/explorer.js",
  "./apps/games/games.js",
  "./apps/media-player/player.js",
  "./apps/notepad/notepad.js",
  "./apps/paint/paint.js",
  "./apps/settings/settings.js",
  "./apps/terminal/terminal.js",
  "./assets/icons/pwa/app-192.png",
  "./assets/icons/pwa/app-512.png",
  "./assets/icons/pwa/apple-touch-icon.png",
  "./assets/icons/pwa/maskable-512.png",
  "./assets/icons/system/bin-empty.svg",
  "./assets/icons/system/bin-full.svg",
  "./assets/icons/system/computer.svg",
  "./assets/icons/system/drive.svg",
  "./assets/icons/system/favicon.svg",
  "./assets/icons/system/file.svg",
  "./assets/icons/system/folder.svg",
  "./assets/icons/system/media.svg",
  "./assets/icons/system/notepad.svg",
  "./assets/icons/system/paint.svg",
  "./assets/wallpapers/classic-blue.svg",
  "./assets/wallpapers/green-hills.svg",
  "./index.html",
  "./manifest.json",
  "./src/css/base.css",
  "./src/css/boot98.css",
  "./src/css/classic.css",
  "./src/css/desktop.css",
  "./src/css/desktop98.css",
  "./src/css/login98.css",
  "./src/css/reset.css",
  "./src/css/responsive.css",
  "./src/css/retro-enhancements.css",
  "./src/css/start-menu.css",
  "./src/css/start98.css",
  "./src/css/taskbar.css",
  "./src/css/taskbar98.css",
  "./src/css/variables.css",
  "./src/css/windows.css",
  "./src/css/windows98-theme.css",
  "./src/js/components/boot-screen.js",
  "./src/js/components/clock.js",
  "./src/js/components/context-menu.js",
  "./src/js/components/desktop98.js",
  "./src/js/components/login98.js",
  "./src/js/components/start-menu.js",
  "./src/js/components/system-tray.js",
  "./src/js/core/kernel.js",
  "./src/js/core/window-manager.js",
  "./src/js/main.js",
  "./src/js/services/audio.js",
  "./src/js/services/dialogs.js",
  "./src/js/services/filesystem.js",
  "./src/js/services/fullscreen.js",
  "./src/js/services/install-pwa.js",
  "./src/js/services/lifecycle.js",
  "./src/js/services/offline-registration.js",
  "./src/js/services/power.js",
  "./src/js/services/window-viewport.js"
];
// G5.2: offline app shell, scoped to this deployment.
const SCOPE = self.registration.scope;
const PREFIX = 'xpforphone-offline:' + SCOPE + ':';
const CACHE = PREFIX + VERSION;
const URLS = ASSETS.map(path => new URL(path, SCOPE).href);
const STATIC = new Set(URLS);
self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        await cache.addAll(URLS.map(url => new Request(url, {cache:'reload'})));
    })());
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const key of await caches.keys()) {
            if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
        }
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET' || !req.url.startsWith(SCOPE) || req.headers.has('range')) return;
    const url = new URL(req.url);
    if (req.mode === 'navigate') {
        if (url.pathname !== new URL(SCOPE).pathname && url.pathname !== new URL('index.html', SCOPE).pathname) return;
        event.respondWith((async () => {
            const cache = await caches.open(CACHE);
            return await cache.match(new URL('index.html', SCOPE).href) || fetch(req);
        })());
    } else if (STATIC.has(url.href)) {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE);
            return await cache.match(req) || fetch(req);
        })());
    }
});
