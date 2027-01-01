// Drift's screen, its fades drawn three ways over the one that's there (run in the page)
window.drift = (k) => {
	const el = document.querySelector('.df-big'), svg = [...el.querySelectorAll('svg')].sort((a, b) => b.clientWidth - a.clientWidth)[0], r = svg.getBoundingClientRect();
	const W = r.width, H = r.height, top = 34, bot = H - 8;
	const m = document.createElement('div'); m.dataset.mock = k; m.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px;z-index:50;${k === 'now' ? '' : 'background:#171005;border-radius:4px;overflow:hidden'}`; document.body.append(m);
	const wav = (y, i, x0, x1) => { let d = ''; for (let x = x0; x <= x1; x += 5) d += `${d ? 'L' : 'M'}${x} ${(y + Math.sin(x / (23 + i * 3.1) + i * 1.7) * (3 + (i % 3)) + Math.sin(x / 61 + i) * 3).toFixed(1)}`; return d; };
	const swarm = (x0, a, b, x1, hue, ys, id) => `<defs><linearGradient id="g${id}" gradientUnits="userSpaceOnUse" x1="${x0}" x2="${x1}" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset="${(a - x0) / (x1 - x0)}" stop-color="#fff"/><stop offset="${(b - x0) / (x1 - x0)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient><mask id="m${id}"><rect width="${W}" height="${H}" fill="url(#g${id})"/></mask></defs><g mask="url(#m${id})">${ys.flatMap((y, n) => [0, 1, 2, 3, 4, 5].map((i) => `<path d="${wav(y + (i - 2.5) * 5, i + n * 7, x0, Math.min(W, x1))}" fill="none" stroke="hsl(${hue + n * 14} 85% 70%)" stroke-width="1.3"/>`)).join('')}</g>`;
	const env = (x0, a, b, x1, c = '#ffcf87', w = 2) => `<path d="M${x0} ${bot}L${a} ${top}L${b} ${top}L${x1} ${bot}" fill="${c}" fill-opacity=".07" stroke="${c}" stroke-width="${w}"/>`;
	const grip = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#171005" stroke="#ffcf87" stroke-width="2.4"/>`;
	const line = (x, o = .28) => `<path d="M${x} ${top}V${H}" stroke="#ffcf87" stroke-opacity="${o}" stroke-dasharray="2 4"/>`;
	const t = (x, y, s, a = 'start', o = 1) => `<text x="${x}" y="${y}" text-anchor="${a}" fill="#ffcf87" opacity="${o}" style="font:600 12px var(--pt-font)">${s}</text>`;
	const ys = [H * .36, H * .58, H * .8]; let s = '';
	if (k === 'A') { const a = W * .27, b = W * .73; s = swarm(0, a, b, W, 150, ys, 1) + env(1, a, b, W - 1) + line(a) + line(b) + grip(a, top) + grip(b, top) + t(10, 18, 'IN 1 BAR') + t(W / 2, 18, 'HELD', 'middle', .7) + t(W - 10, 18, 'OUT 1 BAR', 'end'); }
	if (k === 'B') { s = swarm(0, W / 3, W * 2 / 3, W, 150, ys, 1) + [1, 2].map((i) => line(W * i / 3)).join('') + env(1, W / 3, W * 2 / 3, W - 1) + grip(W / 3, top) + grip(W - 8, bot - 2) + t(10, 18, 'IN 1 BAR') + t(W / 2, 18, 'HELD', 'middle', .7) + t(W - 10, 18, 'OUT 1 BAR', 'end'); }
	if (k === 'C') { const u = W / 4; s = [1, 2, 3].map((i) => line(u * i)).join('') + swarm(u * 2, u * 3, u * 4, u * 5, 30, [H * .44, H * .66, H * .88], 2) + swarm(0, u, u * 2, u * 3, 150, ys, 1) + env(u * 2, u * 3, u * 4, u * 5, '#ff9f6b', 1.4) + env(1, u, u * 2, u * 3) + grip(u, top) + grip(u * 3, bot - 2) + t(10, 18, 'IN 1 BAR · OUT 1 BAR') + t(W - 10, 18, 'THE NEXT CHORD', 'end', .8); }
	m.innerHTML = s && `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
};
