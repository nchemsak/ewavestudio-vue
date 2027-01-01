// Item 87's audition (a copy of items 69's, 76's and 82's): the app renders every clip (the app built
// and served by `npx vite preview --port 4190`): node render.cjs DIR
// DIR/clips.json lists { id, proj, play: 'chain' | 'pattern', bars?, stems? }: each clip's project
// (a path, relative to DIR) is opened (File -> Open file) and exported with File -> Export audio...:
// the chain (or the pattern showing, `bars` bars), with the tail, the mix (and with `stems` the
// instrument stems: a zip), not normalized: as the app plays it. ONLY=regexp renders just the
// clips whose ids match (again, if they exist); PART=0/4 a quarter of them; PORT=, QUERY= (for the address: ?amb87, the
// crickets and thunder evened).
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
	const to = path.join(OUT, c.id + (c.stems ? '.zip' : '.wav'));
	if ((only && !only.test(c.id)) || (!only && fs.existsSync(to))) return;
	await p.locator('input[type="file"][accept*="json"]').setInputFiles({
		name: c.id + '.json', mimeType: 'application/json', buffer: fs.readFileSync(path.join(DIR, c.proj)),
	});
	await p.waitForTimeout(1200);
	await fileMenu(p, 'Export audio or MIDI…');
	const d = p.getByRole('dialog', { name: 'Export audio' });
	await d.waitFor(); // (its chunk, the first time)
	const play = d.getByRole('group', { name: 'Play' });
	if (await play.count()) {
		await play.getByRole('button', { name: c.play === 'chain' ? 'Song' : /^Pattern/ }).click();
	}
	if (c.play !== 'chain' && c.bars) await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: String(c.bars), exact: true }).click();
	await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'As a song', exact: true }).click();
	for (const [name, on] of [[/^Mix/, true], [/^Pedal stems/, false], [/^Instrument stems/, !!c.stems], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
		const box = d.getByRole('checkbox', { name });
		if (await box.count()) await box.setChecked(on);
	}
	const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 1200000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
	fs.copyFileSync(await dl.path(), to);
	console.log('wrote', to);
}

(async () => {
	const b = await chromium.launch();
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 } });
	const p = await ctx.newPage();
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto('http://localhost:' + (process.env.PORT ?? 4190) + '/studio2/' + (process.env.QUERY ? '?' + process.env.QUERY : ''));
	await p.waitForTimeout(1500); // the kit and the worklets load
	const [part, of] = (process.env.PART ?? '0/1').split('/').map(Number); // PART=k/n: every n-th clip, from the k-th
	for (const [i, c] of clips.entries()) if (i % of === part) await render(p, c);
	await b.close();
})();
