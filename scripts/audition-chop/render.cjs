// Item 65's audition: the app renders every clip (the app built and served by
// `npx vite preview --port 4190`; run with NODE_PATH set to where playwright is):
// node render.cjs SONGS_DIR OUT_DIR
// SONGS_DIR holds three songs rolled for item 64's audition (house-deep, synthwave-outrun,
// lofi-lofi). Each is held on one pattern (the chain off) and exported for 4 bars with the tail,
// the mix, not normalized, through Chop as the maintainer picked it (before the pedals), set in
// the project file (its `chop` group). The audition itself rendered more candidates through a
// switch the export engine read until the picks were built: a fill on the last beat (rep-a),
// the chopper after the pedals, and all of them together; they're in git history (item 65).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const [SONGS, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });

// The song, its pattern (0–3: A–D)
const SONGS_USED = [['house-deep', 3], ['synthwave-outrun', 0], ['lofi-lofi', 2]];
// The clip, Chop's settings (none: the song as it is), drums dry
const on = (cut, fill = 'off', every = 4) => ({ enabled: true, cut, fill, every, depth: 1 });
const CLIPS = [
	['ref', null],
	['gate-a', on('1/16')], ['gate-b', on('1/8')], ['gate-c', on('trance')],
	['gate-c-drums', on('trance'), { drumsPedals: 0 }],
	['rep-b', on('off', 'roll', 4)], ['rep-c', on('scatter')],
	['stop-a', on('off', 'stop', 2)], ['stop-b', on('off', 'brake', 2)], ['stop-c', on('off', 'spin', 2)],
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
		for (const [name, chop, opt = {}] of CLIPS) {
			const id = `${song}--${name}`;
			const to = path.join(OUT, id + '.wav');
			clips.push({ id, song, clip: name });
			if (only ? !only.test(id) : fs.existsSync(to)) continue;
			const j = JSON.parse(fs.readFileSync(path.join(SONGS, song + '.json'), 'utf8'));
			j.data.patterns.chainOn = false;
			j.data.patterns.current = slot;
			if (opt.drumsPedals != null) j.data.drums.pedals = opt.drumsPedals;
			j.data.chop = chop ?? { enabled: false };
			j.projectId = 'audition-65-' + Math.random().toString(36).slice(2);
			await p.locator('input[type="file"][accept="application/json"]').setInputFiles({
				name: id + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(j)),
			});
			await p.waitForTimeout(1200);
			await fileMenu(p, 'Export audio…');
			const d = p.getByRole('dialog', { name: 'Export audio' });
			const pat = d.getByRole('group', { name: 'Play' }).getByRole('button', { name: 'Pattern', exact: true });
			if (await pat.count()) await pat.click();
			await d.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '4', exact: true }).click();
			await d.getByRole('group', { name: 'Ending' }).getByRole('button', { name: 'With tail', exact: true }).click();
			for (const [n, on] of [[/^Mix/, true], [/^Effects stems/, false], [/^Instrument stems/, false], [/^MIDI file/, false], [/^One-shot at/, false], [/^Normalize/, false]]) {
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
