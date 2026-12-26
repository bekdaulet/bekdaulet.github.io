// Page Trek: rules of the challenge. Pure functions, no DOM, so tests/verify.mjs can run them.
(function (root) {
  'use strict';
  const WORDS_PER_PAGE = 250;   // one "page" is the same amount of text on every phone and font size
  const GOAL_SECONDS = 600;     // 10 minutes a day
  const MAX_WPM = 400;          // turning pages faster than this does not count as reading

  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseDay = k => { const p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };
  const shiftDay = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);

  // ---- which words of a book were already counted: sorted, non-overlapping [from, to) ----
  function addInterval(iv, a, b) {
    if (!(b > a)) return { iv, added: 0 };
    const before = size(iv), out = [];
    let lo = a, hi = b, placed = false;
    for (const [x, y] of iv) {
      if (y < lo) out.push([x, y]);
      else if (x > hi) { if (!placed) { out.push([lo, hi]); placed = true; } out.push([x, y]); }
      else { lo = Math.min(lo, x); hi = Math.max(hi, y); }
    }
    if (!placed) out.push([lo, hi]);
    return { iv: out, added: size(out) - before };
  }
  const size = iv => iv.reduce((s, p) => s + p[1] - p[0], 0);
  const minSeconds = words => words ? Math.max(2, words / MAX_WPM * 60) : 0;

  // ---- totals ----
  function daily(reader) {              // {day: {w, s}} summed over the reader's devices
    const out = {};
    for (const k in reader.days || {}) {
      const t = { w: 0, s: 0 };
      for (const dev in reader.days[k]) { t.w += reader.days[k][dev].w; t.s += reader.days[k][dev].s; }
      if (t.w || t.s) out[k] = t;
    }
    return out;
  }
  function stats(reader, today) {
    const d = daily(reader), keys = Object.keys(d).filter(k => k <= today).sort();
    let words = 0, secs = 0, best = 0, goals = 0;
    for (const k of keys) {
      words += d[k].w; secs += d[k].s; best = Math.max(best, d[k].w);
      if (d[k].s >= GOAL_SECONDS) goals++;
    }
    // Average counts every calendar day since the first one, also days without reading.
    // Today joins only once something was read, so nobody drops just because it is morning.
    let span = 0;
    if (keys.length) span = daysBetween(keys[0], today) + (d[today] ? 1 : 0);
    const met = k => !!d[k] && d[k].s >= GOAL_SECONDS;
    let streak = 0, k = met(today) ? today : shiftDay(today, -1);
    while (met(k)) { streak++; k = shiftDay(k, -1); }
    return {
      pages: words / WORDS_PER_PAGE, avg: span ? words / WORDS_PER_PAGE / span : 0, span, streak, goals,
      minutes: secs / 60, best: best / WORDS_PER_PAGE, first: keys[0] || null, daily: d,
      todaySecs: d[today] ? d[today].s : 0, todayPages: d[today] ? d[today].w / WORDS_PER_PAGE : 0
    };
  }
  function ranking(readers, mode, today) {
    const rows = readers.map(r => ({ r, st: stats(r, today) }));
    const val = x => mode === 'avg' ? x.st.avg : x.st.pages;
    const shown = x => Math.round(val(x) * 10);
    rows.sort((a, b) => val(b) - val(a) || a.r.name.localeCompare(b.r.name));
    rows.forEach((x, i) => { x.value = val(x); x.place = i && shown(rows[i - 1]) === shown(x) ? rows[i - 1].place : i + 1; });
    return rows;
  }

  // ---- merging two copies of one reader (this phone / the family sheet). Order never matters. ----
  function mergeBook(a, b) {
    if (!a) return b; if (!b) return a;
    if ((a.round || 0) !== (b.round || 0)) return (a.round || 0) > (b.round || 0) ? a : b;
    const late = (a.ts || 0) >= (b.ts || 0) ? a : b;
    let iv = a.iv || [];
    for (const p of b.iv || []) iv = addInterval(iv, p[0], p[1]).iv;
    return { pos: late.pos, ts: late.ts, round: a.round || 0, iv, done: !!(a.done || b.done) };
  }
  function mergeReader(a, b) {
    if (!a) return b; if (!b) return a;
    const p = (a.ts || 0) >= (b.ts || 0) ? a : b;
    const out = { id: a.id, name: p.name, avatar: p.avatar, ts: p.ts, days: {}, books: {} };
    for (const src of [a, b]) for (const k in src.days || {}) for (const dev in src.days[k]) {
      const day = out.days[k] = out.days[k] || {}, x = src.days[k][dev], y = day[dev] || { w: 0, s: 0 };
      day[dev] = { w: Math.max(x.w, y.w), s: Math.max(x.s, y.s) };
    }
    for (const src of [a, b]) for (const k in src.books || {}) out.books[k] = mergeBook(out.books[k], src.books[k]);
    return out;
  }
  const fmt = p => { const v = Math.round(p * 10) / 10; return v >= 100 ? String(Math.round(v)) : String(v); };
  const validLink = u => /^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+|macros)\/s\/[\w-]+\/exec$/.test(u);

  root.Core = { WORDS_PER_PAGE, GOAL_SECONDS, MAX_WPM, dayKey, parseDay, shiftDay, daysBetween, addInterval, size,
    minSeconds, daily, stats, ranking, mergeBook, mergeReader, fmt, validLink };
})(typeof window !== 'undefined' ? window : globalThis);
