// Counts visits and plays on the Apps pages and in the games, with GoatCounter (https://bekdaulet.goatcounter.com, private dashboard).
// No cookies, no outside script. Sent: the page or event name, the site somebody came from, the screen width. Never sent: names, answers, results, codes.
// A game's progress is read on the device only to see that one more level, flight or session is finished.
// Add a page: put its folder in tools/addcount.py. Switch off on a device: button on the Apps page (localStorage "skipgc").
(function () {
  const OFF = 'skipgc', get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, js = k => { try { return JSON.parse(get(k)) || {}; } catch (e) { return {}; } };
  const quiet = () => get(OFF) === 't' || location.hostname !== 'bekdaulet.github.io' || navigator.webdriver || /Headless|; wv\)/.test(navigator.userAgent) || window !== window.parent;
  const from = (() => { try { const u = new URL(document.referrer); return u.host === location.host ? '' : u.origin; } catch (e) { return ''; } })();
  function send(path, event, every) {
    if (quiet()) return;
    const q = new URLSearchParams({ p: path, t: event ? path : document.title, s: screen.width, rnd: Math.random().toString(36).slice(2, 7) });
    if (event) q.set('e', 'true'); else if (from) q.set('r', from);
    if (every) q.set('ns', 'true');
    const url = 'https://bekdaulet.goatcounter.com/count?' + q;
    try { if (navigator.sendBeacon && navigator.sendBeacon(url)) return; } catch (e) { /* the picture below */ }
    new Image().src = url;
  }
  const page = location.pathname.replace(/index\.html$/, ''), game = (page.match(/^\/apps\/([a-z-]+)\//) || [])[1];
  // tally('started') from a game, or from below; every: count each time, not once per visitor
  window.tally = (what, every) => game && send(game + ': ' + what, true, every);
  window.tally.on = () => get(OFF) !== 't';
  window.tally.set = on => { try { on ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, 't'); } catch (e) { /* private window */ } };
  const visit = () => send(page), seen = f => document.visibilityState === 'visible' ? f() : document.addEventListener('visibilitychange', function g() { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', g); f(); } });
  seen(visit);
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[download]'); if (a) send('download: ' + a.getAttribute('href').split('/').pop(), true); });
  // the switch on the Apps page
  const b = document.getElementById('count-switch');
  if (b) { const show = () => { const on = window.tally.on(); b.textContent = on ? b.dataset.off : b.dataset.on; b.setAttribute('aria-pressed', String(!on)); }; b.hidden = false; b.addEventListener('click', () => { window.tally.set(!window.tally.on()); show(); }); show(); }
  if (!game) return;
  // how much is finished on this device
  const size = (o, f = x => x) => Object.values(o || {}).filter(f).length;
  const DONE = {
    'jungle-coder': ['level finished', () => size(js('jc100_progress').stars)],
    'code-caravan': ['level finished', () => size(js('code_caravan_save_v1').stars)],
    qyran: ['mission or flight finished', () => size(js('qyran.prog').done, () => 1)],
    apex: ['city mission finished', () => Object.values(js('apex1').done || {}).reduce((n, x) => n + (+x || 0), 0)],
    oceancoach: ['swim written down', () => (js('oceancoach').logs || []).length],
    readery: ['10 minutes read', () => { const s = js('pagetrek1'), r = (s.readers || {})[s.me] || {}; return size(r.days, d => size(d, x => x.s) && Object.values(d).reduce((n, x) => n + (x.s || 0), 0) >= 600); }]
  }[game];
  let had = DONE ? DONE[1]() : 0, secs = 0, used = false;
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { used = true; }, { passive: true, capture: true }));
  const look = () => { if (!DONE) return; let n = had; try { n = DONE[1](); } catch (e) { return; } for (let i = had; i < Math.min(n, had + 3); i++) window.tally(DONE[0], true); had = n; };
  setInterval(() => { if (document.visibilityState !== 'visible') return; look(); if (!used) return; secs += 5; if (secs === 60) window.tally('played 1 minute'); if (secs === 600) window.tally('played 10 minutes'); }, 5000);
  addEventListener('pagehide', look);
  // Apex: a race ends on its result page, which can be drawn again
  if (game === 'apex' && typeof window.results === 'function') { const f = window.results; window.results = function () { let fresh = false; try { fresh = !R.saved; } catch (e) { /* other build */ } const x = f.apply(this, arguments); if (fresh) window.tally('race finished', true); return x; }; }
})();
