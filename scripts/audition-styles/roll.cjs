// Item 64's audition, the rolls (the app built and served by `npx vite preview --port 4190`; run
// with NODE_PATH set to where playwright is):
// node roll.cjs OUT_DIR SEED [FLAVOUR_ID...]
// Each flavour (all of flavours.json's when none is named): a fresh page, Math.random seeded, a
// fresh project opened in the flavour's style, and Roll a song clicked until it rolls that
// flavour (the project's patterns.styleFlavor; a style rolls one of its flavours at random); the
// project saved with File → Export file as OUT_DIR/proj/<id>.json; OUT_DIR/clips.json lists them.
// (The audition page itself was rolled with a temporary ?style=<id> switch, on item 64's branch.)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [OUT, SEED, ...ONLY] = process.argv.slice(2);
const flavours = JSON.parse(fs.readFileSync(path.join(OUT, 'flavours.json'), 'utf8'));
fs.mkdirSync(path.join(OUT, 'proj'), { recursive: true });

async function fileMenu(p, item) {
	if (!(await p.getByRole('menuitem', { name: item }).isVisible())) await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: item }).click();
}
async function save(p, to) {
	await p.keyboard.press('Escape');
	await p.getByRole('button', { name: 'File ▾' }).click();
	const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('menuitem', { name: 'Export file' }).click()]);
	fs.copyFileSync(await dl.path(), to);
}

(async () => {
	const b = await chromium.launch();
	// A fresh project, to open in each flavour's scale
	const basePath = path.join(OUT, 'fresh.json');
	if (!fs.existsSync(basePath)) {
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
		const p = await ctx.newPage();
		await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
		await p.goto('http://localhost:4190/studio2/');
		await p.waitForTimeout(1500);
		await save(p, basePath);
		await ctx.close();
	}
	const fresh = JSON.parse(fs.readFileSync(basePath, 'utf8'));
	const list = flavours.filter((f) => !ONLY.length || ONLY.includes(f.id));
	for (const f of list) {
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
		const p = await ctx.newPage();
		const seed = Number(SEED) + [...f.id].reduce((a, c) => a + c.charCodeAt(0), 0);
		await p.addInitScript((s) => {
			localStorage.setItem('ewave-studio2:visited', '1');
			let a = Number(s) >>> 0; // mulberry32
			Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
		}, seed);
		await p.goto('http://localhost:4190/studio2/');
		await p.waitForTimeout(1500);
		const proj = JSON.parse(JSON.stringify(fresh));
		proj.data.patterns = { ...(proj.data.patterns ?? {}), style: f.style, styleFlavor: '' };
		await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
			name: f.id + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(proj)),
		});
		await p.waitForTimeout(1000);
		const to = path.join(OUT, 'proj', f.id + '.json');
		let got = null;
		for (let tries = 0; tries < 40 && got?.patterns?.styleFlavor !== f.id; tries++) {
			await p.getByRole('button', { name: 'Roll a song', exact: true }).first().click();
			await p.waitForTimeout(900);
			await save(p, to);
			got = JSON.parse(fs.readFileSync(to, 'utf8')).data;
		}
		if (got?.patterns?.styleFlavor !== f.id) throw new Error(`${f.id}: not rolled in 40 tries`);
		console.log(f.id, 'seed', seed, 'tempo', got.tempo ?? got.ui?.tempo, 'scale', got.melody?.keyScale);
		await ctx.close();
	}
	fs.writeFileSync(path.join(OUT, 'clips.json'), JSON.stringify(flavours.map((f) => ({ id: f.id }))));
	await b.close();
})();
