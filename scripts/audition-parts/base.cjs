// Item 63's audition, the base projects (the app running on `npx vite preview --port 4190`; run
// with NODE_PATH set to where playwright is): node base.cjs OUT_DIR SEED...
// Each seed: Math.random seeded, Roll a song clicked (every machine's sound and pattern, then the
// Song dice), the project saved with File → Export file as OUT_DIR/base-SEED.json. Its pattern A
// is the material every clip is made from (variants.ts).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [OUT, ...SEEDS] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
	const b = await chromium.launch();
	for (const seed of SEEDS) {
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
		const p = await ctx.newPage();
		await p.addInitScript((s) => {
			localStorage.setItem('ewave-studio2:visited', '1');
			let a = Number(s) >>> 0; // mulberry32
			Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
		}, seed);
		await p.goto('http://localhost:4190/studio2/');
		await p.waitForTimeout(1500);
		await p.getByRole('button', { name: 'Roll a song' }).first().click();
		await p.waitForTimeout(900);
		await p.getByRole('button', { name: 'File ▾' }).click();
		const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('menuitem', { name: 'Export file' }).click()]);
		const to = path.join(OUT, `base-${seed}.json`);
		fs.copyFileSync(await dl.path(), to);
		console.log('wrote', to);
		await ctx.close();
	}
	await b.close();
})();
