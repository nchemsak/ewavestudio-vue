// Pattern Tools: the little-used keys small, and the two rows told apart (run in the page)
window.tools = (k) => {
	const root = document.querySelector('.pattern-tools'), r0 = root.querySelector('.pt-live').getBoundingClientRect(), W = r0.width, H = r0.height; const q = (t) => root.querySelector(`[data-tool="${t}"]`);
	const live = root.querySelector('.pt-live'), lcd = root.querySelector('.pt-lcd');
	const fills = root.querySelector('.pt-fills'), loud = root.querySelector('.pt-loud');
	live.style.display = 'block'; live.style.position = 'relative'; live.style.width = '100%'; live.style.height = H + 'px';
	const put = (e, x, y, w, h) => { e.style.cssText += `;position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;min-width:0;margin:0;min-height:0`; live.append(e); };
	root.querySelectorAll('.pt-pitch,.pt-moves').forEach((e) => (e.style.display = 'none'));
	const icon = (e) => { [...e.childNodes].forEach((n) => { if (n.nodeType === 3) n.remove(); }); e.style.padding = '0'; e.style.display = 'grid'; e.style.placeItems = 'center'; };
	const cap = (t, x, y) => { const c = document.createElement('span'); c.textContent = t; c.style.cssText = `position:absolute;left:${x}px;top:${y}px;font:700 11px var(--pt-font);letter-spacing:.09em;color:#c9bda4`; live.append(c); };
	const well = (x, y, w, h, c) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:10px;background:${c};box-shadow:inset 0 1px 3px rgb(0 0 0/.5)`; live.append(d); };
	const small = ['earlier', 'reverse', 'later', 'note-down', 'note-up'];
	const F = ['all', 'every2', 'every4', 'invert', 'random', 'clear'], V = ['v-peaks', 'v-stairs', 'v-ramp', 'v-dnb', 'v-random', 'v-reset'];
	const vt = [...loud.querySelectorAll('[data-tool]')], ft = [...fills.querySelectorAll('[data-tool]')];
	const s = document.createElement('style'); s.textContent = `.pattern-tools .pt-tile{font-size:11.5px!important}.pattern-tools .pt-tile svg{height:15px!important}.mk-loud .pt-tile{background:#3b2c1a!important}.mk-pads rect{fill:#9be3b4}.mk-pads rect.o{fill:#5d574d}`; document.head.append(s);
	// The pads that are on, drawn as pads (the loudness keeps its bars)
	const pads = { all: '11111111', every2: '10101010', every4: '10001000', invert: '01110111', clear: '00000000' };
	ft.forEach((e) => { const p = pads[e.dataset.tool]; const v = e.querySelector('svg'); if (p && v) v.outerHTML = `<svg class="mk-pads" viewBox="0 0 64 16">${[...p].map((c, i) => `<rect x="${i * 8 + .5}" y="4" width="6.4" height="8" rx="1.6" class="${c === '1' ? '' : 'o'}"/>`).join('')}</svg>`; });
	if (k === 'A') {
		put(lcd, 0, 0, W - 92, 92); put(q('octave-up'), W - 84, 0, 84, 43); put(q('octave-down'), W - 84, 49, 84, 43);
		const w = (W - 4 * 6) / 5; small.forEach((t, i) => { const e = q(t); if (i < 3) { icon(e); } else icon(e); put(e, i * (w + 6), 100, w, 26); });
		[[ft, 'WHICH PADS ARE ON', 134], [vt, 'HOW LOUD THEY ARE', 212]].forEach(([l, c, y], n) => {
			cap(c, 2, y); const d = 40, tw = (W - d - 5 * 6) / 5; let x = 0; l.forEach((e) => { const die = /random/.test(e.dataset.tool); put(e, x, y + 17, die ? d : tw, 54); x += (die ? d : tw) + 6; }); if (n) l.forEach((e) => e.classList.contains('pt-tile') && (e.style.background = '#3b2c1a'));
		});
	} else {
		put(lcd, 0, 0, W - 92, 92); put(q('octave-up'), W - 84, 0, 84, 43); put(q('octave-down'), W - 84, 49, 84, 43);
		const w = (W - 4 * 6) / 5; small.forEach((t, i) => { const e = q(t); icon(e); put(e, i * (w + 6), 100, w, 26); });
		const bw = (W - 10) / 2, h = H - 136;
		[[ft, 'WHICH PADS', 0, '#1c211d'], [vt, 'HOW LOUD', bw + 10, '#261d12']].forEach(([l, c, x0, bg]) => {
			well(x0, 136, bw, h, bg); cap(c, x0 + 10, 143);
			const g = 5, tw = (bw - 16 - 2 * g) / 3, th = (h - 32 - g) / 2; const order = [0, 1, 2, 3, 4, 5];
			order.forEach((o, i) => l[o] && put(l[o], x0 + 8 + (i % 3) * (tw + g), 162 + Math.floor(i / 3) * (th + g), tw, th));
		});
	}
};
