// Item 68's audition: the app renders every clip (the app built and served by
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is):
// node roll.cjs DIR 68 <the songs below>, node render_snares.mjs DIR, node render.cjs DIR
// Each clip: a song rolled in its style (DIR/proj/<song>.json; the fresh project for a hit alone)
// held on one pattern (the chain off), changed as the clip says, opened (File → Open file) and
// exported with File → Export audio…: 4 bars with the tail (2 for a hit alone), the mix, not
// normalized: as the app plays it. `globalThis.__audition68` names the clip's Snap, Shimmer or
// master candidate (src/audio/audition68.ts) while it exports. A candidate snare goes into the
// song's snare slot (Drums slot 2) as a kept sound, with the slot's Tune, Decay and Level as the
// song rolled them. ONLY=regexp renders just the clips whose ids match (again, if they exist).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [DIR] = process.argv.slice(2);
const OUT = path.join(DIR, 'wav');
fs.mkdirSync(OUT, { recursive: true });
const snares = JSON.parse(fs.readFileSync(path.join(DIR, 'snares.json'), 'utf8'));
// The master candidates' gain into the limiter (dB), chosen from the songs' loudness as they are
// (make_page.py measures it: about −14 LUFS for A and B, −16 for C)
const GAIN = JSON.parse(process.env.MASTER_GAIN ?? '{"a":0,"b":0,"c":0}');

const CANDIDATES = ['crack', 'piccolo', 'big', 'clapsnare'];
// Each candidate turned down to the kit Snare's loudness (dB: the hit alone at −1 dBFS peak, as the
// kit keeps its sounds, measured −23.5, −24.0, −20.1 and −24.7 LUFS against the Snare's −28.0), so
// the songs differ by the crack, not the level. A slot's Level does the same in the app.
const MATCH_DB = { crack: -4.5, piccolo: -4.0, big: -7.9, clapsnare: -3.3 };
function turnedDown(s, db) {
	const b = Buffer.from(s.data, 'base64');
	const g = Math.pow(10, db / 20);
	for (let i = 0; i < b.length; i += 2) b.writeInt16LE(Math.round(b.readInt16LE(i) * g), i);
	return { ...s, data: b.toString('base64') };
}
const clips = [];
const add = (id, song, slot, mods = {}, aud = null, opt = {}) => clips.push({ id, song, slot, mods, aud, opt });
// The snares: alone (beats 2 and 4, the second softer), then in three songs
for (const s of ['ref', 'clap', ...CANDIDATES]) add(`alone--${s}`, 'fresh', 0, { alone: true, snare: s === 'ref' ? null : s === 'clap' ? 'kit:clap' : s }, null, { bars: 2 });
for (const k of ['a', 'b']) for (const s of ['ref', 'clap']) add(`alone--${s}-snap-${k}`, 'fresh', 0, { alone: true, snare: s === 'clap' ? 'kit:clap' : null }, { snap: { slot: 1, kind: k } }, { bars: 2 });
for (const song of ['pop-synthpop', 'dnb-liquid', 'trap-trap']) {
	add(`${song}--ref`, song, 0);
	for (const s of CANDIDATES) add(`${song}--${s}`, song, 0, { snare: s });
	for (const k of ['a', 'b']) add(`${song}--snap-${k}`, song, 0, {}, { snap: { slot: 1, kind: k } });
}
// The master switch
for (const [song, slot] of [['synthwave-outrun', 0], ['house-deep', 0], ['trance-uplifting', 0], ['lofi-lofi', 1], ['trap-trap', 0]]) {
	add(`${song}--master-off`, song, slot);
	for (const k of ['a', 'b', 'c']) add(`${song}--master-${k}`, song, slot, {}, { master: k, masterGainDb: GAIN[k] });
}
// Shimmer: the reverb's mix at least 35 %, REV off (Shimmer is a mode beside it)
for (const [song, slot] of [['ambient-float', 0], ['trance-uplifting', 0], ['synthwave-outrun', 0]]) {
	add(`${song}--shimmer-off`, song, slot, { shimmer: true });
	for (const k of ['a', 'b', 'c']) add(`${song}--shimmer-${k}`, song, slot, { shimmer: true }, { shimmer: k });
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
	if (c.mods.snare && c.mods.snare.startsWith('kit:')) d.drums.slots[1].sound = c.mods.snare;
	else if (c.mods.snare) {
		const s = turnedDown(snares[c.mods.snare], MATCH_DB[c.mods.snare]);
		d.drums.kept = [...(d.drums.kept ?? []), { id: 'kept:68', name: c.mods.snare, data: s.data, sampleRate: s.sampleRate }];
		d.drums.slots[1].sound = 'kept:68';
	}
	if (c.mods.shimmer) {
		d.fx.reverb.enabled = true;
		d.fx.reverb.reverse = false;
		d.fx.reverb.mix = Math.max(0.35, d.fx.reverb.mix);
	}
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
		await p.evaluate((a) => { globalThis.__audition68 = a; }, c.aud);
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
		await p.evaluate(() => { globalThis.__audition68 = null; });
		console.log('wrote', c.id);
	}
	fs.writeFileSync(path.join(DIR, 'clips.json'), JSON.stringify(clips.map((c) => ({ id: c.id, song: c.song })), null, 1));
	await b.close();
})();
