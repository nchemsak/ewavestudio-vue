// Item 87's audition, the three opening beats: a browser that has never been here (`?open87=<id>`), what
// opens saved with File -> Save to a file as OUT_DIR/<id>.json. node openings.cjs OUT_DIR (PORT=; the
// app built and served)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
	const b = await chromium.launch();
	for (const id of ['groove', 'lazy', 'drive']) {
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
		const p = await ctx.newPage();
		await p.goto(`http://localhost:${process.env.PORT ?? 4190}/studio2/?open87=${id}`);
		await p.waitForTimeout(2500);
		await p.getByRole('button', { name: 'File ▾' }).click();
		const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('menuitem', { name: 'Save to a file' }).click()]);
		fs.copyFileSync(await dl.path(), path.join(OUT, id + '.json'));
		const d = JSON.parse(fs.readFileSync(path.join(OUT, id + '.json'), 'utf8')).data;
		console.log(id, d.transport, 'Drift', d.drift.level, d.drift.chords.slice(0, 4).map((c) => c.map((x, i) => (x ? i + 1 : '')).join('')).join(' '));
		await ctx.close();
	}
	await b.close();
})();
