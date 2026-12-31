// A song's chords for the mockups: copied to src/, then WORK=FOLDER npx vitest run src/data.test.ts reads
// WORK/proj/<id>.json (songs saved from the app) and writes WORK/data.json
import { it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { partName, partPcs } from './lib/patterns/song';
import { slotPartsFrom } from './lib/patterns/songParts';
import { chainBarSlots, chainFrom, repeatsFrom } from './lib/patterns/slots';
import { bestCapo, chordOf, shapeFor, soloNotes } from './lib/guitar';
import { NOTE_TO_SEMITONE } from './lib/melody/theory';

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
it('the songs', () => {
	const out: any = {};
	for (const id of ['lofi1', 'pop1']) {
		const d = JSON.parse(readFileSync(`${process.env.WORK}/proj/${id}.json`, 'utf8')).data, root = d.melody.keyRoot, scale = d.melody.keyScale;
		const parts = slotPartsFrom(d.patterns.songParts), bars = chainBarSlots(chainFrom(d.patterns.chain), repeatsFrom(d.patterns.chainRepeats));
		const names = parts.map((p) => (p ? partName(p, root, scale) : ''));
		const uniq = [...new Set(bars.map((b) => names[b]!))], capo = bestCapo(uniq.map((n) => chordOf(n)!)), chords: any = {};
		for (const n of uniq) {
			const c = chordOf(n)!, p = parts[names.indexOf(n)]!;
			chords[n] = { 0: { name: n, ...shapeFor(c, 0) }, ...(capo ? { [capo]: { name: NAMES[(c.pc - capo + 12) % 12] + c.quality, ...shapeFor(c, capo) } } : {}),
				solo: soloNotes(NOTE_TO_SEMITONE[root]!, scale, partPcs(p, root, scale), 12).map((x) => [x.string, x.fret, x.root ? 2 : x.chord ? 1 : 0]) };
		}
		out[id] = { bpm: d.transport.tempo, key: root, scale, capo, bars: bars.map((b) => names[b]), chords };
	}
	writeFileSync(`${process.env.WORK}/data.json`, JSON.stringify(out));
});
