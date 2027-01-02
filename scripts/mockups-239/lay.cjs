const { start, D } = require('./w.cjs');
(async () => { const { b, open } = await start(); await Promise.all([['clear', 2560, 1440, 1], ['clear', 1440, 900, 1.5], ['clearback', 1440, 900, 1.5]].map(async ([q, w, h, dsf]) => { const p = await open(w, h, { theme: 'analog', dsf, q: '?room=' + q });
	// a song on it, as it plays: its pads lit, its meters up
	await p.getByRole('button', { name: 'Roll a song' }).first().click(); await p.waitForTimeout(1500); const a = p.getByRole('button', { name: /roll|yes|replace/i }).filter({ visible: true }); await p.waitForTimeout(500);
	const pl = p.getByRole('button', { name: 'Play', exact: true }).first(); if (await pl.count()) await pl.click(); await p.waitForTimeout(5200);
	await p.evaluate(() => document.querySelectorAll('.notice, .toast').forEach((e) => e.remove())); await p.screenshot({ path: `${D}/L-${q}-${w}.png`, omitBackground: true }); await p.close(); })); await b.close(); })();
