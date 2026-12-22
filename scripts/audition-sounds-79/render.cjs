// Item 79's audition: the app renders every clip (the app built with the audition code and
// served by `npx vite preview --port 4190`): node render.cjs DIR
// DIR/clips.json (clips.py's): each clip's project opened (File → Open file), the switch set to
// its `aud` (globalThis.__audition79, which the export reads), and exported with File → Export
// audio…: the chain (or the pattern showing, `bars` bars), with the tail, the mix, not
// normalized: as the app plays it. ONLY=regexp renders just those clips; FORCE=1 again if they exist.
// As item 76's render.cjs (scripts/audition-roll-song-3).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [DIR] = process.argv.slice(2);
const clips = JSON.parse(fs.readFileSync(path.join(DIR, 'clips.json'), 'utf8'));
const OUT = path.join(DIR, 'wav');
fs.mkdirSync(OUT, { recursive: true });

async function fileMenu(p, item) {
	if (!(await p.getByRole('menuitem', { name: item }).isVisible())) await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: item }).click();
}
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
async function render(p, c) {
	const to = path.join(OUT, c.id + '.wav');
	if ((only && !only.test(c.id)) || (!process.env.FORCE && fs.existsSync(to))) return;
	await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
		name: c.id + '.json', mimeType: 'application/json', buffer: fs.readFileSync(path.join(DIR, c.proj)),
	});
	await p.waitForTimeout(1200);
	await p.evaluate((a) => { globalThis.__audition79 = a; }, c.aud ?? {});
	await fileMenu(p, 'Export audio…');
	const d = p.getByRole('dialog', { name: 'Export audio' });
	const play = d.getByRole('group', { name: 'Play' });
	if (await play.count()) await play.getByRole('button', { name: c.play === 'chain' ? 'Chain' : /^Pattern/ }).click();
	if (c.play !== 'chain' && c.bars) await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: String(c.bars), exact: true }).click();
	await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'With tail', exact: true }).click();
	for (const [name, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Instrument stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
		const box = d.getByRole('checkbox', { name });
		if (await box.count()) await box.setChecked(on);
	}
	const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 1200000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
	fs.copyFileSync(await dl.path(), to);
	console.log('wrote', c.id);
}

(async () => {
	const b = await chromium.launch();
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
	const p = await ctx.newPage();
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto('http://localhost:4190/studio2/');
	await p.waitForTimeout(1500); // the kit and the worklets load
	for (const c of clips) await render(p, c);
	await b.close();
})();
