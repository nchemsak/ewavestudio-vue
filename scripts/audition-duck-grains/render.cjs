// Item 39's audition, part 1: the app renders every clip (`npm run build`, then
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is). A record: the
// switch it set (globalThis.__audition39) was taken out of the export engine once the maintainer
// had picked, so it now renders the app as it is.
// node base.cjs BASE_JSON, then node render.cjs BASE_JSON OUT_DIR
// The candidates were (duck today | new | new-reverb; grains today | grid32 | grid64 | fineEven |
// spin1 | spin2 | spinChord | bounce2 | rise2).
// Every clip: 120 BPM, A minor, Drift on Strings held steady (its Swell off), the bars Am Am C G,
// the reverb pedal on (MIX 30 %, DECAY 2.2 s), Drift's Pedals 60 % into it, the Drums machine on
// Kit and Four (a kick every beat) at Pedals 25 %; 4 bars with the tail, the mix, not normalized.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [BASE, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const base = JSON.parse(fs.readFileSync(BASE, 'utf8'));
const URL = 'http://localhost:4190/studio2/';

const AM = [true, true, true, false, false, false], C = [false, true, true, true, false, false], G = [false, false, false, true, true, true];
const NONE = [false, false, false, false, false, false];
function project({ drumsMuted = false, pulse = 'off', depth = 0.7, particle = 0, grain = 'fine' }) {
	const j = JSON.parse(JSON.stringify(base));
	const d = j.data;
	Object.assign(d.drift.sound, { motionDepth: 0, pulseMode: pulse, pulseDepth: depth, particle, grain });
	d.drift.length = 4;
	d.drift.chords = [AM, AM, C, G, NONE, NONE, NONE, NONE];
	Object.assign(d.fx.reverb, { enabled: true, mix: 0.3, decay: 2.2 });
	d.drums.pedals = 0.25;
	d.drums.muted = drumsMuted;
	j.projectId = 'audition-39-' + Math.random().toString(36).slice(2);
	return j;
}

async function fileMenu(p, item) {
	if (!(await p.getByRole('menuitem', { name: item }).isVisible())) await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: item }).click();
}
// ONLY=regexp renders just the clips whose names match
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
async function render(p, file, proj, audition) {
	if (only && !only.test(file)) return;
	await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
		name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(proj)),
	});
	await p.waitForTimeout(1200);
	await p.evaluate((a) => { globalThis.__audition39 = a; }, audition);
	await fileMenu(p, 'Export audio…');
	const d = p.getByRole('dialog', { name: 'Export audio' });
	await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '4', exact: true }).click();
	await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'With tail', exact: true }).click();
	for (const [name, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Instrument stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
		const box = d.getByRole('checkbox', { name });
		if (await box.count()) await box.setChecked(on);
	}
	const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
	const to = path.join(OUT, file + '.wav');
	fs.copyFileSync(await dl.path(), to);
	console.log('wrote', to);
}

(async () => {
	const b = await chromium.launch();
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
	const p = await ctx.newPage();
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto(URL);
	await p.waitForTimeout(1500); // the kit and the worklets load

	// Duck: with the drums at Depth 50 %, and Drift alone (the drums muted: a ghost kick) at 100 %
	await render(p, 'duck-ref', project({}), {});
	for (const v of ['today', 'new', 'new-reverb']) {
		await render(p, `duck-${v}-drums`, project({ pulse: 'duck', depth: 0.5 }), { duck: v });
		await render(p, `duck-${v}-alone`, project({ pulse: 'duck', depth: 1, drumsMuted: true }), { duck: v });
	}
	// Wave ↔ particle: Drift alone, Fine at 70 %, Drops (Spin) at 100 %
	await render(p, 'grain-ref', project({ drumsMuted: true }), {});
	for (const v of ['today', 'grid32', 'grid64', 'fineEven']) await render(p, `fine-${v}`, project({ drumsMuted: true, particle: 0.7, grain: 'fine' }), { grains: v });
	for (const v of ['today', 'spin1', 'spin2', 'spinChord', 'bounce2', 'rise2']) await render(p, `spin-${v}`, project({ drumsMuted: true, particle: 1, grain: 'drops' }), { grains: v });
	// The same with the drums, to hear the grains against the beat
	for (const v of ['today', 'grid32', 'grid64', 'fineEven']) await render(p, `fine-${v}-drums`, project({ particle: 0.7, grain: 'fine' }), { grains: v });
	for (const v of ['today', 'spin1', 'spin2', 'spinChord', 'bounce2', 'rise2']) await render(p, `spin-${v}-drums`, project({ particle: 1, grain: 'drops' }), { grains: v });
	await b.close();
})();
