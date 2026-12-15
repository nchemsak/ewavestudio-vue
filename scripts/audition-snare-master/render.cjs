// Item 68's audition: the app renders every clip (the app built and served by
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is):
// node roll.cjs DIR 68 <the songs below>, then node render.cjs DIR
// Each clip: a song rolled in its style (DIR/proj/<song>.json; DIR/fresh.json, File → New saved,
// for a hit alone) held on one pattern (the chain off), changed as the clip says, opened (File →
// Open file) and exported with File → Export audio…: 4 bars with the tail (2 for a hit alone), the
// mix, not normalized: as the app plays it. Now through what the maintainer picked, as the app
// has it: the Crack ('kit:crack') in the song's snare slot (Drums slot 2) with the slot's Tune,
// Decay and Level as the song rolled them, Snap on that slot, the master switch on. The audition
// itself rendered more candidates through a switch the export engine read until the picks were
// built: three more snares (Piccolo, Big, Clap snare), a Snap that laid a crack of noise on the
// hit, a master that only turned the limiter's input up and a gentler one, and Shimmer (octaves
// up in the reverb's tail); they're in git history (item 68). ONLY=regexp renders just the clips
// whose ids match (again, if they exist).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [DIR] = process.argv.slice(2);
const OUT = path.join(DIR, 'wav');
fs.mkdirSync(OUT, { recursive: true });

const clips = [];
const add = (id, song, slot, mods = {}, opt = {}) => clips.push({ id, song, slot, mods, opt });
// The snares: alone (beats 2 and 4, the second softer), then in three songs
for (const s of ['ref', 'clap', 'crack']) add(`alone--${s}`, 'fresh', 0, { alone: true, snare: s === 'ref' ? null : `kit:${s}` }, { bars: 2 });
for (const s of ['ref', 'clap']) add(`alone--${s}-snap`, 'fresh', 0, { alone: true, snare: s === 'clap' ? 'kit:clap' : null, snap: true }, { bars: 2 });
for (const song of ['pop-synthpop', 'dnb-liquid', 'trap-trap']) {
	add(`${song}--ref`, song, 0);
	add(`${song}--crack`, song, 0, { snare: 'kit:crack' });
	add(`${song}--snap`, song, 0, { snap: true });
}
// The master switch
for (const [song, slot] of [['synthwave-outrun', 0], ['house-deep', 0], ['trance-uplifting', 0], ['lofi-lofi', 1], ['trap-trap', 0]]) {
	add(`${song}--master-off`, song, slot);
	add(`${song}--master`, song, slot, { master: true });
}

function project(c) {
	const j = JSON.parse(fs.readFileSync(path.join(DIR, c.song === 'fresh' ? 'fresh.json' : `proj/${c.song}.json`), 'utf8'));
	const d = j.data;
	d.patterns.chainOn = false;
	d.patterns.current = c.slot;
	if (c.mods.alone) {
		d.transport.tempo = 100;
		const row = (on) => ({ steps: Array.from({ length: 16 }, (_, i) => on.includes(i)), velocities: Array.from({ length: 16 }, (_, i) => (i === 12 ? 0.6 : 1)) });
		const rows = [row([]), row([4, 12]), row([]), row([])];
		d.drums.lane.rows = rows;
		const tr = d.patterns.slots[0].tracks.find((t) => t.machine === 'drums');
		if (tr) tr.rows = rows;
		d.drums.slots[1] = { ...d.drums.slots[1], tune: 0, decay: 1, level: 0.9 };
	}
	if (c.mods.snare) d.drums.slots[1].sound = c.mods.snare;
	if (c.mods.snap) d.drums.slots[1].snap = true;
	if (c.mods.master) d.master = { enabled: true };
	j.projectId = 'audition-68-' + Math.random().toString(36).slice(2);
	return j;
}

async function fileMenu(p, item) {
	if (!(await p.getByRole('menuitem', { name: item }).isVisible())) await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: item }).click();
}
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;

(async () => {
	const b = await chromium.launch();
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
	const p = await ctx.newPage();
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto('http://localhost:4190/studio2/');
	await p.waitForTimeout(1500);
	for (const c of clips) {
		const to = path.join(OUT, c.id + '.wav');
		if (only ? !only.test(c.id) : fs.existsSync(to)) continue;
		await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
			name: c.id + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project(c))),
		});
		await p.waitForTimeout(1200);
		await fileMenu(p, 'Export audio…');
		const d = p.getByRole('dialog', { name: 'Export audio' });
		const pat = d.getByRole('group', { name: 'Play' }).getByRole('button', { name: 'Pattern', exact: true });
		if (await pat.count()) await pat.click();
		await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: String(c.opt.bars ?? 4), exact: true }).click();
		await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'With tail', exact: true }).click();
		for (const [n, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Instrument stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
			const box = d.getByRole('checkbox', { name: n });
			if (await box.count()) await box.setChecked(on);
		}
		const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
		fs.copyFileSync(await dl.path(), to);
		console.log('wrote', c.id);
	}
	fs.writeFileSync(path.join(DIR, 'clips.json'), JSON.stringify(clips.map((c) => ({ id: c.id, song: c.song })), null, 1));
	await b.close();
})();
