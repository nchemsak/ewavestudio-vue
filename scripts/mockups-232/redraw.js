// The mockups for the notes after PR 232, each redrawing a part of the built app (run in the page)
const sheet = (id, css) => { const s = document.getElementById(id) ?? document.head.appendChild(Object.assign(document.createElement('style'), { id })); s.textContent = css; };
const GREEN = '#3fbf7f', YELLOW = '#f3c64b';

// Note 3: the dot in one place, the name in plain words
window.bar = (k, name, saved) => {
	document.querySelectorAll('.mk-bar').forEach((e) => e.remove());
	const c = document.querySelector('.pc-center'); c.querySelectorAll('.pc-song-line').forEach((e) => (e.style.display = 'none'));
	const dot = `<i class="mk-dot" style="background:${saved ? GREEN : YELLOW}"></i>`, words = `<span class="mk-name ${name ? '' : 'none'}">${name || 'Unnamed song'}</span>`;
	const put = (at, html, where) => at.insertAdjacentHTML(where, html);
	if (k === 'A') put(c, `<div class="mk-bar mk-a">${dot}${words}</div>`, 'beforeend');
	if (k === 'B') put(c, `<div class="mk-bar mk-b">${dot}${words}</div>`, 'beforeend');
	if (k === 'C') { put(c, `<div class="mk-bar mk-c">${words}</div>`, 'beforeend'); put(document.querySelector('.pc-left'), `<span class="mk-bar mk-cdot">${dot}</span>`, 'beforeend'); }
	sheet('mk-bar', `.mk-bar{display:flex;align-items:center;gap:12px;min-width:0}.mk-dot{flex:none;width:11px;height:11px;border-radius:50%}
	.mk-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:650 17px var(--pt-font);color:var(--pc-text)}.mk-name.none{font-style:italic;font-weight:500;opacity:.75;font-variation-settings:"slnt" -15,"CRSV" 1}
	.pc-center{display:flex!important;justify-content:center;flex:1}.mk-a{width:100%;padding-left:18px}
	.mk-b{width:min(600px,100%);height:38px;padding:0 16px;border-radius:8px;background:#150e04;box-shadow:inset 0 1px 4px rgb(0 0 0/.7)}.mk-b .mk-name{flex:1;text-align:center;padding-right:23px;color:#ffcf8a;font-size:16px}
	.mk-cdot{margin-left:12px}`);
};

// Notes 4 and 6: the head over All, as an album's; a full album
window.allHead = () => {
	if (document.querySelector('.al-head')) return;
	const covers = [...document.querySelectorAll('.al-key .al-cover')].map((e) => e.outerHTML), n = document.querySelector('.al-all small').textContent;
	document.querySelector('.al-bar').insertAdjacentHTML('beforeend', `<div class="al-head mk-all" ><span class="mk-stack">${covers.map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</span><b>All songs</b><small>${n} songs</small></div>`);
	const from = document.querySelector('.al-bar').getAttributeNames().find((a) => a.startsWith('data-v'));
	document.querySelectorAll('.mk-all').forEach((e) => from && e.setAttribute(from, ''));
	sheet('mk-all', `.mk-all{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;align-items:center;padding:8px 2px 4px}.mk-stack{grid-row:span 2;position:relative;width:62px;height:44px}
	.mk-stack>span{position:absolute;left:calc(var(--i)*13px);top:calc(4px*var(--i)*0);z-index:calc(3 - var(--i));--al-cover:36px;transform-origin:50% 90%;transform:translateY(4px) rotate(calc((var(--i) - 1)*8deg))}.mk-stack .al-cover{border-width:2px;border-radius:5px;box-shadow:0 2px 6px rgb(0 0 0/.5)}
	.mk-all b{align-self:end;font-size:17px;line-height:1.3;padding:1px 0}.mk-all small{align-self:start;font-size:12px;opacity:.75}`);
};
window.fullAlbum = () => {
	const keys = [...document.querySelectorAll('.al-key:not(.al-all)')]; keys[0].querySelector('small').textContent = '10';
	const count = document.querySelector('.al-count'); if (count) count.textContent = '10 of 10 songs: full';
	const pick = document.querySelector('.al-choice:nth-child(2)'); if (pick) { pick.style.opacity = '.45'; pick.style.cursor = 'not-allowed'; pick.querySelector('.al-name').textContent = 'Night drive: full'; }
};

// Notes 7 and 8: the four drums alone, no small print
window.drums = (k) => {
	document.querySelectorAll('.dsl-read').forEach((e) => (e.style.display = 'none'));
	if (k === 'words') return;
	sheet('mk-drums', `.ds-shelf{display:none!important}.ds-slots{height:314px}.dsl{gap:10px!important;padding:12px 14px 14px!important}.dsl-head{zoom:1.12}.dsl-scr{flex:1;display:grid}.dsl-screen,.dsl-screen svg{height:100%!important}.dsl-knobs{zoom:1.42}`);
};
window.keptList = () => {
	const l = document.querySelector('.dsl-list'); if (!l) return;
	const one = l.querySelector('.dsl-opt'), cap = l.querySelector('.dsl-kind');
	const c = cap.cloneNode(true); c.textContent = 'Kept from Synth'; l.append(c);
	for (const [n, h] of [['Glass hit', 190], ['Low zap', 280]]) { const r = one.cloneNode(true); r.className = one.className.replace(/\bon\b/, ''); r.style.cssText = `--h:${h};display:flex;justify-content:space-between;grid-column:1/-1`; r.innerHTML = `<span>${n}</span><span style="opacity:.7">✕</span>`; l.append(r); }
	l.scrollTop = l.scrollHeight;
};

// Note 2: Sub in a moving bass's picture. A: in the wave, as Saw and Square have it. B: a line of its own
window.bassSub = (k, sub) => {
	const svg = document.querySelector('.bs-screen svg'), W = 400, H = 150, N = 1600, pts = [], low = [];
	for (let i = 0; i < N; i++) {
		const x = i / (N - 1), o = (1 - Math.cos(8 * Math.PI * x)) / 2, turn = 2 * Math.PI * 17 * x; let y = 0;
		for (let h = 1; h <= 14; h++) y += Math.sin(h * turn) / h / (1 + (h / (1 + 9 * o)) ** 4);
		const s = Math.sin(turn) * sub, in_ = Math.min(1, x * 60);
		const v = k === 'A' ? Math.tanh(1.5 * (y * (0.35 + 0.65 * (1 - sub)) * (0.25 + 0.75 * o) + 0.9 * s)) : Math.tanh(1.5 * y);
		pts.push(`${i ? 'L' : 'M'}${(x * W).toFixed(1)} ${(H / 2 - v * in_ * H * 0.36).toFixed(1)}`); low.push(`${i ? 'L' : 'M'}${(x * W).toFixed(1)} ${(H / 2 - s * in_ * H * 0.4).toFixed(1)}`);
	}
	svg.querySelector('.bs-wave').setAttribute('d', pts.join(' '));
	svg.querySelector('.mk-sub')?.remove();
	if (k === 'B' && sub) svg.insertAdjacentHTML('afterbegin', `<path class="mk-sub" d="${low.join(' ')} L400 75 L0 75Z" style="fill:#5ec9ff38;stroke:#5ec9ff;stroke-width:1.6;vector-effect:non-scaling-stroke"/>`);
	document.querySelector('.bs-read').innerHTML = `WOBBLE${sub ? k === 'B' ? ` <b style="color:#5ec9ff">+ SUB ${Math.round(sub * 100)}%</b>` : ' + SUB' : ''} · A1`;
};

// Note 1: Cut's list with the three back, the two plain gates out (or in)
window.chopList = (gates) => {
	const l = document.querySelector('.cr-list'), items = [...l.querySelectorAll('.cr-item')], of = (w, t) => { const r = items[1].cloneNode(true); r.classList.remove('on'); r.querySelector('b').textContent = w; r.querySelector('small').textContent = t; return r; };
	const back = [of('Skip', 'Now and then a 16th plays twice, a record catching'), of('Spread', 'Now and then a beat plays its first 16th or 8th twice'), of('Scatter', 'Now and then a beat repeats its first slice')];
	const keep = [[items[3]], items.slice(1), []][gates]; // (Trance alone, all three, none)
	items.slice(1).forEach((e) => e.remove()); l.append(...back, ...keep);
};
