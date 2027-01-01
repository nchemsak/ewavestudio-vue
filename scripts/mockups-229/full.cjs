// full.cjs WHAT...: the Full view's mockups. OUT=folder
const L = require('./lib.cjs'), fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '.'; const js = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const SONGS = [['Midnight on the coast road, slow version', 'today'], ['Harbour lights', 'today'], ['Driving 131', 'yesterday'], ['Rain on a tin roof', '29 Dec'], ['Glass kitchen', '28 Dec'], ['Long way home', '27 Dec'], ['Paper boats', '21 Dec'], ['Second sun', '19 Dec']];
const clip = (x, y, width, height) => ({ clip: { x, y, width, height } });
const DO = {
	async bar(o) {
		const p = await o.open(1440, 900, { seed: 3, dsf: 2 }); await o.roll(p, 'Club');
		await p.screenshot({ path: `${OUT}/bar-now.png`, ...clip(60, 8, 1320, 84) });
		await p.evaluate(js('file.js') + ';topbar("Midnight on the coast road, slow version", false)'); await p.screenshot({ path: `${OUT}/bar-long.png`, ...clip(60, 8, 1320, 84) });
		await p.evaluate('topbar("", false)'); await p.screenshot({ path: `${OUT}/bar-none.png`, ...clip(60, 8, 1320, 84) });
	},
	...Object.fromEntries(['A', 'B', 'C'].map((k) => ['file' + k, async (o) => {
		const p = await o.open(1440, 900, { seed: 3, dsf: 1.5 }); await o.roll(p, 'Club');
		await p.evaluate(js('file.js') + `;topbar(${JSON.stringify(SONGS[0][0])}, true);fileMenu('${k}', ${JSON.stringify(SONGS)})`); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/file-${k}.png`, ...clip(60, 8, 1060, 560) });
	}])),
	...Object.fromEntries(['now', 'A', 'B'].map((k) => ['tools' + k, async (o) => {
		const p = await o.open(1440, 1000, { seed: 3, dsf: 2 }); await o.roll(p, 'Club'); await p.locator('.parts-box').nth(0).click(); await p.waitForTimeout(800);
		if (k !== 'now') await p.evaluate(js('tools.js') + `;tools('${k}')`);
		const r = await p.locator('.pattern-tools').first().boundingBox(); await p.screenshot({ path: `${OUT}/tools-${k}.png`, ...clip(r.x - 16, r.y - 44, r.width + 32, r.height + 62) });
	}])),
	...Object.fromEntries(['now', 'A', 'C'].map((k) => ['drift' + k, async (o) => {
		const p = await o.open(1440, 1000, { seed: 3, dsf: 2 }); await o.roll(p, 'Ambient'); await p.locator('.ik-pick[aria-label="Show Drift"]').click(); await p.locator('.parts-box').nth(1).click(); await p.locator('.dr-bar').nth(2).click(); await p.waitForTimeout(900);
		await p.evaluate(js('drift.js') + `;drift('${k}')`);
		const r = await p.locator('[data-mock]').boundingBox(); await p.screenshot({ path: `${OUT}/drift-${k}.png`, ...clip(r.x - 2, r.y - 2, r.width + 4, r.height + 4) });
	}])),
	...Object.fromEntries(['dock', 'float', 'solo'].map((k) => ['guitar-' + k, async (o) => {
		const p = await o.open(1440, 900, { seed: 3, dsf: 1.5, theme: { guitar: JSON.stringify({ on: true }) } }); await o.roll(p, 'Daydream');
		await p.locator('.guitar-key').first().click(); await p.waitForTimeout(700);
		if (k.startsWith('solo')) await p.getByText('Solo', { exact: true }).click();
		await p.evaluate(js('guitar.js') + `;guitar('${k}')`); await p.waitForTimeout(900); await p.evaluate(`guitar2('${k}')`); await p.waitForTimeout(200);
		await p.screenshot({ path: `${OUT}/guitar-${k}.png` });
	}])),
	async 'quest-map'(o) { const p = await o.open(1180, 820, { seed: 3, simple: true, dsf: 1.5 }); await p.evaluate(js('quest.js') + ';questMap()'); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/quest-map.png` }); },
	async 'quest-level'(o) {
		const p = await o.open(1180, 820, { seed: 3, simple: true, dsf: 1.5 }); await p.locator('[aria-label="Show Bass"], .pv-mach, [class*="pv-inst"]').nth(1).click().catch(() => {}); await p.mouse.click(120, 300); await p.waitForTimeout(400);
		for (const [x, y] of [[370, 160], [630, 160], [500, 320], [370, 478]]) { await p.mouse.click(x, y); await p.waitForTimeout(80); }
		await p.evaluate(js('quest.js') + ';questLevel()'); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/quest-level.png` });
	},
	async 'quest-help'(o) { const p = await o.open(1440, 900, { seed: 3, dsf: 1.5 }); await o.roll(p, 'Club'); await p.evaluate(js('quest.js') + ';helpSearch()'); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/help.png`, ...clip(300, 130, 840, 640) }); },
	...Object.fromEntries([['analog', { now: '', amber: '#d9832b', oxblood: '#a23a2e', cream: '#cdbb92' }], ['synthwave', { now: '', pink: '#e0489f', violet: '#7d5cf0', cyan: '#25a9cf' }], ['dark', { now: '', blue: '#4b86c9', silver: '#8d97a3', violet: '#8170c9' }]].map(([t, cs]) => ['cable-' + t, async (o) => {
		const p = await o.open(1440, 900, { seed: 3, dsf: 1.5, theme: { 'ui-theme': t } }); await o.roll(p, 'Club'); await p.locator('.parts-box').nth(3).click(); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0));
		for (const k in cs) {
			if (cs[k]) await p.evaluate((c) => { document.querySelectorAll('.parts-sand').forEach((e) => (e.style.display = 'none')); let s = document.getElementById('kk') ?? document.head.appendChild(Object.assign(document.createElement('style'), { id: 'kk' })); s.textContent = `.parts-cords .cord{--k:${c}!important}`; }, cs[k]);
			await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/cable-${t}-${k}.png`, ...clip(560, 440, 820, 310) });
		}
	}])),
};
(async () => {
	const o = await L.start(); const want = process.argv.slice(2), names = Object.keys(DO).filter((n) => !want.length || want.some((w) => n.startsWith(w)));
	while (names.length) await Promise.all(names.splice(0, 4).map((n) => DO[n](o).then(() => console.log(n, 'ok'), (e) => console.log(n, 'FAIL', e.message.split('\n').slice(0, 2).join(' ')))));
	await o.b.close();
})();
