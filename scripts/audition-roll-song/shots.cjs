// Item 69's mockups of the die for one pattern, photographed (a build with the MOCK69 code, served by
// `npx vite preview --outDir DIR --port 4191`): node shots.cjs, in the folder the photos go to;
// MOCKS=0,3 for some. 0 is today; 1 to 3 the mockups (?mock69=N)
const { chromium } = require('playwright');
(async () => {
	const b = await chromium.launch();
	for (const m of (process.env.MOCKS || '0,1,2,3').split(',')) for (const w of [1600, 1280, 1024, 820]) {
		const p = await b.newPage({ viewport: { width: w, height: 1100 }, deviceScaleFactor: 2 });
		await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
		await p.goto(`http://localhost:4191/studio2/?mock69=${m}`);
		await p.waitForTimeout(1500);
		await p.locator('button.tk-song').first().click();
		await p.waitForTimeout(5200); // the caption's "Song: …" goes
		const target = m === '1' ? '.mock69-pdie' : m === '2' ? '.mock69-capdie' : null;
		const area = m === '3' ? 'section.pt-card:has(.pt-tools-grid)' : '.mr-patterns';
		const el = p.locator(area).first();
		await el.scrollIntoViewIfNeeded();
		await el.screenshot({ path: `m${m}-${w}-rest.png` });
		if (target) { await p.locator(target).first().hover(); await p.waitForTimeout(200); await el.screenshot({ path: `m${m}-${w}-hover.png` }); }
		// The rail and Compose together, for the place
		const col = await p.locator('.mr-patterns').first().boundingBox();
		const pt = await p.locator('.pt-tools-grid').first().boundingBox().catch(() => null);
		if (col) {
			const x = Math.max(0, col.x - 20), y = Math.max(0, col.y - 280);
			const bottom = pt ? pt.y + pt.height + 10 : col.y + col.height + 300;
			await p.screenshot({ path: `m${m}-${w}-col.png`, fullPage: true, clip: { x, y, width: Math.min(col.width + 40, w - x), height: bottom - y } });
		}
		console.log(m, w, JSON.stringify(col), JSON.stringify(pt));
		await p.close();
	}
	await b.close();
})();
