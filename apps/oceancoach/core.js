// Plan engine: no screen, no storage, no clock of its own, so that it can be tested alone.
// Numbers marked (own) are our own choice inside the range of the sources; all others come from the sources listed in data.js.
const Core = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sum = a => a.reduce((x, y) => x + y, 0);
  // ---------- dates as 'YYYY-MM-DD', free of time zones ----------
  const num = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5), iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const add = (d, n) => iso(num(d) + n), days = (a, b) => num(b) - num(a), dow = d => (num(d) + 3) % 7;      // 0 = Monday
  const monday = d => add(d, -dow(d)), local = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const time = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const seconds = t => { const m = String(t).trim().replace(/[.,\s]/g, ':').match(/^(?:(\d{1,2}):)?(\d{1,3}):(\d{1,2})$/); return m && +m[3] < 60 ? (+m[1] || 0) * 3600 + m[2] * 60 + +m[3] : null; };
  const between = (x, pts) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (x - a) / (c - a); } return pts[pts.length - 1][1]; };

  // ---------- what a distance asks for ----------
  const AIMS = { finish: [1, 1], race: [1.4, 1.1], win: [1.9, 1.25] };      // (own) times the finisher's week and longest swim
  function target(p, aim = p.aim) {
    const [v, l] = AIMS[aim] || AIMS.finish, n = p.days.length;
    return { long: Math.round(p.goal * between(p.goal, [[2000, 1], [5000, .9], [10000, .8]]) * l / 50) * 50,
      peak: Math.round(Math.min(between(p.goal, [[750, 3200], [1500, 5500], [3000, 9500], [5000, 14000], [10000, 20000]]) * v, n * 5500) / 100) * 100, taper: p.goal <= 2000 ? 1 : 2 };
  }
  const cuts = m => m <= 2000 ? [.6] : m <= 5000 ? [.75, .5] : [.7, .42];
  const stepL = L => L < 25 ? 2.5 : L < 50 ? 6.25 : L < 100 ? 25 : L < 400 ? 50 : Math.max(L < 1000 ? 100 : 0, L * .1);      // short swims grow by lengths, long ones by 10 %
  const stepV = V => Math.max(250, V * .1);
  const firstV = (L, n) => n * (L < 50 ? 400 : L < 200 ? 700 : L < 400 ? 900 : L < 1000 ? 1200 : 1600);
  const stage = L => L < 50 ? 'learn' : L < 400 ? 'build' : 'swim';

  // weeks: how many until and with the race week. Returns one entry a week.
  function simulate(start, weeks, tg, { rate = 1, k0 = 0, n = 3, hold = false, goal = 1500 } = {}) {
    let { L, V } = start; const out = [], cut = cuts(goal), t0 = weeks - tg.taper;
    for (let i = 0; i < weeks; i++) {
      if (i >= t0) { const c = cut[i - t0 + cut.length - tg.taper] || .5; out.push({ kind: i === weeks - 1 ? 'race' : 'taper', V: V * c, L: L * (i === weeks - 1 ? .25 : .5), top: L, vol: V }); continue; }
      const rest = L >= 50 && (k0 + i) % 4 === 3 && i !== t0 - 1;
      if (rest) { out.push({ kind: 'easy', V: V * .77, L: L * .65, top: L, vol: V }); continue; }
      if (!(hold && i === 0)) { const v = Math.min(Math.max(tg.peak, V), V + stepV(V) * rate); V = L < 50 ? Math.min(v, n * 600) : v; L = Math.max(L, Math.min(tg.long, L + stepL(L) * rate, L < 400 ? 1e9 : V * (n > 2 ? .5 : .6))); }
      out.push({ kind: 'build', V, L, top: L, vol: V });
    }
    return out;
  }
  // Is there enough time? Always judged by what a finisher needs.
  function enough(p, start, weeks) {
    const tg = target(p, 'finish'), o = { n: p.days.length, goal: p.goal }, far = simulate(start, 260, { ...tg, taper: 0 }, o), at = far.findIndex(w => w.top >= tg.long * .97 && w.vol >= tg.peak * .75), need = at + 1 + tg.taper;
    if (at < 0) return { need: null, ok: 'days', reach: far.at(-1).top };      // so few swims a week that the long swim can never get long enough
    if (weeks === null) return { need, ok: 'yes' };
    const last = simulate(start, Math.max(weeks, 1), tg, o).at(-1); return { need, ok: weeks >= need ? 'yes' : weeks > tg.taper && last.top >= tg.long * .8 && last.vol >= tg.peak * .55 ? 'tight' : 'no', reach: last.top };
  }

  // ---------- what the log says about the swimmer now ----------
  const week = (S, m) => S.logs.filter(l => l.type !== 'strength' && l.result !== 'dns' && l.date >= m && l.date < add(m, 7));
  function assess(S, at) {      // at: a Monday; only what happened before it counts, with one exception: longer swims and pain count at once
    const p = S.profile, swims = S.logs.filter(l => l.type !== 'strength' && l.result !== 'dns'), recent = swims.filter(l => days(l.date, at) <= 42 && (!p.reset || l.date >= p.start)), fresh = days(p.start, at) <= 42, last = swims.filter(l => l.date < at).map(l => l.date).sort().at(-1);
    const best = Math.max(0, ...recent.map(l => l.longest || 0)), ever = Math.max(p.longest, 0, ...swims.map(l => l.longest || 0));
    let L = Math.max(best, fresh ? p.longest : 0) || ever * .5; if (S.gates && S.gates.len25) L = Math.max(L, 25);
    const first = firstV(L, p.days.length), past = [1, 2, 3, 4].map(k => add(at, -7 * k)).filter(m => m >= monday(p.start)).map(m => ({ m, done: sum(week(S, m).map(l => l.metres || 0)), plan: S.weeks[m] && S.weeks[m].V, vol: S.weeks[m] && S.weeks[m].vol, kind: S.weeks[m] && S.weeks[m].kind }));
    let V = Math.max(0, ...past.map(w => w.plan && w.vol ? w.vol * Math.min(1.1, w.done / w.plan) : w.done)); if (!past.length || days(p.start, at) <= 7 && V < first) V = Math.max(V, p.weekly || 0, first); if (L < 50) V = Math.max(V, first);
    const gap = last ? days(last, at) : Math.max(0, days(p.start, at)), why = []; let hold = false, back = 1, calm = false;
    const w1 = past[0];
    if (gap >= 21) { back = .3; calm = true; why.push('You were away for three weeks or more: we start again at about a third.'); }
    else if (gap >= 14) { back = .5; calm = true; why.push('You were away for two weeks: we start again at half.'); }
    else if (gap >= 9) { hold = true; calm = true; why.push('You missed about a week: the same distance again, all easy.'); }
    else if (w1 && w1.plan) {
      const r = w1.done / w1.plan, hard = week(S, w1.m).filter(l => l.rpe && l.want && l.rpe - l.want >= 2).length;
      if (r < .75) { hold = true; why.push('Last week was not complete, so this week does not grow.'); } else if (hard >= 2) { hold = true; why.push('Last week felt harder than it should, so this week does not grow.'); }
    }
    if (back < 1) { const old = Math.max(first, ...[3, 4, 5, 6, 7, 8].map(k => sum(week(S, add(at, -7 * k)).map(l => l.metres || 0)))); V = Math.max(old * back, p.days.length * 300); hold = true; }
    return { L: Math.round(L * 10) / 10, V: Math.round(V), hold, calm, why, back };
  }

  // ---------- sessions ----------
  const ZONES = { easy: { rpe: 3, add: 10, name: 'Easy', talk: 'You could chat at the wall.' }, steady: { rpe: 5, add: 6, name: 'Steady', talk: 'Short sentences at the wall.' }, css: { rpe: 7, add: 0, name: 'Threshold', talk: 'A few words at the wall.' },
    pace: { rpe: 6, add: 3, name: 'Race pace', talk: 'Controlled. The last one looks like the first one.' }, fast: { rpe: 9, name: 'Fast', talk: 'Quick arms, then a full rest.' }, drill: { rpe: 2, name: 'Drill', talk: 'Slow and exact. Time does not matter.' }, all: { rpe: 10, name: 'Test', talk: 'As fast as you can hold evenly.' } };
  const raceAdd = m => between(m, [[1500, 0], [5000, 3], [10000, 8]]);
  const paceOf = (z, css, goal) => !css || ZONES[z] === undefined || ZONES[z].add === undefined ? null : css + (z === 'pace' ? raceAdd(goal) : ZONES[z].add);
  const FOCUS = ['breath', 'balance', 'roll', 'line', 'catch', 'kick'];      // order of technique work
  function session(type, metres, c) {      // c: {L, long, pool, css, goal, n (number of this week), dist}
    const P = c.pool, r = x => Math.max(P, Math.round(x / P) * P), it = [], put = (n, m, zone, rest, text, x = {}) => { if (n > 0) it.push({ n: Math.round(n), m, zone, rest, text, ...x }); }, total = () => sum(it.map(i => i.n * i.m));
    const short = r(Math.max(25, P)), fifty = r(50), rep = r(c.L < 100 ? Math.min(50, c.L) : c.L < 400 ? Math.min(100, c.L / 2) : c.L < 1000 ? 200 : c.L < 2500 ? 300 : 400), even = x => Math.max(2 * P, Math.round(x / (2 * P)) * 2 * P), warm = metres > 1500 ? r(100 * Math.round(clamp(metres * .16, 200, 600) / 100)) : even(clamp(metres * .16, 100, 250)), cool = metres > 1500 ? 100 * Math.round(clamp(metres * .07, 100, 300) / 100) : 2 * P, D = Data.DRILLS, f = c.faults && c.faults.length ? c.faults[c.n % c.faults.length] : FOCUS[c.n % FOCUS.length], f2 = FOCUS.filter(x => x !== f)[(c.n + 2) % (FOCUS.length - 1)], pick = (k, s = 0) => { const a = D.filter(d => d.focus === k && (d.from || 0) <= c.L); return a.length ? a[(Math.floor(c.n / FOCUS.length) + s) % a.length] : D[0]; };
    const warmup = () => { if (c.L < 200) put(warm / fifty, fifty, 'easy', 20, 'Warm up. Breathe out under water the whole time.'); else put(1, warm, 'easy', 30, 'Warm up. Long, loose strokes; any stroke you like.'); };
    const cooldown = () => put(1, cool, 'easy', 0, 'Cool down. Half of it on your back if you can.'), fill = (z, text) => { const left = metres - total() - cool; if (left >= rep) put(Math.floor(left / rep), rep, z, c.L < 400 ? 30 : 20, text); else if (left >= fifty) put(Math.floor(left / fifty), fifty, 'easy', 15, text); };
    const drills = (share, a, b) => { const k = Math.max(2, Math.round(metres * share / 2 / fifty)); for (const d of [a, b]) put(k, fifty, 'drill', 20, fifty > 25 ? `First half ${d.name}, second half normal swimming.` : d.name, { drill: d.id }); };
    if (type === 'learn') return lesson(c);
    if (type === 'test') {
      warmup(); put(4, fifty, 'steady', 20, 'Each one a little faster than the one before.'); put(1, 400, 'all', 0, 'TEST 1: 400 m as fast as you can hold evenly. Push off from the wall, do not dive. Write the time down.', { test: 400 }); put(4, fifty, 'easy', 60, 'Very easy. Rest about 10 minutes in all.'); put(1, 200, 'all', 0, 'TEST 2: 200 m, faster than the first. Write the time down.', { test: 200 }); cooldown(); return it;
    }
    warmup();
    if (type === 'tech') { drills(c.L < 400 ? .3 : .2, pick(f), pick(f2)); fill('easy', 'Easy swimming. Keep the one thing you practised in the drills.'); }
    if (type === 'bridge') { const a = fifty, b = r(clamp(c.L / 2, 50, 200)), left = metres - total() - cool, k = Math.max(1, Math.floor(left / (4 * a + 2 * b))); put(2 * k, a, 'easy', 20, 'Calm. Breathe out early, then a quick sip of air.'); put(2 * k, b, 'easy', 30, 'No hurry: the aim is to arrive relaxed.'); put(2 * k, a, 'easy', 20, 'Same calm stroke as at the start.'); }
    if (type === 'long') { const d = r(Math.min(c.long, Math.max(P, metres - total()))); put(1, d, 'easy', 60, c.L < 400 ? 'Without stopping. So slow that it feels silly. If you need the wall, take it and note the distance.' : 'The long swim, without stopping. Start slower than you want to; finish as you began.' + (d >= 3000 ? ' Practise your race drink and gel every 20 to 30 minutes.' : ''), { long: true }); if (metres - total() - cool >= fifty * 2) fill('easy', 'Easy, loose, short rests.'); }
    if (type === 'css') { const T = clamp(metres * .4, 400, c.goal > 5000 ? 3000 : 2000), w = c.n % 3, text = 'Hold your threshold pace on every one. If you slow by more than 3 seconds, take more rest.'; if (w === 0) put(T / 100, r(100), 'css', 20, text); else if (w === 1) put(Math.max(2, T / 200), r(200), 'css', 40, text); else { const k = Math.max(1, Math.round(T / 700)); put(4 * k, r(100), 'css', 20, text); put(k, r(300), 'css', 45, 'Same pace, just longer.'); } fill('easy', 'Easy. Let the breathing settle.'); }
    if (type === 'pace') { const T = metres * .45, b = r(c.goal <= 2000 ? 300 : c.L < 2000 ? 400 : 800), d = Math.min(b, r(c.L * .6)); put(Math.max(2, T / d), d, 'pace', 30, 'The pace you want in the race. Look up twice on each length, as if for a buoy.', { drill: 'sight' }); fill('easy', 'Easy. Let the breathing settle.'); }
    if (type === 'speed') { const k = clamp(Math.round(metres * .1 / short), 6, 16); put(2, r(100), 'easy', 20, 'Get ready: easy, with a few quick strokes in the middle.'); put(k, short, 'fast', 30, 'Fast and tidy. Breathe when you need to. Rest the full time.'); fill('easy', 'Easy and long.'); }
    if (type === 'skills') { const sk = Data.SKILLS.filter(s => s.pool), a = sk[c.n % sk.length], b = sk[(c.n + 3) % sk.length]; for (const s of [a, b]) put(4, r(c.L < 800 ? 50 : 100), 'easy', 20, s.pool, { skill: s.id }); fill('steady', 'Steady. This is the speed of most of a race.'); }
    if (type === 'easy') { drills(.12, pick(f), pick(f2)); fill('easy', 'Easy. You should leave the pool fresher than you came.'); }
    cooldown(); return it;
  }
  function lesson(c) { const open = Data.GATES.filter(g => !(c.gates || {})[g.id]), now = (open.length ? open : Data.GATES.slice(-3)).slice(0, 3), done = Data.GATES.filter(g => (c.gates || {})[g.id]).slice(-1); return [...done, ...now].map(g => ({ n: g.n, m: g.m || 0, secs: g.secs, zone: 'drill', rest: 30, text: g.how, name: g.name, gate: g.id })); }

  const NAMES = { learn: 'Water lesson', tech: 'Technique', bridge: 'Joining lengths', long: 'Long swim', css: 'Threshold', pace: 'Race pace', speed: 'Speed', skills: 'Open water skills', easy: 'Easy swim', test: 'Speed test', open: 'Open water', race: 'RACE DAY' };
  const WANT = { learn: 3, tech: 3, bridge: 4, long: 4, css: 7, pace: 6, speed: 6, skills: 4, easy: 3, test: 8, race: 8 };
  function types(w, c) {      // which sessions this week, the long one last
    const n = c.nd, s = stage(c.L); if (s === 'learn') return Array(n).fill('learn');
    if (c.calm) return Array(n).fill('easy'); if (s === 'build') return ['tech', 'bridge', 'easy', 'bridge', 'easy'].slice(0, n - 1).concat('long');
    const hard = w.kind === 'easy' ? (c.testDue ? 'test' : 'easy') : w.kind === 'build' ? (!c.css && c.testDue ? 'test' : c.left <= 9 && c.n % 2 ? 'pace' : 'css') : 'pace';
    if (w.kind === 'race') return ['easy', 'pace', 'easy', 'easy', 'easy', 'easy'].slice(0, Math.min(n, 3));
    return n === 1 ? ['long'] : n === 2 ? [c.n % 2 || hard === 'test' ? hard : 'tech', 'long'] : [hard, 'tech', c.n % 2 ? 'speed' : 'skills', 'easy', 'easy'].slice(0, n - 1).concat('long');
  }
  const SHARE = { 1: [1], 2: [.5, .5], 3: [.32, .28, .4], 4: [.25, .2, .2, .35], 5: [.21, .17, .17, .15, .3], 6: [.18, .15, .15, .13, .13, .26] };
  function fillWeek(S, m, w, i, a, left) {      // turns the numbers of a week into sessions on days
    const p = S.profile, css = S.css.at(-1), dd = [...p.days].sort((x, y) => x - y), n = dd.length, k = Math.max(0, Math.round(days(monday(p.start), m) / 7)), testDue = w.top >= 400 && (!css || days(css.date, m) >= 35) && !(S.tests || []).includes(m);
    const c = { L: w.top, long: w.L, pool: p.pool, css: css && css.pace, goal: p.goal, n: k, nd: n, left, calm: a.calm && i === 0, testDue, gates: S.gates, faults: (S.faults || []).filter(x => days(x.date, m) < 42).map(x => x.focus).filter((x, i, a) => a.indexOf(x) === i) }, ty = types(w, c), share = SHARE[ty.length] || SHARE[6], longDay = dd.includes(p.longDay) ? p.longDay : dd.at(-1), rest = dd.filter(d => d !== longDay), hasLong = ty.at(-1) === 'long';
    const race = w.kind === 'race' ? p.date : null, longM = hasLong ? Math.max(w.V * share.at(-1), Math.min(w.L * 1.12 + 150, w.V * .75)) : 0, left0 = w.V - longM, others = hasLong ? share.slice(0, -1) : share, tot = sum(others) || 1;
    const order = hasLong ? rest.concat(longDay) : dd, sess = ty.map((t, j) => ({ type: t, m: hasLong && j === ty.length - 1 ? longM : left0 * others[j] / tot, date: add(m, order[j]) }));
    if (w.kind === 'race' && race) { const before = dd.map(d => add(m, d)).filter(d => days(d, race) >= 1).slice(-3); sess.length = Math.min(sess.length, before.length); sess.forEach((s, j) => { s.date = before[j]; s.m = Math.min(s.m, 1500); }); }
    const out = sess.map((s, j) => { const items = session(s.type, Math.max(s.type === 'learn' ? 200 : 300, s.m), c); return { id: m + '-' + j, type: s.type, date: s.date, items, metres: sum(items.map(x => x.n * (x.m || 0))), want: WANT[s.type] }; }).sort((x, y) => x.date < y.date ? -1 : 1);
    if (race) out.push({ id: m + '-race', type: 'race', date: race, items: [], metres: p.goal, want: 8 });
    return { m, kind: w.kind, vol: Math.round(w.vol), V: sum(out.filter(s => s.type !== 'race').map(s => s.metres)), L: Math.round(w.L), stage: stage(w.top), sessions: out };
  }
  // The whole road from the week of `today` to the race. Weeks that were already opened stay as they were.
  function plan(S, today) {
    const p = S.profile, m0 = monday(today) < monday(p.start) ? monday(p.start) : monday(today), a = assess(S, m0), tg = target(p), n = p.days.length, k0 = Math.round(days(monday(p.start), m0) / 7), E = enough(p, a, p.date ? Math.round(days(m0, monday(p.date)) / 7) + 1 : null);
    const weeks = p.date ? Math.round(days(m0, monday(p.date)) / 7) + 1 : E.need || 52; if (weeks < 1) return { over: true, weeks: [], a, tg, E };
    let rate = 1; const o = { k0, n, hold: a.hold, goal: p.goal }, peakAt = r => simulate(a, weeks, tg, { ...o, rate: r }).findIndex(w => w.top >= tg.long * .99 && w.vol >= tg.peak * .99);
    if (E.need && weeks > E.need) { let lo = .3, hi = 1; const due = weeks - tg.taper - 3; for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2, at = peakAt(mid); if (at >= 0 && at <= due) hi = mid; else lo = mid; } rate = hi; }
    const sim = simulate(a, weeks, tg, { ...o, rate });
    return { weeks: sim.map((w, i) => ({ ...w, m: add(m0, 7 * i), stage: stage(w.top), left: weeks - i })), a, tg, E, rate };
  }
  // Opens the week of `today`: makes it once and keeps it. Call again with fresh = true after a change of plan; sessions already swum stay.
  function open(S, today, fresh) {
    const m = monday(today), P = plan(S, today); if (P.over || m < monday(S.profile.start)) return P; const old = S.weeks[m];
    if (old && !fresh) return P;
    const w = fillWeek(S, m, P.weeks[0], 0, P.a, P.weeks[0].left), done = new Set(S.logs.map(l => l.plan).filter(Boolean));
    if (!old && m === monday(S.profile.start)) { const late = w.sessions.filter(s => s.date < S.profile.start && s.type !== 'race'); w.sessions = w.sessions.filter(s => !late.includes(s)); w.V = sum(w.sessions.filter(s => s.type !== 'race').map(s => s.metres)); if (!w.sessions.length && late.length) { const s = late.at(-1); s.date = S.profile.start; w.sessions = [s]; w.V = s.metres; } }
    if (old) w.sessions = w.sessions.map(s => old.sessions.find(o => o.id === s.id && done.has(o.id)) || s).concat(old.sessions.filter(o => done.has(o.id) && !w.sessions.some(s => s.id === o.id)));
    if (old) { for (const s of w.sessions) { const o = old.sessions.find(o => o.id === s.id); if (o && o.moved) s.date = s.moved = o.moved; } w.sessions.sort((x, y) => x.date < y.date ? -1 : 1); }      // a day the swimmer chose stays
    w.why = P.a.why; S.weeks[m] = w; for (const k of Object.keys(S.weeks)) if (k > m) delete S.weeks[k]; return P;
  }
  const preview = (S, P, i) => fillWeek(S, P.weeks[i].m, P.weeks[i], i, P.a, P.weeks[i].left);

  // ---------- shoulder and lighter days ----------
  function lighten(s, pool) { const items = s.items.map(i => ({ ...i })).filter(i => i.zone !== 'all' && i.zone !== 'fast'); for (const i of items) { if (i.zone !== 'drill') i.zone = 'easy'; if (i.n > 2) i.n = Math.ceil(i.n * .65); else if (i.m > 200) i.m = Math.max(pool, Math.round(i.m * .65 / pool) * pool); delete i.test; } return { ...s, items, metres: sum(items.map(x => x.n * (x.m || 0))), light: true }; }

  // ---------- how the swimmer feels ----------
  // A serious state is never replaced by a milder one. Only recovered() lifts it, and only the swimmer's own button calls that.
  const worse = (a, b) => !a ? b : { level: Math.max(a.level, b.level), since: a.since < b.since ? a.since : b.since }, painOf = st => st.kind === 'pain' ? { level: st.level, since: st.since } : st.under;
  function feels(st, f, today, level = 2) {
    if (f === 'tired') return { ...st, calm: add(today, 3) };
    if (f === 'pain') { const p = worse(painOf(st), { level, since: today }); return st.kind === 'red' || st.kind === 'ill' ? { ...st, under: p } : { kind: 'pain', ...p, ...(st.calm ? { calm: st.calm } : {}) }; }
    if (st.kind === 'red' || st.kind === f) return st;
    const under = painOf(st); return { kind: f, since: today, ...(under ? { under } : {}) };
  }
  function recovered(st, today) { const calm = st.kind === 'pain' && st.level < 4 ? {} : { calm: add(today, 6) }; return st.under ? { kind: 'pain', ...st.under, ...calm } : { kind: 'ok', ...calm }; }
  // Pain written in the log. An old swim says nothing about today, and a swim without pain does not lift a strong one.
  function logged(st, pain, day, today) {
    if (pain === null || days(day, today) > 7) return st; if (pain >= 1) return feels(st, 'pain', day, pain);
    return st.kind === 'pain' && st.level < 4 && day >= st.since ? { kind: 'ok', ...(st.calm ? { calm: st.calm } : {}) } : st;
  }
  // Is the swimmer trained for the race? 80 % of it without stopping within six weeks (own; the same rule as in the first verdict).
  function ready(S, today) { const need = S.profile.goal * .8, best = Math.max(0, ...S.logs.filter(l => l.type !== 'strength' && l.type !== 'race' && days(l.date, today) <= 42 && l.date <= today).map(l => l.longest || 0), days(S.profile.start, today) <= 42 ? S.profile.longest : 0); return { ok: best >= need * .97, best, need }; }
  // The same session in a lake. The first three times: half of it, easy, where one can stand.
  function lake(s, swims, skills = []) {
    const first = swims < 3, items = s.items.filter(i => i.zone !== 'drill' && i.zone !== 'all').map(i => { const x = { ...i }, k = i.skill && skills.find(k => k.id === i.skill); if (first) { if (x.n > 1) x.n = Math.ceil(x.n / 2); else x.m = Math.max(50, Math.round(x.m / 2 / 25) * 25); x.zone = 'easy'; }
      x.text = k ? k.lake : first ? 'Along the shore, where you can stand. Stand up whenever you want to.' : i.long ? 'The long swim. Start slower than you want to; finish as you began.' : x.text.replace('Look up twice on each length, as if for a buoy.', 'Look up every six to eight strokes.'); return x; });
    return { ...s, open: true, items, metres: sum(items.map(i => i.n * (i.m || 0))) };
  }

  // ---------- speed ----------
  function css(t400, t200) { if (!t400 || !t200) return { bad: 'Please type both times, like 9:30.' }; const pace = (t400 - t200) / 2; if (t200 / 2 >= t400 / 4) return { bad: 'Your 200 m was not faster than your 400 m, so this test does not count. Rest more before the second one and try again on another day.' }; if (t200 < 90 || t400 > 1500 || pace > 300) return { bad: 'These times do not look right. Please check them.' }; return { pace: Math.round(pace * 10) / 10 }; }
  // Two numbers, never one: a beginner fades more than the textbooks say.
  function predict(pace, m) { const lo = pace + between(m, [[1500, 0], [5000, 2], [10000, 6]]), hi = pace + between(m, [[1500, 3], [5000, 8], [10000, 16]]) + 10; return { lo: lo * m / 100, hi: hi * m / 100, paceLo: lo, paceHi: hi }; }

  // ---------- open water: go or no go ----------
  function water(q) {
    const no = [], care = []; const t = q.temp, fresh = q.swims < 5;
    if (q.ill) no.push('You are ill or had a chest infection. Lungs under load in cold water can fill with fluid. Wait until you are well.'); if (q.alone) no.push('Nobody is with you. Never swim alone: take a swimming partner, a boat or a lifeguarded place.'); if (q.storm) no.push('Thunder or lightning. Stay out until 30 minutes after the last thunder.'); if (q.dirty) no.push('The water is discoloured, smells, or there is a warning. Stay out.'); if (q.rough) { if (fresh) no.push('Strong wind, waves or current are too much for your first swims.'); else care.push('Strong wind or current: stay close to the shore and swim against it first.'); }
    if (q.longest < 400) no.push('First swim 400 m in the pool without stopping. (This limit is our own choice; coaches name 400 to 750 m.)');
    if (!(t >= -2 && t <= 45)) no.push('Measure the water temperature first, or ask the lifeguard.');
    else if (t < 11) no.push('Under 11 °C is for trained cold water swimmers only.'); else if (t < 16) { if (fresh) no.push('Under 16 °C is too cold for your first open water swims. Cold shock is strongest between 10 and 15 °C.'); else care.push('Cold: wetsuit, short swim close to the shore, warm clothes ready.'); } else if (t < 18) { if (q.suit) care.push('Cool: get in slowly and keep the first swim short.'); else no.push('Under 18 °C wear a wetsuit.'); } else if (t < 20 && !q.suit) care.push('Under 20 °C a wetsuit makes it easier and safer for a beginner.'); else if (t > 29.45) no.push('Over 29.5 °C your body cannot get rid of its heat. Swim in the early morning somewhere cooler.'); else if (t > 26) care.push('Warm water: swim easier than usual, shorter, and drink before and after.');
    return { go: no.length ? 'no' : care.length ? 'care' : 'yes', no, care };
  }
  function fuel(m, pace) { const h = pace * m / 100 / 3600; return { hours: h, carbs: h < 1 ? [0, 0] : h < 2.5 ? [30, 60] : [60, 90], every: h < 1 ? 0 : 25 }; }
  return { feels, recovered, logged, ready, lake, clamp, sum, num, iso, add, days, dow, monday, local, time, seconds, target, simulate, enough, assess, session, plan, open, preview, lighten, css, predict, water, fuel, stage, week, paceOf, raceAdd, ZONES, NAMES, WANT, FOCUS, firstV, between };
})();
if (typeof module !== 'undefined') module.exports = Core;
