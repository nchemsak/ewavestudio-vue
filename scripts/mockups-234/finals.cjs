const L = require('../mockups-233/lib.cjs'), S = process.env.OUT ?? '.';
(async () => { const X = await L.start(); const jobs = [...['c1', 'c2', 'c3', 'c4', 'c5'].map((m) => [m, 'analog']), ...['synthwave', 'dark', 'flat'].map((t) => ['c5', t]), ['c1', 'synthwave'], ['c3', 'dark']];
	for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(async ([m, t]) => { const p = await X.open(1440, 900, { port: 4181, q: `?m=${m}`, dsf: 1.5, theme: { 'ui-theme': t } }); await p.waitForTimeout(1200); await X.roll(p, 'Club'); await p.mouse.move(2, 400); await p.waitForTimeout(200);
		await p.screenshot({ path: `${S}/page-${m}-${t}.png`, clip: { x: 50, y: 6, width: 1340, height: 760 } }); await p.context().close(); }));
	await X.b.close(); })();
