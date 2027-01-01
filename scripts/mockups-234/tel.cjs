const L = require('../mockups-233/lib.cjs'), S = process.env.OUT ?? '.';
(async () => { const X = await L.start(); const which = (process.argv[2] ?? '-,f1,f2,f3').split(',');
	await Promise.all(which.map(async (m) => { const p = await X.open(1440, 900, { port: 4181, q: `?m=${m}`, dsf: 3 }); await p.waitForTimeout(1500); await p.getByRole('tab', { name: /Pedals/ }).first().click(); await p.waitForTimeout(600);
		const led = p.locator('.tape-pedal .footswitch'); if (await led.getAttribute('aria-pressed') === 'false') await led.click(); await p.waitForTimeout(300); await p.locator('.tape-pedal').scrollIntoViewIfNeeded();
		const sw = p.getByRole('switch', { name: 'Phone line' }); if (await sw.getAttribute('aria-checked') === 'true') await sw.click(); await p.mouse.move(5, 5); await p.waitForTimeout(500);
		await p.locator('.tape-pedal').screenshot({ path: `${S}/tel-${m}-off.png` }); await sw.click(); await p.mouse.move(5, 5); await p.waitForTimeout(700); await p.locator('.tape-pedal').screenshot({ path: `${S}/tel-${m}-on.png` }); }));
	await X.b.close(); })();
