// Item 41's audition, the base project (the app running on `npx vite preview --port 4190`; run
// with NODE_PATH set to where playwright is): node base.cjs BASE_JSON
// Drift holds Rise (Am C Em G); pattern A has no drums, pattern B the Drums on Kit and Four; the
// chain plays A A A A B B B B, so each clip is Drift alone for 4 bars, then with a beat for 4.
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
	const b = await chromium.launch();
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
	const p = await ctx.newPage();
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto('http://localhost:4190/studio2/');
	await p.waitForTimeout(1500);
	const preset = (name) => p.locator('.ds-transport').getByRole('button', { name, exact: true }).click();
	await p.getByRole('button', { name: 'Show Drift' }).click(); await preset('Rise');
	await p.getByRole('button', { name: 'Pattern B', exact: true }).click();
	await p.getByRole('button', { name: 'Show Drums' }).click(); await preset('Kit'); await preset('Four');
	for (let i = 1; i <= 8; i++) {
		const clicks = i <= 4 ? 1 : 2;
		for (let k = 0; k < clicks; k++) await p.getByRole('button', { name: new RegExp(`^Chain cell ${i}:`) }).click();
	}
	await p.getByRole('switch', { name: 'Chain' }).click();
	await p.waitForTimeout(700);
	await p.getByRole('button', { name: 'File ▾' }).click();
	const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('menuitem', { name: 'Export file' }).click()]);
	fs.copyFileSync(await dl.path(), process.argv[2]);
	await b.close();
})();
