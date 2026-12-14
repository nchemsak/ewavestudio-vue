// Item 65's audition: the app renders every clip (the app built and served by
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is):
// node render.cjs SONGS_DIR OUT_DIR
// SONGS_DIR holds three songs rolled for item 64's audition (house-deep, synthwave-outrun,
// lofi-lofi). Each is held on one pattern (the chain off) and exported for 4 bars with the tail,
// the mix, not normalized, through a candidate of the chopper: a switch the export engine reads
// (globalThis.__audition65, taken out once the maintainer has picked).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [SONGS, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });

// The song, its pattern (0–3: A–D)
const SONGS_USED = [['house-deep', 3], ['synthwave-outrun', 0], ['lofi-lofi', 2]];
// The clip, the candidate (none: the song as it is), 'pre' (the chopper before the pedals), drums dry
const CLIPS = [
	['ref', null],
	['gate-a', 'gate-a'], ['gate-a-pre', 'gate-a', { pre: true }], ['gate-b', 'gate-b'], ['gate-c', 'gate-c'],
	['gate-c-drums', 'gate-c', { drumsPedals: 0 }],
	['rep-a', 'rep-a'], ['rep-b', 'rep-b'], ['rep-c', 'rep-c'],
	['stop-a', 'stop-a'], ['stop-b', 'stop-b'], ['stop-c', 'stop-c'],
	['together', 'together'],
];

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
	const clips = [];
	for (const [song, slot] of SONGS_USED) {
		for (const [name, cand, opt = {}] of CLIPS) {
			const id = `${song}--${name}`;
			const to = path.join(OUT, id + '.wav');
			clips.push({ id, song, clip: name });
			if (only ? !only.test(id) : fs.existsSync(to)) continue;
			const j = JSON.parse(fs.readFileSync(path.join(SONGS, song + '.json'), 'utf8'));
			j.data.patterns.chainOn = false;
			j.data.patterns.current = slot;
			if (opt.drumsPedals != null) j.data.drums.pedals = opt.drumsPedals;
			j.projectId = 'audition-65-' + Math.random().toString(36).slice(2);
			await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
				name: id + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(j)),
			});
			await p.waitForTimeout(1200);
			await p.evaluate((a) => { globalThis.__audition65 = a; }, cand ? { c: cand, pre: !!opt.pre } : undefined);
			await fileMenu(p, 'Export audio…');
			const d = p.getByRole('dialog', { name: 'Export audio' });
			const pat = d.getByRole('group', { name: 'Play' }).getByRole('button', { name: 'Pattern', exact: true });
			if (await pat.count()) await pat.click();
			await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '4', exact: true }).click();
			await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'With tail', exact: true }).click();
			for (const [n, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Machine stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
				const box = d.getByRole('checkbox', { name: n });
				if (await box.count()) await box.setChecked(on);
			}
			const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), d.getByRole('button', { name: 'Export', exact: true }).click()]);
			fs.copyFileSync(await dl.path(), to);
			console.log('wrote', to);
		}
	}
	fs.writeFileSync(path.join(OUT, 'clips.json'), JSON.stringify(clips, null, 1));
	await b.close();
})();
