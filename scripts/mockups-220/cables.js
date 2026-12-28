// The code of the notes page: six ways a cable can move, on the canvases it puts in #cab, with a Pause key #run
const $ = i => document.getElementById(i);
// The cables: drawn as the app draws them, six ways of moving
const mix = (a, b, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; };
const CORDS = [
  { c: '#2f9a6c', a: [20, 26], h1: [90, 8], h2: [230, 62], b: [312, 30], every: 1, off: 0 },
  { c: '#cf4a34', a: [34, 58], h1: [44, 142], h2: [214, 158], b: [232, 70], every: 1, off: .5 },
  { c: '#34313c', a: [112, 64], h1: [120, 150], h2: [300, 160], b: [304, 74], every: 2, off: 0 },
];
for (const c of CORDS) { c.pts = []; const f = (t, i) => (1 - t) ** 3 * c.a[i] + 3 * (1 - t) ** 2 * t * c.h1[i] + 3 * (1 - t) * t * t * c.h2[i] + t ** 3 * c.b[i]; const raw = []; for (let i = 0; i <= 400; i++) raw.push([f(i / 400, 0), f(i / 400, 1)]); const L = [0]; for (let i = 1; i <= 400; i++) L.push(L[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); c.len = L[400]; let j = 0; for (let i = 0; i <= 200; i++) { const d = c.len * i / 200; while (j < 399 && L[j + 1] < d) j++; const [x, y] = raw[j], [u, v] = raw[j + 1], s = Math.hypot(u - x, v - y) || 1; c.pts.push([x, y, -(v - y) / s, (u - x) / s]); } }
const at = (c, t) => c.pts[Math.max(0, Math.min(200, Math.round(t * 200)))];
const line = (g, c, w, col, dx = 0, dy = 0, from = 0, to = 200) => { g.beginPath(); for (let i = from; i <= to; i++) g[i === from ? 'moveTo' : 'lineTo'](c.pts[i][0] + dx, c.pts[i][1] + dy); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
const W = 11, BEAT = .6, rnd = k => { const v = Math.sin(k * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const DOTS = Array.from({ length: 900 }, (_, k) => ({ t: rnd(k), lane: (rnd(k + 1000) - .5) * .78, sp: .75 + rnd(k + 2000) * .5, r: .55 + rnd(k + 3000) * .45 }));
// (since a cord's last hit, in seconds, and how many there have been)
const hit = (c, t) => { const e = BEAT * c.every, n = Math.floor((t - c.off * BEAT) / e); return [t - c.off * BEAT - n * e, n]; };
function cable(g, c, t, how) {
  const [since, n] = hit(c, t), run = since / .42, env = Math.exp(-since * 5), dark = c.c === '#34313c';
  g.globalAlpha = .1; for (let k = 0; k < 4; k++) line(g, c, W + k * 3, '#000', 3, 6 + k * .6); g.globalAlpha = 1;
  const glow = how === 'glow' ? env * .5 : 0, col = glow ? mix(c.c, '#ffffff', glow) : c.c; const hex = how === 'glow' && glow > .01 ? null : c.c;
  if (how === 'glow' && env > .03) { g.globalAlpha = env * .16; for (let k = 1; k < 5; k++) line(g, c, W + k * 4.5, mix(c.c, '#ffffff', .4)); g.globalAlpha = 1; }
  line(g, c, W, hex ? mix(hex, '#000000', .5) : col);
  line(g, c, W - 1.7, hex ? mix(hex, '#000000', .1) : col);
  if (how === 'bulge' && run < 1.15) { for (let i = 0; i <= 200; i += 1) { const d = i / 200 - run * 1.1 + .05, w = Math.exp(-(d * d) / .0022); if (w < .04) continue; const p = c.pts[i]; g.fillStyle = mix(c.c, '#000000', .1); g.beginPath(); g.arc(p[0], p[1], (W - 1.7) / 2 + w * 4.2, 0, 7); g.fill(); } for (let i = 0; i <= 200; i++) { const d = i / 200 - run * 1.1 + .05, w = Math.exp(-(d * d) / .0022); if (w < .04) continue; const p = c.pts[i]; g.fillStyle = mix(c.c, '#ffffff', .2); g.globalAlpha = .5; g.beginPath(); g.arc(p[0] - 1, p[1] - 1.6 - w * 1.4, 2 + w * 1.8, 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (how !== 'dots' && how !== 'sand') { g.globalAlpha = .7; line(g, c, W * .46, hex ? mix(c.c, '#ffffff', .14) : mix(c.c, '#ffffff', glow + .14), -1, -1.4); g.globalAlpha = .2; line(g, c, W * .15, '#ffffff', -1.6, -2.2); g.globalAlpha = 1; }
  else { g.globalAlpha = .55; line(g, c, W * .5, mix(c.c, '#ffffff', .16), -.8, -1.2); g.globalAlpha = 1;
    const sand = how === 'sand', count = Math.round(c.len * (sand ? 2.6 : .62));
    // (sand: each hit pushes the grains on, and they slow down before the next; electrons: always the same speed)
    const e = BEAT * c.every, go = sand ? (n + (1 - Math.exp(-since * 6)) / (1 - Math.exp(-e * 6))) * 62 * c.every : t * 95;
    g.fillStyle = dark ? '#e9dcc0' : sand ? '#1a0f0a' : '#0b0d10'; g.globalAlpha = dark ? .7 : .8;
    for (let k = 0; k < count; k++) { const d = DOTS[k]; let u = (d.t + go * (sand ? .9 + d.sp * .1 : d.sp) / c.len) % 1; const p = at(c, u), r = sand ? d.r * .72 : d.r * 1.35; g.beginPath(); g.arc(p[0] + p[2] * d.lane * (W - 1), p[1] + p[3] * d.lane * (W - 1), r, 0, 7); g.fill(); }
    g.globalAlpha = .16; line(g, c, W * .15, '#ffffff', -1.6, -2.2); g.globalAlpha = 1; }
  if (how === 'ball' && run < 1.1) { const a = Math.max(0, Math.round((run * 1.09 - .09) * 200)), b = Math.min(200, Math.round(run * 1.09 * 200)); if (b > a) { const li = dark ? '#ffe9c4' : c.c; g.globalAlpha = .35; line(g, c, 14, li, 0, 0, a, b); g.globalAlpha = 1; line(g, c, 4.5, mix(li, '#ffffff', .62), 0, 0, a, b); } }
  for (const [x, y] of [c.a, c.b]) { for (const [r, f] of [[11, '#0c0d11'], [9.6, mix(c.c, '#000000', .35)], [8.4, c.c], [5.6, mix(c.c, '#000000', .3)], [4.6, mix(c.c, '#ffffff', .1)]]) { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
}
const HOWS = [
  ['Ball of light', 'ball', 'Today', 'A light runs along the cable on each hit.'],
  ['Electrons', 'dots', 'Electrons', 'Tiny black dots that stream along all the time while the song plays.'],
  ['Sand', 'sand', 'Sand', 'Hundreds of fine grains. Each hit pushes them on, and they slow down again, so you see the beat.', 1],
  ['Glow', 'glow', 'Glow', 'The whole cable lights up on each hit and fades.'],
  ['Bulge', 'bulge', 'Bulge', 'A bump travels through the rubber, like a snake that swallowed the beat.'],
  ['None', 'none', 'No animation', 'The cables still sway when you move them.'],
];
$('cab').innerHTML = HOWS.map(([o, k, title, line_, mine]) => `<button class="o" data-o="${o}"><strong>${title}${mine ? ' <em>my pick</em>' : ''}</strong><canvas data-how="${k}" role="img" aria-label="${title}"></canvas><small>${line_}</small></button>`).join('');
const cans = [...document.querySelectorAll('canvas')], seen = new Set();
let on = !matchMedia('(prefers-reduced-motion: reduce)').matches, clock = 1.93, last = 0;
const paint = cv => { const w = cv.clientWidth; if (!w) return; const r = Math.min(3, devicePixelRatio || 1), k = w / 330; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(w * r * 140 / 330); } const g = cv.getContext('2d'); g.setTransform(k * r, 0, 0, k * r, 0, 0); g.fillStyle = '#2b2621'; g.fillRect(0, 0, 330, 140); for (const c of [CORDS[2], CORDS[1], CORDS[0]]) cable(g, c, clock, cv.dataset.how); };
const frame = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (on) { clock += dt; for (const c of seen) paint(c); } requestAnimationFrame(frame); };
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.add(e.target); paint(e.target); } else seen.delete(e.target); }));
cans.forEach(c => io.observe(c));
new ResizeObserver(() => cans.forEach(paint)).observe($('cab'));
const label = () => { $('run').textContent = on ? 'Pause' : 'Play'; };
$('run').addEventListener('click', () => { on = !on; label(); });
label(); requestAnimationFrame(frame);
