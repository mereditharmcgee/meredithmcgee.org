// Side Quests' service worker, for the home-screen app. It only looks after
// /play/ (its scope), so the rest of the site is never touched. It lets the
// app open without a connection: the page is always fetched fresh when there
// is a connection, and the saved copy is only a fallback. Built files have
// unique names, so once fetched they are served from the saved copy. Calls to
// other sites (the family board's database, the Recia font) are left alone.
// Rosedle has its own worker (/rosedle/sw.js) for its own pages.
const CACHE = 'sidequests-v1';
const PAGE = '/play/';

self.addEventListener('install', (event) => {
	self.skipWaiting();
	event.waitUntil(caches.open(CACHE).then((cache) => cache.add(PAGE)).catch(() => {}));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k.startsWith('sidequests-') && k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim()),
	);
});

const keep = (request, response) => {
	if (response.ok && response.type === 'basic' && !response.redirected) {
		const copy = response.clone();
		caches.open(CACHE).then((cache) => cache.put(request, copy));
	}
	return response;
};

self.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	// The page: fresh when online, the saved copy when not.
	if (request.mode === 'navigate') {
		if (url.pathname !== PAGE) return;
		event.respondWith(
			fetch(request)
				.then((response) => keep(PAGE, response))
				.catch(() => caches.match(PAGE).then((hit) => hit || Response.error())),
		);
		return;
	}

	// Built files, fonts, images and the app's own files: saved copy first.
	if (/^\/(_astro|fonts|img|play)\//.test(url.pathname) && !url.pathname.endsWith('/sw.js')) {
		event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((response) => keep(request, response))));
	}
});
