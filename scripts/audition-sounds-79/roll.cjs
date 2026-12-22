// Item 79's audition, the songs (the app built with the audition code and served by
// `npx vite preview --port 4190`; NODE_PATH set to where playwright is):
// DROP=on|gap|'' BUILD=flavour,flavour node roll.cjs OUT_DIR SEED ID...
// Each ID is a flavour, or flavour@n for another song of it (the seed moves on by n). A fresh
// page, Math.random seeded (the same seed for an ID whatever DROP says, so the song is the same
// but for its drop), the switch set (`__audition79`: the drop, and the flavours in BUILD rolled in
// Build & drop), a fresh project opened in the flavour's style, and Roll a song clicked until it
// rolls that flavour; saved with File → Export file as OUT_DIR/proj/<ID>.json. As item 68's
// roll.cjs (scripts/audition-snare-master).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [OUT, SEED, ...IDS] = process.argv.slice(2);
const DROP = process.env.DROP || '';
const BUILD = (process.env.BUILD || '').split(',').filter(Boolean);
fs.mkdirSync(path.join(OUT, 'proj'), { recursive: true });

async function save(p, to) {
	await p.keyboard.press('Escape');
	await p.getByRole('button', { name: 'File ▾' }).click();
	const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('menuitem', { name: 'Export file' }).click()]);
	fs.copyFileSync(await dl.path(), to);
}

(async () => {
	const b = await chromium.launch();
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
	for (const id of IDS) {
		const [flavour, n] = id.split('@');
		const style = flavour.split('-')[0];
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
		const p = await ctx.newPage();
		const seed = Number(SEED) + [...flavour].reduce((a, c) => a + c.charCodeAt(0), 0) + 1000 * Number(n || 0);
		const aud = { ...(DROP ? { drop: DROP } : {}), ...(BUILD.includes(flavour) ? { forms: ['build'] } : {}) };
		await p.addInitScript(([s, a]) => {
			localStorage.setItem('ewave-studio2:visited', '1');
			globalThis.__audition79 = a;
			let x = Number(s) >>> 0; // mulberry32
			Math.random = () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
		}, [seed, aud]);
		await p.goto('http://localhost:4190/studio2/');
		await p.waitForTimeout(1500);
		const proj = JSON.parse(JSON.stringify(fresh));
		proj.data.patterns = { ...(proj.data.patterns ?? {}), style, styleFlavor: '' };
		await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
			name: id + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(proj)),
		});
		await p.waitForTimeout(1000);
		const to = path.join(OUT, 'proj', id + '.json');
		let got = null;
		for (let tries = 0; tries < 40 && got?.patterns?.styleFlavor !== flavour; tries++) {
			await p.getByRole('button', { name: 'Roll a song', exact: true }).first().click();
			await p.waitForTimeout(900);
			await save(p, to);
			got = JSON.parse(fs.readFileSync(to, 'utf8')).data;
		}
		if (got?.patterns?.styleFlavor !== flavour) throw new Error(`${id}: not rolled in 40 tries`);
		const pt = got.patterns;
		console.log(id, 'seed', seed, 'chain', pt.chain.map((c, i) => (c == null ? '' : 'ABCDEF'[c] + pt.chainRepeats[i])).join(' ').trim());
		await ctx.close();
	}
	await b.close();
})();
