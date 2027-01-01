// Phone mode's mockups (run in the page)
const css = (t) => document.head.append(Object.assign(document.createElement('style'), { textContent: t }));
window.patterns = (k) => {
	const row = document.querySelector('.pl-p-sound'), die = [...row.children].find((e) => !e.classList.contains('pl-stepper')), st = row.querySelector('.pl-stepper');
	const name = st.querySelector('.pl-val').lastChild.textContent.trim();
	if (k === 'A') {
		row.style.cssText += ';display:grid;grid-template-columns:1fr 1fr;gap:6px';
		const half = (cap, n) => { const d = document.createElement('div'); d.style.cssText = 'display:flex;align-items:stretch;border:1px solid #7a4a1c;border-radius:8px;background:#141310;overflow:hidden;min-width:0'; d.innerHTML = `<div style="flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding-left:10px;font:700 13px/1.2 var(--pt-font);color:#f3ead6"><small style="font:500 10px var(--pt-font);letter-spacing:.06em;color:#b3a78f">${cap} ▾</small>${n}</div>`; const dd = die.cloneNode(true); dd.style.cssText += ';align-self:center;margin:0 5px 0 0;transform:scale(.9);flex:none'; d.append(dd); return d; };
		row.replaceChildren(half('SOUND', name), half('PATTERN', name));
	} else {
		const two = row.cloneNode(true); two.querySelector('.pl-cap').textContent = 'Pattern'; row.after(two);
		const side = row.parentElement, cs = [...side.children]; const box = side.getBoundingClientRect(), gap = 5, last = cs.length - 1, lh = Math.min(44, (box.height - gap * last - 62) / last);
		side.style.cssText += `;display:flex;flex-direction:column;gap:${gap}px;height:${box.height}px`; cs.forEach((c, i) => { c.style.cssText += i < last ? `;flex:0 0 ${lh}px;height:${lh}px;min-height:0` : ';flex:1;min-height:0;overflow:hidden;padding:2px 4px'; [...c.children].forEach((e) => (e.style.maxHeight = lh + 'px')); if (i === last) [...c.children].forEach((e) => (e.style.maxHeight = 'none')); });
		const m = cs[last]; [...m.children].forEach((e) => (e.style.transform = 'scale(.78)'));
	}
};
window.mod = (k) => {
	css(`.pl-mod{align-items:stretch!important;align-content:stretch!important;gap:8px!important}.pl-mod>*,.pl-mod .module{height:100%!important;min-height:0}.noise-tv-bg .knob-small,.lfo-knobs .knob-small{transform:scale(1.28)}
	.noise-tv-bg .controls-row{gap:22px!important;margin:6px 10px 16px!important}.noise-tv-bg .hw-cap,.noise-tv-bg .pt-btn{min-height:38px!important;height:38px!important;font-size:13px!important}.lfo-knobs{gap:26px!important;margin:10px 0 14px!important}`);
	if (k === 'A') css(`.pl-mod{grid-template-columns:1.2fr 1fr!important;grid-template-rows:1fr!important}.lv-controls{display:flex!important;flex-direction:column;justify-content:center;gap:10px}`);
	else css(`.pl-mod{grid-template-columns:1fr!important;grid-template-rows:1.5fr 1fr!important}`);
	return '';
};
window.songSheet = () => {
	const C = { A: '#ff6f61', B: '#c8952f', C: '#7fae45', D: '#2f8f93', E: '#5566b8', F: '#8a4f9e' }, chain = [['A', 8], ['B', 4], ['C', 8], ['D', 4], ['D', 2], ['E', 1], ['F', 1], ['A', 4], ['C', 8], ['B', 4]];
	const d = document.createElement('div'); d.innerHTML = `<div style="position:fixed;inset:0;background:rgb(8 5 3/.6);z-index:900"></div><div class="ss"><header><b>Song</b><span>44 bars · 1:27</span><i>✕</i></header><div class="g">${Array.from({ length: 16 }, (_, i) => { const c = chain[i]; return c ? `<div style="background:${C[c[0]]}"><b>${c[0]}</b><small>×${c[1]}</small></div>` : `<div class="e">${i === chain.length ? '+' : ''}</div>`; }).join('')}</div><footer><span>Copy <b style="color:${C.A}">A</b> to</span>${'BCDEF'.split('').map((x) => `<u style="background:${C[x]}">${x}</u>`).join('')}<em></em><span>Weather in <b style="color:${C.A}">A</b></span>${['☂', '≈', '✦', '〜', 'ϟ'].map((x) => `<u class="w">${x}</u>`).join('')}</footer></div>`;
	document.body.append(d);
	css(`.ss{position:fixed;z-index:901;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,96vw);background:linear-gradient(#332f29,#272420);border:1px solid #b5762f;border-radius:14px;padding:12px;font:600 14px var(--pt-font);color:#f3ead6;box-shadow:0 20px 60px #000}.ss header{display:flex;align-items:center;gap:14px;margin-bottom:10px}.ss header b{font-size:17px}.ss header span{color:#b3a78f}.ss header i{margin-left:auto;font-style:normal;border:1px solid #7a6a50;border-radius:8px;width:38px;height:34px;display:grid;place-items:center}
	.ss .g{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}.ss .g>div{height:78px;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#120d08}.ss .g b{font-size:21px}.ss .g small{font:700 13px var(--pt-font)}.ss .g .e{background:#1b1915;border:1px dashed #5b5344;color:#9be3b4;font-size:26px}
	.ss footer{display:flex;align-items:center;gap:6px;margin-top:12px}.ss footer em{flex:1}.ss footer span{margin-right:4px;color:#d9ceb6}.ss u{text-decoration:none;width:42px;height:40px;border-radius:8px;display:grid;place-items:center;color:#120d08;font-weight:800}.ss u.w{background:#3c372f;color:#f3ead6;font-size:18px}`);
};
window.labels = () => {
	const rows = [...document.querySelectorAll('.rs-row')].filter((e) => e.getClientRects().length), caps = rows.map((r) => r.querySelector('.rs-cap')).filter(Boolean);
	const bare = rows.filter((r) => !r.querySelector('.rs-cap')); bare.forEach((r, i) => caps[i % caps.length] && r.prepend(caps[i % caps.length].cloneNode(true)));
	// The marks over their pads: the rows keep 12 px on the right that the phone's pads don't have
	rows.forEach((e) => (e.style.paddingRight = '0'));
	return rows.length + ' rows, ' + bare.length + ' bare';
};
