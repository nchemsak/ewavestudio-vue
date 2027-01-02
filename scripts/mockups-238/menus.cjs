const L = require('./shots.cjs'), S = process.env.OUT ?? ".", fs = require('fs'); const saves = fs.readFileSync('../mockups-232/saves.js', 'utf8');
(async () => { const X = await L.start();
	await Promise.all([['-', 'was'], ['plain', 'new']].flatMap(([m, n]) => [(async () => { const p = await X.open(1280, 800, m, 2);
		await p.locator('.padTEST').first().click(); await p.waitForTimeout(600); await p.keyboard.press('Control+s'); await p.waitForTimeout(800); await p.keyboard.type('One'); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
		await p.evaluate(saves); console.log(await p.evaluate(() => window.fillSaves(false)).catch((e) => String(e).slice(0, 200))); await p.reload(); await p.waitForTimeout(1500);
		await p.getByRole('button', { name: 'File ▾' }).click(); await p.getByRole('menuitem', { name: 'Open a song', exact: true }).hover(); await p.waitForTimeout(600); await p.screenshot({ path: `${S}/al-${n}-all.png` });
		await p.locator('.al-key').nth(1).click(); await p.waitForTimeout(500); await p.screenshot({ path: `${S}/al-${n}-one.png` }); console.log(JSON.stringify(await p.locator('.pc-open-submenu').boundingBox())); await p.close(); })(),
	(async () => { const p = await X.open(1280, 800, m, 2); await p.evaluate(() => { let x = 5; Math.random = () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; }); await p.getByRole('button', { name: 'Roll a song', exact: true }).first().click(); await p.waitForTimeout(2000);
		await p.getByRole('button', { name: 'File ▾' }).click(); await p.getByRole('menuitem', { name: /Export audio/ }).click(); await p.waitForTimeout(700); await p.locator('.export-dialog').screenshot({ path: `${S}/ex-${n}.png` }); await p.close(); })()]));
	await X.b.close(); })().catch((e) => { console.log(String(e).slice(0, 500)); process.exit(1); });
