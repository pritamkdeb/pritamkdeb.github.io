/* page.js: the crowd's data, the charts it forms, and the controls. */
{
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t, clamp = t => Math.max(0, Math.min(1, t)), ease = t => 1 - (1 - t * t * (3 - 2 * t)) ** 1.7;
/* random numbers that come out the same on every visit */
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- who is in the crowd ----------
   235 million US adults as 1,200 figures, from results/tables/risk_cells.csv in the flu-outreach-targeting repository.
   Each row: age band, chronic conditions (4 means four or more), figures, heat (risk on a log scale, 0 to 1),
   flu hospital stays per 100,000 without a flu shot. */
const N = 1200, AGES = ['18 to 49', '50 to 64', '65 to 74', '75 or older'], GROUPS = [626, 284, 166, 124];
const CELLS = [[0,0,516,0,29],[0,1,91,.231,99],[0,2,15,.396,237],[0,3,3,.5,410],[0,4,1,.599,692],[1,0,179,.103,51],[1,1,68,.334,171],[1,2,24,.499,409],[1,3,9,.603,709],[1,4,4,.702,1196],
  [2,0,88,.24,104],[2,1,47,.47,351],[2,2,20,.635,839],[2,3,8,.739,1455],[2,4,3,.838,2454],[3,0,58,.401,244],[3,1,38,.632,824],[3,2,18,.797,1970],[3,3,7,.901,3416],[3,4,3,1,5764]];
const folk = [], r0 = dice(7);
for (const [age, sick, n, heat, stays] of CELLS) for (let i = 0; i < n; i++) folk.push({ age, sick, heat, stays, k: r0() });
folk.sort((a, b) => a.age - b.age || a.k - b.k);
/* the 120 people each rule reaches. By age: random follows the population, least comes from distribution.csv, risk is simply the 120 at highest risk */
const byAge = n => new Set(n.flatMap((k, g) => shuffle(folk.map((p, i) => p.age === g ? i : -1).filter(i => i >= 0), r0).slice(0, k)));
const reach = { random: byAge([63, 28, 17, 12]), least: byAge([102, 17, 1, 0]), risk: new Set([...folk.keys()].sort((a, b) => folk[b].stays - folk[a].stays).slice(0, 120)) };

/* ---------- the charts ----------
   Each takes the size of its box and returns dots [x, y, size, heat] and labels {x, y, html, class, width}. */
let tight = false; /* set when a chart's own box is small, on a phone or beside its text on a small laptop */
const small = () => tight, HOT = .66, WARM = .44, GOLD = .84;
const charts = {
  harm(w, h) {
    const d = [], t = [], lab = small() ? 24 : 40, p = Math.min(w / 50, (h - 2 * lab - (small() ? 40 : 100)) / 20), gap = small() ? 14 : 44, top = Math.max(0, (h - 2 * lab - 20 * p - gap - 28) / 2);
    [['Best alternative method', '100'], ['Calibrated to severity', '44 to 80']].forEach(([a, b], k) => {
      const y = top + k * (lab + 10 * p + gap);
      t.push({ x: 0, y, html: a }, { x: 50 * p, y, html: `<b>${b}</b>`, c: 'r' });
      for (let c = 0; c < 50; c++) for (let r = 0; r < 10; r++) d.push([(c + .5) * p, y + lab + (r + .5) * p, p, !k || c < 22 ? HOT : c < 40 ? WARM : -.42]);
    });
    const y = top + 2 * (lab + 10 * p) + gap + (small() ? 7 : 12);
    t.push({ x: 0, y, html: 'Harm that is left', c: 'hot' }, { x: 50 * p, y, html: '20 to 56% gone', c: 'r' });
    return { d, t };
  },
  shots(w, h) {
    const S = [66, 126, 106, 75, 78, 110, 73], T = [14, 16, 15, 14, 20, 29, 33], d = [], t = [], foot = 26, p = Math.min(w / 58.4, (h - foot - (small() ? 42 : 84)) / 32), slot = 8.6 * p, base = Math.min(h - foot, (h + 32 * p + 40) / 2);
    const x0 = (w - 58.4 * p) / 2, stack = (x, wide, n, heat) => { for (let i = 0; i < n; i++) d.push([x + (i % wide + .5) * p, base - (Math.floor(i / wide) + .5) * p, p, heat]); };
    S.forEach((n, i) => {
      const x = x0 + i * slot, top = base - Math.ceil(n / 4) * p;
      stack(x, 4, n, i > 4 ? GOLD : HOT); stack(x + 4.8 * p, 2, T[i], -.95);
      t.push({ x: x + 3.4 * p, y: base + 8, html: small() ? '’' + (18 + i) : 2018 + i, c: 'c dim' });
      if (i === 1 || i > 3) t.push({ x: x + 2 * p, y: top - 5, html: `<b>${n}</b>`, c: 'c u' });
    });
    t.push({ x: x0 + slot + 2 * p, y: base - 32 * p - (small() ? 25 : 36), html: 'Shingles', c: 'c u hot' });
    if (6.8 * p > (small() ? 54 : 76)) t.push({ x: x0 + 6 * slot + 6.8 * p, y: base - 17 * p - 6, html: (small() ? '' : 'Tdap<br>') + '<b>33</b>', c: 'r u' });
    const m = x0 + 5 * slot - .9 * p; t.push({ x: m, y: base - 32 * p - (small() ? 30 : 60), html: '', c: 'v', w: 0, h: 32 * p + (small() ? 30 : 60) }, { x: w - m < 102 ? m - 8 : m + 8, y: base - 32 * p - (small() ? 30 : 60), html: w - m < 185 ? 'Free from 2023' : 'Free from January 2023', c: w - m < 102 ? 'r' : '' });
    return { d, t };
  },
  teeth(w, h) {
    const n = 1131, wide = Math.min(w * (small() ? .56 : .66), h * .9), tall = wide * 1.1, x0 = small() ? 0 : w * .01, y0 = (h - tall) / 2;
    const inside = (u, v) => {
      const crown = v < .64 && v > .02 + .1 * (Math.cos(u * 6.283) * .5 + .5) && Math.abs(u) < .97 * Math.sqrt(1 - Math.min(1, Math.abs((v - .3) / .5) ** 3)) * (v > .3 ? 1 - .18 * ((v - .3) / .34) ** 2 : 1);
      const k = (v - .46) / .54; return crown || (k > 0 && k < 1 && Math.abs(Math.abs(u) - (.45 + .07 * k)) < .37 * (1 - k ** 1.7) ** .8 + .02);
    };
    const fill = p => { const a = []; for (let r = 0; r * p * .866 < tall; r++) for (let c = -1; c * p < wide; c++) { const x = (c + (r % 2 ? .75 : .25)) * p, y = (r + .5) * p * .866; if (inside(x / wide * 2 - 1, y / tall)) a.push([x, y]); } return a; };
    let lo = 2, hi = 40; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; fill(m).length >= n ? lo = m : hi = m; }
    const a = fill(lo).sort((p, q) => p[1] - q[1] || p[0] - q[0]).slice(0, n), d = a.map(([x, y], i) => [x0 + x, y0 + y, lo * 1.04, i < 263 ? GOLD : i < 622 ? .56 : -1]);
    const at = i => y0 + a[i][1], x = x0 + wide + (small() ? 14 : 34), room = w - x, say = (i, j, html) => ({ x, y: (at(i) + at(j)) / 2 - (small() ? 26 : 34), html, c: 'w', w: room });
    const t = [say(0, 262, '<b>263</b><br>decay even if kept sealed to 14'), say(263, 621, '<b>359</b><br>more decay if sealed only once, at 12'), say(622, 1130, '<b>About 510</b><br>saved by sealing once, at 12')], room2 = small() ? 62 : 78;
    t[1].y = Math.max(t[1].y, t[0].y + room2); t[2].y = Math.max(t[2].y, t[1].y + room2); return { d, t };
  },
  steps(w, h) {
    const d = [], t = [], foot = 28, head = small() ? 62 : 104, m = small() ? 40 : 50, p = w / m, cut = [Math.round(m * .2), Math.round(m * .66)], f = x => x ** 1.5 * Math.exp(-5.2 * x), peak = f(1.5 / 5.2), rows = Math.min(24, Math.floor((h - foot - head) / p)), base = Math.min(h - foot, (h + rows * p + head - foot) / 2);
    for (let c = 0; c < m; c++) { const n = Math.max(1, Math.round(rows * f((c + 1.2) / m * 1.05) / peak)); for (let r = 0; r < n; r++) d.push([(c + .5) * p, base - (r + .5) * p, p, c < cut[0] ? -.95 : c < cut[1] ? .5 : GOLD]); }
    const y = base - rows * p - head + 6;
    cut.forEach(c => t.push({ x: c * p, y, html: '', c: 'v', w: 0, h: rows * p + head - 6 }, { x: c * p, y: base + 8, html: 'Cutoff', c: 'c dim' }));
    [[0, 'Low risk', 'Routine care'], [cut[0], 'Medium risk', 'Fluoride varnish'], [cut[1], 'High risk', 'Varnish and a dentist referral']].forEach(([c, a, b], i) => t.push({ x: c * p + (i ? 10 : 0), y, html: small() ? `<strong>${a}</strong><br>${b}` : `<b>${a}</b><br>${b}`, c: 'w', w: ([cut[0], cut[1], m][i] - c) * p - 12 }));
    t.push({ x: 0, y: base + 8, html: small() ? '' : 'Lower risk', c: 'dim' }, { x: w, y: base + 8, html: 'Higher', c: 'r dim' });
    return { d, t };
  },
  audit(w, h) {
    const d = [], t = [], top = 30, foot = 28, tall = Math.min(h - top - foot, w * .8), y0 = (h - tall - top - foot) / 2 + top, X = p => p * w, Y = p => y0 + tall - p * tall, bump = p => p - .25 * Math.exp(-(((p - .62) / .055) ** 2)) + .012 * Math.sin(p * 17);
    const p = small() ? 5.2 : 9.2; for (let x = 0; x < w; x += p * 1.9) d.push([x, Y(x / w), p * .8, -.55]);
    let px = 0, py = Y(bump(0)), run = 0; for (let x = 0; x <= w; x += .5) { const y = Y(clamp(bump(x / w))); const s = Math.hypot(x - px, y - py); run += s; if (run >= p) { run = 0; const nx = -(y - py) / s, ny = (x - px) / s, hot = Math.abs(x / w - .62) < .1; for (const k of [-1, 0, 1]) d.push([x + nx * k * p, y + ny * k * p, p, hot ? .72 : -1]); } px = x; py = y; }
    t.push({ x: X(.52), y: y0 - 4, html: '', c: 'band', w: X(.2), h: tall + 8 }, { x: X(.62), y: y0 - 12, html: '<strong>Referral cutoff</strong>', c: 'c u' }, { x: X(.04), y: Y(.56), html: small() ? 'Looks fine<br>overall' : 'Looks fine overall' }, { x: X(.755), y: Y(.36), html: small() ? '<b>Wrong<br>here</b>' : '<b>Wrong here</b>', c: 'hot' },
      { x: 0, y: y0 + tall + 10, html: 'Lower predicted risk', c: 'dim' }, { x: w, y: y0 + tall + 10, html: 'Higher', c: 'r dim' });
    return { d, t };
  },
  budget(w, h) {
    const d = [], t = [], p = Math.min(w / 47, small() ? (h - 4 * 25 - 3 * 6) / 20 : (h - 4 * 34) / 22), lab = small() ? 25 : 38, gap = Math.min(small() ? 10 : 26, (h - 4 * lab - 20 * p) / 3), top = Math.max(0, (h - 4 * lab - 20 * p - 3 * gap) / 2);
    [['Diabetes', 46.45, GOLD], ['COPD', 37.64, .7], ['Asthma', 3.36, .55], ['High blood pressure', 2.92, .55]].forEach(([name, v, heat], k) => {
      const y = top + k * (lab + 5 * p + gap); t.push({ x: 0, y, html: `<b>$${v.toFixed(2)}</b> &nbsp;${name}` });
      for (let i = 0; i < Math.round(v * 5); i++) d.push([(Math.floor(i / 5) + .5) * p, y + lab + (i % 5 + .5) * p, p, heat]);
    });
    return { d, t };
  },
  fair(w, h) {
    const d = [], t = [], foot = small() ? 44 : 60, head = small() ? 24 : 38, lift = small() ? 25 : 40, p = Math.min(w / 50, (h - foot - head - lift) / 28.5), base = Math.min(h - foot, (h + 28.5 * p + head + lift - foot) / 2), mids = [w * .25, w * .765];
    [[78.5, 78.5, 'Before'], [78.5, 65.5, 'After'], [77.9, 77.9, 'Before'], [77.9, 76.5, 'After']].forEach(([was, is, name], k) => {
      const kept = Math.round((is - 50) * 10), all = Math.round((was - 50) * 10), rows = Math.ceil(kept / 10), x0 = mids[k >> 1] + (k % 2 ? 1.25 : -11.25) * p, mid = x0 + 5 * p, y = base - rows * p;
      for (let i = 0; i < kept; i++) d.push([x0 + (i % 10 + .5) * p, base - (Math.floor(i / 10) + .5) * p, p, -.95]);
      for (let i = 0; i < all - kept; i++) d.push([x0 + (i % 10 + .5) * p, y - lift - (Math.floor(i / 10) + .5) * p, p, HOT]);
      t.push({ x: mid, y: y - (small() ? 4 : 8), html: `<b>${is.toFixed(1)}</b>`, c: 'c u' }, { x: mid, y: base + 8, html: name, c: 'c dim' });
      if (all > kept) t.push({ x: mid, y: y - lift - Math.ceil((all - kept) / 10) * p - 6, html: `<strong>${(was - is).toFixed(1)} lost</strong>`, c: 'c u hot' });
    });
    for (const [x, name] of [[mids[0], w < 300 ? 'Unweighted' : 'Without survey weights'], [mids[1], w < 300 ? 'Survey-weighted' : 'With survey weights']]) t.push({ x, y: base + (small() ? 25 : 32), html: name, c: 'c' });
    return { d, t };
  }
};

/* ---------- the stage: chart labels and layout ---------- */
const articles = $$('article'), plots = articles.map(a => ({ a, fig: $('figure', a), plot: $('.plot', a), make: charts[a.dataset.c] }));
const canvas = $('#gl'), tone = (css => n => css.getPropertyValue('--' + n).trim())(getComputedStyle(root)); /* the palette lives at the top of index.html */
const LOOK = { field: tone('field'), haze: tone('haze'), white: tone('dot'), ink: tone('mark'), ramp: [0, 1, 2, 3, 4, 5, 6].map(i => tone('h' + i)) };
const tiny = Math.min(screen.width, screen.height) < 340; /* the smallest phones get still pictures and charts that scroll with the text */
let crowd = null; if (!tiny) try { crowd = makeCrowd(canvas, N, LOOK); } catch (e) { console.warn('3D is off:', e.message); }
root.classList.add(crowd ? 'd3' : 'flat');
let cover = null;
if (crowd) { cover = document.createElement('div'); const stage = document.createElement('div'); cover.className = 'cover'; stage.className = 'stage'; $('.top0').after(cover, stage); stage.append(...plots.map(p => p.fig)); }
const chart = (plot, make) => { const w = Math.max(230, plot.clientWidth), h = Math.max(170, plot.clientHeight); /* never so small that a chart can't be drawn */ tight = w < 560 || h < 340; plot.classList.toggle('tight', tight); return make(w, h); };
const labels = (plot, t) => { $$('span', plot).forEach(s => s.remove()); for (const l of t) { const s = document.createElement('span'); s.className = l.c || ''; s.innerHTML = l.html; s.style.cssText = `left:${l.x.toFixed(1)}px;top:${l.y.toFixed(1)}px;` + (l.w != null ? `width:${l.w.toFixed(1)}px;` : '') + (l.h ? `height:${l.h.toFixed(1)}px` : ''); plot.append(s); } };
const fit = $('#fit'), work = $('#work'), checks = $('#checks'), hero = $('#top'), view = $('.view');

/* without 3D, each chart is drawn once as flat dots next to its text */
const hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const tint = h => { const [a, b, t] = h < 0 ? [LOOK.field, LOOK.white, -h] : [LOOK.ramp[Math.min(5, Math.floor(h * 6))], LOOK.ramp[Math.min(6, Math.floor(h * 6) + 1)], h * 6 % 1]; return `rgb(${hex(a).map((v, i) => Math.round(mix(v, hex(b)[i], t))).join()})`; };
function flat() {
  hero.style.setProperty('--hz', view.offsetTop + 64 + 'px'); $('#contact').style.setProperty('--hz', $('#last').offsetTop + 30 + 'px');
  for (const { plot, make, a } of plots) { if (a.hidden) continue; const w = plot.clientWidth, h = plot.clientHeight, { d, t } = chart(plot, make); let c = $('canvas', plot); if (!c) plot.append(c = document.createElement('canvas')); const k = Math.min(devicePixelRatio, 2), g = c.getContext('2d'); c.width = w * k; c.height = h * k; g.scale(k, k);
    for (const [x, y, s, heat] of d) { g.fillStyle = tint(heat); g.beginPath(); g.arc(x, y, s * .42, 0, 7); g.fill(); } labels(plot, t); }
}
$$('[data-n]').forEach(e => { if (!crowd) e.innerHTML = '<i></i>'.repeat(e.dataset.n); });

/* ---------- the 3D crowd ---------- */
const rad = Math.PI / 180, scenes = crowd ? [{ el: hero, box: hero, street: true }, { el: fit, box: fit }, ...plots.map(p => ({ el: p.a, box: p.plot, fig: p.fig, p })), { el: checks, box: checks }] : [];
const side = matchMedia('(min-width:900px),(min-width:560px) and (min-aspect-ratio:6/5)'); /* charts beside the text, the same rule as in index.html */
let W = 0, H = 0, wide = true, now = -1, began = 0, raf = 0, last = 0, rule = 'random', on = '', cuts = [];
const slotOf = new Int32Array(N), who = new Int32Array(N), late = new Float32Array(N), from = new Float32Array(N * 4), cur = new Float32Array(N * 4), turn = new Float32Array(N), bend = new Float32Array(N), pinFrom = new Float32Array(N), pinTo = new Float32Array(N), pin = new Float32Array(N);
let pinned = 0, drawn = 0, pace = 16, frames = 0, calm = false; const cam = { x: 0, z: 0, cx: 0, cy: 0, pitch: 0, fov: 0, bead: 0, haze: 1 }, was = { ...cam }, mouse = { x: 0, y: 0, tx: 0, ty: 0 };

/* gives every dot a person. Both are sorted left to right, so people walk rather than criss-cross. Spare people shrink away. */
function assign(d) {
  const P = new Float32Array(N * 4), k = d.length; d.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let prev = -1;
  for (let j = 0; j < N; j++) { const r = Math.floor(j * k / N), q = d[r]; P.set([q[0], q[1], r === prev ? 0 : q[2], q[3]], slotOf[j] * 4); prev = r; }
  return P;
}
function layStreet(s) {
  const r = dice(11), h = hero.getBoundingClientRect(), v = view.getBoundingClientRect(), b = $('.scene').getBoundingClientRect().bottom;
  const edge = v.top - h.top, bottom = wide ? b - h.top + 40 : v.bottom - h.top + 34;
  s.pitch = (wide ? 12.5 : 22) * rad; s.fov = 46 * rad; s.x = W / 2;
  /* the back row stands just low enough for its messages to clear the text above */
  const place = top => panorama(N, GROUPS, { W, H, fov: s.fov, pitch: s.pitch, far: (wide ? 6.2 : 10.5) * rad, top, bottom, aisle: wide ? 9 : 3 }, r); let top = edge + 74, S = place(top);
  for (let k = 0; k < 2; k++) { const tall = S.size * S.shrink, m = clamp(tall / 120); top = edge + tall * 1.12 + mix(16, 44, m) + mix(10, 25, m) * 1.1 + 6; S = place(top); }
  const target = s.target = S.target; cuts = S.cuts;
  const order = [...S.at.keys()].sort((a, b) => S.at[a].R - S.at[b].R), n = crowd.near, list = [...shuffle(order.slice(0, n), r), ...shuffle(order.slice(n), r)];
  s.P = new Float32Array(N * 4);
  list.forEach((j, i) => { const p = S.at[j]; slotOf[j] = i; who[i] = j; s.P.set([W / 2 + p.x, target + p.z, S.size * (.92 + r() * .16), folk[j].heat], i * 4); turn[i] = (r() - .5) * 1.7 - Math.atan2(p.x, p.R) * .8; late[i] = j / N * .42 + r() * .22; bend[i] = (r() - .5) * .3; });
  hero.style.setProperty('--hz', (top - 26).toFixed(0) + 'px');
  $$('.ages li').forEach((l, i) => l.style.width = i < 3 ? (cuts[i] - (cuts[i - 1] || 0)).toFixed(1) + 'px' : '');
}
function layDiscs(s) {
  const b = fit.getBoundingClientRect(), d = [], keys = Object.keys(fields);
  $$('.disc').forEach((e, g) => { const q = e.getBoundingClientRect(), R = Math.min(q.width, q.height) / 2, n = N / 3, k = R / Math.sqrt(n), lit = !on || on === keys[g], x = wide ? q.left + R : q.left + q.width / 2;
    for (let i = 0; i < n; i++) { const r = k * Math.sqrt(i + .5), a = i * 2.39996; d.push([x - b.left + r * Math.cos(a), q.top + q.height / 2 - b.top + r * Math.sin(a), k * 1.86, lit ? .92 - .74 * (r / R) ** 1.15 : .06]); } });
  s.P = assign(d);
}
function layChecks(s) {
  const b = checks.getBoundingClientRect(), d = [], boxes = $$('[data-n]').map(e => [e.getBoundingClientRect(), +e.dataset.n]);
  const across = ([q, n], p) => Math.max(1, Math.floor(q.width / p + .01)); let p = 46; while (p > 8 && boxes.some(x => Math.ceil(x[1] / across(x, p)) * p > x[0].height)) p -= .5; /* one dot size for all three groups */
  for (const x of boxes) { const [q, n] = x, c = Math.min(across(x, p), n === 10 ? 5 : 99); for (let i = 0; i < n; i++) d.push([q.left - b.left + (i % c + .5) * p, q.top - b.top + (Math.floor(i / c) + .5) * p, p * 1.02, .8 + .1 * Math.sin(i * 2.4)]); }
  s.P = assign(d);
}
function build() {
  if (!crowd) return flat();
  W = root.clientWidth; H = canvas.clientHeight || innerHeight; if (!W || !H) return; /* not on screen yet: the first resize builds it */
  wide = side.matches; tip.hidden = true; crowd.size(W, H, Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.5e6 / (W * H))));
  layStreet(scenes[0]); layDiscs(scenes[1]);
  for (const s of scenes) if (s.p) { const { plot, make, fig } = s.p, { d, t } = chart(plot, make); $('figcaption', fig).style.translate = `0 ${Math.max(0, Math.min(...d.map(q => q[1] - q[2]), ...t.map(l => l.y - (/\bu\b/.test(l.c) ? 30 : 0))) - (wide ? 14 : 2)).toFixed(0)}px`; s.P = assign(d); labels(plot, t); }
  layChecks(scenes[scenes.length - 1]); pins(true); land(); if (now >= 0) began = -1e9; wake();
}
/* who has a message right now */
function pins(quick) { pinFrom.set(pin); for (let i = 0; i < N; i++) pinTo[i] = reach[rule].has(who[i]) ? 1 : 0; pinned = quick || still ? -1e9 : performance.now(); wake(); }

/* which scene is on screen */
function active() {
  const line = H ? innerHeight * (wide ? .52 : .74) : 0; let best = 0, near = 1e9;
  const end = work.getBoundingClientRect().bottom, final = articles.filter(a => !a.hidden).pop(); /* the last chart stays until the whole section has gone by */
  if (cover) cover.style.opacity = cover.getBoundingClientRect().top < 2 ? 1 : 0;              /* it only has to hide text once it is stuck to the top */
  scenes.forEach((s, i) => { if (s.el.hidden) return; const r = s.el.getBoundingClientRect(), low = s.el === final ? end : r.bottom, d = line < r.top ? r.top - line : line > low ? line - low : 0; if (d < near) { near = d; best = i; } });
  return best;
}
/* remembers where everyone stands. After a long jump down the page they start from just past the edge of the screen instead. */
function depart() {
  from.set(cur); Object.assign(was, cam); began = performance.now();
  let mid = 0; for (let i = 0; i < N; i++) mid += from[i * 4 + 1] / N; const off = mid - scrollY - H / 2, far = H * .72, by = Math.abs(off) > far ? Math.sign(off) * far - off : 0;
  if (by) { for (let i = 0; i < N; i++) from[i * 4 + 1] += by; was.z += by; }
}
function land() {
  const k = active(); if (k === now) return;
  if (now < 0) began = -1e9; else depart();
  now = k; scenes.forEach((s, i) => s.fig?.classList.toggle('on', i === k)); tip.hidden = true;
}
function frame(time) {
  raf = 0; if (now < 0) return; const s = scenes[now], idle = s.street && time - began > 1500 && time - pinned > 1500 && Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) < .01;
  if (idle && time - drawn < 30) return wake();           /* standing still only needs 30 pictures a second */
  if (s.street && time - drawn < 250) { pace = mix(pace, time - drawn, .06); if (++frames > 60 && pace > 48 && !calm) { calm = true; crowd.size(W, H, Math.max(.75, .6 * Math.min(devicePixelRatio || 1, 2))); } } drawn = time;
  const sky = canvas.getBoundingClientRect().top, page = scrollY + sky, box = s.box.getBoundingClientRect(), ox = box.left, oz = box.top + scrollY;
  const T = still ? 1 : clamp((time - began) / 1500), c = ease(T), P = s.P;
  /* camera */
  const to = s.street ? { x: s.x, z: oz + s.target, pitch: s.pitch, fov: s.fov, bead: 0, haze: 1 } : { x: W / 2, z: page + H / 2, pitch: Math.PI / 2, fov: 9 * rad, bead: 1, haze: 0 };
  mouse.x += (mouse.tx - mouse.x) * .07; mouse.y += (mouse.ty - mouse.y) * .07;
  for (const k in to) cam[k] = T < 1 ? mix(was[k], to[k], k === 'bead' ? ease(clamp(T * 1.5 - (s.street ? .5 : 0))) : c) : to[k];
  if (s.street) { cam.pitch += mouse.y * .022 * c; cam.x += mouse.x * 16 * c; }
  cam.cx = W / 2; cam.cy = cam.z - page;
  /* people */
  const inst = crowd.inst, pt = still ? 9 : (time - pinned) / 1000, show = s.street ? 1 : 0; let busy = T < 1;
  for (let i = 0; i < N; i++) {
    const o = i * 4, q = i * 8, e = T < 1 ? ease(clamp((T * 1.64 - late[i]))) : 1; let x = ox + P[o], z = oz + P[o + 1], a = P[o + 2], h = P[o + 3], y = 0;
    if (e < 1) { const dx = x - from[o], dz = z - from[o + 1], arc = Math.sin(e * Math.PI); x = from[o] + dx * e - dz * arc * bend[i]; z = from[o + 1] + dz * e + dx * arc * bend[i]; a = mix(from[o + 2], a, e); h = mix(from[o + 3], h, e); y = arc * 26; }
    cur[o] = x; cur[o + 1] = z; cur[o + 2] = a; cur[o + 3] = h;
    const g = ease(clamp(pt * 2.2 - late[i] * 2)), goal = pinTo[i] * show; let v = mix(pinFrom[i], goal, g); if (!show || T < 1) v *= s.street ? clamp(T * 3 - 2) : 1 - clamp(T * 4); pin[i] = v; if (g < 1) busy = true;
    if (goal && pinFrom[i] < .5 && g < 1) y += Math.sin(g * Math.PI) * a * .24;
    inst[q] = x; inst[q + 1] = y; inst[q + 2] = z; inst[q + 3] = a; inst[q + 4] = turn[i]; inst[q + 5] = h; inst[q + 6] = late[i] * 7 % 1; inst[q + 7] = v;
  }
  if (sky > -H) crowd.draw(cam, still ? 0 : time / 1000);
  if (busy || (s.street && !still && !(calm && idle) && box.bottom > 0 && !document.hidden)) wake();
}
const wake = () => { if (!raf && crowd) raf = requestAnimationFrame(frame); };

/* ---------- controls ---------- */
const why = { random: 'Random is the baseline. Which rule do you think beats it?',
  least: 'Worse than random. People who skip the shot are mostly young, and young adults rarely end up in the hospital with flu.',
  risk: 'Almost five times as many as random. My model of who skips the shot added only 1% on top. Picking the right target mattered more than a better prediction.' };
const score = { random: [1, '1×'], least: [.54, '0.54×'], risk: [4.9, '4.9×'] }, tip = $('#tip');
function choose(r, quick) {
  rule = r; $$('.rule').forEach(b => { const me = b.dataset.r === r, bar = $('i', b); b.setAttribute('aria-pressed', me); if (me) { $('b', b).textContent = score[r][1]; const full = b.clientWidth - 32 - 78; bar.style.setProperty('--full', full + 'px'); bar.style.width = score[r][0] / 4.9 * full + 'px'; } });
  $('#why').textContent = why[r]; const n = AGES.map((_, g) => [...reach[r]].filter(i => folk[i].age === g).length);
  view.setAttribute('aria-label', `A crowd of 1,200 people ordered by age and colored by their risk of a flu hospital stay. Of the 120 who get a reminder, ${n[0]} are 18 to 49, ${n[1]} are 50 to 64 and ${n[2] + n[3]} are 65 or older.`);
  if (crowd) pins(quick);
}
$$('.rule').forEach(b => b.addEventListener('click', () => choose(b.dataset.r)));

/* point at or tap a person to see their risk */
function inspect(e) {
  if (!crowd || !scenes[now]?.street) return; const top = canvas.getBoundingClientRect().top, see = (i, up) => crowd.project(cam, cur[i * 4], cur[i * 4 + 2] * up, cur[i * 4 + 1]); let best = -1, size = 0; const slack = e.pointerType === 'mouse' ? 0 : 13; /* a fingertip is wider than a mouse pointer */
  for (let i = 0; i < N; i++) { const [x, y, k] = see(i, .5), h = cur[i * 4 + 2] * k; if (h > size && Math.abs(e.clientX - x) < h * .2 + slack && Math.abs(e.clientY - top - y) < h * .54 + slack) { best = i; size = h; } }
  tip.hidden = best < 0; if (best < 0) return;
  const p = folk[who[best]], [x, y] = see(best, 1.04), b = hero.getBoundingClientRect(), n = ['No chronic conditions', '1 chronic condition', '2 chronic conditions', '3 chronic conditions', '4 or more chronic conditions'][p.sick];
  tip.innerHTML = `<b>Age ${AGES[p.age]}</b>${n}. Without a shot, ${p.stays.toLocaleString('en-US')} in 100,000 end up in the hospital with flu in a season.`;
  tip.style.left = Math.max(130, Math.min(W - 130, x)) - b.left + 'px'; tip.style.top = y + top - b.top - 11 + 'px';
}
view.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') inspect(e); }); view.addEventListener('click', inspect); view.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') tip.hidden = true; }); /* on a touch screen the box stays until the next tap */
if (matchMedia('(hover: hover)').matches && !still) hero.addEventListener('pointermove', e => { mouse.tx = e.clientX / W * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; });

/* project filter: also opens from #health-economics, #health-data or #clinical-ai */
const fields = { 'health-economics': 'health economics', 'health-data': 'health data science', 'clinical-ai': 'clinical AI evaluation' };
function show(k) {
  on = fields[k] ? k : ''; let n = 0; articles.forEach(a => { a.hidden = !!on && !a.dataset.k.split(' ').includes(on); n += !a.hidden; });
  $$('.fits section').forEach(s => { const me = s.dataset.l === on, b = $('button', s); s.classList.toggle('on', me); b.textContent = me ? 'Show all work' : 'Show this work'; b.setAttribute('aria-pressed', me); });
  $('#count').textContent = on ? `Showing ${n} of 7 projects for ${fields[on]}.` : 'Showing all seven projects.'; $('#all').hidden = !on; $('#role').textContent = 'my next role' + (on ? ' in ' + fields[on] : '');
  if (!crowd) return flat(); if (W) { layDiscs(scenes[1]); depart(); land(); wake(); }
}
const go = k => { history.replaceState(null, '', k ? '#' + k : location.pathname + location.search); show(k); };
$$('.pick').forEach(b => b.addEventListener('click', () => { const k = b.closest('section').dataset.l, off = b.getAttribute('aria-pressed') === 'true'; go(off ? '' : k); if (!off) setTimeout(() => $('#work').scrollIntoView(), still ? 0 : 420); }));
$('#all').addEventListener('click', () => go(''));
addEventListener('hashchange', () => { const k = location.hash.slice(1); if (fields[k]) show(k); });

/* ---------- the last scene: everyone cool, one person glowing ---------- */
const end = $('#last'), foot = $('#contact'); let tail = null, tailSeen = false, tailRaf = 0;
function ending() {
  if (!crowd) return; if (!tail) { const c = document.createElement('canvas'); end.append(c); try { tail = makeCrowd(c, N, LOOK); } catch (e) { tail = null; } if (!tail) return; tail.c = c; }
  const c = tail.c, w = c.clientWidth, h = c.clientHeight, r = dice(5), big = w >= 900, top = h - end.clientHeight + (big ? 58 : 46), bottom = h - (big ? 26 : 22), pitch = (big ? 17 : 24) * rad, fov = 46 * rad;
  tail.size(w, h, Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (w * h)))); const S = panorama(N, [N], { W: w, H: h, fov, pitch, far: (big ? 8.5 : 12) * rad, top, bottom, aisle: 0 }, r), target = S.target;
  const order = [...S.at.keys()].sort((a, b) => S.at[a].R - S.at[b].R), me = order.slice(0, 16).sort((a, b) => Math.abs(S.at[a].u - w * .16) - Math.abs(S.at[b].u - w * .16))[0], n = tail.near, list = [...shuffle(order.slice(0, n), r), ...shuffle(order.slice(n), r)];
  const at = list.indexOf(me), k = Math.floor(n / 6); [list[at], list[k]] = [list[k], list[at]]; /* the first third of the detailed bodies wear trousers */
  tail.cam = { x: w / 2, z: target, cx: w / 2, cy: target, pitch, fov, bead: 0, haze: 1 };
  list.forEach((j, i) => { const p = S.at[j], mine = j === me, size = S.size * (mine ? big ? 1.12 : 1.4 : .92 + r() * .16), x = w / 2 + p.x, z = target + p.z; tail.inst.set([x, 0, z, size, mine ? .1 : (r() - .5) * 1.7, mine ? .97 : r() * .12, r(), 0], i * 8); if (mine) tail.me = [x, size * 1.03, z]; });
  let hi = $('#hi'); if (!hi) { hi = document.createElement('div'); hi.id = 'hi'; hi.textContent = 'Hi!'; end.append(hi); } const [x, y] = tail.project(tail.cam, ...tail.me); hi.style.left = x + 'px'; hi.style.top = y - (h - end.clientHeight) - 8 + 'px';
  foot.style.setProperty('--hz', end.offsetTop + (big ? 30 : 30) + 'px');
}
const wave = t => { tailRaf = 0; if (tail && tailSeen) { tail.draw(tail.cam, still ? 0 : t / 1000); if (!still && !document.hidden) tailRaf = requestAnimationFrame(wave); } };
const seen = new IntersectionObserver(([e]) => { tailSeen = e.isIntersecting; if (tailSeen) { if (!tail) ending(); if (!tailRaf) tailRaf = requestAnimationFrame(wave); } }, { rootMargin: '300px' });

/* phones sometimes drop the graphics card's memory. When it comes back, draw everything again. */
canvas.addEventListener('webglcontextlost', e => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => { crowd = makeCrowd(canvas, N, LOOK); build(); choose(rule, true); if (tail) { tail.c.remove(); tail = null; ending(); } });

/* ---------- start ---------- */
show(location.hash.slice(1)); choose('random', true); build(); seen.observe(end);
addEventListener('scroll', () => { if (crowd) { land(); wake(); } }, { passive: true });
document.addEventListener('visibilitychange', () => { wake(); if (tailSeen && !tailRaf) tailRaf = requestAnimationFrame(wave); });
const desk = matchMedia('(hover: hover) and (pointer: fine)').matches; let was0 = [innerWidth, innerHeight], timer;
addEventListener('resize', () => {
  const [w, h] = was0; if (innerWidth === w && Math.abs(innerHeight - h) <= (desk ? 0 : h * .3)) return; /* a phone's toolbar sliding away changes only the height, and only a little */
  was0 = [innerWidth, innerHeight]; clearTimeout(timer); timer = setTimeout(() => { build(); choose(rule, true); if (tail) ending(); }, 120);
});
document.fonts?.ready.then(() => { build(); choose(rule, true); if (tail) ending(); });
}
