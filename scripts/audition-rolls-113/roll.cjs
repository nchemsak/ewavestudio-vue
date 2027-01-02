// roll.cjs: item 90's roller, for the File menu as it is since item 110. node roll.cjs OUT PORT LIST.json [PART]  LIST: [{id, style, flavor, seed, shape?}] -> OUT/proj/<id>.json
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [OUT, PORT, LIST, PART = '0/1'] = process.argv.slice(2);
const [part, of] = PART.split('/').map(Number);
fs.mkdirSync(path.join(OUT, 'proj'), { recursive: true });
const list = JSON.parse(fs.readFileSync(LIST, 'utf8')).filter((_, i) => i % of === part);
async function save(p, to) {
	await p.keyboard.press('Escape');
	await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: /Song files/i }).first().click();
	const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('menuitem', { name: 'Download this song' }).click()]);
	fs.copyFileSync(await dl.path(), to);
}
(async () => {
	const b = await chromium.launch();
	for (const c of list) {
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
		const p = await ctx.newPage();
		const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()));
		await p.addInitScript(() => {
			localStorage.setItem('ewave-studio2:visited', '1');
			let a = 1; window.__seed = (s) => { a = s >>> 0; };
			Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
		});
		await p.goto(`http://localhost:${PORT}/studio2/?flavor=${c.flavor}${c.shape ? '&shape=' + c.shape : ''}`);
		await p.waitForTimeout(700);
		const freshPath = path.join(OUT, 'fresh.json');
		if (!fs.existsSync(freshPath)) await save(p, freshPath);
		const proj = JSON.parse(fs.readFileSync(freshPath, 'utf8'));
		proj.data.patterns = { ...(proj.data.patterns ?? {}), style: c.style, styleFlavor: '' };
		await p.locator('input[type="file"][accept*="json"]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(proj)) });
		await p.waitForTimeout(900);
		await p.evaluate((s) => window.__seed(s), c.seed);
		await p.getByRole('button', { name: 'Roll a song', exact: true }).first().click();
		await p.waitForTimeout(c.flavor === 'idm-homemade' ? 2500 : 500);
		const shapes = await p.evaluate(() => window.__shapes);
		await save(p, path.join(OUT, 'proj', c.id + '.json'));
		console.log(c.id, JSON.stringify(shapes ?? null), errs.length ? 'ERRORS ' + errs.slice(0, 2).join(' | ') : '');
		await ctx.close();
	}
	await b.close();
})();
