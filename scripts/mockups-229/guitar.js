// The guitar helper smaller: along the foot of the window, or a small window of its own; Solo in one place on the neck
window.guitar = (k) => {
	const sh = document.querySelector('.gh-sheet'); let q = sh.parentElement; while (q && q !== document.body) { const c = getComputedStyle(q); if (c.position === 'fixed') { q.style.background = 'none'; q.style.backdropFilter = 'none'; q.style.pointerEvents = 'none'; } q = q.parentElement; }
	const s = document.createElement('style'); const float = k === 'float';
	const box = float ? 'left:auto!important;right:36px!important;top:auto!important;bottom:28px!important;width:600px!important;height:330px!important' : 'left:70px!important;right:70px!important;width:1300px!important;top:auto!important;bottom:0!important;height:236px!important;border-radius:16px 16px 0 0!important';
	s.textContent = `.gh-sheet{position:fixed!important;${box};max-width:none!important;max-height:none!important;transform:none!important;margin:0!important;border:1px solid #8a7f6a!important;box-shadow:0 -10px 60px rgb(0 0 0/.7)!important;z-index:2000;container-type:normal!important}
	*{}.gh-scrim{display:none!important}.gh-in{position:absolute!important;inset:0;padding:12px 16px!important;display:block!important}.gh-foot,.gh-lamps{display:none!important}
	.gh-head{position:absolute!important;right:14px;top:10px;height:30px!important;width:auto!important;display:flex;gap:10px;padding:0!important;z-index:3}.gh-title{display:none!important}.gh-key,.gh-x{height:28px!important;min-height:0!important;font-size:12px!important;padding:0 10px!important;min-width:0!important}
	.gh-main{position:absolute!important;inset:0;display:block!important;padding:0!important}
	.gh-now,.gh-next{position:absolute!important;text-align:left!important;display:flex!important;flex-direction:column;align-items:flex-start!important;width:auto!important}.gh-now{left:20px;top:${float ? 12 : 14}px}.gh-now .gh-chord{font-size:${float ? 54 : 88}px!important;line-height:1!important}.gh-words{font-size:13px!important;line-height:1.3!important}
	.gh-next{left:${float ? 150 : 24}px;top:${float ? 14 : 142}px;right:auto!important}.gh-next .gh-chord{font-size:${float ? 30 : 34}px!important;line-height:1.05!important}
	.gh-neck{position:absolute!important;left:${float ? 16 : 240}px;right:16px;top:${float ? 104 : 50}px;bottom:${float ? 14 : 16}px;width:auto!important;height:auto!important}`;
	document.head.append(s); sh.style.pointerEvents = 'auto';
	// (the switches no one needs while playing go into one key)
	const sw = [...document.querySelectorAll('.gh-sw')]; sw.slice(1).forEach((e) => (e.style.display = 'none')); const m = sw[0].querySelector('button').cloneNode(true); m.className = 'hw-cap gh-key'; m.textContent = '⋯'; sw[0].after(m);
};
// Solo: five notes in one place (the song's key: A), none of them named but home
window.guitar2 = (k) => {
	if (!k.startsWith('solo')) return;
	const neck = document.querySelector('.gn-svg'), W = neck.viewBox.baseVal.width, H = 320; const from = k === 'solo' ? 4 : 1, to = k === 'solo' ? 8 : 12, n = to - from + 1;
	const X = (f) => 20 + ((f - from + 1) / n) * (W - 40), y = (s) => 278 - s * 47.2, mid = (f) => X(f) - (W - 40) / n / 2;
	const open = [40, 45, 50, 55, 59, 64], five = [9, 11, 1, 4, 6]; let o = `<rect width="${W}" height="308" y="6" rx="16" fill="#3b2117"/>`;
	for (let f = from; f <= to; f++) { o += `<rect x="${X(f) - 3}" y="6" width="5" height="308" fill="#b9b4a8"/>`; if ([3, 5, 7, 9].includes(f)) o += `<circle cx="${mid(f)}" cy="160" r="10" fill="#e9dcc0" opacity=".2"/>`; }
	for (let s = 0; s < 6; s++) o += `<rect x="0" y="${y(s) - 2}" width="${W}" height="${4.4 - s * .55}" fill="${s < 4 ? '#c9a46a' : '#ddd8cc'}"/>`;
	const now = [9, 1, 4]; for (let s = 0; s < 6; s++) for (let f = from; f <= to; f++) { const pc = (open[s] + f) % 12; if (!five.includes(pc)) continue; const on = now.includes(pc), home = pc === 9; o += `<circle cx="${mid(f)}" cy="${y(s)}" r="${on ? 21 : 15}" fill="${on ? '#9be3b4' : '#f3e6cc'}" ${on ? '' : 'opacity=".75"'}/>${home ? `<path d="M${mid(f) - 9} ${y(s) + 8}v-9l9 -8 9 8v9z" fill="#0f1a13"/>` : ''}`; }
	neck.innerHTML = o + [from, to].map((f) => '').join('');
	const nw = document.querySelector('.gh-now'), nx = document.querySelector('.gh-next');
	nx.innerHTML = `<div style="font:600 13px/1.45 var(--pt-font);color:#e9dfc9;width:196px;white-space:normal">Play any dot, in any order: they all fit. Green ones fit best right now.</div>`; nx.style.top = '128px';
	document.querySelectorAll('.gh-key').forEach((b) => { if (b.textContent.trim() === 'Solo') b.lastChild.textContent = 'Play along'; });
	const t = document.createElement('div'); t.textContent = k === 'solo' ? 'Your hand: frets 4 to 8' : 'Frets 1 to 12'; t.style.cssText = 'position:absolute;left:242px;top:20px;font:700 13px var(--pt-font);color:#c9bda4'; document.querySelector('.gh-in').append(t);
};
