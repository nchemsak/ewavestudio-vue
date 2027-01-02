const L = require('./shots.cjs'), S = process.env.OUT ?? ".", fs = require('fs'); const saves = fs.readFileSync('../mockups-232/saves.js', 'utf8');
(async () => { const X = await L.start();
	const small = async (m, w, h, name) => { const p = await X.open(w, h, m, 2); if (w > 1000) { await p.getByRole('button', { name: /Simple view/ }).first().click(); await p.waitForTimeout(700); }
		await p.locator('.pl-tabs button, [role=tab]').filter({ hasText: /^(FX|Pedals)$/ }).first().click(); await p.waitForTimeout(500);
		const led = p.locator('.tape-pedal .footswitch:visible').first(); if (await led.getAttribute('aria-pressed') === 'false') await led.click();
		await p.mouse.move(5, 5); await p.waitForTimeout(400); await p.screenshot({ path: `${S}/${name}-${m}-off.png` }); await p.locator('[aria-label="Phone line"]:visible').first().click(); await p.mouse.move(5, 5); await p.waitForTimeout(500); await p.screenshot({ path: `${S}/${name}-${m}-on.png` }); await p.close(); };
	const tel = async (m) => { const p = await X.open(1440, 900, m, 3); await p.getByRole('tab', { name: /Pedals/ }).first().click(); await p.waitForTimeout(500);
		const t = p.locator('.tape-pedal'); await t.scrollIntoViewIfNeeded(); await t.screenshot({ path: `${S}/t-${m}-dis.png` }); await p.close(); };
	const jobs = ['-', 'f1', 'f2', 'f3'].flatMap((m) => [() => small(m, 844, 390, 'ph'), () => small(m, 1280, 800, 'si'), ...(m === '-' ? [] : [() => tel(m)])]);
	await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()().catch((e) => console.log(String(e).slice(0, 200))); }));
	await X.b.close(); })().catch((e) => { console.log(String(e).slice(0, 400)); process.exit(1); });
