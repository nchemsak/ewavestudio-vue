// The guitar helper's three looks, drawn from a song's chords (data.test.ts) and where the song is.
// look('big' | 'neck' | 'sheet', element) -> { draw(state) }; state: { song, t, playing, solo, capo, left }
const NOTE = ['E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B', 'C', 'C#', 'D', 'Eb'], OPEN = [40, 45, 50, 55, 59, 64];
const noteAt = (s, f) => NOTE[(OPEN[s] - 40 + f) % 12];
const esc = (s) => String(s).replace('#', '♯').replace(/^([A-G])b/, '$1♭');
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

// The song as runs: the same chord bar after bar is one
function runsOf(song) {
	const out = [];
	song.bars.forEach((name, bar) => { const last = out[out.length - 1]; if (last && last.name === name) last.bars++; else out.push({ name, bar, bars: 1 }); });
	return out;
}
function whereIs(song, t) {
	const beat = 60 / song.bpm, runs = song.runs ??= runsOf(song), total = song.bars.length * 4;
	const b = Math.min(total - 0.001, Math.max(0, t / beat)), i = runs.findIndex((r) => b < (r.bar + r.bars) * 4), run = runs[i];
	return { b, i, run, next: runs[i + 1] ?? null, left: Math.ceil((run.bar + run.bars) * 4 - b - 0.001), of: run.bars * 4, total };
}
const shapeOf = (st, name) => { const c = st.song.chords[name]; return (st.capo && c[st.song.capo]) || c[0]; };
const lowest = (sh) => { const d = sh.frets.filter((f) => f); return Math.max(...d) <= 4 ? 1 : Math.min(...d); };

// A songbook's box: six strings down, the neck's end at the top
function box(sh, left) {
	const X = (i) => 26 + (left ? 5 - i : i) * 18, Y = (r) => 36 + r * 25, base = lowest(sh); let s = '';
	for (let i = 0; i < 6; i++) s += `<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(4)}" class="g-line" stroke-width="${left ? 1 + i * 0.35 : 2.8 - i * 0.35}"/>`;
	for (let r = 0; r <= 4; r++) s += `<line x1="${X(0)}" y1="${Y(r)}" x2="${X(5)}" y2="${Y(r)}" class="${r === 0 && base === 1 ? 'g-nut' : 'g-line'}"/>`;
	if (base > 1) s += `<text x="${left ? 125 : 13}" y="${Y(0) + 17}" class="g-small" text-anchor="middle">${base}</text>`;
	sh.frets.forEach((f, i) => { if (!f) s += f === 0 ? `<circle cx="${X(i)}" cy="22" r="5" class="g-open"/>` : `<path d="M${X(i) - 4.5} 17.5l9 9m0 -9l-9 9" class="g-x"/>`; });
	for (let k = 1; k <= 4; k++) {
		const on = sh.fingers.flatMap((g, i) => (g === k ? [i] : [])); if (!on.length) continue;
		const a = Math.min(X(on[0]), X(on[on.length - 1])), z = Math.max(X(on[0]), X(on[on.length - 1])), y = Y(sh.frets[on[0]] - base + 0.5);
		s += `<rect x="${a - 9}" y="${y - 9}" width="${z - a + 18}" height="18" rx="9" class="g-dot"/><text x="${(a + z) / 2}" y="${y + 4.6}" class="g-num" text-anchor="middle">${k}</text>`;
	}
	return `<svg class="g-box" viewBox="0 0 138 144" aria-hidden="true">${s}</svg>`;
}

// The neck, lying down, as tablature has it: the thickest string at the bottom
class Neck {
	constructor(host) { this.svg = el('<svg class="g-neck" viewBox="0 0 1000 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="wood"></g><g class="notes"></g><g class="ghosts"></g><g class="fingers"></g><g class="marks"></g></svg>'); host.append(this.svg); this.g = (c) => this.svg.querySelector('.' + c); }
	x(f) { const p = (v) => 1 - 2 ** (-v / 12), v = 104 + (p(f) / p(this.to)) * (this.W - 116); return this.left ? this.W - v : v; }
	mid(f) { return f === 0 ? (this.left ? this.W - 60 : 60) : (this.x(f - 1) + this.x(f)) / 2; }
	y(s) { return 278 - s * 47.2; }
	draw(st, now, next, soon) {
		const all = Object.keys(st.song.chords).map((n) => shapeOf(st, n));
		const to = st.solo ? 12 : Math.max(4, ...all.flatMap((s) => s.frets.map((f) => f ?? 0))), r = this.svg.parentNode.getBoundingClientRect(), W = Math.round(Math.min(2300, Math.max(760, 320 * r.width / Math.max(1, r.height)))), key = [W, to, st.left, st.solo, st.capo, st.song.bpm].join();
		this.to = to; this.left = st.left; this.W = W;
		if (key !== this.key) { this.key = key; this.was = null; this.svg.setAttribute('viewBox', `0 0 ${W} 320`); this.wood(st); }
		const was = [now?.name, next?.name, soon].join(); if (was === this.was) return; this.was = was;
		if (st.solo) return this.solo(st);
		this.g('notes').innerHTML = '';
		const sh = shapeOf(st, now.name), pill = (s, k) => { const on = s.fingers.flatMap((g, i) => (g === k ? [i] : [])); if (!on.length) return null; const y0 = this.y(on[on.length - 1]), y1 = this.y(on[0]); return { k, x: this.mid(s.frets[on[0]]) - 28, y: y0 - 21, w: 56, h: y1 - y0 + 42, ny: (y0 + y1) / 2 + 11 }; };
		// (each finger its own piece, so it slides to where it goes next)
		for (let k = 1; k <= 4; k++) {
			let g = this.svg.querySelector(`.f${k}`); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', `finger f${k}`); g.innerHTML = `<rect rx="21" class="g-dot"/><text class="g-num big" text-anchor="middle">${k}</text>`; this.g('fingers').append(g); }
			const p = pill(sh, k); g.style.opacity = p ? 1 : 0; if (!p) continue;
			g.style.transform = `translate(${p.x}px,${p.y}px)`; g.firstChild.setAttribute('width', p.w); g.firstChild.setAttribute('height', p.h); g.lastChild.setAttribute('x', p.w / 2); g.lastChild.setAttribute('y', p.ny - p.y);
		}
		this.g('ghosts').innerHTML = next ? [1, 2, 3, 4].map((k) => { const p = pill(shapeOf(st, next.name), k); return p ? `<g class="ghost${soon ? ' soon' : ''}"><rect x="${p.x - 5}" y="${p.y - 5}" width="${p.w + 10}" height="${p.h + 10}" rx="26"/><text x="${p.x + p.w / 2}" y="${p.ny}" text-anchor="middle">${k}</text></g>` : ''; }).join('') : '';
		this.g('marks').innerHTML = sh.frets.map((f, i) => (f ? '' : f === 0 ? `<circle cx="${this.mid(0)}" cy="${this.y(i)}" r="9" class="g-open"/>` : `<path d="M${this.mid(0) - 8} ${this.y(i) - 8}l16 16m0 -16l-16 16" class="g-x"/>`)).join('');
	}
	solo(st) {
		this.g('fingers').innerHTML = this.g('ghosts').innerHTML = this.g('marks').innerHTML = '';
		const cap = st.capo ? st.song.capo : 0;
		this.g('notes').innerHTML = this.now.solo.filter(([, f]) => f >= cap && f <= 12).map(([s, f, k]) => { const x = this.mid(f), y = this.y(s), r = k ? 21 : 11; return `<circle cx="${x}" cy="${y}" r="${r}" class="n${k}"/>${k ? `<text x="${x}" y="${y + 8}" class="g-num mid" text-anchor="middle">${esc(noteAt(s, f))}</text>` : ''}`; }).join('');
	}
	wood(st) {
		const W = this.W, a = Math.min(this.x(0), this.x(this.to)), z = Math.max(this.x(0), this.x(this.to)); let s = '';
		s += `<rect x="${st.left ? z - 30 : 0}" y="6" width="${(st.left ? W - z : a) + 30}" height="308" rx="24" class="w-head"/><rect x="${a}" y="6" width="${z - a}" height="308" class="w-board"/><rect x="${a}" y="6" width="${z - a}" height="22" class="w-shine"/>`;
		const dot = (f, y) => `<circle cx="${this.mid(f)}" cy="${y}" r="10" class="w-dot"/>`;
		for (const d of [3, 5, 7, 9]) if (d <= this.to) s += dot(d, 160);
		if (this.to >= 12) s += dot(12, 113) + dot(12, 207);
		for (let f = 1; f <= this.to; f++) s += `<rect x="${this.x(f) - 3}" y="6" width="6" height="308" class="w-fret"/>`;
		s += `<rect x="${this.x(0) - 6}" y="3" width="12" height="314" rx="2" class="w-nut"/>`;
		for (let i = 0; i < 6; i++) { const w = 4.4 - i * 0.55; s += `<rect x="0" y="${this.y(i) + 2}" width="${W}" height="${w}" class="w-shade"/><rect x="0" y="${this.y(i) - w / 2}" width="${W}" height="${w}" class="w-string${i < 3 ? ' wound' : ''}"/>`; }
		if (st.capo && st.song.capo) { const c = st.solo ? (this.x(st.song.capo) + this.x(st.song.capo - 1)) / 2 : this.x(0); s += `<g class="w-capo"><rect x="${c - 16}" y="0" width="32" height="320" rx="14"/><rect x="${c - 7}" y="14" width="5" height="292" rx="2"/></g>`; }
		this.g('wood').innerHTML = s;
	}
}

const key = (id, label, on, extra = '') => `<button type="button" class="cap${on ? ' down' : ''}" data-act="${id}" aria-pressed="${on}"${extra}>${label}</button>`;
function look(kind, host) {
	host.classList.add('stage', kind);
	const root = el(`<div class="g"><header><b class="g-title">Guitar</b><span class="g-set"></span><span class="g-close" aria-hidden="true">✕</span></header><main></main><footer><button type="button" class="g-play" data-act="play"></button><div class="g-strip"><i></i></div></footer></div>`);
	host.append(root); const main = root.querySelector('main'), set = root.querySelector('.g-set'); let made = '', neck = null;
	const lamps = (w) => { let s = ''; for (let i = 0; i < w.of; i++) s += `<i class="${i >= w.of - w.left ? 'lit' : ''}${i % 4 === 0 && i ? ' beat1' : ''}"></i>`; return s; };
	const name = (st, r, cls) => { const sh = r && shapeOf(st, r.name); return `<b class="${cls}" data-n="${sh ? sh.name.length : 3}">${sh ? esc(sh.name).replace(/^(.)([♯♭]?)(.*)$/, (_, l, a, q) => l + (a && `<span class="acc">${a}</span>`) + (q && `<span class="q">${q}</span>`)) : 'End'}</b>`; };
	const under = (st, r) => (st.capo && st.song.capo && r ? `<span class="g-as">sounds as ${esc(r.name)}</span>` : '');
	return { draw(st) {
		const w = whereIs(st.song, st.t), soon = w.left <= 4, on = JSON.stringify([st.solo, st.capo, st.left, st.playing, st.song.bpm]);
		if (on !== made) { // the switches, and each look's own frame
			made = on; neck = null; main.className = st.solo ? 'solo' : 'strum';
			set.innerHTML = `<span class="sw">${key('strum', 'Chords', !st.solo)}${key('solo', 'Solo', st.solo)}</span>${st.song.capo ? `<span class="sw">${key('nocapo', 'No capo', !st.capo)}${key('capo', `Capo ${st.song.capo}`, st.capo)}</span>` : ''}<span class="sw">${key('right', 'Righty', !st.left)}${key('left', 'Lefty', st.left)}</span>`;
			root.querySelector('.g-play').innerHTML = st.playing ? '<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>';
			root.querySelector('.g-play').setAttribute('aria-label', st.playing ? 'Stop' : 'Play');
			if (kind === 'sheet') {
				main.innerHTML = '<div class="sheet"></div><div class="side"></div><div class="neckbox"></div>';
				const sheet = main.querySelector('.sheet'); sheet.style.setProperty('--rows', Math.ceil(st.song.bars.length / 8));
				sheet.innerHTML = st.song.runs.flatMap((r, i) => { const cells = []; for (let b = r.bar; b < r.bar + r.bars;) { const n = Math.min(r.bar + r.bars - b, 8 - (b % 8)); cells.push(`<button type="button" class="cell" data-act="to" data-run="${i}" data-bar="${b}" style="grid-column:span ${n}">${name(st, r, 'cn')}<i></i></button>`); b += n; } return cells; }).join('');
			} else main.innerHTML = '<div class="now"></div><div class="then"></div><div class="lamps"></div><div class="neckbox"></div>';
			if (st.solo || kind === 'neck') neck = new Neck(main.querySelector('.neckbox'));
		}
		const sig = [w.i, w.left].join();
		if (this.sig !== sig + on) {
			this.sig = sig + on;
			if (kind === 'sheet') {
				main.querySelectorAll('.cell').forEach((c) => { c.classList.toggle('on', +c.dataset.run === w.i); c.classList.toggle('past', +c.dataset.run < w.i); });
				main.querySelector('.side').innerHTML = `<div class="sbox">${name(st, w.run, 'cn')}${box(shapeOf(st, w.run.name), st.left)}</div>${w.next ? `<div class="sbox then${soon ? ' soon' : ''}"><span>Next</span>${name(st, w.next, 'cn')}${box(shapeOf(st, w.next.name), st.left)}</div>` : ''}`;
			} else {
				const boxes = kind === 'big' && !st.solo;
				main.querySelector('.now').innerHTML = `<div class="letters">${name(st, w.run, 'cn')}${under(st, w.run)}</div>${boxes ? box(shapeOf(st, w.run.name), st.left) : ''}`;
				main.querySelector('.then').className = 'then' + (soon ? ' soon' : '');
				main.querySelector('.then').innerHTML = `<div class="letters"><span class="g-next">Next</span>${name(st, w.next, 'cn')}${under(st, w.next)}</div>${boxes && w.next ? box(shapeOf(st, w.next.name), st.left) : ''}`;
				main.querySelector('.lamps').innerHTML = lamps(w);
			}
		}
		if (neck) { neck.now = st.song.chords[w.run.name]; neck.draw(st, w.run, w.next, soon); }
		if (kind === 'sheet') main.querySelectorAll('.cell.on').forEach((c) => { const bar = +c.dataset.bar, n = +c.style.gridColumn.match(/\d+/)[0]; c.lastChild.style.width = `${Math.min(1, Math.max(0, (w.b / 4 - bar) / n)) * 100}%`; });
		root.querySelector('.g-strip i').style.width = `${(w.b / w.total) * 100}%`;
	} };
}
