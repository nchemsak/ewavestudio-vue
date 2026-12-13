// Item 64's audition: the app renders every clip (the build with the ?style= switch served by
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is):
// npx tsx flavours.ts DIR, node roll.cjs DIR SEED, python3 cut.py DIR, node render.cjs DIR/cut
// Each clip's project (OUT/proj/ID.json) is opened (File → Open file) and exported with
// File → Export audio…: the chain, with the tail, the mix, not normalized: as the app plays it.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [OUT] = process.argv.slice(2);
const clips = JSON.parse(fs.readFileSync(path.join(OUT, 'clips.json'), 'utf8'));
fs.mkdirSync(path.join(OUT, 'wav'), { recursive: true });

async function fileMenu(p, item) {
	if (!(await p.getByRole('menuitem', { name: item }).isVisible())) await p.getByRole('button', { name: 'File ▾' }).click();
	await p.getByRole('menuitem', { name: item }).click();
}
// ONLY=regexp renders just the clips whose ids match
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
async function render(p, id) {
	const to = path.join(OUT, 'wav', id + '.wav');
	if ((only && !only.test(id)) || (!only && fs.existsSync(to))) return;
	await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
		name: id + '.json', mimeType: 'application/json', buffer: fs.readFileSync(path.join(OUT, 'proj', id + '.json')),
	});
	await p.waitForTimeout(1200);
	await fileMenu(p, 'Export audio…');
	const d = p.getByRole('dialog', { name: 'Export audio' });
	await d.getByRole('group', { name: 'Play' }).getByRole('button', { name: 'Chain', exact: true }).click();
	await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'With tail', exact: true }).click();
	for (const [name, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Machine stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
		const box = d.getByRole('checkbox', { name });
		if (await box.count()) await box.setChecked(on);
	}
	const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 240000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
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
	for (const c of clips) await render(p, c.id);
	await b.close();
})();
