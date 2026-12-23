// Item 82's audition, the songs (a copy of item 73's; the app built and served by
// `npx vite preview --port 4190`): node roll.cjs OUT_DIR SEED ID...   (an ID: a flavour's id,
// else <flavour>@<n>, its n-th song; <flavour>@<n>:<what> keeps rolling until the song has it:
// intro, breakdown, build, or item 76's chop, strike, snap, turn, bassturn, fill, noturn)
// QUERY=roll73=light (or bold) rolls the same songs with the candidate's own pedals and mix
// Each: a fresh page, Math.random seeded, a fresh project opened in the flavour's style, Roll a
// song clicked until it rolls that flavour (and what's asked); saved with File → Export file as
// OUT_DIR/proj/<ID>.json. QUERY=... adds to the page's address (?fill76=every: the fills every bar,
// as before item 76). As item 69's (scripts/audition-roll-song/roll.cjs).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [OUT, SEED, ...IDS] = process.argv.slice(2);
const QUERY = process.env.QUERY ? '?' + process.env.QUERY : '';
fs.mkdirSync(path.join(OUT, 'proj'), { recursive: true });

const MOVED = { house: 'club', techno: 'club', trance: 'club', 'pop-synthpop': 'synthwave', 'pop-hyperpop': 'idm' };
const styleOf = (f) => MOVED[f] ?? MOVED[f.split('-')[0]] ?? f.split('-')[0];
const lanes = (d) => [...(d.instruments ?? []), ...(d.bass?.lane ? [d.bass.lane] : []), ...((d.patterns?.slots ?? []).flatMap((s) => s?.tracks ?? []).filter((t) => t.machine === 'rhythm' || t.machine === 'bass'))];
const energies = (d) => (d.patterns?.songParts ?? []).map((p) => p?.energy);
const HAS = {
	intro: (d) => energies(d)[4] === 'intro',
	breakdown: (d) => energies(d).includes('breakdown'),
	build: (d) => energies(d).includes('build'),
	chop: (d) => d.chop?.enabled,
	strike: (d) => d.drift?.strikes?.some(Boolean),
	snap: (d) => d.drums?.slots?.some((s) => s.snap),
	turn: (d) => (d.instruments ?? []).some((l) => (l.every ?? []).includes('4/4')),
	bassturn: (d) => (d.bass?.lane?.every ?? []).includes('4/4'),
	noturn: (d) => !JSON.stringify(lanes(d).map((l) => l.every ?? [])).includes('4/4'),
	fill: (d) => {
		const parts = d.patterns?.songParts ?? [];
		return (d.patterns?.chain ?? []).some((s, i) => s != null && parts[s]?.fill && parts[s].fill !== 'none' && (d.patterns.chainRepeats?.[i] ?? 1) >= 2);
	},
};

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
	for (const ID of IDS) {
		const [idn, want] = ID.split(':');
		const id = idn.split('@')[0];
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
		const p = await ctx.newPage();
		const seed = Number(SEED) + [...idn].reduce((a, c) => a + c.charCodeAt(0), 0);
		await p.addInitScript((s) => {
			localStorage.setItem('ewave-studio2:visited', '1');
			let a = Number(s) >>> 0; // mulberry32
			Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
		}, seed);
		await p.goto('http://localhost:4190/studio2/' + QUERY);
		await p.waitForTimeout(1500);
		const proj = JSON.parse(JSON.stringify(fresh));
		proj.data.patterns = { ...(proj.data.patterns ?? {}), style: styleOf(id), styleFlavor: '' };
		await p.locator('input[type="file"][accept*="json"]').setInputFiles({
			name: id + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(proj)),
		});
		await p.waitForTimeout(1000);
		const to = path.join(OUT, 'proj', ID.replace(':', '_') + '.json');
		let got = null;
		const ok = (d) => (id === 'any' ? d?.patterns?.songParts?.some(Boolean) : d?.patterns?.styleFlavor === id) && (!want || want.split('+').every((w) => HAS[w](d)));
		let tries = 0;
		for (; tries < 120 && !ok(got); tries++) {
			await p.getByRole('button', { name: 'Roll a song', exact: true }).first().click();
			await p.waitForTimeout(700);
			await save(p, to);
			got = JSON.parse(fs.readFileSync(to, 'utf8')).data;
		}
		if (!ok(got)) { console.log(`${ID}: not rolled in ${tries} tries`); await ctx.close(); continue; }
		console.log(ID, 'tries', tries, 'tempo', got.tempo ?? got.ui?.tempo, 'chop', JSON.stringify(got.chop), 'drums', got.drums.slots.map((s) => s.sound + (s.snap ? '*' : '')).join(' '));
		await ctx.close();
	}
	await b.close();
})();
