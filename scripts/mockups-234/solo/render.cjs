// render.cjs DIR: items 87's renderer, with each clip's `aud` handed to the patched export (patch.py), and the kits loaded first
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
	await p.waitForTimeout(700);
	await p.evaluate((a) => { window.__solo = a; }, c.aud ?? null);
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
	const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 150000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
	fs.copyFileSync(await dl.path(), to);
	console.log('wrote', to);
}

(async () => {
	const b = await chromium.launch();
	const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1000 } });
	const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('ERROR', m.text().slice(0, 300)));
	await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await p.goto('http://localhost:' + (process.env.PORT ?? 4190) + '/studio2/' + (process.env.QUERY ? '?' + process.env.QUERY : ''));
	await p.waitForTimeout(1500); // the kit and the worklets load
	if (clips.some((c) => c.aud?.kit)) await p.evaluate(async () => {
		window.__kits = {};
		for (const k of ['real', 'code']) {
			const [idx, bin] = await Promise.all([fetch(`aud/${k}.json`).then((r) => r.json()), fetch(`aud/${k}.bin`).then((r) => r.arrayBuffer())]), pcm = new Int16Array(bin);
			const buf = ([at, n, s]) => { const b = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: 48000 }); for (const c of [0, 1]) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = pcm[at / 2 + i * 2 + c] / 32767 * s; } return b; };
			window.__kits[k] = Object.fromEntries(Object.entries(idx).map(([d, ts]) => [d, ts.map((t) => ({ hard: t.hard, close: buf(t.close), room: buf(t.room) }))]));
		}
	});
	const [part, of] = (process.env.PART ?? '0/1').split('/').map(Number); // PART=k/n: every n-th clip, from the k-th
	for (const [i, c] of clips.entries()) if (i % of === part) await render(p, c);
	await b.close();
})();
