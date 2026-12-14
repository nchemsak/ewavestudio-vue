// Item 41's audition: the app renders every version (`npm run build`, then
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is).
// node base.cjs BASE_JSON, then node render.cjs BASE_JSON OUT_DIR
// Every clip: 120 BPM, A minor, Drift holding Rise (Am C Em G) twice, the chain A A A A B B B B:
// Drift alone for 4 bars, then with the Drums (Kit, Four) for 4, the reverb pedal on (MIX 30 %,
// DECAY 2.2 s), Drift's Pedals 60 % into it, the Drums' 25 %; with the tail, the mix, not
// normalized: as the app plays it.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const CANDIDATES = require('./candidates.cjs');
const [BASE, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const base = JSON.parse(fs.readFileSync(BASE, 'utf8'));

function project(sound) {
	const j = JSON.parse(JSON.stringify(base));
	const d = j.data;
	d.drift.sound = { ...sound };
	// a sound sets every pattern's Pulse (item 40)
	d.patterns.slots = d.patterns.slots.map((slot) => slot && { tracks: [...slot.tracks.filter((t) => t.machine !== 'drift'),
		{ machine: 'drift', pulseMode: sound.pulseMode, pulseDepth: sound.pulseDepth }] });
	Object.assign(d.fx.reverb, { enabled: true, mix: 0.3, decay: 2.2 });
	d.drums.pedals = 0.25;
	j.projectId = 'audition-41-' + Math.random().toString(36).slice(2);
	return j;
}

async function fileMenu(p, item) {
	if (!(await p.getByRole('menuitem', { name: item }).isVisible())) await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: item }).click();
}
// ONLY=regexp renders just the clips whose names match
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
async function render(p, file, proj) {
	if (only && !only.test(file)) return;
	await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
		name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(proj)),
	});
	await p.waitForTimeout(1200);
	await fileMenu(p, 'Export audio…');
	const d = p.getByRole('dialog', { name: 'Export audio' });
	await d.getByRole('group', { name: 'Play' }).getByRole('button', { name: 'Chain', exact: true }).click();
	await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'With tail', exact: true }).click();
	for (const [name, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Instrument stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
		const box = d.getByRole('checkbox', { name });
		if (await box.count()) await box.setChecked(on);
	}
	const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
	const to = path.join(OUT, file + '.wav');
	fs.copyFileSync(await dl.path(), to);
	console.log('wrote', to);
}

(async () => {
	const b = await chromium.launch();
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
	const p = await ctx.newPage();
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto('http://localhost:4190/studio2/');
	await p.waitForTimeout(1500); // the kit and the worklets load
	for (const c of CANDIDATES) for (const [k, v] of Object.entries(c.versions)) await render(p, `${c.id}-${k}`, project(v.sound));
	await b.close();
})();
