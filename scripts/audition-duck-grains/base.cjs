// Dumps a base project (Drift: Strings, Rise; Drums: Kit, Four) as the app exports it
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
	await p.getByRole('button', { name: 'Show Drift' }).click(); await preset('Strings'); await preset('Rise');
	await p.getByRole('button', { name: 'Show Drums' }).click(); await preset('Kit'); await preset('Four');
	await p.waitForTimeout(700);
	await p.getByRole('button', { name: 'File ▾' }).click();
	const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('menuitem', { name: 'Export file' }).click()]);
	fs.copyFileSync(await dl.path(), process.argv[2]);
	await b.close();
})();
