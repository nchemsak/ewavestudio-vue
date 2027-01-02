const L = require('../mockups-233/lib.cjs'), S = process.env.OUT ?? '.';
(async () => { const X = await L.start(); const which = (process.argv[2] ?? '-,p1,p2').split(',');
	await Promise.all(which.map(async (m) => { const p = await X.open(390, 844, { port: 4181, q: `?m=${m}`, dsf: 2 }); await p.waitForTimeout(1500); await X.roll(p, 'Club'); await p.mouse.move(0, 0);
		const r = await p.evaluate(() => ['.ds-transport', '.ds-instruments', '.ds-steps', '.ds-tabs', '.ds-rail', '.ds-sound'].map((s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return s + ' ' + (b ? [b.top, b.bottom].map(Math.round) : '-'); }).join('  ') + ' page ' + document.documentElement.scrollHeight + ' wide ' + document.documentElement.scrollWidth); console.log(m, r);
		await p.screenshot({ path: `${S}/phone-${m}.png` }); await p.screenshot({ path: `${S}/phone-${m}-full.png`, fullPage: true });
		if (m !== '-') { await p.locator('.ds-tab', { hasText: 'Song' }).click(); await p.waitForTimeout(400); await p.screenshot({ path: `${S}/phone-${m}-song.png` }); } }));
	await X.b.close(); })();
