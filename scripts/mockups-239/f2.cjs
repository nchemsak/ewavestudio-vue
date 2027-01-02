const { start, D } = require('./w.cjs');
(async () => { const { b, open } = await start();
	await Promise.all([['now', 1440, 900], ['a', 1440, 900], ['b', 1440, 900], ['c', 1440, 900], ['b', 1180, 820], ['b', 820, 1180]].map(async ([q, w, h]) => { const p = await open(w, h, { view: 'simple', touch: w < 1300, dsf: 1.5, q: q === 'now' ? '' : `?fx=${q}` });
		await p.getByRole('button', { name: 'Roll a song' }).first().click(); await p.waitForTimeout(1200); await p.locator('.pl-tabs').getByRole('tab', { name: 'FX' }).click(); await p.waitForTimeout(800);
		await p.evaluate(() => { for (const [n, on] of [['Delay pedal', 1], ['Reverb pedal', 1], ['Pump pedal', 1]]) { const k = document.querySelector(`.pv-fx [aria-label="${n}"]`); if ((k.getAttribute('aria-pressed') === 'true') !== !!on) k.click(); } const r = document.querySelector('.ambs-key[data-sound=rain]'); if (r.getAttribute('aria-pressed') !== 'true') r.click(); }); await p.waitForTimeout(500);
		await p.screenshot({ path: `${D}/G-${q}-${w}.png` }); await p.close(); })); await b.close(); })();
