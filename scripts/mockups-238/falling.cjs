// The same rolled song (a seeded Math.random) before and after the fix: when the notes drawn change, and to how many
const { chromium } = require('playwright'); const D = process.env.OUT ?? ".";
(async () => { const b = await chromium.launch();
	const run = async (port, seed) => { const c = await b.newContext({ baseURL: `http://localhost:${port}/studio2/`, viewport: { width: 1280, height: 1000 } }); const p = await c.newPage(); p.setDefaultTimeout(15000);
		await p.addInitScript((s) => { let x = s; Math.random = () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:tour', 'done'); localStorage.setItem('ewave-studio2:melody-view', 'falling'); }, seed);
		await p.goto('./'); await p.waitForTimeout(2500); await p.getByRole('button', { name: 'Roll a song', exact: true }).first().click(); await p.waitForTimeout(2500);
		await p.getByRole('tab', { name: /Compose/ }).first().click(); await p.waitForSelector('.mm-fall', { state: 'attached' }); await p.waitForTimeout(500);
		const at0 = await p.locator('.fall-note').count(); await p.getByRole('button', { name: 'Play', exact: true }).first().click();
		const looks = await p.evaluate(() => new Promise((done) => { const out = [], t0 = performance.now(); let was = '-'; const look = () => { const s = document.querySelector('.mm-fall'); if (s) { const pos = Number(/ ([\d.-]+)\)/.exec(s.querySelector('g').getAttribute('transform') ?? ' 0)')[1]) / 10;
			const at = [...s.querySelectorAll('.fall-note')].map((n) => `${Math.round(n.getAttribute('x'))}@${Math.round(n.getAttribute('y'))}`).sort().join(' '); let h = 7; for (const ch of at) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
			if (at !== was) { out.push([Math.round(performance.now() - t0) / 1000, pos.toFixed(2), at ? at.split(' ').length : 0, h.toString(36).slice(-4)].join(' ')); was = at; } } if (performance.now() - t0 < 33000) requestAnimationFrame(look); else done(out); }; look(); }));
		if (seed === 5) await p.screenshot({ path: `${D}/fx-${port}.png` }); console.log(port, 'seed', seed, 'stopped', at0, '\n  ' + looks.join('\n  ')); await c.close(); };
	await Promise.all([run(4199, 5), run(4181, 5), run(4199, 11), run(4181, 11)]); await b.close(); })();
