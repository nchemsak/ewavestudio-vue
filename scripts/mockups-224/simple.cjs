// The Simple view's Mod and Drums pages: OUT=FOLDER node simple.cjs [mod|drums]
const { start } = require('./lib.cjs'); const fs = require('fs'), O = process.env.OUT || '.', D = __dirname; const want = process.argv.slice(2), go = (n) => !want.length || want.includes(n);
(async () => { const { b, open } = await start(); const jobs = [];
	if (go('mod')) for (const L of ['0', 'A', 'B', 'C']) jobs.push((async () => { const p = await open(1180, 820, { touch: true, dsf: +(process.env.DSF || 1) });
		await p.getByRole('tab', { name: 'Mod' }).first().click(); await p.waitForTimeout(300);
		const d = p.getByRole('slider', { name: 'Depth' }).first(); await d.focus(); for (let i = 0; i < 26; i++) await p.keyboard.press('ArrowUp');
		await p.getByRole('button', { name: 'Toggle noise' }).first().click(); await p.waitForTimeout(200);
		if (L !== '0') { await p.addScriptTag({ path: D + '/mod.js' }); await p.evaluate((l) => window.modLook(l), L); } await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(500);
		await p.screenshot({ path: `${O}/mod-${L}.png` }); })());
	if (go('drums')) for (const L of ['0', 'A', 'B', 'C']) jobs.push((async () => { const p = await open(1180, 820, { touch: true, dsf: +(process.env.DSF || 1) });
		await p.getByRole('radio', { name: 'Drums' }).click(); await p.waitForTimeout(400);
		const on = { 0: [0, 6, 10], 1: [4, 12], 2: [14], 3: [0, 2, 4, 6, 8, 10, 12, 14] };
		if (process.env.LIT !== '0') for (const r in on) for (const i of on[r]) { const c = p.locator(`.pl-drums [data-r="${r}"][data-i="${i}"]`).first(); await c.click(); }
		if (L !== '0') { await p.addScriptTag({ path: D + '/drums.js' }); await p.evaluate((l) => window.drumLook(l), L); } await p.waitForTimeout(400);
		await p.screenshot({ path: `${O}/drums-${L}${process.env.LIT === '0' ? 'x' : ''}.png` }); })());
	await Promise.all(jobs); await b.close(); })().catch((e) => { console.log(e.message.slice(0, 500)); process.exit(1); });
