// phone.cjs WHAT...: phone mode's mockups. OUT=folder
const L = require('./lib.cjs'), fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '.'; const js = fs.readFileSync(path.join(__dirname, 'phone.js'), 'utf8');
const SIZES = { big: [844, 390], small: [683, 331] }; const DO = {};
for (const s in SIZES) {
	for (const k of ['now', 'A', 'B']) {
		DO[`pat-${k}-${s}`] = async (o) => { const p = await o.open(...SIZES[s], { touch: true, seed: 3, dsf: 2 }); await o.roll(p, 'Club'); if (k !== 'now') await p.evaluate(js + `;patterns('${k}')`); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/pat-${k}-${s}.png` }); };
		DO[`mod-${k}-${s}`] = async (o) => { const p = await o.open(...SIZES[s], { touch: true, seed: 3, dsf: 2 }); await o.roll(p, 'Trap & witch house'); await p.locator('[role=tablist] [role=tab]').nth(4).click(); await p.waitForTimeout(300); if (k !== 'now') { const t = await p.evaluate(js + `;mod('${k}')`); if (process.env.SAY) console.log(t); } await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/mod-${k}-${s}.png` }); };
	}
	DO[`song-${s}`] = async (o) => { const p = await o.open(...SIZES[s], { touch: true, seed: 3, dsf: 2 }); await o.roll(p, 'Club'); await p.evaluate(js + ';songSheet()'); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/song-${s}.png` }); };
}
for (const k of ['now', 'A']) DO['labels-' + k] = async (o) => {
	const p = await o.open(390, 844, { touch: true, seed: 3, dsf: 2, theme: { 'phone-layout': 'full' } }); await o.roll(p, 'Club').catch(() => {});
	if (k === 'A') console.log(await p.evaluate(js + ';labels()')); await p.waitForTimeout(300);
	const r = await p.evaluate(() => { const rows = [...document.querySelectorAll('.rs-row')].filter((e) => e.getClientRects().length), a = rows[0].getBoundingClientRect(), b = rows.at(-1).getBoundingClientRect(); return [a.top + scrollY - 130, b.bottom + scrollY + 24]; });
	await p.screenshot({ path: `${OUT}/labels-${k}.png`, fullPage: true, clip: { x: 0, y: r[0], width: 390, height: r[1] - r[0] } });
};
(async () => {
	const o = await L.start(); const want = process.argv.slice(2), names = Object.keys(DO).filter((n) => !want.length || want.some((w) => n.startsWith(w)));
	while (names.length) await Promise.all(names.splice(0, 5).map((n) => DO[n](o).then(() => console.log(n, 'ok'), (e) => console.log(n, 'FAIL', e.message.split('\n').slice(0, 2).join(' ')))));
	await o.b.close();
})();
