// songs.cjs OUT LIST.json [PART]: rolls (or opens) each song of a list in the copy served on 4191 and exports its mix.
// LIST: { id, flavor, style, seed } or { id, proj }, with `bars` (the pattern showing, so many bars), `query` and `set`, a
// function's body that changes the project (d) first
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [OUT, LIST, PART = '0/1'] = process.argv.slice(2), [part, of] = PART.split('/').map(Number);
const list = JSON.parse(fs.readFileSync(LIST, 'utf8')).filter((_, i) => i % of === part);
const menu = async (p, name) => { await p.getByRole('button', { name: /^File/ }).first().click(); await p.getByRole('menuitem', { name }).click(); };
const open = async (p, name, json) => { await p.locator('input[type="file"][accept*="json"]').first().setInputFiles({ name: name + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) }); await p.waitForTimeout(900); };
const song = async (p) => { await p.keyboard.press('Escape'); await p.getByRole('button', { name: /^File/ }).first().click(); const files = p.getByRole('menuitem', { name: /^Files|files/ }); const one = p.getByRole('menuitem', { name: 'Download this song' }); if (!(await one.isVisible())) await files.first().click(); const [d] = await Promise.all([p.waitForEvent('download'), one.click()]); return JSON.parse(fs.readFileSync(await d.path(), 'utf8')); };
(async () => {
	const b = await chromium.launch();
	for (const c of list) {
		const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1600, height: 1200 }, serviceWorkers: 'block' }), p = await ctx.newPage(); p.setDefaultTimeout(15000);
		p.on('dialog', (d) => d.accept()); p.on('pageerror', (e) => console.log(c.id, 'ERR', e.message));
		await p.addInitScript(() => { localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:tour', 'done'); let a = 1; window.__seed = (s) => { a = s >>> 0; };
			Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
		await p.goto(`http://localhost:4191/studio2/?flavor=${c.flavor ?? ''}${c.query ? '&' + c.query : ''}`); await p.waitForTimeout(1200);
		let proj = c.proj ? JSON.parse(fs.readFileSync(path.join(OUT, c.proj), 'utf8')) : null;
		if (!proj) {
			const fresh = await song(p); fresh.data.patterns = { ...(fresh.data.patterns ?? {}), style: c.style, styleFlavor: '' }; await open(p, 'x', fresh);
			await p.evaluate((s) => window.__seed(s), c.seed); await p.getByRole('button', { name: /^Roll a song/ }).first().click(); await p.waitForTimeout(2500); proj = await song(p);
		}
		if (c.set) { new Function('d', c.set)(proj.data); }
		fs.writeFileSync(path.join(OUT, c.id + '.json'), JSON.stringify(proj)); await open(p, c.id, proj);
		await menu(p, /^Export audio/); const d = p.getByRole('dialog', { name: 'Export audio' }); await d.waitFor();
		const play = d.getByRole('group', { name: 'Play' }); if (await play.count()) await play.getByRole('button', { name: c.bars ? /^Pattern/ : 'Song' }).click();
		if (c.bars) await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: String(c.bars), exact: true }).click();
		await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'As a song', exact: true }).click();
		for (const [name, on] of [[/^Mix/, true], [/^Pedal stems/, false], [/^Instrument stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) { const box = d.getByRole('checkbox', { name }); if (await box.count()) await box.setChecked(on); }
		const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 300000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
		fs.copyFileSync(await dl.path(), path.join(OUT, c.id + '.wav')); console.log(c.id, 'ok', proj.data.tempo ?? JSON.stringify(proj.data.transport ?? '').slice(0, 80)); await ctx.close();
	}
	await b.close();
})().catch((e) => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
