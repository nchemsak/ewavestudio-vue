// Item 73's mockups, photographed: node mock73.cjs OUT_DIR (the mockup build served on port 4191: run.sh, step 4)
const { chromium } = require('playwright');
const path = require('path');
const OUT = process.argv[2];
const URL = 'http://localhost:4191/studio2/';
(async () => {
	const b = await chromium.launch();
	const shoot = async (opts, query, prep, shots) => {
		const ctx = await b.newContext({ deviceScaleFactor: 2, ...opts });
		const p = await ctx.newPage();
		await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
		await p.goto(URL + query);
		await p.waitForTimeout(2200);
		if (prep) await prep(p);
		for (const [name, sel] of shots) {
			if (sel) await p.locator(sel).first().screenshot({ path: path.join(OUT, name + '.png') });
			else await p.screenshot({ path: path.join(OUT, name + '.png') });
		}
		await ctx.close();
	};
	for (const m of ['a', 'b', 'c']) {
		await shoot({ viewport: { width: 1600, height: 1000 } }, `?mock73=${m}&demo73=1`, null, [
			[`full-${m}-rail`, '.ds-rail'],
			[`full-${m}-fx`, 'section.pt-card:has(#fx-panel)'],
		]);
	}
	// The song's, for comparison (B without its own)
	await shoot({ viewport: { width: 1600, height: 1000 } }, `?mock73=a`, async (p) => { await p.getByRole('button', { name: 'Pattern B' }).first().click(); await p.waitForTimeout(300); }, [
		['full-a-song-rail', '.ds-rail'], ['full-a-song-fx', 'section.pt-card:has(#fx-panel)'],
	]);
	for (const m of ['a', 'b']) {
		await shoot({ viewport: { width: 1180, height: 820 }, hasTouch: true }, `?view=simple&simple73=${m}&demo73=1`, async (p) => {
			await p.getByRole('tab', { name: /FX/i }).first().click();
			await p.waitForTimeout(500);
		}, [[`simple-${m}`, null]]);
	}
	for (const m of ['a', 'b']) {
		await shoot({ viewport: { width: 731, height: 331 }, hasTouch: true, isMobile: true }, `?phone73=${m}&demo73=1`, async (p) => {
			await p.getByRole('tab', { name: 'FX' }).click();
			await p.waitForTimeout(500);
		}, [[`phone-${m}`, null]]);
	}
	await b.close();
})();
