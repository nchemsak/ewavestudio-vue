// The mockups of the other notes after PR 233, drawn over the live app
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const style = (t) => { const s = document.createElement('style'); s.textContent = t; document.head.append(s); };
const scopes = (e) => [...e.attributes].filter((a) => a.name.startsWith('data-v')).map((a) => a.name);

// Note 9b: Pattern Tools. 'A' = the essentials, the rest behind More ('open': shown). 'B' = three tabs, a few large keys at a time
window.ptools = (k, v) => {
	const root = $('.pattern-tools'), live = $('.pt-live', root), at = scopes($('.pt-tile', live));
	$$('.pt-die', root).forEach((e) => { e.style.display = 'none'; });
	const P = { left: 'M15 5l-8 7 8 7', right: 'M9 5l8 7-8 7', flip: 'M4 8h13l-4-4M20 16H7l4 4', up: 'M5 15l7-8 7 8', down: 'M5 9l7 8 7-8', upp: 'M5 20l7-8 7 8M5 12l7-8 7 8', downn: 'M5 4l7 8 7-8M5 12l7 8 7-8' };
	const svg = (n) => `<svg viewBox="0 0 24 24"><path d="${P[n]}"/></svg>`, key = (t, pic) => `<button class="pt-btn pt-tile">${svg(pic)}${t}</button>`;
	style('.pt-mk svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; } .pt-off { display: none !important; } .pt-row { grid-template: 11px minmax(0, 1fr) / repeat(5, minmax(0, 1fr)) !important; }');
	if (k === 'A') {
		const more = v === 'open';
		live.insertAdjacentHTML('beforeend', `<button class="pt-btn pt-mk pt-more ${more ? 'hw-down' : ''}">${more ? 'Less' : 'More'} ${svg(more ? 'up' : 'down')}</button>`);
		if (!more) for (const q of ['.pt-pitch', '.pt-loud', '.pt-moves']) $(q, root).classList.add('pt-off');
		style(`.pt-more { grid-area: more; flex-direction: row !important; gap: 8px; justify-content: center; align-items: center; display: flex !important; font-size: 12px; } .pt-more svg { width: 13px; height: 13px; }
		.pattern-tools .pt-live { grid-template: ${more ? '"screen screen" minmax(60px, 1fr) "fills fills" 70px "more more" 24px "loud loud" 75px "moves pitch" 26px / minmax(0, 1fr) 176px' : '"screen screen" minmax(88px, 1fr) "fills fills" 92px "more more" 30px / minmax(0, 1fr) 84px'} !important; }
		.pt-loud { margin-top: 5px; } .pt-pitch { grid-template: 1fr / 1fr 1fr !important; gap: 8px !important; } .pt-pitch .pt-btn { height: 26px !important; min-height: 0 !important; flex-direction: row !important; }`);
	} else {
		const T = { Pads: $('.pt-fills', root), Loudness: $('.pt-loud', root), Move: null };
		for (const q of ['.pt-pitch', '.pt-moves', '.pt-fills', '.pt-loud']) $(q, root).classList.add('pt-off');
		live.insertAdjacentHTML('beforeend', `<div class="pt-mk pt-tabs">${Object.keys(T).map((n) => `<button class="hw-cap ${n === v ? 'hw-down' : ''}"><i></i>${n}</button>`).join('')}</div>`);
		if (T[v]) T[v].classList.remove('pt-off');
		else live.insertAdjacentHTML('beforeend', `<div class="pt-mk pt-big">${key('Earlier', 'left')}${key('Later', 'right')}${key('Reverse', 'flip')}${key('Note up', 'up')}${key('Note down', 'down')}${key('Octave up', 'upp')}${key('Octave down', 'downn')}</div>`);
		style(`.pattern-tools .pt-live { grid-template: "screen" minmax(96px, 1fr) "tabs" 32px "keys" 108px / minmax(0, 1fr) !important; gap: 10px !important; } .pt-fills, .pt-loud, .pt-big { grid-area: keys !important; }
		.pt-tabs { grid-area: tabs; display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; } .pt-tabs button { border-radius: 8px; font: 700 12.5px/14px var(--pt-font); color: var(--cap-ink); display: flex; align-items: center; justify-content: center; gap: 7px; } .pt-tabs i { width: 6px; height: 6px; border-radius: 50%; background: var(--hw-led-off, #2a3b33); } .pt-tabs .hw-down { color: var(--hw-led); } .pt-tabs .hw-down i { background: var(--hw-led); box-shadow: 0 0 6px var(--hw-led); }
		.pt-fills .pt-cap, .pt-loud .pt-cap { display: none !important; } .pt-row { grid-template: minmax(0, 1fr) / repeat(5, minmax(0, 1fr)) !important; } .pt-fills .pt-btn, .pt-loud .pt-btn { font-size: 12.5px !important; }
		.pt-big { display: grid; grid-template: 1fr 1fr / repeat(12, 1fr); gap: 7px; } .pt-big .pt-btn { display: flex !important; flex-direction: row !important; align-items: center; justify-content: center; gap: 4px; font-size: 11px !important; height: auto !important; min-height: 0 !important; grid-column: span 3; padding: 0 4px !important; line-height: 1.15 !important; } .pt-big .pt-btn:nth-child(-n+3) { grid-column: span 4; } .pt-big svg { width: 14px !important; height: 14px !important; flex: none; margin: 0; }`);
	}
	for (const e of $$('.pt-mk, .pt-mk *', root)) for (const a of at) e.setAttribute(a, '');
};

// Note 9b again (the maintainer: pads, loudness and Octave in one view, the other moves behind More). 'C' = Octave and More
// along the foot, 'D' = beside the screen. Open, the five moves take their row from the screen: no other key moves
window.ptools2 = (k, open) => {
	const root = $('.pattern-tools'), live = $('.pt-live', root), at = scopes($('.pt-tile', live));
	for (const e of $$('.pt-die', root)) e.style.display = 'none';
	for (const q of ['.pt-pitch', '.pt-moves']) $(q, root).style.display = 'none';
	const P = { left: 'M15 5l-8 7 8 7z', right: 'M9 5l8 7-8 7z', flip: 'M4 8h13l-4-4M20 16H7l4 4', up: 'M5 16l7-9 7 9z', down: 'M5 8l7 9 7-9z', upp: 'M5 4h14M12 21V9M6 14l6-6 6 6', downn: 'M5 20h14M12 3v12M6 10l6 6 6-6', open: 'M5 9l7 7 7-7', shut: 'M5 15l7-7 7 7' };
	const svg = (n) => `<svg class="${/left|right|^up$|^down$/.test(n) ? 'solid' : ''}" viewBox="0 0 24 24"><path d="${P[n]}"/></svg>`, key = (t, pic, c = '', after) => `<button class="pt-btn pt-mk ${c}">${after ? t + svg(pic) : svg(pic) + t}</button>`;
	const more = key(open ? 'Less' : 'More', open ? 'shut' : 'open', `m-more ${open ? 'hw-down' : ''}`, 1), up = key('Octave up', 'upp'), down = key('Octave down', 'downn');
	live.insertAdjacentHTML('beforeend', `<div class="m-foot">${k === 'C' ? up + down + more : key('Octave', 'upp') + key('Octave', 'downn') + more}</div>${open ? `<div class="m-moves">${key('Earlier', 'left')}${key('Later', 'right', '', 1)}${key('Reverse', 'flip')}${key('Note', 'up')}${key('Note', 'down')}</div>` : ''}`);
	style(`.pt-row { grid-template: 11px minmax(0, 1fr) / repeat(5, minmax(0, 1fr)) !important; }
	.pt-mk { display: flex !important; flex-direction: row !important; align-items: center; justify-content: center; gap: 6px; height: auto !important; min-height: 0 !important; min-width: 0; padding: 0 4px !important; font: 700 11.5px/1 var(--pt-font) !important; white-space: nowrap; }
	.pt-mk svg { width: 12px !important; height: 12px !important; flex: none; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; } .pt-mk svg.solid { width: 10px !important; fill: currentColor; stroke: none; }
	.m-more.hw-down { color: var(--hw-led) !important; } .m-moves { grid-area: moves; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; } .m-moves .pt-mk { font-size: 11px !important; }
	.m-foot { grid-area: foot; display: grid; gap: 7px; grid-template: ${k === 'C' ? '1fr / repeat(3, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr)) / 1fr'}; }
	.pattern-tools .pt-live { gap: 9px 8px !important; grid-template: ${k === 'C' ? `"screen" minmax(0, 1fr) ${open ? '"moves" 28px ' : ''}"fills" 68px "loud" 68px "foot" 30px / minmax(0, 1fr)` : `"screen foot" minmax(0, 1fr) ${open ? '"moves moves" 28px ' : ''}"fills fills" 71px "loud loud" 71px / minmax(0, 1fr) 92px`} !important; }`);
	for (const e of $$('.m-foot, .m-moves, .m-foot *, .m-moves *', root)) for (const a of at) e.setAttribute(a, '');
};

// Notes 1 and 2: the guitar helper as a window to drag. 'A' = small, 'B' = wide and low, 'big' = A pulled larger
window.guitarWin = (k) => {
	document.documentElement.classList.remove('gh-docked');
	const d = $('.gh'), [w, h, x, y] = { A: [430, 306, 944, 300], B: [800, 212, 572, 342], big: [760, 430, 604, 400] }[k];
	for (const e of $$('.gh-words', d)) e.textContent = e === $('.gh-next .gh-words', d) ? 'Next' : '';
	const t = $('.gh-title > span', d); t.textContent = t.textContent.replace('Your hand: f', 'F').split(',')[0];
	const tip = $('.gh-tip', d); if (tip) tip.innerHTML = 'Every dot fits. <b>Green</b> fits best right now.';
	$('.gh-sheet', d).insertAdjacentHTML('beforeend', '<i class="gw-grip"></i><i class="gw-size"></i>');
	const small = `.gh-dock .gh-in { padding: 6px 14px 14px !important; grid-template: "head head" 30px "now next" auto "neck neck" minmax(0, 1fr) / auto minmax(0, 1fr) !important; gap: 8px 22px !important; } .gh-dock .gh-now .gh-name { font-size: ${k === 'big' ? 84 : 50}px !important; } .gh-dock .gh-next { align-self: end; } .gh-dock .gh-next .gh-name { font-size: ${k === 'big' ? 40 : 27}px !important; }`;
	const wide = '.gh-dock .gh-in { padding: 6px 14px 14px 18px !important; grid-template: "now head" 30px "now neck" minmax(0, 1fr) "next neck" auto / 158px minmax(0, 1fr) !important; } .gh-dock .gh-now .gh-name { font-size: 62px !important; }';
	style(`.gh-dock { left: ${x}px !important; top: ${y}px !important; right: auto !important; bottom: auto !important; width: ${w}px !important; padding: 0 !important; margin: 0 !important; }
	.gh-dock .gh-sheet { height: ${h}px !important; border-radius: 14px !important; box-shadow: 0 18px 50px rgb(0 0 0 / .65), 0 0 0 1px rgb(0 0 0 / .5) !important; border: 1px solid color-mix(in oklab, var(--pt-text) 34%, transparent) !important; }
	.gh-dock .gh-in { top: 16px !important; } .gw-grip { position: absolute; z-index: 3; top: 0; left: 0; right: 0; height: 20px; cursor: move; background: radial-gradient(circle, color-mix(in oklab, var(--pt-text) 45%, transparent) 1.2px, transparent 1.6px) center / 7px 6px repeat; clip-path: inset(5px calc(50% - 42px) 2px); }
	.gw-size { position: absolute; z-index: 3; right: 5px; bottom: 5px; width: 13px; height: 13px; border-radius: 0 0 9px 0; border: solid color-mix(in oklab, var(--pt-text) 55%, transparent); border-width: 0 2.5px 2.5px 0; }
	.gh-dock .gh-words:empty { display: none; } .gh-dock .gh-next { display: flex !important; align-items: baseline; gap: 8px !important; } .gh-dock .gh-next .gh-words { min-height: 0; } ${k === 'B' ? wide : small}`);
};

// Note 8: the page behind the settings, dimmed as behind the File menu
window.gearDim = () => $('.sm').insertAdjacentHTML('afterbegin', '<div style="position: fixed; inset: 0; z-index: 1001; background: rgb(5 4 6 / .62)"></div>');

// Note 3: the drummer's words, and the ring on the kit that's on its way
window.drummerWords = (loading) => {
	$('.dm-note').textContent = 'Your beat, plus fills'; if (!loading) return;
	const keys = $$('.dks button'), key = keys[keys.length - 1]; for (const b of keys) { b.classList.toggle('hw-down', b === key); b.setAttribute('aria-checked', b === key ? 'true' : 'false'); }
	key.insertAdjacentHTML('beforeend', '<i class="dm-ring"></i>');
	style('.dm-ring { display: inline-block; width: 11px; height: 11px; margin-left: 7px; border-radius: 50%; border: 2px solid color-mix(in oklab, var(--hw-led) 28%, transparent); border-top-color: var(--hw-led); vertical-align: -1px; }');
};

// Note 5: a file of one's own, at the top of a slot's list
window.slotFile = () => {
	const l = $('.dsl-list');
	l.insertAdjacentHTML('afterbegin', '<button class="mk-file"><svg viewBox="0 0 24 24"><path d="M12 15V4M7.500 8.500L12 4l4.500 4.500M4 15v4h16v-4"/></svg><span>Your own file…<small>MP3, WAV, M4A… or drop one here</small></span></button>'); l.scrollTop = 0;
	style('.mk-file { display: flex; align-items: center; gap: 9px; width: 100%; grid-column: 1 / -1; margin: 0 0 4px; padding: 8px 10px; border: 1px dashed color-mix(in oklab, var(--hw-led) 65%, transparent); border-radius: 8px; background: color-mix(in oklab, var(--hw-led) 9%, transparent); color: var(--pt-text); font: 700 12.5px/15px var(--pt-font); text-align: left; } .mk-file small { display: block; font-size: 10.5px; font-weight: 400; color: var(--pt-muted); } .mk-file svg { width: 20px; flex: none; fill: none; stroke: var(--hw-led); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }');
};

// Note 9d: lo-fi and pump as tall together as the three beside them, with the same gap between
window.pedals = (amount = 0.4) => {
	style(`.fx-pair { grid-template-rows: 82.3px 82.3px !important; row-gap: 18px !important; } .fx-pair > * { margin-block: 0 !important; } .fx-pair .is-deck { height: 82.3px !important; } .fx-pair .is-deck .deck-window { height: 54px !important; }
	.fx-pair .is-deck .panel-bottom { justify-content: flex-end !important; gap: 0 !important; padding-block: 9px 0 !important; } .fx-pair .is-deck .effect-label { flex: 1; display: flex; align-items: center; justify-content: center; margin-top: 10px; padding: 0 0 1px !important; }
	.pump-pedal .deck-window svg { inset: 0 !important; width: 100% !important; height: 100% !important; }`);
	// Pump's picture to the foot of its window: what's let through is filled, and a small Amount dips far enough to see
	const d = Math.cbrt(amount), rise = (x) => x * x * (3 - 2 * x), y = (v) => (5 + 35 * (1 - v)).toFixed(1); let p = '';
	for (let k = 0; k < 4; k++) { p += `${k ? 'L' : 'M'}${k * 30} ${y(1)}`; for (let i = 0; i <= 12; i++) p += ` L${(k * 30 + 0.6 + (27 * i) / 12).toFixed(1)} ${y(1 - d * (1 - rise(i / 12)))}`; p += ` L${k * 30 + 30} ${y(1)} `; }
	const svg = $('.pump-pedal .deck-window svg'), path = svg.querySelector('path:not(.mk-under)'); svg.setAttribute('viewBox', '0 0 120 44'); path.setAttribute('d', p); svg.querySelector('.mk-under')?.remove();
	const u = path.cloneNode(); u.classList.add('mk-under'); u.setAttribute('d', `${p} L120 44 L0 44 Z`); u.style.cssText = 'fill: rgb(255 207 138 / .3); stroke: none'; path.before(u);
};

// Note 9a: the Noise card's six pad keys, in a small list at the Noise row's own name
window.noiseList = (open) => {
	const caps = $$('.rs-cap'), cap = caps[caps.length - 1], row = cap.closest('.rs-row'); cap.innerHTML = '<button class="mk-nz hw-cap">Noise <svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg></button>'; row.style.position = 'relative';
	if (open) cap.insertAdjacentHTML('beforeend', `<div class="mk-nl">${['Every 2', 'Backbeat', 'Offbeats', 'Accents', 'Invert', 'All'].map((n) => `<button class="hw-cap">${n}</button>`).join('')}</div>`);
	style('.mk-nz { display: inline-flex; align-items: center; gap: 5px; padding: 2px 7px; border-radius: 5px; font: 700 10px/10px var(--pt-font); letter-spacing: .08em; text-transform: uppercase; color: var(--cap-ink); margin: -3px 0 1px -4px; } .mk-nz svg { width: 9px; fill: none; stroke: currentColor; stroke-width: 3.4; stroke-linecap: round; stroke-linejoin: round; } .mk-nl { position: absolute; z-index: 9; left: 0; bottom: calc(100% + 5px); display: grid; grid-template-columns: repeat(3, 92px); gap: 6px; padding: 9px; border-radius: 10px; background: var(--pt-panel, #26241f); border: 1px solid color-mix(in oklab, var(--pt-text) 28%, transparent); box-shadow: 0 10px 30px rgb(0 0 0 / .6); } .mk-nl button { height: 28px; border-radius: 7px; font: 700 12px/1 var(--pt-font); letter-spacing: 0; text-transform: none; color: var(--cap-ink); }');
};

// Note 4: eight keys in the ambient row
window.ambKeys = () => {
	const I = { thunder: '', Wolves: 'M6 27c0-7 2-11 5-14l1-7 4 4c5 0 9-3 11-6-1 5-3 8-7 10l1 13', Train: 'M8 5h16v16H8zM8 13h16M12 17.500h.1M20 17.500h.1M11 21l-3 6M21 21l3 6M9.500 24.500h13', City: 'M3 27V13h7v14M10 27V5h9v22M19 27V16h9v11M13 9.500h3M13 14h3M13 18.500h3M22.500 20h2M5.500 17h2', Cafe: 'M6 13h16v7a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM22 15h2a3 3 0 0 1 0 6h-2M11 4c-1.500 2 1.500 3 0 5M17 4c-1.500 2 1.500 3 0 5' };
	const keys = $$('.amb-key'); keys[4].querySelector('svg').innerHTML = `<path d="${I.Cafe}"/>`; let last = keys[4];
	for (const n of ['City', 'Train', 'Wolves']) { const c = keys[3].cloneNode(true); c.querySelector('svg').innerHTML = `<path d="${I[n]}"/>`; c.classList.remove('hw-down'); last.after(c); last = c; }
	for (const e of $$('.amb-key svg, .amb-key svg *')) for (const a of scopes(keys[0].querySelector('path'))) e.setAttribute(a, '');
	style('.amb-row { column-gap: 4px !important; } .amb-key { width: 35px !important; min-width: 0 !important; flex: none !important; padding: 0 !important; } .amb-cap { margin-right: 4px; } .amb-knob { margin-left: 5px; }');
};
