// FrankShift service worker: push notifications, and (since 1.92.0) a saved copy of the app so it opens at once.
// The saved copy is checked against version.json every time the app opens, so staff still get each new version.
// The phone plays its own notification sound; FrankShift's in-app tones play while the app is open.
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(refreshShell().catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// The app saves the language the person picked, so alerts come in that language.
async function lang(){
  try { const r = await (await caches.open('fs-pref')).match('fs-lang'); const v = r ? (await r.text()).trim() : ''; if (v === 'es' || v === 'en') return v; } catch {}
  return /^es\b/i.test((self.navigator && self.navigator.language) || '') ? 'es' : 'en';
}
// Each kind feels different in the pocket: order = two short taps, urgent = fast long buzzing, alarm = three long buzzes,
// maintenance (engineering) = three knocks and a long buzz.
const VIBE = { order: [150, 100, 150], urgent: [300, 100, 300, 100, 300, 100, 300, 100, 700], alarm: [900, 250, 900, 250, 1200],
  mention: [80, 60, 80], start: [80, 60, 160], done: [60, 50, 60, 50, 220], test: [200, 100, 200],
  // engineering: three quick knocks and a long buzz (like a hammer), twice when urgent
  // an order was edited: a light triple tap
  edit: [60, 50, 60, 50, 60],
  // laundry: a load finished or was stopped, three long buzzes like a dryer
  laundry: [500, 200, 500, 200, 500],
  // tomorrow's shift (Schedules): one soft tap and a short buzz
  sched: [120, 120, 320],
  // a room is ready for inspection on the Board: two quick taps and a medium buzz
  insp: [120, 80, 120, 80, 400],
  // Lost & Found: an item reached 10, 20, 30, 60 or 90 days on hold, two soft taps
  lost: [100, 120, 100],
  eng: [90, 70, 90, 70, 90, 220, 650], engUrgent: [90, 70, 90, 70, 90, 220, 650, 300, 90, 70, 90, 70, 90, 220, 900] };

// Each hotel's alerts come with its own colored bell; alerts with no hotel use FrankShift purple.
const ICON = { MGT: 'notify-mgt.png', FDT: 'notify-fdt.png', HWY: 'notify-hwy.png' };
// The app keeps the server address and the person's session here, so "I'm on it" works from the alert itself.
async function auth(){
  try { const r = await (await caches.open('fs-pref')).match('fs-auth'); return r ? JSON.parse(await r.text()) : null; } catch { return null; }
}

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'FrankShift', body: e.data && e.data.text() }; }
  const urgent = !!d.urgent || /URGENT/.test(d.title || '');
  e.waitUntil(lang().then(l => {
    const es = l === 'es';
    const title = (es && d.title_es) || d.title || 'FrankShift';
    const body = (es && d.body_es) || d.body || (es ? 'Nuevo pedido' : 'New request');
    // Android shows these two buttons on alerts about an open order; iPhone shows none and a tap opens the order
    const actions = d.act === 'start' && d.oid ? [{ action: 'start', title: es ? 'Voy' : "I'm on it" }, { action: 'open', title: es ? 'Abrir' : 'Open' }] : [];
    return self.registration.showNotification(title, {
      body,
      actions,
      tag: d.tag || undefined,
      renotify: true,
      silent: false,
      requireInteraction: urgent,
      vibrate: VIBE[d.kind === 'eng' ? (urgent ? 'engUrgent' : 'eng') : d.kind === 'alarm' ? 'alarm' : urgent ? 'urgent' : d.kind] || [200, 100, 200],
      // the hotel bell: in colour inside the alert, and as a white silhouette in the Android status bar
      // (Android draws only the shape of a badge, so a full-colour square shows up as a white box)
      icon: ICON[d.hotel] || 'notify-fs.png',
      badge: 'badge-bell.png',
      timestamp: Date.now(),
      // maintenance alerts open Engineer
      data: { url: self.registration.scope + (d.kind === 'eng' ? '#eng' : d.hash === '#team' || d.hash === '#passon' || d.hash === '#laundry' || d.hash === '#board' || d.hash === '#sched' || d.hash === '#lost' ? d.hash : '#orders'),
        oid: d.oid || null, room: d.room || null, ticket: d.ticket || null, hotel: d.hotel || null, es },
    });
  }));
});

// "I'm on it" on the alert: take the order without opening the app, then tell whoever asked, like the button in the app does.
async function startFromAlert(d){
  const a = await auth();
  if (!a || !a.token || !a.api || !a.key) return false;
  const post = (path, body) => fetch(a.api + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: a.key }, body: JSON.stringify(body) });
  try {
    const r = await post('/rest/v1/rpc/sc_order_update', { p_token: a.token, p_order: d.oid, p_action: 'start', p_assignee: null });
    if (!r.ok) return false;
  } catch { return false; }
  post('/functions/v1/notify', { token: a.token, status_order: d.oid }).catch(() => {});
  const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  list.forEach(c => c.postMessage({ t: 'refresh' }));
  const where = d.room ? (d.es ? ' · Hab. ' : ' · Room ') + d.room : '';
  await self.registration.showNotification((d.es ? 'En proceso' : 'On it') + where, {
    body: (d.es ? 'Quedó a tu nombre. Márcala Lista en FrankShift al terminar.' : "It's yours now. Mark it Done in FrankShift when you finish.") + (d.ticket ? '\n' + d.ticket : ''),
    tag: d.ticket ? 'mine-' + d.ticket : 'mine', silent: true, renotify: false,
    icon: ICON[d.hotel] || 'notify-fs.png', badge: 'badge-bell.png', timestamp: Date.now(),
    data: { url: self.registration.scope + '#orders' } });
  return true;
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  if (e.action === 'start' && e.notification.data && e.notification.data.oid) {
    // if it can't be taken from here (taken already, signed out), open the order so the person sees why
    e.waitUntil(startFromAlert(e.notification.data).then(ok => ok ? null : openAt(url)));
    return;
  }
  e.waitUntil(openAt(url));
});
function openAt(url){
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    // the app is open: bring it up on the screen the alert is about
    for (const c of list) { if (c.url.startsWith(self.registration.scope)) { c.focus(); c.postMessage({ t: 'refresh', go: new URL(url).hash }); return; } }
    return self.clients.openWindow(url);
  });
}

/* ===== 1.92.0: open fast. The phone keeps the app's three pieces (index.html, app.css, app.js) and opens from them at once.
   Every open also asks version.json in the background; when there is a new version it downloads the whole new set, checks
   that the pieces belong together, and uses it from the next open (the app's "New version" bar still shows, and its
   Update button loads the new version straight from the network). Supabase, version.json and the other pages
   (mapa, qr, registro, firma) always go to the network, as before. The fonts are kept too, so the text shows at once. ===== */
const SHELL = 'fs-shell-';
const BASE = () => self.registration.scope;                      // https://frankshift.app/
const META = () => BASE() + '__shell';                           // marks a complete saved copy
const vnum = v => String(v).split('.').map(Number);
const vcmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };

// the newest complete saved copy, or null
async function shellCache(){
  const names = (await caches.keys()).filter(n => n.startsWith(SHELL)).sort((a, b) => vcmp(b.slice(SHELL.length), a.slice(SHELL.length)));
  for (const n of names) { const c = await caches.open(n); if (await c.match(META())) return { c, v: n.slice(SHELL.length) }; }
  return null;
}

// download a new saved copy when version.json (or the Update button) names a version the phone doesn't have yet
let refreshing = null;
function refreshShell(want){ if (!refreshing) refreshing = saveShell(want).catch(() => {}).finally(() => { refreshing = null; }); return refreshing; }
async function saveShell(want){
  const base = BASE();
  if (!want) { const r = await fetch(base + 'version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; want = String((await r.json()).version || ''); }
  if (!/^\d+\.\d+\.\d+$/.test(want)) return;
  const cur = await shellCache(); if (cur && cur.v === want) return;
  const idx = await fetch(base, { cache: 'no-cache' }); if (!idx.ok || idx.redirected) return;
  const html = await idx.clone().text();
  const m = html.match(/window\.FS_SHELL='([^']+)'/);
  if (!m || m[1] !== want) return;                               // the site isn't all on the new version yet: try at the next open
  const parts = [...html.matchAll(/(?:href|src)="(app\.(?:css|js)\?v=[^"]+)"/g)].map(x => new URL(x[1], base).href);
  if (parts.length !== 2) return;
  const res = await Promise.all(parts.map(u => fetch(u, { cache: 'no-cache' })));
  if (res.some(r => !r.ok)) return;
  const js = await res[parts.findIndex(u => /\/app\.js\?/.test(u))].clone().text();
  if (!js.includes("const APP_VERSION = '" + want + "'")) return; // app.js isn't the same version as index.html: don't keep it
  const c = await caches.open(SHELL + want);
  await c.put(base, idx);
  await Promise.all(parts.map((u, i) => c.put(u, res[i])));
  await c.put(META(), new Response(want));
  for (const n of await caches.keys()) if (n.startsWith(SHELL) && n !== SHELL + want) await caches.delete(n);
}

async function openApp(e, u){
  const v = u.searchParams.get('v');
  const cur = await shellCache().catch(() => null);
  if (cur && (!v || v === cur.v)) {
    const r = await cur.c.match(BASE());
    if (r) { e.waitUntil(refreshShell()); return r; }
  }
  // nothing saved yet, or the Update button asked for a version the phone doesn't have: go to the network, as before
  try { const r = await fetch(e.request); e.waitUntil(refreshShell(v)); return r; }
  catch (err) { const r = cur && await cur.c.match(BASE()); if (r) return r; throw err; }
}

async function appPart(req){
  const hit = await caches.match(req);
  return hit || fetch(req, { cache: 'no-cache' });
}

// fonts: the saved copy at once, refreshed in the background
async function keepFont(e, req){
  const c = await caches.open('fs-fonts'), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url), root = new URL(BASE()).pathname;
  if (u.origin === self.location.origin) {
    if (req.mode === 'navigate' && (u.pathname === root || u.pathname === root + 'index.html')) { e.respondWith(openApp(e, u)); return; }
    if (u.pathname === root + 'app.js' || u.pathname === root + 'app.css') { e.respondWith(appPart(req)); return; }
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(keepFont(e, req));
});
