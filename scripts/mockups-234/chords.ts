import { rollSong, partName } from '../../src/lib/patterns/song';
import { RECIPES, flavorById, styleScale } from '../../src/lib/styles/recipes';
import { ALL_STYLES, flavorsOf } from '../../src/lib/styles/styles';
import { bestCapo, chordOf, shapeFor, isEasy, CHORD_NOTES, STRINGS, SIMPLER, type GuitarShape, type ChordAt } from '../../src/lib/guitar';
const seeded = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mod12 = (n: number) => ((n % 12) + 12) % 12;
// The easiest way to play a chord without a barre of more than two strings: on the top three or four strings, no fret
// past the 7th, at most three frets wide, at most three fingers, every note one of the chord's and its third among them
export function small(ch: ChordAt) {
	const q = SIMPLER[ch.quality] ?? ch.quality, pcs = CHORD_NOTES[q]!.map((n) => mod12(ch.pc + n)), need = pcs.slice(0, Math.min(3, pcs.length));
	if (pcs.length > 3) need.splice(2, 1, pcs[3]!); // (a seventh rather than the fifth)
	const out: { f: (number | null)[]; cost: number; fingers: number }[] = [];
	const opts = STRINGS.map((o) => Array.from({ length: 11 }, (_, f) => f).filter((f) => pcs.includes(mod12(o + f))));
	for (const from of [2, 3]) {
		const walk = (s: number, f: (number | null)[]) => {
			if (s === 6) {
				const on = f.filter((x): x is number => !!x), lo = Math.min(...on), hi = Math.max(...on);
				const have = new Set(f.flatMap((x, i) => (x == null ? [] : [mod12(STRINGS[i]! + x)])));
				if (!need.every((p) => have.has(p)) || (on.length && hi - lo > 2)) return;
				// one finger over neighbours at the lowest fret, two or three strings
				const low = f.map((x, i) => (x === lo ? i : -1)).filter((i) => i >= 0), bar = low.length > 1 && low[low.length - 1]! - low[0]! === low.length - 1 && !f.slice(low[0]!).includes(0);
				const fingers = bar ? on.length - low.length + 1 : on.length;
				if (fingers > 3) return;
				out.push({ f, fingers, cost: hi * 1 + fingers * 1.2 + (bar ? low.length * .9 : 0) + (from === 3 ? 1.2 : 0) + (hi - lo) * .5 + (f.find((x) => x != null) !== undefined && mod12(STRINGS[from]! + f[from]!) === ch.pc ? -.8 : 0) });
				return;
			}
			if (s < from) return walk(s + 1, [...f, null]);
			for (const x of opts[s]!) walk(s + 1, [...f, x]);
		};
		walk(0, []);
	}
	return out.sort((a, b) => a.cost - b.cost)[0] ?? null;
}
const IDS = ALL_STYLES.flatMap(flavorsOf).map((f) => f.id).filter((id) => RECIPES[id]);
const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const tally = (keys: string[], rolls: number) => { let n = 0, open = 0, capoOpen = 0, changes = 0, hardChords = 0, all = 0; const names = new Map<string, number>();
	for (const id of IDS) for (let k = 0; k < rolls; k++) for (const key of keys) { const r = seeded(k * 977 + id.length * 31 + id.charCodeAt(3)), rc = flavorById(id)!.recipe; const scale = styleScale(rc, r); const plan = rollSong(scale, r, { forms: rc.forms, changing: true } as any);
		const u = [...new Set(plan.parts.flatMap((p) => (p ? [partName(p, key, scale).replace('°', 'dim')] : [])))], cs = u.flatMap((x) => chordOf(x) ?? []); if (!cs.length) continue;
		const capo = bestCapo(cs), barre = (c: ChordAt, at: number) => !!shapeFor(c, at)?.barre || !isEasy(shapeFor(c, at));
		n++; if (!cs.some((c) => barre(c, 0))) open++; if (!cs.some((c) => barre(c, capo))) capoOpen++; all += cs.length; hardChords += cs.filter((c) => barre(c, 0)).length; for (const x of u) { const c = chordOf(x); if (c && barre(c, 0)) names.set(x, (names.get(x) ?? 0) + 1); } }
	return { songs: n, 'no barre as it is': (100 * open / n).toFixed(0) + '%', 'with the capo': (100 * capoOpen / n).toFixed(0) + '%', 'chords that are hard': (100 * hardChords / all).toFixed(0) + '%', hardest: [...names].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([a, b]) => `${a} ${b}`).join(', ') }; };

const miss = new Map<string, number>(); let songs = 0, ok = 0, most = 0; const f = [0, 0, 0, 0, 0];
for (const id of IDS) for (let k = 0; k < 2; k++) for (const key of KEYS) { const r = seeded(k * 977 + id.length * 31 + id.charCodeAt(3)), rc = flavorById(id)!.recipe; const scale = styleScale(rc, r); const plan = rollSong(scale, r, { forms: rc.forms, changing: true } as any);
	const u = [...new Set(plan.parts.flatMap((p) => (p ? [partName(p, key, scale).replace('°', 'dim')] : [])))]; if (!u.some((x) => chordOf(x))) continue; songs++; let all = true;
	for (const x of u) { const c = chordOf(x); if (!c || isEasy(shapeFor(c, 0))) continue; const s = small(c); if (!s) { all = false; miss.set(x, (miss.get(x) ?? 0) + 1); } else { f[s.fingers]!++; most = Math.max(most, ...s.f.map((v) => v ?? 0)); } } if (all) ok++; }
console.log(songs, 'songs in all twelve keys;', ok, 'with no full barre;', 'without a small shape:', [...miss], 'fingers', f, 'highest fret', most);
