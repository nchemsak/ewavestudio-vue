// The Melody Maker, three ways (injected into the built app)
window.MM = (k, simple) => {
	document.querySelectorAll('.mmx').forEach((e) => e.remove());
	const root = [...document.querySelectorAll('.melody-maker')].find((e) => e.offsetParent), card = root.querySelector('.mm-card'), kb = root.querySelector('.mm-kb'), scr = root.querySelector('.mm-screen');
	root.classList.remove('mA', 'mB', 'mC'); if (scr._svg) scr._svg.style.display = ''; if (!k) return;
	root.classList.add('m' + k);
	const two = k !== 'A';
	if (two) { const cells = [...kb.querySelectorAll('.kb-cell')]; for (const c of cells) { const d = c.cloneNode(true); d.classList.add('mmx'); d.querySelectorAll('.is-active').forEach((b) => { b.classList.remove('is-active'); b.classList.add('also'); }); kb.append(d); }
		const whites = [...kb.querySelectorAll('.kb-white')]; whites.forEach((w, i) => { const l = w.querySelector('.wlabel'); if (!l._t) l._t = l.textContent; });
		// the note that's playing, lit on the piano (E4 here)
		const p = whites[9]; p.classList.add('playing'); const cl = () => p.classList.remove('playing'); window._clr = cl; }
	if (k === 'C') {
		const svg = scr.querySelector('svg'); scr._svg = svg; svg.style.display = 'none';
		const W = 1400, H = 400, w = W / 14; const nat = [0, 2, 4, 5, 7, 9, 11]; const x = (s) => { const o = Math.floor(s / 12), r = s % 12, i = nat.indexOf(r); return i >= 0 ? (o * 7 + i) * w + 14 : (o * 7 + nat.indexOf(r - 1) + 1) * w - w * .28; };
		const notes = window.MMNOTES; const col = window.MMCOL; let g = '';
		for (let i = 0; i < 14; i++) g += `<rect x="${i * w}" y="0" width="${w}" height="${H}" fill="currentColor" opacity="${[1, 3, 5].includes(i % 7) ? .05 : .015}"/>`;
		for (let b = 1; b < 4; b++) g += `<line x1="0" x2="${W}" y1="${H * b / 4}" y2="${H * b / 4}" stroke="currentColor" opacity=".22"/>`;
		notes.forEach(([st, s, len], n) => { const black = !nat.includes(s % 12), nw = black ? w * .56 : w - 28, h = H / 16 * len - 5; const y = H - st * H / 16 - h; g += `<rect x="${x(s)}" y="${y}" width="${nw}" height="${h}" rx="8" fill="${'hsl(' + (212 - (s - 4) * 4.6) + ' 78% 58%)'}" opacity="${st === 0 ? 1 : .86}"/>`; });
		scr.insertAdjacentHTML('beforeend', `<svg class="mmx" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">${g}</svg>`); }
};
const st = document.createElement('style'); st.textContent = `
.melody-maker.mB .mm-screen svg.mm-roll, .melody-maker.mA .mm-screen svg.mm-roll { }
.melody-maker:is(.mA,.mB,.mC) .mm-hint-lcd { display: none !important; }
.melody-maker:is(.mB,.mC) .also { box-shadow: inset 0 0 0 2px color-mix(in oklab, var(--hw-led), transparent 55%); }
.melody-maker:is(.mB,.mC) .kb-white.playing { background: linear-gradient(#a5e6f5, #3fbfe0) !important; color: #06222b !important; box-shadow: 0 0 18px #3fbfe0 !important; }
/* Full view */
.melody-maker.mA:not(.is-compact) .mm-card { grid-template-rows: minmax(0,1fr) auto auto !important; }
.melody-maker.mA:not(.is-compact) .mm-kb-wrap, .melody-maker.mA:not(.is-compact) .mm-field { height: 100%; display: flex; flex-direction: column; }
.melody-maker.mA:not(.is-compact) .mm-kb { flex: 1; --whiteH: 100% !important; --blackH: 60% !important; height: auto !important; grid-template-rows: minmax(0,1fr); }
.melody-maker.mA:not(.is-compact) .mm-mode-body, .melody-maker:is(.mB,.mC):not(.is-compact) .mm-mode-body { display: none; }
.melody-maker.mA:not(.is-compact) .mm-group { padding-top: 8px; }
.melody-maker:is(.mB,.mC):not(.is-compact) .mm-card { grid-template-columns: minmax(0, 400px) minmax(0,1fr) !important; grid-template-rows: minmax(0,1fr) auto auto !important; grid-template-areas: "screen screen" "kb kb" "scale group" !important; row-gap: 8px !important; }
.melody-maker:is(.mB,.mC):not(.is-compact) .mm-kb-wrap { max-width: none !important; width: 100% !important; }
.melody-maker:is(.mB,.mC) .mm-label { display: none; }
.melody-maker:is(.mB,.mC) .mm-kb { grid-template-columns: repeat(14, minmax(0,1fr)) !important; max-width: none !important; width: 100% !important; }
.melody-maker.mB:not(.is-compact) .mm-kb { --whiteH: 104px !important; --blackH: 64px !important; }
.melody-maker.mC:not(.is-compact) .mm-kb { --whiteH: 82px !important; --blackH: 50px !important; }
.melody-maker:is(.mB,.mC):not(.is-compact) .mm-screen { height: auto !important; min-height: 0 !important; }
.melody-maker:is(.mB,.mC):not(.is-compact) .mm-group { margin: 0 !important; padding: 0 !important; border: 0 !important; align-self: center; }
.melody-maker:is(.mB,.mC):not(.is-compact) .mm-scale-row { margin: 0 !important; border: 0 !important; padding: 0 !important; }
/* Simple view */
.pv-page.pv-key:has(:is(.mA,.mB,.mC)) { align-content: stretch !important; grid-template-rows: minmax(0,1fr) !important; }
.pv-page.pv-key :is(.mA,.mB,.mC).is-compact .mm-kb-wrap .mm-field { height: auto !important; max-height: none !important; }
.pv-page.pv-key :is(.mA,.mB,.mC).is-compact .mm-kb { height: 100% !important; max-height: none !important; aspect-ratio: auto !important; flex: 1 1 0 !important; min-height: 0 !important; }
.pv-page.pv-key :is(.mA,.mB,.mC).is-compact .mm-kb-wrap { min-height: 0; } .pv-page.pv-key :is(.mA,.mB,.mC).is-compact .mm-kb-wrap .mm-field { flex: 1 1 0 !important; min-height: 0 !important; }
.pv-page.pv-key :is(.mA).is-compact > .mm-card { grid-template-rows: minmax(0,1fr) auto auto auto !important; }
.pv .mA.is-compact .mm-card, .pv .mB.is-compact .mm-card, .pv .mC.is-compact .mm-card { height: 100%; }
.melody-maker.mA.is-compact .mm-mode-body { display: none; }
.melody-maker:is(.mB,.mC).is-compact > .mm-card { grid-template-columns: minmax(0,1.1fr) minmax(0,1fr) !important; grid-template-rows: minmax(0,1.1fr) minmax(0,1fr) auto !important; grid-template-areas: "screen screen" "kb kb" "scale gen" !important; row-gap: 12px !important; column-gap: 16px !important; }
.melody-maker.mC.is-compact > .mm-card { grid-template-rows: minmax(0,1.5fr) minmax(0,1fr) auto !important; }
.melody-maker:is(.mB,.mC).is-compact .mm-mode-body { display: none; }
.melody-maker:is(.mB,.mC).is-compact .mm-scale-row { margin: 0 !important; }
.melody-maker:is(.mB,.mC).is-compact .mm-gen-bar { align-self: stretch !important; height: auto !important; min-height: 48px; }
`; document.head.append(st);
