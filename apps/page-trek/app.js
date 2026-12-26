'use strict';
(function () {
  const C = window.Core, A = window.Android || null;
  const $ = (s, el) => (el || document).querySelector(s), $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = p => { let s = p; while (s.length < 11) s += Math.random().toString(36).slice(2); return s.slice(0, 11); };
  const FACES = ['🦊', '🐼', '🦁', '🐯', '🐸', '🦉', '🐨', '🦄', '🐙', '🦅', '🐺', '🐢'];
  const COLORS = ['#24508c', '#1c7a5b', '#a8323e', '#7a4a9c', '#a35312', '#1d6d7d', '#59427a', '#446127'];
  const today = () => C.dayKey(new Date());
  const pg = n => C.fmt(n) + (C.fmt(n) === '1' ? ' page' : ' pages');

  // ================= saved state =================
  const KEY = 'pagetrek1';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* first start */ }
  S = Object.assign({ device: rnd('d'), me: null, url: '', readers: {}, dirty: {}, synced: 0, size: 2, face: 'literata', theme: '' }, S || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('This phone is out of storage space'); } };
  const me = () => S.readers[S.me];
  const touch = () => { S.dirty[S.me] = 1; save(); };
  const link = () => S.url || window.FAMILY_URL || '';
  const okLink = u => C.validLink(u) || /^http:\/\/(localhost|127\.0\.0\.1):\d+\/exec$/.test(u);
  {
    const m = location.hash.match(/^#join=(.+)$/);
    if (m) { let u = ''; try { u = decodeURIComponent(m[1]); } catch (e) { /* broken link */ } if (okLink(u)) { S.url = u; save(); } }
  }

  // ================= family sync =================
  let syncing = null, syncState = '';
  function sync() {
    if (!link()) return Promise.resolve(false);
    if (syncing) return syncing;
    const sent = Object.keys(S.dirty).filter(id => S.readers[id]);
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
    S.dirty = {};
    syncing = fetch(link(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: stop.signal,
      body: JSON.stringify({ v: 1, readers: sent.map(id => S.readers[id]) }) })
      .then(r => r.json()).then(j => {
        if (!j.ok) throw new Error(j.error || 'sync');
        const next = {};
        for (const r of j.readers) next[r.id] = (r.id === S.me || S.dirty[r.id]) ? C.mergeReader(S.readers[r.id], r) : r;
        for (const id in S.readers) if (!next[id] && (id === S.me || S.dirty[id])) { next[id] = S.readers[id]; S.dirty[id] = 1; }
        S.readers = next; if (R) R.b = me().books[R.meta.id] || (me().books[R.meta.id] = R.b);
        S.synced = Date.now(); syncState = ''; save(); return true;
      }).catch(() => { sent.forEach(id => { S.dirty[id] = 1; }); syncState = 'offline'; save(); return false; })
      .finally(() => { clearTimeout(t); syncing = null; });
    return syncing;
  }
  const syncAndShow = () => sync().then(ok => { if (!R && tab && $('#sheet').hidden) show(tab); return ok; });

  // ================= small helpers =================
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
  function sheet(html) {
    const s = $('#sheet'); s.innerHTML = '<div role="dialog" aria-modal="true">' + html + '</div>'; s.hidden = false;
    s.onclick = e => { if (e.target === s) closeSheet(); };
    return s.firstChild;
  }
  function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; if (R) R.last = performance.now(); }
  let LIB = null;
  const lib = () => LIB ? Promise.resolve(LIB) : fetch('books/library.json').then(r => r.json()).then(j => (LIB = j));
  const bookOf = id => LIB.find(b => String(b.id) === String(id));
  function cover(b, prog, done) {
    const u = prog > 0 ? `<u class="${done ? 'full' : ''}" style="height:${Math.max(16, Math.round((done ? 1 : prog) * 92))}%"></u>` : '';
    return `<span class="cover ${b.cover ? 'pic' : 'plain'}" style="--c:${COLORS[b.id % COLORS.length]}">` +
      (b.cover ? `<img src="books/${b.cover}" alt="" loading="lazy">` : '') + `<strong>${esc(b.title)}</strong><em>${esc(b.author)}</em>${u}</span>`;
  }
  const progress = b => { const x = me().books[b.id]; return x ? Math.min(1, (x.pos || 0) / b.words) : 0; };

  // ================= start: who is reading =================
  function newReader(name, avatar) {
    const id = rnd('r');
    S.readers[id] = { id, name, avatar, ts: Date.now(), days: {}, books: {} };
    S.me = id; touch(); sync(); go('today');
  }
  function welcome(form) {
    tab = null; $('#tabs').hidden = true;
    const known = Object.values(S.readers);
    if (known.length && !form) {
      $('#app').innerHTML = `<h1>Who is reading?</h1><p class="soft" style="margin-top:6px">Choose your name to keep your pages and books.</p>` +
        known.map(r => `<button class="who row" data-id="${r.id}"><span class="face">${esc(r.avatar)}</span><b class="grow">${esc(r.name)}</b></button>`).join('') +
        `<button class="btn" id="new" style="margin-top:18px">I'm a new reader</button>`;
      $$('.who').forEach(b => { b.onclick = () => { S.me = b.dataset.id; save(); go('today'); }; });
      $('#new').onclick = () => welcome(true);
      return;
    }
    let av = FACES[Math.floor(Math.random() * FACES.length)];
    $('#app').innerHTML = `<h1>Read 10 minutes every day</h1><p class="soft" style="margin-top:8px">Pick a book, start reading, and watch your ribbon grow.</p>
      <label for="nm">Your name</label><input id="nm" maxlength="20" autocomplete="off" placeholder="First name or nickname">
      <label>Your animal</label><div class="faces">${FACES.map(f => `<button data-f="${f}" aria-pressed="${f === av}">${f}</button>`).join('')}</div>
      <button class="btn" id="ok" style="margin-top:24px" disabled>Start the challenge</button>
      ${link() ? '' : `<button class="btn alt" id="join" style="margin-top:10px;background:none">I have a family link</button>`}`;
    $('#nm').oninput = e => { $('#ok').disabled = !e.target.value.trim(); };
    $$('.faces button').forEach(b => { b.onclick = () => { av = b.dataset.f; $$('.faces button').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
    $('#ok').onclick = () => newReader($('#nm').value.trim(), av);
    if ($('#join')) $('#join').onclick = () => familySheet(() => welcome());
  }

  // ================= tabs =================
  let tab = null, month = null, mode = 'pages';
  function go(t) { month = null; $('#tabs').hidden = false; show(t); window.scrollTo(0, 0); if (t === 'rank') syncAndShow(); }
  function show(t) {
    if (!me()) return welcome();
    tab = t; $$('#tabs button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    ({ today: todayTab, books: booksTab, rank: rankTab })[t]();
  }

  function todayTab() {
    const r = me(), st = C.stats(r, today()), secs = st.todaySecs, done = secs >= C.GOAL_SECONDS;
    const lastId = Object.keys(r.books).filter(k => !r.books[k].done && bookOf(k)).sort((a, b) => r.books[b].ts - r.books[a].ts)[0];
    const b = lastId && bookOf(lastId), mins = Math.floor(secs / 60), left = Math.ceil((C.GOAL_SECONDS - secs) / 60);
    const msg = done ? 'Done for today!' : secs > 0 ? `${left} more ${left === 1 ? 'minute' : 'minutes'} today` : 'Read 10 minutes today';
    $('#app').innerHTML = `
      <div class="row"><span class="face">${esc(r.avatar)}</span><h1 class="grow" style="overflow:hidden;text-overflow:ellipsis">${esc(r.name)}</h1>
        <button class="icon" id="gear" aria-label="Settings"><svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg></button></div>
      <section class="hero"><span class="track"></span><span class="ribbon ${done ? 'done' : ''}" style="height:calc((100% - 20px) * ${Math.min(1, secs / C.GOAL_SECONDS)})">${mins}<small>min</small></span>
        <h2>${msg}</h2><p>${st.todayPages >= .05 ? pg(st.todayPages) + ' read today.' : 'Any book counts.'}${done ? ' You can keep reading.' : ''}</p>
        ${b ? `<div class="row"><span class="mini">${cover(b, 0)}</span><p class="grow">${esc(b.title)}<br>${Math.round(progress(b) * 100)}% read</p></div>` : ''}
        <button class="btn" id="read">${b ? 'Keep reading' : 'Choose a book'}</button></section>
      <div class="stats"><div><b>${C.fmt(st.pages)}</b>pages in total</div><div><b>${C.fmt(st.avg)}</b>pages a day</div><div><b>${st.streak}</b>${st.streak === 1 ? 'day' : 'days'} in a row</div></div>
      <section class="card" id="cal"></section>`;
    $('#gear').onclick = settings;
    $('#read').onclick = () => b ? openBook(b.id) : go('books');
    calendar(st);
  }

  function calendar(st) {
    const now = today(), cur = month || now.slice(0, 7), [y, m] = cur.split('-').map(Number);
    const first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const move = d => { const x = new Date(y, m - 1 + d, 1); month = C.dayKey(x).slice(0, 7); calendar(st); };
    let cells = '', sum = 0;
    for (let i = 0; i < lead; i++) cells += '<span></span>';
    for (let d = 1; d <= n; d++) {
      const k = cur + '-' + String(d).padStart(2, '0'), x = st.daily[k], p = x ? x.w / C.WORDS_PER_PAGE : 0; sum += p;
      const cls = (k > now ? ' off' : '') + (p >= 10 ? ' lots' : p > 0 ? ' some' : '') + (k === now ? ' today' : '') + (x && x.s >= C.GOAL_SECONDS ? ' goal' : '');
      cells += `<button class="day${cls}" data-k="${k}" aria-label="${d}: ${pg(p)}"><span>${d}</span>${x ? `<b>${p >= 10 ? Math.round(p) : C.fmt(p)}</b>` : ''}</button>`;
    }
    $('#cal').innerHTML = `<div class="row"><button class="icon" id="pm" aria-label="Previous month"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="grow" style="text-align:center"><h2>${first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><span class="soft" id="cinfo">${pg(sum)} this month</span></div>
      <button class="icon" id="nm2" aria-label="Next month" ${cur >= now.slice(0, 7) ? 'style="visibility:hidden"' : ''}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="cal">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(x => `<i>${x}</i>`).join('')}${cells}</div><div class="key">10 minutes done. The number is pages read that day.</div>`;
    $('#pm').onclick = () => move(-1); $('#nm2').onclick = () => move(1);
    $$('.day').forEach(b => { b.onclick = () => {
      const x = st.daily[b.dataset.k], day = C.parseDay(b.dataset.k).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      $('#cinfo').textContent = b.dataset.k > now ? day + ': still to come' : x ? `${day}: ${pg(x.w / C.WORDS_PER_PAGE)}, ${Math.floor(x.s / 60)} min` : `${day}: no reading`;
    }; });
  }

  function booksTab() {
    const shelves = [['easy', 'Short and with pictures'], ['middle', 'Stories in chapters'], ['big', 'Long adventures']];
    const r = me();
    $('#app').innerHTML = '<h1>Books</h1>' + shelves.map(([k, t]) => `<h2 style="margin-top:22px">${t}</h2><div class="shelf">` +
      LIB.filter(b => b.shelf === k).map(b => { const x = r.books[b.id]; return `<button class="bk" data-id="${b.id}" aria-label="${esc(b.title)}, ${esc(b.author)}">${cover(b, progress(b), x && x.done)}<small>${x && x.done ? 'Finished' : pg(Math.max(1, Math.round(b.words / C.WORDS_PER_PAGE)))}</small></button>`; }).join('') + '</div>').join('');
    $$('.bk').forEach(b => { b.onclick = () => openBook(b.dataset.id); });
  }

  function rankTab() {
    const rows = C.ranking(Object.values(S.readers), mode, today()), top = Math.max(...rows.map(x => x.value), 0.001);
    const when = !link() ? '' : syncState ? 'No connection. Showing the last results on this phone.' : S.synced ? 'Updated ' + new Date(S.synced).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
    $('#app').innerHTML = `<div class="row"><h1 class="grow">Ranking</h1>${link() ? '<button class="icon" id="re" aria-label="Update"><svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/></svg></button>' : ''}</div>
      <div class="seg"><button data-m="pages" aria-pressed="${mode === 'pages'}">Total pages</button><button data-m="avg" aria-pressed="${mode === 'avg'}">Pages a day</button></div>
      <ol class="rk">${rows.map(x => `<li class="${x.r.id === S.me ? 'me' : ''}"><span class="pl">${x.place}</span><span class="face">${esc(x.r.avatar)}</span>
        <span class="nm">${esc(x.r.name)}<small>${x.st.todaySecs >= C.GOAL_SECONDS ? 'Read 10 minutes today' : x.st.todaySecs >= 60 ? Math.floor(x.st.todaySecs / 60) + ' min today' : 'Not yet today'}${x.st.streak > 1 ? ', ' + x.st.streak + ' days in a row' : ''}</small></span>
        <span class="v">${C.fmt(x.value)}<small>${mode === 'avg' ? 'pages a day' : 'pages'}</small></span>
        <span class="bar"><span style="width:${Math.max(0, x.value / top * 100)}%"></span></span></li>`).join('')}</ol>
      <p class="soft" style="font-size:14px">${mode === 'avg' ? 'Total pages divided by all days since the first reading day.' : 'One page is 250 words on every phone.'} ${esc(when)}</p>
      ${link() ? '' : '<section class="card"><h2>Race with your family</h2><p class="soft" style="margin:6px 0 12px">Add the family link to see everyone here.</p><button class="btn" id="fam">Add family link</button></section>'}`;
    $$('.seg button').forEach(b => { b.onclick = () => { mode = b.dataset.m; rankTab(); }; });
    if ($('#re')) $('#re').onclick = () => { toast('Updating'); syncAndShow().then(ok => toast(ok ? 'Up to date' : 'No connection. Try again later.')); };
    if ($('#fam')) $('#fam').onclick = () => familySheet();
  }

  // ================= settings =================
  function settings() {
    const r = me(); let av = r.avatar;
    const d = sheet(`<h2>Settings</h2><label for="snm">Your name</label><input id="snm" maxlength="20" autocomplete="off" value="${esc(r.name)}">
      <label>Your animal</label><div class="faces">${FACES.map(f => `<button data-f="${f}" aria-pressed="${f === av}">${f}</button>`).join('')}</div>
      <button class="btn" id="sok" style="margin-top:18px">Save</button>
      <button class="btn alt" id="sfam" style="margin-top:10px;background:#fff">${link() ? 'Family link' : 'Add family link'}</button>
      <button class="btn alt" id="ssw" style="margin-top:10px;background:#fff">Switch reader</button>
      <p class="soft" style="font-size:13px;margin-top:16px">Page Trek ${A && A.appVersion ? esc(A.appVersion()) : ''} Texts are public domain books prepared by the volunteers of Project Gutenberg (gutenberg.org). Fonts: Andika and Literata, SIL Open Font License.</p>`);
    $$('.faces button', d).forEach(b => { b.onclick = () => { av = b.dataset.f; $$('.faces button', d).forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
    $('#sok').onclick = () => { const n = $('#snm').value.trim(); if (!n) return $('#snm').focus(); Object.assign(me(), { name: n, avatar: av, ts: Date.now() }); touch(); closeSheet(); show(tab); sync(); };
    $('#sfam').onclick = () => familySheet();
    $('#ssw').onclick = () => { closeSheet(); welcome(); };
  }
  function familySheet(after) {
    const has = link();
    const d = sheet(`<h2>Family link</h2><p class="soft" style="margin-top:6px">Everyone who uses the same link is in the same ranking. Ask a parent for it.</p>
      <label for="furl">Link</label><input id="furl" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" placeholder="https://script.google.com/macros/s/..." value="${esc(has)}">
      <p class="err" id="ferr" hidden></p><button class="btn" id="fok" style="margin-top:14px">Connect</button>
      ${has ? '<button class="btn alt" id="fsh" style="margin-top:10px;background:#fff">Share the link</button>' : ''}`);
    const err = m => { $('#ferr').textContent = m; $('#ferr').hidden = !m; };
    $('#fok').onclick = async () => {
      let u = $('#furl').value.trim(); const j = u.match(/#join=(.+)$/); if (j) { try { u = decodeURIComponent(j[1]); } catch (e) { /* checked below */ } }
      if (!okLink(u)) return err('This is not a family link. It starts with https://script.google.com/macros/s/ and ends with /exec.');
      err(''); $('#fok').disabled = true; $('#fok').textContent = 'Connecting';
      if (syncing) await syncing;
      const old = S.url; S.url = u; for (const id in S.readers) if (id === S.me) S.dirty[id] = 1;
      if (await sync()) { save(); closeSheet(); toast('Connected'); after ? after() : show(tab); }
      else { S.url = old; save(); $('#fok').disabled = false; $('#fok').textContent = 'Connect'; err('Could not connect. Check the internet and the link, then try again.'); }
    };
    if ($('#fsh', d)) $('#fsh', d).onclick = () => {
      if (A && A.share) A.share(has); else if (navigator.share) navigator.share({ text: has }).catch(() => {});
      else { $('#furl').select(); document.execCommand('copy'); toast('Copied'); }
    };
  }

  // ================= reader =================
  const SIZES = [16, 18, 20, 23, 27, 32];
  let R = null;     // the open book
  const fmtLeft = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function wake(on) {
    if (A && A.keepAwake) return A.keepAwake(on);
    if (on && navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { if (R && !R.idle) R.lock = l; else l.release(); }).catch(() => {});
    if (!on && R && R.lock) { R.lock.release(); R.lock = null; }
  }
  // Browsers allow sound only after a tap, so the sound engine starts when a book is opened.
  let AC = null;
  function chime() {
    try { [523, 659, 784, 1047].forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * .16; o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + .75); }); } catch (e) { /* silent phone */ }
    if (A && A.vibrate) A.vibrate(); else if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }

  async function openBook(id) {
    const meta = bookOf(id); let data;
    try { const r = await fetch(`books/${meta.id}.json`); if (!r.ok) throw 0; data = await r.json(); }
    catch (e) { return toast('This book needs internet the first time you open it'); }
    if (R) return;
    const b = me().books[meta.id] = me().books[meta.id] || { pos: 0, ts: Date.now(), round: 0, iv: [], done: false };
    const off = [0]; data.chapters.forEach((c, i) => off.push(off[i] + c.n));
    R = { meta, data, b, off, ch: 0, page: 0, starts: [0], dwell: {}, last: performance.now(), tick: performance.now(), idle: false, fast: 0, lock: null, cheered: todaySecs() >= C.GOAL_SECONDS, startPages: C.stats(me(), today()).pages };
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { /* no sound */ }
    const el = $('#reader'); el.hidden = false; $('#tabs').hidden = true; document.body.style.overflow = 'hidden';
    el.innerHTML = `<div class="rtop"><button class="icon" id="rx" aria-label="Close the book"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button class="icon" id="rt" aria-label="Chapters"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg></button><span class="ct"></span>
      <button class="icon" id="ra" aria-label="Letters and colours" style="font-weight:700;font-size:19px">Aa</button><span class="slot"></span><span class="rib ribbon"></span><span class="rprog"><span></span></span></div>
      <div class="view" tabindex="0"><div class="flow still"></div></div><div class="rbot"><span id="rp"></span><span id="rl"></span></div>`;
    $('#rx').onclick = closeBook; $('#rt').onclick = chapters; $('#ra').onclick = look;
    gestures($('.view'));
    look.apply(); wake(true);
    await Promise.all(['20px Literata', 'italic 20px Literata', 'bold 20px Literata', '20px Andika', 'bold 20px Andika'].map(f => document.fonts.load(f).catch(() => {})));
    if (!R) return;
    goTo(Math.min(R.b.pos || 0, meta.words - 1), true);
    clearInterval(timer); timer = setInterval(tick, 500); ribbon();
  }
  let timer = null;
  const todaySecs = () => { const d = me().days[today()]; let s = 0; for (const k in d) s += d[k].s; return s; };
  function mine() { const r = me(), k = today(), d = r.days[k] = r.days[k] || {}; return d[S.device] = d[S.device] || { w: 0, s: 0 }; }

  function goTo(pos, keep) { let c = 0; while (c < R.data.chapters.length - 1 && pos >= R.off[c + 1]) c++; layout(c, pos - R.off[c], keep); }
  // Put a chapter into screen-wide columns and find the first word of every screen.
  function layout(c, word, keep) {
    const ch = R.data.chapters[c], flow = $('.flow'), view = $('.view'), W = view.clientWidth, H = view.clientHeight - 12, P = W > 560 ? 40 : 22;
    R.ch = c; R.W = W;
    flow.classList.add('still');
    flow.style.cssText = `width:${W}px;height:${H}px;padding:0 ${P}px;column-width:${W - 2 * P}px;column-gap:${2 * P}px;font-size:${SIZES[S.size]}px`;
    flow.innerHTML = (ch.t ? `<h2>${esc(ch.t)}</h2>` : '') + ch.b.map(b => b[0] === 'i'
      ? `<img src="books/${b[1]}" width="${b[2]}" height="${b[3]}" alt="" style="${fit(b[2], b[3], W - 2 * P, H * .72)}">`
      : b[0] === 's' ? `<h3>${b[1]}</h3>` : `<p${b[0] === 'v' ? ' class="v"' : ''}>${b[1]}</p>`).join('');
    const words = [], w = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode.closest('h2') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    for (let n; (n = w.nextNode());) { const re = /\S+/g; for (let m; (m = re.exec(n.data));) words.push([n, m.index, m[0].length]); }
    R.words = words.length;
    const left = flow.getBoundingClientRect().left, rg = document.createRange();
    const col = i => { const [n, a, l] = words[i]; rg.setStart(n, a); rg.setEnd(n, a + l); const q = rg.getClientRects()[0]; return q ? Math.floor((q.left - left) / W) : 0; };
    const cols = Math.max(1, Math.ceil((flow.scrollWidth - 1) / W)), starts = [];
    for (let k = 0, lo = 0; k < cols; k++) { let hi = words.length; while (lo < hi) { const m = (lo + hi) >> 1; if (col(m) >= k) hi = m; else lo = m + 1; } starts.push(lo); }
    starts[0] = 0; R.starts = starts;
    let p = 0; while (p < cols - 1 && starts[p + 1] <= word) p++;
    if (word === Infinity) p = cols - 1;
    // a picture page has no words of its own: open on the picture in front of the word
    if (word !== Infinity) while (p > 0 && starts[p] === starts[p - 1] && starts[p] === word) p--;
    turnTo(p, keep);
    requestAnimationFrame(() => flow.classList.remove('still'));
  }
  function fit(w, h, mw, mh) { const k = Math.min(mw / w, mh / h, 1.6); return `width:${Math.floor(w * k)}px;height:${Math.floor(h * k)}px`; }
  const range = () => { const a = R.starts[R.page], b = R.page + 1 < R.starts.length ? R.starts[R.page + 1] : R.words; return [a, b]; };
  function turnTo(p, keep) {      // keep: same place, only the letters or the screen changed
    R.page = p; R.last = performance.now();
    $('.flow').style.transform = `translate3d(${-p * R.W}px,0,0)`;
    const pos = R.off[R.ch] + R.starts[p], [a, b] = range();
    R.need = C.minSeconds(b - a); R.key = R.ch + ':' + a + ':' + b;
    if (!keep && pos !== R.b.pos) { R.b.pos = pos; R.b.ts = Date.now(); touch(); }
    const total = Math.max(1, Math.ceil(R.meta.words / C.WORDS_PER_PAGE)), at = Math.min(total, Math.floor((pos) / C.WORDS_PER_PAGE) + 1);
    $('.ct').textContent = R.data.chapters[R.ch].t || R.meta.title;
    $('#rp').textContent = `Page ${at} of ${total}`; $('#rl').textContent = `${pg(todayPages())} today`;
  }
  const todayPages = () => { const d = me().days[today()]; let w = 0; for (const k in d) w += d[k].w; return w / C.WORDS_PER_PAGE; };
  function turn(dir) {
    if (!R || !R.key || $('.over')) return;      // no key: the book is still being laid out
    if (dir > 0) {
      const [a, b] = range(), got = (R.dwell[R.key] || 0) + .6 >= R.need;
      if (b > a && !got) { if (++R.fast === 3) { toast('Too fast! These pages do not count yet.'); R.fast = 0; } } else R.fast = 0;
      if (R.page + 1 < R.starts.length) turnTo(R.page + 1);
      else if (R.ch + 1 < R.data.chapters.length) layout(R.ch + 1, 0);
      else finish();
    } else if (R.page > 0) turnTo(R.page - 1);
    else if (R.ch > 0) layout(R.ch - 1, Infinity);
  }

  // Twice a second: count time while someone is really reading, then count the words of this screen.
  function tick() {
    if (!R) return;
    const now = performance.now(), dt = Math.min(2, (now - R.tick) / 1000); R.tick = now;
    if (document.visibilityState !== 'visible' || R.idle || $('.over') || !$('#sheet').hidden) return;
    const [a, b] = range(), patience = Math.max(90, 45 + (b - a) * 1.5);      // slow readers get plenty of time
    if ((now - R.last) / 1000 > patience) return goIdle();
    const day = mine(); day.s += dt;
    const k = R.key; R.dwell[k] = (R.dwell[k] || 0) + dt;
    if (R.dwell[k] >= R.need && b > a) {
      const x = C.addInterval(R.b.iv, R.off[R.ch] + a, R.off[R.ch] + b);
      if (x.added) { R.b.iv = x.iv; day.w += x.added; touch(); $('#rl').textContent = `${pg(todayPages())} today`; }
    }
    if (now - (R.saved || 0) > 4000) { R.saved = now; touch(); }
    ribbon();
    if (!R.cheered && todaySecs() >= C.GOAL_SECONDS) cheer();
  }
  function ribbon() {
    const s = todaySecs(), done = s >= C.GOAL_SECONDS, el = $('.rib');
    el.className = 'rib ribbon' + (done ? ' done' : '') + (R.idle ? ' paused' : '');
    const bar = $('.rprog span'); bar.style.width = Math.min(100, s / C.GOAL_SECONDS * 100) + '%'; bar.className = done ? 'full' : '';
    el.innerHTML = done ? `${Math.floor(s / 60)}<small>min</small>` : `${fmtLeft(C.GOAL_SECONDS - s)}<small>left</small>`;
  }
  function cheer() {
    R.cheered = true; touch(); chime(); sync();
    const d = document.createElement('div'); d.className = 'cheer'; d.setAttribute('role', 'alert');
    d.innerHTML = `<h2>10 minutes done!</h2><p style="margin-top:4px">Today counts. You can stop here or keep reading to climb the ranking.</p>
      <div class="row"><button class="btn" id="ck">Keep reading</button><button class="btn alt" id="cs">Stop for today</button></div>`;
    $('#reader').appendChild(d);
    $('#ck').onclick = () => { d.remove(); R.last = performance.now(); }; $('#cs').onclick = closeBook;
  }
  function over(html) { const d = document.createElement('div'); d.className = 'over'; d.innerHTML = html; $('#reader').appendChild(d); return d; }
  function goIdle() {
    R.idle = true; wake(false); ribbon(); touch();
    const d = over(`<span class="face">${esc(me().avatar)}</span><h1>Still reading?</h1><p>The timer is paused.</p><button class="btn">Yes, go on</button>`);
    $('.btn', d).onclick = () => { d.remove(); R.idle = false; R.last = R.tick = performance.now(); wake(true); ribbon(); };
  }
  function finish() {
    const first = !R.b.done; R.b.done = true; R.b.ts = Date.now(); touch(); if (first) chime();
    const d = over(`<span class="face">${esc(me().avatar)}</span><h1>You finished ${esc(R.meta.title)}!</h1><p>${pg(R.meta.words / C.WORDS_PER_PAGE)} long.</p>
      <button class="btn" id="fn">Choose another book</button><button class="btn alt" id="fa">Read it again</button><button class="btn alt" id="fb">Back to the last page</button>`);
    $('#fn').onclick = () => { closeBook(); go('books'); };
    $('#fa').onclick = () => { d.remove(); const b = R.b; Object.assign(b, { round: (b.round || 0) + 1, iv: [], pos: 0, ts: Date.now(), done: false }); R.dwell = {}; touch(); goTo(0); };
    $('#fb').onclick = () => { d.remove(); R.last = performance.now(); };
  }
  function closeBook() {
    if (!R) return;
    clearInterval(timer); wake(false);
    const gain = C.stats(me(), today()).pages - R.startPages; touch();
    R = null; const el = $('#reader'); el.hidden = true; el.innerHTML = ''; document.body.style.overflow = ''; closeSheet();
    go('today'); syncAndShow(); if (gain >= .05) toast(`+${pg(gain)}`);
  }
  function gestures(v) {
    let x0 = null, y0 = 0, t0 = 0;
    v.onpointerdown = e => { x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); if (R) R.last = t0; };
    v.onpointercancel = () => { x0 = null; };
    v.onpointerup = e => {
      if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return turn(dx < 0 ? 1 : -1);
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && performance.now() - t0 < 600) { const q = v.getBoundingClientRect(); turn(e.clientX - q.left < q.width * .33 ? -1 : 1); }
    };
  }
  document.addEventListener('keydown', e => { if (!R || !$('#sheet').hidden) return; if (e.key === 'ArrowRight' || e.key === ' ') turn(1); else if (e.key === 'ArrowLeft') turn(-1); else if (e.key === 'Escape') closeBook(); });

  function chapters() {
    const d = sheet(`<h2>${esc(R.meta.title)}</h2><p class="soft">${esc(R.meta.author)}</p><div style="margin-top:10px">` +
      R.data.chapters.map((c, i) => `<button class="toc" data-i="${i}" ${i === R.ch ? 'aria-current="true"' : ''}>${esc(c.t || 'Beginning')}</button>`).join('') + '</div>');
    $$('.toc', d).forEach(b => { b.onclick = () => { closeSheet(); layout(+b.dataset.i, 0); }; });
    const cur = $('.toc[aria-current]', d); if (cur) cur.scrollIntoView({ block: 'center' });
  }
  function look() {
    const seg = (name, opts, val) => `<div class="seg" data-n="${name}">${opts.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;
    const draw = () => {
      const d = sheet(`<h2>Letters and colours</h2><label>Size</label>${seg('size', SIZES.map((s, i) => [i, `<span style="font-size:${Math.min(26, 11 + i * 3)}px">A</span>`]), S.size)}
        <label>Letters</label>${seg('face', [['literata', '<span style="font-family:var(--book)">Book</span>'], ['andika', 'Clear']], S.face)}
        <label>Paper</label>${seg('theme', [['', 'White'], ['sepia', 'Cream'], ['night', 'Night']], S.theme)}
        <button class="btn" id="lk" style="margin-top:18px">Done</button>`);
      $$('.seg button', d).forEach(b => { b.onclick = () => { const n = b.parentNode.dataset.n; S[n] = n === 'size' ? +b.dataset.v : b.dataset.v; save(); look.apply(); goTo(R.b.pos, true); draw(); }; });
      $('#lk').onclick = closeSheet;
    };
    draw();
  }
  look.apply = () => { $('#reader').className = [S.theme, S.face === 'andika' ? 'andika' : ''].join(' ').trim(); };

  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (R && $('.view') && $('.view').clientWidth) goTo(R.b.pos, true); }, 200); });
  document.addEventListener('visibilitychange', () => {
    if (R) { R.tick = R.last = performance.now(); touch(); if (document.visibilityState === 'visible' && !R.idle) wake(true); }
    if (S.me && Object.keys(S.dirty).length) sync();
    if (document.visibilityState === 'visible' && !R && tab && $('#sheet').hidden) syncAndShow();
  });
  window.addEventListener('online', () => { if (S.me) sync(); });

  // Android back button: true = handled here
  window.onAndroidBack = () => {
    if (!$('#sheet').hidden) { closeSheet(); return true; }
    if (R) { closeBook(); return true; }
    if (tab && tab !== 'today') { go('today'); return true; }
    return false;
  };

  $$('#tabs button').forEach(b => { b.onclick = () => go(b.dataset.tab); });
  if (!A && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  lib().then(async () => { if (me()) { go('today'); syncAndShow(); } else { if (link()) await Promise.race([sync(), new Promise(r => setTimeout(r, 6000))]); welcome(); } })
    .catch(() => { $('#app').innerHTML = '<h1>Page Trek could not start</h1><p>Check the internet connection and open the app again.</p>'; });
})();
