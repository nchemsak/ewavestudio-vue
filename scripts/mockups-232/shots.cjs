// shots.cjs WHAT...: the mockups' pictures. OUT=folder
const L = require('./lib.cjs'), fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '.'; const js = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8') + ';';
const part = async (o, key, n, size) => { const p = await o.open(1440, 1000, { seed: 3, dsf: size ?? 1.5 }); await o.roll(p, 'Club'); if (key) await p.locator(`.ik-pick[aria-label="Show ${key}"]`).click(); await p.locator('.parts-box').nth(n).click(); await p.waitForTimeout(900); await p.evaluate(js('redraw.js')); return p; };
const shot = async (p, sel, f, pad = 0) => { const r = await p.locator(sel).first().boundingBox(); await p.screenshot({ path: `${OUT}/${f}.png`, fullPage: true, clip: { x: r.x - pad, y: r.y - pad + (await p.evaluate(() => scrollY)), width: r.width + pad * 2, height: r.height + pad * 2 } }); };
const PART = '.ds-sound';
const DO = {
	async bar(o) {
		const p = await o.open(1440, 900, { seed: 3, dsf: 1.5 }); await p.evaluate(js('redraw.js'));
		const clip = { x: 69, y: 16, width: 1302, height: 69 };
		for (const k of ['A', 'B', 'C']) for (const [i, [n, s]] of [['Harbour lights', true], ['Midnight on the coast road, slow version', false], ['', false]].entries()) { await p.evaluate(([k, n, s]) => bar(k, n, s), [k, n, s]); await p.screenshot({ path: `${OUT}/bar-${k}${i}.png`, clip }); }
	},
	async open(o) {
		const p = await o.open(1440, 860, { seed: 3, dsf: 1.5 }); await p.evaluate(js('saves.js') + 'fillSaves(1)'); await p.reload(); await p.waitForTimeout(1000); await p.evaluate(js('redraw.js'));
		await p.getByRole('button', { name: /^File/ }).click(); await p.getByRole('menuitem', { name: /^Open a song/ }).first().click(); await p.waitForTimeout(700);
		const clip = { x: 545, y: 112, width: 600, height: 420 };
		await p.screenshot({ path: `${OUT}/open-now.png`, clip }); await p.evaluate('allHead()'); await p.screenshot({ path: `${OUT}/open-all.png`, clip });
		await p.evaluate(() => document.querySelector('.mk-all').remove()); await p.locator('.al-key').nth(1).click(); await p.waitForTimeout(300); await p.evaluate('fullAlbum()'); await p.screenshot({ path: `${OUT}/open-album.png`, clip });
		await p.locator('.al-key').nth(0).click(); await p.waitForTimeout(200); await p.evaluate('allHead()'); await p.locator('.pc-row .al-sleeve').nth(2).click(); await p.waitForTimeout(200); await p.evaluate('fullAlbum()'); await p.screenshot({ path: `${OUT}/open-pick.png`, clip });
	},
	async drums(o) {
		const p = await part(o, 'Drums', 1); await shot(p, PART, 'drums-now'); await p.evaluate("drums('A')"); await p.waitForTimeout(200); await shot(p, PART, 'drums-A');
		await p.setViewportSize({ width: 1440, height: 1500 }); await p.locator('.dsl-val').nth(3).click(); await p.waitForTimeout(300); await p.evaluate('keptList()'); await shot(p, '.dsl >> nth=3', 'drums-list', 10);
	},
	async bass(o) {
		const p = await part(o, 'Bass', 1); await p.getByRole('radio', { name: 'Wobble' }).click(); await p.waitForTimeout(200);
		for (const k of ['A', 'B']) for (const s of [0, 0.5, 1]) { await p.evaluate(([k, s]) => bassSub(k, s), [k, s]); await shot(p, '.bs-screen', `bass-${k}${s * 100}`); }
	},
	async chop(o) {
		for (const g of [0, 1, 2]) { const p = await part(o, '', 3); await p.locator('.cr-toggle').click(); await p.locator('.cr-cut .cr-win').click(); await p.waitForTimeout(300); await p.evaluate(`chopList(${g})`); await p.waitForTimeout(100); const r = await p.locator('.chop-box').boundingBox(); const sy = await p.evaluate(() => scrollY); await p.screenshot({ path: `${OUT}/chop-${g}.png`, fullPage: true, clip: { x: r.x, y: r.y + sy - 8, width: 420, height: 400 } }); }
	},
};
(async () => {
	const o = await L.start(); const want = process.argv.slice(2);
	await Promise.all(Object.keys(DO).filter((n) => !want.length || want.includes(n)).map((n) => DO[n](o).then(() => console.log(n, 'ok'), (e) => console.log(n, 'FAIL', e.message.split('\n').slice(0, 3).join(' ')))));
	await o.b.close();
})();
