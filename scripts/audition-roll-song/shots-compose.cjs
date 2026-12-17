// Item 69's mockup 3 under 1200 px, where Pattern Tools is in the Compose tab: node shots-compose.cjs
const { chromium } = require('playwright');
(async () => {
	const b = await chromium.launch();
	for (const w of [1024, 820]) {
		const p = await b.newPage({ viewport: { width: w, height: 1100 }, deviceScaleFactor: 2 });
		await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
		await p.goto('http://localhost:4191/studio2/?mock69=3');
		await p.waitForTimeout(1500);
		await p.locator('button.tk-song').first().click();
		await p.getByRole('tab', { name: /compose/i }).first().click().catch(async () => { await p.getByText('Compose', { exact: false }).last().click(); });
		await p.waitForTimeout(800);
		const el = p.locator('section.pt-card:has(.pt-tools-grid)').first();
		await el.scrollIntoViewIfNeeded();
		await el.screenshot({ path: `m3-${w}-rest.png` });
		console.log(w, 'ok');
		await p.close();
	}
	await b.close();
})();
