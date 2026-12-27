// Runs in the page: the mockups for the Full view
window.MK = (() => {
	const $ = (s, r = document) => r.querySelector(s);
	const V = { all: Array(16).fill(1), e2: [...Array(16)].map((_, i) => +(i % 2 === 0)), e4: [...Array(16)].map((_, i) => +(i % 4 === 0)),
		peaks: [1, .55, .25, .55], stairs: [1, .75, .5, .25], ramp: [1, .89, .79, .68, .57, .47, .36, .25, .25, .36, .47, .57, .68, .79, .89, 1], dnb: [.6, .32, .5, .32, .5, .5, .9, .22, .5, .32, .6, .4, .4, .3, .6, .4] };
	const at = (v, i) => v[i % v.length];
	const NOW = { on: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0], v: [1, .6, .6, .7, .6, .6, .85, .6, 1, .6, .6, .6, .6, .75, .5, .6], n: [0, 0, 0, 3, 0, 0, 5, 0, 2, 0, 3, 0, 0, 5, 7, 0], name: ['A', '', '', 'C', '', '', 'E', '', 'B', '', 'C', '', '', 'E', 'G', ''] };
	const steps = (f, w = 46, h = 16) => { const c = w / 16; return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${[...Array(16)].map((_, i) => `<rect class="${f(i) ? 'on' : 'off'}" x="${i * c + .3}" y="1" width="${c - .9}" height="${h - 2}" rx=".6"/>`).join('')}</svg>`; };
	const bars = (v, w = 46, h = 20) => { const c = w / 16; return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${[...Array(16)].map((_, i) => { const t = Math.max(1.5, at(v, i) * (h - 2)); return `<rect class="on" x="${i * c + .3}" y="${h - 1 - t}" width="${c - .9}" height="${t}" rx=".6"/>`; }).join('')}</svg>`; };
	const inv = (w = 46, h = 16) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${[...Array(16)].map((_, i) => { const c = w / 16, a = i % 4 === 0; return `<rect class="${a ? 'on' : 'off'}" x="${i * c + .3}" y="0" width="${c - .9}" height="${h / 2 - 1}"/><rect class="${a ? 'off' : 'on'}" x="${i * c + .3}" y="${h / 2 + 1}" width="${c - .9}" height="${h / 2 - 1}"/>`; }).join('')}</svg>`;
	const die = () => { const d = $('.mr-dice svg, .mr-dice') ; return `<span class="die">${(document.querySelector('.ps-dice svg') ?? document.querySelector('svg.die'))?.outerHTML ?? ''}</span>`; };
	const FILL = (w, h) => [['All', steps(() => 1, w, h)], ['Every 2', steps((i) => i % 2 === 0, w, h)], ['Every 4', steps((i) => i % 4 === 0, w, h)], ['Invert', inv(w, h)], ['DIE', die()], ['Clear', steps(() => 0, w, h), 'quiet']];
	const LOUD = (w, h) => [['Peaks', bars(V.peaks, w, h)], ['Stairs', bars(V.stairs, w, h)], ['Ramp', bars(V.ramp, w, h)], ['dNb', bars(V.dnb, w, h)], ['DIE', die()], ['Even', bars(V.all, w, h), 'quiet']];
	const tile = ([n, p, c], st = '') => n === 'DIE' ? `<span style="display:grid;place-items:center;${st}">${p}</span>` : `<span class="t ${c ?? ''}" style="${st}">${p}<span>${n}</span></span>`;
	const arr = (s, l, st = '') => `<span class="t arr" style="${st}">${s}<small>${l}</small></span>`;

	const PT = {
		// A: the same keys as pictures of what they do, and a cross of arrows
		A: () => `<div class="pt3" style="display:grid;grid-template-rows:auto 1fr auto 1fr auto 1fr;gap:7px">
			<span class="cap">Which steps</span><div style="display:grid;grid-template-columns:repeat(4,1fr) 44px 1fr;gap:7px">${FILL(48, 16).map((t) => tile(t)).join('')}</div>
			<span class="cap" style="margin-top:4px">How loud</span><div style="display:grid;grid-template-columns:repeat(4,1fr) 44px 1fr;gap:7px">${LOUD(48, 18).map((t) => tile(t)).join('')}</div>
			<span class="cap" style="margin-top:4px">Move it</span><div style="display:grid;grid-template-columns:1fr 1fr 1fr 12px 1fr 1fr 1fr 1fr;gap:7px">${arr('◂', 'Earlier')}${arr('⇄', 'Reverse')}${arr('▸', 'Later')}<i></i>${arr('▾', 'Note')}${arr('▴', 'Note')}${arr('⤓', 'Octave')}${arr('⤒', 'Octave')}</div></div>`,
		// B: one screen with the pattern in it, the arrows around it, the pictures under it
		B: (hover) => { const W = 304, H = 92, c = W / 16; const on = (i) => hover ? i % 2 === 0 : NOW.on[i], vel = (i) => hover ? (NOW.on[i] ? NOW.v[i] : .8) : NOW.v[i];
			const scr = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${[...Array(16)].map((_, i) => { const t = 16 + vel(i) * (H - 40), x = i * c + 1.5; return on(i) ? `<rect class="on" x="${x}" y="${H - 4 - t}" width="${c - 3}" height="${t}" rx="2.500" ${hover && !NOW.on[i] ? 'opacity=".55"' : ''}/>${hover ? '' : `<text class="n" x="${x + c / 2 - 1.5}" y="${H - 9}">${NOW.name[i]}</text>`}` : `<rect class="off" x="${x}" y="${H - 20}" width="${c - 3}" height="16" rx="2.500" ${hover && NOW.on[i] ? 'style="fill:#ff9b8a;opacity:.5"' : ''}/>`; }).join('')}<text class="k" x="2" y="11">${hover ? 'EVERY 2: CLICK TO KEEP IT' : 'PATTERN B · 7 STEPS'}</text></svg>`;
			const wide = (s) => `<span class="t" style="grid-auto-flow:column;gap:6px">${s}</span>`;
			return `<div class="pt3" style="display:grid;grid-template-rows:104px 26px 1fr 1fr;grid-template-columns:320px 1fr;gap:8px">
			<span class="lcd" style="display:grid;place-items:center;overflow:hidden">${scr}</span>
			<span style="grid-row:span 2;display:grid;grid-template-rows:repeat(4,1fr);gap:5px">${[['⤒', 'Octave'], ['▴', 'Note'], ['▾', 'Note'], ['⤓', 'Octave']].map(([q, l]) => `<span class="t" style="grid-auto-flow:column;gap:5px;font-size:10px"><span style="font-size:13px">${q}</span>${l}</span>`).join('')}</span>
			<span style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px">${wide('◂ Earlier')}${wide('⇄ Reverse')}${wide('Later ▸')}</span>
			<div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr) 40px 1fr;gap:7px">${FILL(46, 16).map((t) => tile(t, '').replace('class="t ', `class="t ${hover && t[0] === 'Every 2' ? 'glow ' : ''}`)).join('')}</div>
			<div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr) 40px 1fr;gap:7px">${LOUD(46, 18).map((t) => tile(t)).join('')}</div></div>`; },
		// C: the bar as a wheel: turn it to shift, the pictures either side
		C: () => { const cx = 92, cy = 92, R = 84, r0 = 40; const p = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)]; const seg = (i, r1, r2, g = .03) => { const a = (i - .5) * Math.PI / 8 + g, b = (i + .5) * Math.PI / 8 - g; const [x1, y1] = p(r2, a), [x2, y2] = p(r2, b), [x3, y3] = p(r1, b), [x4, y4] = p(r1, a); return `M${x1} ${y1} A${r2} ${r2} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 0 ${x4} ${y4} Z`; };
			const ring = `<svg width="184" height="184" viewBox="0 0 184 184"><circle cx="${cx}" cy="${cy}" r="${R + 6}" fill="#160f05" stroke="rgb(255 255 255/.12)"/>${[...Array(16)].map((_, i) => `<path class="off" d="${seg(i, r0 + 4, R)}"/>${NOW.on[i] ? `<path class="on" d="${seg(i, r0 + 4, r0 + 10 + NOW.v[i] * (R - r0 - 10))}"/>` : ''}`).join('')}<circle cx="${cx}" cy="${cy}" r="${r0 - 2}" fill="#2a2822" stroke="#11100d" stroke-width="2"/><path d="M${cx - 6} 2 h12 l-6 8 z" fill="var(--hw-led)"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" fill="var(--pt-text)" style="font:700 19px var(--pt-font)">⇄</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" fill="var(--pt-text)" style="font:700 10px var(--pt-font)">Reverse</text></svg>`;
			const col = (t, l) => `<div style="display:grid;grid-template-rows:auto repeat(6,1fr);gap:6px"><span class="cap" style="text-align:center">${t}</span>${l.map((x) => tile(x, x[0] === 'DIE' ? '' : 'grid-auto-flow:column;gap:7px;padding:0 6px;font-size:10px;justify-content:start')).join('')}</div>`;
			return `<div class="pt3 lcdx" style="display:grid;grid-template-columns:96px 1fr 96px;gap:8px;padding-inline:12px">${col('Steps', FILL(30, 14))}<div class="lcdw" style="display:grid;align-content:space-between;justify-items:center"><span class="cap">Turn to shift</span>${ring}<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px;width:100%;height:44px">${arr('⤓', 'Oct')}${arr('▾', 'Note')}${arr('▴', 'Note')}${arr('⤒', 'Oct')}</div></div>${col('Loudness', LOUD(30, 14))}</div>`; },
	};
	const abs = (el, l, t, w, h) => { if (!el) return; el.style.gridArea = 'auto'; el.classList.add('mk-abs'); Object.assign(el.style, { left: l + 'px', top: t + 'px', width: w + 'px', ...(h ? { height: h + 'px' } : {}) }); };
	const head = (panel, html) => { panel.style.position = 'relative'; $('.mk-head', panel)?.remove(); const d = document.createElement('div'); d.className = 'mk-head'; d.innerHTML = html; panel.prepend(d); return d; };
	const COL = { Synth: '#7cc4ff', Bass: '#ffd257', Drums: '#ff9b8a', Drift: '#8fe3b4' };
	const name = (n) => `<b class="in" style="--mk-c:${COL[n]}">${n}</b>`;
	return {
		order(o) { const box = $('.parts-boxes'); o.forEach((id, i) => { $('#part-' + id).style.order = i; }); window.dispatchEvent(new Event('resize')); },
		frame(kind) { const P = $('.pattern-tools.stacked'); const sec = P.closest('section'); sec.style.position = 'relative'; [...sec.children].forEach((c) => { c.style.visibility = 'hidden'; }); $('.pt3', sec)?.remove(); const d = document.createElement('div'); d.innerHTML = kind === 'Bh' ? PT.B(true) : PT[kind](); sec.append(d.firstElementChild); },
		compose(kind) { const p = $('#compose-panel'); const T = $('.module.pattern-tools', p), M = $('.module.melody', p); abs(T, 17, 48, 428, 314); abs(M, 459, 48, 825, 314);
			for (const m of [T, M]) { const s = $('section', m); s.style.height = '314px'; s.style.minHeight = '0'; }
			const sw = $('.pt-header-tools', M); const h = head(p, `${name('Synth')}<b>Pattern tools</b><b style="position:absolute;left:443px">Melody maker</b><span class="sp"></span>`); if (sw) h.append(sw); $('.pt-subheader', M).style.display = 'none'; M.querySelector('section').style.paddingTop = '12px'; this.frame(kind); },
		sound() { const p = $('#sound-panel'); p.style.setProperty('border-top', '1px solid rgb(255 255 255 / .1)', 'important'); p.style.setProperty('box-shadow', getComputedStyle($('#compose-panel')).boxShadow, 'important'); $('.ds-head-pic', p).style.display = 'none'; const h2 = $('.ds-shead', p); [...h2.children].forEach((e) => { if (e.tagName === 'SMALL' || e.tagName === 'SPAN') e.style.display = 'none'; }); },
		pedals() { const p = $('#effects-panel') ; const sec = $('.module.fx section', p) ?? p; const s = document.querySelector('.module.fx section'); s.style.border = '0'; s.style.background = 'none'; s.style.boxShadow = 'none'; $('.pt-subheader', s).style.visibility = 'hidden'; const o = p.classList.contains('module') ? p : p; const h = head(p, `<b>Pedals</b><span class="sp"></span>`); h.append($('.pt-header-tools', s)); $('.pt-header-tools', h).style.visibility = 'visible'; },
		song() { const p = $('#song-panel'); p.style.position = 'relative'; const R = $('.mr-rows', p), hs = $('.mr-heads', p); hs.style.display = 'none';
			const h = head(p, `<b>Mixer</b><span class="col" style="left:115px;width:32px;text-align:center">Level</span><span class="col" style="left:150px;width:36px;text-align:center">Pedals</span><span class="col" style="left:243px">Steps</span><b style="position:absolute;left:676px">Song</b>`);
			abs(R, 17, 48, 650, 175); abs($('.mr-monitor', p), 17, 231, 650, 131);
			const sl = $('.mr-slots', p); $('.mr-cap', sl).style.visibility = 'hidden'; const pt = $('.mr-patterns', p); abs(pt, 691, 176, 593, 186); sl.style.background = 'none'; sl.style.boxShadow = 'none'; sl.style.border = '0'; abs(sl, 0, -165, 593, 30); pt.style.overflow = 'visible'; const ch = $('.mr-chain', p); abs(ch, 0, 0, 593, 186);
			const c = $('.chop-box', p), a = $('.amb-box', p); abs(c, 691, 48, 593, 58); abs(a, 691, 112, 593, 58); for (const [b, k] of [[c, '.chop-row'], [a, '.amb-row']]) { const r = $(k, b); r.style.height = '58px'; }
			for (const e of p.querySelectorAll('.cr-pick,.cr-every,.cr-depth,.amb-knob')) { e.style.alignSelf = 'center'; e.style.gap = '4px'; } },
		PT, COL,
	};
})();
