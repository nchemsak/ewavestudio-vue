// Item 36's audition, part 2: the app renders the material (`npm run build`, then
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is):
// node render_app.cjs SOURCES_DIR OUT_DIR
// - mix: Synth (Keys, Tresillo), Bass (Acid, Walk), Drums (Kit, Backbeat), 4 bars looped: the mix
//   and each machine's stem (Spiral and Collider are worked on these, make_audition.py)
// - drift: Drift alone (Strings, Rise), 4 bars with the tail (Wave ↔ particle)
// - psi-*: Tresillo on the Sample wave, the sample one of make_sources.py's psi waves
// - chirp-*: the Drums machine with a chirp kept as a drum, in a beat
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [SRC, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const sources = JSON.parse(fs.readFileSync(path.join(SRC, 'sources.json'), 'utf8'));
const URL = 'http://localhost:4190/studio2/';

async function open(b) {
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
	const p = await ctx.newPage();
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto(URL);
	await p.waitForTimeout(1500); // the kit and the worklets load
	return { ctx, p };
}
const preset = (p, name) => p.locator('.ds-transport').getByRole('button', { name, exact: true }).click();
async function fileMenu(p, item) {
	if (!(await p.getByRole('menuitem', { name: item }).isVisible())) await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: item }).click();
}
async function projectJson(p) {
	await p.waitForTimeout(700);
	const [dl] = await Promise.all([p.waitForEvent('download'), fileMenu(p, 'Export file')]);
	return JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
}
async function importJson(p, project) {
	project.projectId = 'audition-' + Date.now();
	await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
		name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
	});
	await p.waitForTimeout(1500);
}
async function exportAudio(p, file, { bars = 4, ending = 'Loop', machineStems = false }) {
	await fileMenu(p, 'Export audio…');
	const d = p.getByRole('dialog', { name: 'Export audio' });
	await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: String(bars), exact: true }).click();
	await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: ending, exact: true }).click();
	for (const [name, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Instrument stems/, machineStems], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
		const box = d.getByRole('checkbox', { name });
		if (await box.count()) await box.setChecked(on);
	}
	const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
	const to = path.join(OUT, file + (dl.suggestedFilename().endsWith('.zip') ? '.zip' : '.wav'));
	fs.copyFileSync(await dl.path(), to);
	console.log('wrote', to);
}
const steps = (...k) => Array.from({ length: 16 }, (_, i) => k.includes(i));
const row = (st, v = 1) => ({ steps: st, velocities: Array(16).fill(v) });

(async () => {
	const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

	// The pattern with three machines
	{
		const { ctx, p } = await open(b);
		await preset(p, 'Keys'); await preset(p, 'Tresillo');
		await p.getByRole('button', { name: 'Show Bass' }).click(); await preset(p, 'Acid'); await preset(p, 'Walk');
		await p.getByRole('button', { name: 'Show Drums' }).click(); await preset(p, 'Kit'); await preset(p, 'Backbeat');
		await exportAudio(p, 'mix', { machineStems: true });
		await ctx.close();
	}
	// Drift alone
	{
		const { ctx, p } = await open(b);
		await p.getByRole('button', { name: 'Show Drift' }).click(); await preset(p, 'Strings'); await preset(p, 'Rise');
		await exportAudio(p, 'drift', { ending: 'With tail' });
		await ctx.close();
	}
	// psi on the Sample wave
	for (const name of ['psi-harmonic', 'psi-double', 'psi-barrier']) {
		const { ctx, p } = await open(b);
		await preset(p, 'Tresillo');
		const project = await projectJson(p);
		const d = project.data;
		d.synth.sample = sources[name];
		d.synth.sampleLength = 0.45;
		d.selectedWaveform = 'sample';
		const lane = d.instruments.find((i) => i.name === 'synth-voice');
		lane.waveforms = Array(16).fill('sample');
		for (const s of d.patterns.slots) for (const t of (s?.tracks ?? [])) if (t.machine === 'rhythm') t.waveforms = Array(16).fill('sample');
		await importJson(p, project);
		await exportAudio(p, name, { bars: 2, ending: 'With tail' });
		await ctx.close();
	}
	// Chirps kept as drums, in a beat: the bloop as the kick, the swoop into each bar's downbeat, the zap on off-beats
	for (const [name, slot, hits] of [['chirp-bloop', 0, [0, 8, 10]], ['chirp-swoop', 2, [12]], ['chirp-zap', 2, [6, 14]]]) {
		const { ctx, p } = await open(b);
		const project = await projectJson(p);
		const d = project.data;
		d.drums.kept = [{ id: 'kept:1', name: 'Chirp', ...sources[name] }];
		d.drums.slots[slot].sound = 'kept:1';
		const rows = [row(steps(0, 8, 10)), row(steps(4, 12)), row(steps()), row(steps(0, 2, 4, 6, 8, 10, 12, 14), 0.6)];
		rows[slot] = row(steps(...hits));
		d.drums.lane.rows = rows;
		for (const s of d.patterns.slots) if (s) s.tracks = s.tracks.map((t) => (t.machine === 'drums' ? { machine: 'drums', rows } : t));
		await importJson(p, project);
		await exportAudio(p, name, { bars: 2, ending: 'With tail' });
		await ctx.close();
	}
	await b.close();
})();
