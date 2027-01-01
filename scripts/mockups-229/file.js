// The top bar without Save and its box, and the File menu in three looks (run in the page)
window.topbar = (name, saved) => {
	const c = document.querySelector('.pc-center'), a = document.querySelector('.pc-actions');
	a.style.display = 'none';
	c.style.cssText = 'flex:1;display:flex;justify-content:center;min-width:0';
	c.innerHTML = `<div class="nm"><span class="nm-t ${name ? '' : 'no'}">${name || 'Unnamed song'}</span><span class="nm-s"><i class="${saved ? 'ok' : ''}"></i>${saved ? 'Saved' : 'Not saved'}</span></div>
	<style>.nm{display:flex;align-items:center;gap:14px;max-width:100%;padding:6px 14px;border-radius:9px}.nm-t{font:700 18px var(--pt-font);color:#f3ead6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
	.nm-t.no{font-style:italic;font-weight:500;color:#b3a78f;font-variation-settings:"slnt" -15,"CRSV" 1}.nm-s{display:flex;align-items:center;gap:7px;font:500 13px var(--pt-font);color:#b3a78f;white-space:nowrap}.nm-s i{width:9px;height:9px;border-radius:50%;background:#e8b84a}.nm-s i.ok{background:#3fbf7f}</style>`;
};
const I = {
	new: 'M6 3h8l4 4v14H6zM12 10v7M8.5 13.5h7', open: 'M3 7h6l2 2h10v10H3zM3 11h18', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6', copy: 'M8 7h8l3 3v11H8zM5 17V4h8',
	share: 'M8.2 10.8l6.6-4M8.2 13.2l6.6 4M17 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', audio: 'M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2',
	files: 'M4 5h9M4 10h9M4 15h6M17 9v10M13.5 15.5 17 19l3.5-3.5', down: 'M12 3v11M7.5 9.5 12 14l4.5-4.5M4 16v4h16v-4', up: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M4 16v4h16v-4', all: 'M4 7h16v4H4zM6 11v9h12v-9M10 15h4',
};
const ic = (k) => `<svg viewBox="0 0 24 24"><path d="${I[k]}"/></svg>`;
const MAIN = [['new', 'New song'], ['open', 'Open a song', '▸'], 0, ['save', 'Save', 'Ctrl S'], ['copy', 'Save a copy…'], 0, ['share', 'Share a link'], ['audio', 'Export audio or MIDI…'], 0, ['files', 'Song files', '▸', 1]];
const SUB = [['down', 'Download this song'], ['up', 'Open a song file…'], ['all', 'Back up every song']];
const rows = (l, icons) => l.map((r) => (r ? `<div class="r ${r[3] ? 'on' : ''}">${icons ? ic(r[0]) : ''}<span>${r[1]}</span><small>${r[2] ?? ''}</small></div>` : '<hr>')).join('');
window.fileMenu = (look, songs) => {
	const f = document.querySelector('.pc-file'), k = f.querySelector('button'), r = k.getBoundingClientRect();
	const d = document.createElement('div'); d.className = `fm fm-${look}`;
	d.innerHTML = look === 'C'
		? `<div class="l">${rows(MAIN.filter((x) => !x || x[0] !== 'open').slice(0, -2).concat([0], [[...SUB[0]], [...SUB[1]], [...SUB[2]]]), 1)}</div><div class="s"><b>Your songs</b><div class="al"><i>All</i><i>Night drive</i><i>Beach</i><i>Ideas</i></div>${songs.map((s, i) => `<div class="g ${i ? '' : 'cur'}"><em>${i < 2 ? '★' : '☆'}</em><span>${s[0]}</span><small>${s[1]}</small></div>`).join('')}</div>`
		: `${rows(MAIN, look === 'B')}<div class="sub">${rows(SUB, look === 'B')}</div>`;
	d.style.left = r.left + 'px'; d.style.top = r.bottom + 8 + 'px';
	const v = document.createElement('div'); v.className = 'fm-dim';
	document.body.append(v, d);
	const key = k.cloneNode(true); key.style.cssText = `position:fixed;z-index:999;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; key.className += ' pc-btn'; document.querySelector('.pc-file').append(key);
	const s = document.createElement('style');
	s.textContent = `.fm-dim{position:fixed;inset:0;background:rgb(8 5 3/.62);z-index:990}.fm{position:fixed;z-index:1000;font:600 15px var(--pt-font);color:#f3ead6}
	.fm hr{border:0;border-top:1px solid rgb(255 255 255/.12);margin:6px 0}.fm .r{display:flex;align-items:center;gap:12px;height:40px;padding:0 14px;border-radius:7px;white-space:nowrap}.fm .r small{margin-left:auto;padding-left:26px;font-size:12.5px;font-weight:500;opacity:.65}
	.fm svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}.fm .sub{position:absolute;left:calc(100% + 8px);bottom:0;width:max-content}
	.fm-A,.fm-A .sub{padding:8px;background:#171005;border:1px solid #c08237;border-radius:10px;box-shadow:0 22px 60px rgb(0 0 0/.65);min-width:290px;color:#ffcf87}
	.fm-A{letter-spacing:.05em;text-transform:uppercase;font-size:14px;font-weight:700}.fm-A .r{height:38px}.fm-A small{text-transform:none;letter-spacing:0}.fm-A .r.on,.fm-C .g.cur{background:#9be3b41f;color:#9be3b4}.fm-A hr{border-color:#c0823755}
	.fm-B,.fm-B .sub{padding:8px;background:linear-gradient(#4a453d,#39352f);border:1px solid #7d7464;border-radius:14px;box-shadow:0 22px 60px rgb(0 0 0/.65),inset 0 1px 0 rgb(255 255 255/.12);min-width:286px}
	.fm-B svg{color:#ffb95c}.fm-B .r.on{background:rgb(255 255 255/.1)}
	.fm-C{display:grid;grid-template-columns:292px 430px;background:linear-gradient(#4a453d,#39352f);border:1px solid #7d7464;border-radius:16px;box-shadow:0 22px 60px rgb(0 0 0/.65),inset 0 1px 0 rgb(255 255 255/.12);overflow:hidden}
	.fm-C .l{padding:10px 8px}.fm-C svg{color:#ffb95c}.fm-C .s{background:#171309;padding:14px}.fm-C .s b{display:block;font-size:16px;margin-bottom:10px}.al{display:flex;gap:6px;margin-bottom:8px}.al i{font-style:normal;font-size:13px;padding:5px 11px;border-radius:99px;background:#35312b}.al i:first-child{background:#9be3b4;color:#10231a}
	.g{display:flex;align-items:center;gap:10px;height:36px;padding:0 10px;border-radius:7px}.g span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g em{font-style:normal;color:#ffcf87}.g small{margin-left:auto;font-size:12.5px;font-weight:500;opacity:.6}`;
	document.head.append(s);
};
