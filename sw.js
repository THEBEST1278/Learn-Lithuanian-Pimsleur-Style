// Service worker: makes the app work offline.
//   App files: network first (so updates arrive), falling back to the cached copy.
//   Audio: cache first. The page's "Download for offline" button fills AUDIO_CACHE in bulk.
const SHELL_CACHE = 'lithuanian-ear-shell-v3';
const AUDIO_CACHE = 'lithuanian-ear-audio-v1';
const SHELL = [
  './',
  'index.html',
  'app/lang.js',
  'manifest.webmanifest',
  'app/style.css',
  'app/app.js',
  'app/course.js',
  'app/dialogues.js',
  'app/songs.js',
  'app/letters.js',
  'app/audio-manifest.js',
  'app/audio-timing.js',
  'app/audio-fixed.js',
  'app/native-audio.js',
  'app/etymology.js',
  'app/lexicon.js',
  'app/tones.js',
  'app/drills.js',
  'app/texts.js',
  'app/vendor/qrcode.min.js',
  'app/icons/icon-192.png',
  'app/icons/icon-512.png',
];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's own short-term cache, so a new version saves new files.
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  const keep = [SHELL_CACHE, AUDIO_CACHE];
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => (k.startsWith('lithuanian-ear-') || k.startsWith('learn-lithuanian-')) && !keep.includes(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network with a timeout, so a slow connection falls back to the cache quickly.
function fromNetwork(req, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    // The page itself is asked for fresh (it names the version of every other file).
    const fresh = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : req;
    fetch(fresh).then(r => { clearTimeout(t); resolve(r); }, err => { clearTimeout(t); reject(err); });
  });
}

// Players ask for a recording in pieces (iPhones insist on it), so a saved copy is served in pieces too.
async function piece(req, res) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m) return res;
  const all = await res.arrayBuffer(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, all.byteLength - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } });
  return new Response(all.slice(from, to + 1), {
    status: 206,
    headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Length': String(to - from + 1), 'Content-Range': `bytes ${from}-${to}/${all.byteLength}`, 'Accept-Ranges': 'bytes' },
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // GitHub API etc. go straight to the network
  if (url.pathname.endsWith('/version.json')) return; // the update check always asks the server

  if (url.pathname.includes('/audio/')) {
    e.respondWith(
      caches.open(AUDIO_CACHE).then(async c => {
        const hit = await c.match(url.href);
        if (hit) return piece(req, hit);
        const r = await fetch(req);
        if (r.status === 200) c.put(url.href, r.clone());
        return r;
      })
    );
    return;
  }

  e.respondWith(
    fromNetwork(req, 4000)
      .then(r => {
        if (r.status === 200) {
          const copy = r.clone();
          caches.open(SHELL_CACHE).then(c => c.put(req, copy));
        }
        return r;
      })
      .catch(async () =>
        (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' ? caches.match('./') : Response.error())
      )
  );
});
