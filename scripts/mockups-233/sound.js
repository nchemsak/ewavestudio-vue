// The Synth's Sound part, drawn again (note 9a), from the page's own cards: sound('A' | 'B' | 'C1' | 'C2')
window.sound = (k) => {
	const S = document.querySelector('.ds-sound'), $ = (q, r = S) => r.querySelector(q), box = document.createElement('div'); box.className = 'mk ' + k;
	const css = document.createElement('style'); document.head.append(css);
	const mod = { wave: $('.module.generators'), fm: $('.module.fm'), uni: $('.module.unison'), env: $('.module.envelope'), pitch: $('.module.pitch-env'), filter: $('.module.filter'), noise: $('.module.noise'), lfo: $('.module.mod.lfo-card') };
	S.querySelectorAll('.sound-row').forEach((r) => (r.style.display = 'none')); S.append(box); box.style.gridArea = '2 / 1 / 5 / 4';
	// Where each goes: x, y, width, height
	const AT = {
		A: { wave: [0, 0, 420, 314], env: [434, 0, 232, 150], pitch: [680, 0, 122, 150], filter: [816, 0, 272, 150], noise: [1102, 0, 166, 150], fm: [434, 164, 192, 150], uni: [640, 164, 192, 150], lfo: [846, 164, 422, 150] },
		B: { wave: [0, 0, 1268, 98], env: [0, 110, 192, 204], pitch: [204, 110, 100, 204], filter: [316, 110, 226, 204], fm: [554, 110, 132, 204], uni: [698, 110, 132, 204], noise: [842, 110, 108, 204], lfo: [962, 110, 306, 204] },
		C1: { wave: [0, 0, 560, 314], env: [574, 0, 222, 314], pitch: [810, 0, 222, 314], filter: [1046, 0, 222, 314] },
		C2: { fm: [0, 0, 290, 314], uni: [304, 0, 290, 314], noise: [608, 0, 210, 314], lfo: [832, 0, 436, 314] },
	}[k];
	for (const [n, [x, y, w, h]] of Object.entries(AT)) { const m = mod[n]; box.append(m); Object.assign(m.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', margin: 0, maxWidth: 'none', minWidth: 0 }); m.classList.add('mk-' + n); }
	// The third row of the waves: Sing, Sample and Random, keys like the others
	const row = $('.wave-row', box);
	if (row) {
		const big = (name, pic, cls = '') => `<div class="wave-cell ${cls}"><button class="wave-btn hw-cap">${pic}<span class="wave-label">${name}</span></button></div>`;
		const gtr = '<svg class="mk-i" viewBox="0 0 24 24"><path d="M20.500 2.500l1 1-7.300 7.300c1 1.600.700 3-.400 3.700-.800.500-1 1-1.100 2-.200 2.700-2.300 4.500-4.700 4.500-2.900 0-5-2.100-5-5 0-2.400 1.800-4.500 4.500-4.700 1-.100 1.500-.300 2-1.100.700-1.100 2.100-1.400 3.700-.400z" fill="url(#mkg)"/><circle cx="9" cy="15" r="1.900" fill="#171512"/><defs><linearGradient id="mkg" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#ffb35c"/><stop offset="1" stop-color="#ff7ac3"/></linearGradient></defs></svg>';
		const mic = '<span class="mk-rec"></span><svg class="mk-i mk-mic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/></svg>';
		const die = $('.rw-dice', box).cloneNode(true).outerHTML; $('.rw-cell', box).remove(); $('.gs-strip', box).remove(); $('.st-strip', box).remove();
		row.insertAdjacentHTML('beforeend', big('Sing', gtr) + big('Sample', mic, 'mk-sample') + big('Random', `<span class="mk-die">${die}</span>`, 'mk-random'));
		const like = $('.wave-btn', row); for (const e of row.querySelectorAll('.wave-cell:nth-last-child(-n+3), .wave-cell:nth-last-child(-n+3) *')) for (const a of like.attributes) if (a.name.startsWith('data-v')) e.setAttribute(a.name, '');
		box.querySelectorAll('.mix-tick, .pulse-width-knob').forEach((e) => (e.style.display = 'none'));
	}
	const cap = (n, t) => { const c = $(`.mk-${n} .pt-card`, box); if (c) c.insertAdjacentHTML('afterbegin', `<b class="mk-cap">${t}</b>`); };
	if (k === 'A' || k === 'B') { cap('pitch', 'Pitch'); }
	if (k === 'A' || k === 'B') { const keys = [...box.querySelectorAll('.mk-uni .sp-key')]; if (k === 'A') keys.forEach((b) => { b.innerHTML = b.textContent.trim()[0]; }); if (k === 'A') $('.mk-uni .sp-keys', box).insertAdjacentHTML('beforebegin', '<span class="mk-voices">Voices</span>'); }
	if (k === 'B') for (const [n, t] of [['fm', 'FM'], ['uni', 'Unison'], ['noise', 'Noise']]) cap(n, t);
	const A = `
	.mk { position: relative; height: 314px; width: 1268px; }
	.mk .module > *, .mk .module > * > .pt-card, .mk .pt-card { height: 100% !important; width: 100%; margin: 0 !important; box-sizing: border-box; }
	.mk-wave .pt-subheader { display: none !important; } .mk-wave .pt-card { padding: 10px !important; display: block !important; }
	.mk-wave .pt-collapse-body, .mk-wave .osc-panel { height: 100% !important; display: block !important; padding: 0 !important; margin: 0 !important; }
	.mk-wave .wave-row { height: 100%; display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)) !important; grid-template-rows: repeat(3, minmax(0, 1fr)) !important; gap: 8px !important; }
	.mk-wave .wave-cell { height: auto !important; grid-row: auto !important; grid-column: auto !important; min-width: 0; width: 100% !important; max-width: none !important; } .mk-wave .mk-sample { grid-column: span 2 !important; } .mk-wave .mk-sample .wave-btn { flex-direction: row !important; gap: 12px !important; }
	.mk-wave .wave-btn { width: 100% !important; max-width: none !important; text-transform: uppercase; height: 100% !important; transform: none; position: relative; display: flex !important; flex-direction: column; align-items: center; justify-content: center; gap: 6px; aspect-ratio: auto !important; }
	.mk-wave .wave-btn svg:not(.dice svg) { width: 44px !important; height: 44px !important; } .mk-wave .wave-label { font-size: 12px !important; position: static !important; }
	.mk-wave .mk-i { overflow: visible; } .mk-mic { fill: none; stroke: #ffd9a8; stroke-width: 1.7; stroke-linecap: round; } .mk-rec { position: absolute; right: 10px; top: 10px; width: 11px; height: 11px; border-radius: 50%; background: #ff4d5e; box-shadow: 0 0 7px #ff4d5e; } .mk-die { display: grid; place-items: center; height: 44px; } .mk-die .dice { transform: scale(1.35); }
	.mk-random .wave-btn { box-shadow: inset 0 0 0 1.5px hsl(var(--pt-accent, 32) 85% 62% / .75), 0 2px 0 var(--cap-edge) !important; }
	.mk-cap { display: block; font: 700 11px/12px var(--pt-font); letter-spacing: .1em; text-transform: uppercase; text-align: center; height: auto !important; }
	.mk .sp-pad { min-height: 0; } .mk-voices { display: block; text-align: center; font: 400 11px/14px var(--pt-font); margin-bottom: 3px; }
	.mk .sp-mini span { font-size: 11px; }`;
	const L = { // the LFO: its picture and its targets, its knobs beside them
		A: `.mk-lfo .lv-main { display: grid !important; grid-template: "s c" 62px "b c" 1fr / 1fr 128px; gap: 8px 12px; padding: 10px !important; } .mk-lfo .lv-screen { grid-area: s; height: 100% !important; width: 100% !important; } .mk-lfo .lv-bay { grid-area: b; align-self: stretch; } .mk-lfo .lv-controls { grid-area: c; height: 100%; } .mk-lfo .lfo-row { flex-wrap: wrap !important; justify-content: center; align-content: space-between; height: 100%; gap: 4px 8px !important; width: 128px !important; } .mk-lfo .lv-controls { width: 128px; min-width: 0; } .mk-lfo .lv-side { flex-wrap: wrap; justify-content: center; gap: 6px !important; width: 128px; }`,
		B: '.mk-lfo .lv { flex-direction: column; } .mk-lfo .lv-ribbon > :not(.lv-ribbon-label) { position: static !important; margin: 0 !important; transform: none !important; } .mk-lfo .lv-ribbon { width: 100% !important; height: 22px !important; flex: none; flex-direction: row !important; justify-content: center; gap: 8px; } .mk-lfo .lv-ribbon-label { writing-mode: horizontal-tb !important; transform: none !important; } .mk-lfo .lv-main { padding: 8px !important; gap: 6px; justify-content: space-between; flex: 1; } .mk-lfo .lv-screen { width: 100% !important; } .mk-lfo .lfo-row { gap: 4px !important; } .mk-lfo .lv-jack { min-width: 0; }',
		C2: '.mk-lfo .lv-main { padding: 14px !important; justify-content: space-between; } .mk-lfo .lv-screen { width: 100% !important; height: 104px !important; } .mk-lfo .lv-controls { zoom: 1.3; } .mk-lfo .lv-bay { zoom: 1.15; }',
	}[k] ?? '';
	const NOISE = '.mk-noise .mask-col { display: none !important; } .mk-noise .pt-collapse-body, .mk-noise .noise-panel, .mk-noise .noise-inline, .mk-noise .noise-group, .mk-noise .knob-stack, .mk-noise .noise-main { height: 100% !important; margin: 0 !important; padding: 0 !important; } .mk-noise .noise-overlay { width: 100% !important; height: 100% !important; } .mk-noise .noise-tv-bg { width: 100%; height: 100%; }';
	const SPEC = {
		A: NOISE + `.mk-fm .sp-pad, .mk-uni .sp-pad, .mk-pitch .sp-pad { display: none !important; }
		.mk-fm .sp-face, .mk-uni .sp-face { display: flex !important; flex-direction: column-reverse; justify-content: space-evenly; padding: 10px !important; gap: 8px; width: auto !important; flex: 1; }
		.mk-fm .sp-screencol, .mk-uni .sp-screencol { flex: none !important; width: 100% !important; height: auto !important; } .mk-fm .sp-keys { display: grid !important; grid-template-columns: 1fr 1fr; gap: 5px !important; } .mk-uni .sp-keys { display: grid !important; grid-template-columns: 1fr 1fr 1fr; gap: 5px !important; } .mk-fm .sp-key, .mk-uni .sp-key { width: auto !important; height: 21px !important; white-space: nowrap; overflow: hidden; }
		.mk-fm .sp-minis, .mk-uni .sp-minis { display: flex !important; flex-direction: row; justify-content: space-evenly; width: 100% !important; height: auto !important; zoom: 1.25; }
		.mk-pitch .pt-card { display: flex !important; flex-direction: column; padding: 10px !important; } .mk-pitch .sp-body { flex: 1; display: block !important; } .mk-pitch .sp-minis { height: 100% !important; width: 100% !important; display: grid !important; grid-template: "a d" 1fr "s s" auto / 1fr 1fr; align-items: center; justify-items: center; gap: 6px; } .mk-pitch .sp-pill { grid-area: s; }
		.mk-env .sp-minis, .mk-filter .sp-minis { zoom: 1.18; }
		.mk-noise .noise-tv-bg { display: flex; } .mk-noise .controls-row { display: flex !important; flex-wrap: wrap; justify-content: space-evenly; gap: 10px 4px !important; height: 100%; align-content: center; padding: 0 2px 0 42px !important; width: 100% !important; } .mk-noise .controls-row > :nth-child(2) { order: -1; } .mk-noise .pt-card { padding: 0 !important; } .mk-noise .noise-main { display: block !important; width: 100% !important; } ` + L,
		B: NOISE + `.mk-wave .pt-card { padding: 8px !important; } .mk-wave .mk-sample { grid-column: auto !important; } .mk-wave .mk-sample .wave-btn { flex-direction: column !important; gap: 6px !important; } .mk-noise .pt-card { z-index: 1; } .mk-noise .controls-row { zoom: .88; padding-top: 12px !important; } .mk-wave .wave-row { grid-template-columns: repeat(11, minmax(0, 1fr)) !important; grid-template-rows: 1fr !important; } .mk-wave .wave-btn svg:not(.dice svg) { width: 36px !important; height: 36px !important; } .mk-die { height: 36px; }
		.mk-fm .sp-pad, .mk-uni .sp-pad, .mk-pitch .sp-pad { display: none !important; } .mk-fm .sp-ribbon, .mk-uni .sp-ribbon, .mk-noise .noise-ribbon { display: none !important; }
		.mk-fm .pt-card, .mk-uni .pt-card, .mk-noise .pt-card, .mk-pitch .pt-card { display: flex !important; flex-direction: column; padding: 10px 8px !important; } .mk-fm .sp-body, .mk-uni .sp-body { flex: 1; }
		.mk-fm .sp-face, .mk-uni .sp-face { display: flex !important; flex-direction: column-reverse; justify-content: space-evenly; padding: 0 !important; width: 100% !important; gap: 8px; }
		.mk-fm .sp-screencol, .mk-uni .sp-screencol { flex: none !important; width: 100% !important; height: auto !important; } .mk-fm .sp-keys { display: grid !important; grid-template-columns: 1fr 1fr; gap: 6px !important; } .mk-uni .sp-keys { display: grid !important; grid-template-columns: 1fr; gap: 5px !important; } .mk-fm .sp-key, .mk-uni .sp-key { width: auto !important; height: 21px !important; }
		.mk-fm .sp-minis, .mk-uni .sp-minis { display: flex !important; flex-direction: row; justify-content: space-evenly; width: 100% !important; height: auto !important; zoom: 1.2; }
		.mk-pitch .sp-body { flex: 1; display: block !important; } .mk-pitch .sp-minis { height: 100% !important; width: 100% !important; display: flex !important; flex-direction: column; justify-content: space-evenly; align-items: center; zoom: 1.15; }
		.mk-env .sp-body, .mk-filter .sp-body { flex-direction: column; gap: 8px; } .mk-env .sp-pad, .mk-filter .sp-pad { width: 100% !important; flex: 1 !important; } .mk-env .sp-minis, .mk-filter .sp-minis { display: flex !important; flex-direction: row; justify-content: space-evenly; width: 100% !important; height: auto !important; flex: none; }
		.mk-noise .controls-row { display: flex !important; flex-direction: column; justify-content: space-evenly; align-items: center; height: 100%; padding: 0 !important; width: 100% !important; } .mk-noise .noise-main { display: block !important; width: 100% !important; } .mk-noise .noise-tv-bg { border-radius: 12px; }` + L,
		C1: `.mk-wave .wave-btn svg:not(.dice svg) { width: 52px !important; height: 52px !important; } .mk-wave .wave-label { font-size: 13px !important; } .mk-die { height: 52px; } .mk-die .dice { transform: scale(1.6); }
		.mk-env .sp-body, .mk-filter .sp-body, .mk-pitch .sp-body { flex-direction: column; gap: 12px; height: 100%; } .mk .sp-pad { width: 100% !important; flex: 1 !important; } .mk .sp-minis { display: flex !important; flex-direction: row; flex-wrap: wrap; justify-content: space-evenly; width: 100% !important; height: auto !important; flex: none; zoom: 1.25; gap: 4px; align-items: center; } .mk .sp-pill { height: 20px !important; flex: none !important; width: auto !important; align-self: center; } .mk-filter .sp-minis { flex-wrap: nowrap !important; zoom: 1 !important; } .mk-filter .sp-pill { padding-inline: 6px !important; }`,
		C2: NOISE + `.mk-fm .sp-pad, .mk-uni .sp-pad { width: 100% !important; flex: 1 !important; } .mk-fm .sp-face, .mk-uni .sp-face { display: flex !important; flex-direction: column; padding: 12px !important; gap: 10px; width: auto !important; flex: 1; height: 100%; } .mk-fm .sp-screencol, .mk-uni .sp-screencol { flex: 1 !important; width: 100% !important; display: flex; flex-direction: column; } .mk .sp-key { flex: 1; width: auto !important; height: 24px !important; }
		.mk-fm .sp-minis, .mk-uni .sp-minis { display: flex !important; flex-direction: row; justify-content: space-evenly; width: 100% !important; height: auto !important; flex: none; zoom: 1.35; }
		.mk-noise .controls-row { display: flex !important; flex-direction: column; justify-content: space-evenly; align-items: center; height: 100%; padding: 0 0 0 40px !important; width: 100% !important; } .mk-noise .noise-main { display: block !important; width: 100% !important; } .mk-noise .pt-card { padding: 0 !important; } .mk-noise .noise-tv-bg { display: flex; } .mk-noise .controls-row { zoom: 1.2; }` + L,
	}[k];
	css.textContent = A + SPEC;
	if (k[0] === 'C') { // the two pages' keys, in the part's top line
		const head = $('.ds-sound-head'), on = k === 'C1'; $('.keep-drum', head).style.marginLeft = '0';
		$('.head-presets', head).insertAdjacentHTML('afterend', `<div class="mk-tabs"><button class="hw-cap ${on ? 'hw-down' : ''}"><i class="hw-led"></i>Wave and shape</button><button class="hw-cap ${on ? '' : 'hw-down'}"><i class="hw-led"></i>FM, Unison, Noise, LFO</button></div>`);
		css.textContent += '.mk-tabs { display: flex; gap: 6px; margin: 0 auto 0 28px; } .mk-tabs button { display: flex; align-items: center; gap: 7px; padding: 5px 14px; border-radius: 7px; font: 700 12px/14px var(--pt-font); color: var(--cap-ink); } .mk-tabs .hw-down { color: var(--hw-led); } .mk-tabs .hw-led { width: 6px; height: 6px; border-radius: 50%; background: var(--hw-led-off, #2a3b33); } .mk-tabs .hw-down .hw-led { background: var(--hw-led); box-shadow: 0 0 6px var(--hw-led); }';
	}
};
