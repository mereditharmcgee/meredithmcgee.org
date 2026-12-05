// Rosedle's service worker. It lets the home-screen app open without a
// connection. The page itself is always fetched fresh when there is a
// connection, so updates show up right away; the saved copy is only a
// fallback. Built files have unique names, so once fetched they are served
// from the saved copy. Calls to other sites (the family board's database,
// the Recia font) are left alone.
const CACHE = 'rosedle-v1';
const PAGE = '/rosedle/';

self.addEventListener('install', (event) => {
	self.skipWaiting();
	event.waitUntil(caches.open(CACHE).then((cache) => cache.add(PAGE)).catch(() => {}));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k.startsWith('rosedle-') && k !== CACHE).map((k) => caches.delete(k))))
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
		event.respondWith(
			fetch(request)
				.then((response) => keep(PAGE, response))
				.catch(() => caches.match(PAGE).then((hit) => hit || Response.error())),
		);
		return;
	}

	// Built files, fonts, images and the app's own files: saved copy first.
	if (/^\/(_astro|fonts|img|rosedle)\//.test(url.pathname) && !url.pathname.endsWith('/sw.js')) {
		event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((response) => keep(request, response))));
	}
});
