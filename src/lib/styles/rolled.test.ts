import { describe, expect, it } from 'vitest';
import { rolledBefore, rolledFrom, rolledParts, rolledText, rolledUnder } from './rolled';
import { ANY_STYLE, STYLES } from './styles';

describe('what was rolled, in words (item 92)', () => {
	it('is a style, its kind and the form, and comes apart again; in Any only the form', () => {
		const line = rolledText('Daydream', 'Gaze', 'Four chords');
		expect(line).toBe('Daydream · Gaze: Four chords');
		expect(rolledParts(line)).toEqual({ style: 'Daydream', kind: 'Gaze', more: 'Four chords' });
		expect(rolledText('', 'Four chords')).toBe('Four chords');
		expect(rolledParts('Four chords')).toEqual({ style: '', kind: 'Four chords', more: '' });
		// A Mash-up says what it's made of
		const mash = rolledText('Experimental', 'Mash-up', 'drums from Dub, bass from Acid, synth from Gaze, Drift from Dub');
		expect(rolledParts(mash)).toEqual({ style: 'Experimental', kind: 'Mash-up', more: 'drums from Dub, bass from Acid, synth from Gaze, Drift from Dub' });
		expect(rolledParts('')).toBeNull();
	});

	it('comes apart the same whatever the style and its kind are called', () => {
		for (const s of STYLES) for (const f of s.flavors)
			expect(rolledParts(rolledText(s.short, f.name, 'Build & drop')), `${s.id} ${f.id}`).toEqual({ style: s.short, kind: f.name, more: 'Build & drop' });
	});

	it('reads a saved line: one line of words, not too long, anything else none', () => {
		expect(rolledFrom('Club · Acid: Minor loop')).toBe('Club · Acid: Minor loop');
		expect(rolledFrom(' two\nlines\t')).toBe('two lines');
		expect(rolledFrom('x'.repeat(5000))).toHaveLength(160);
		for (const v of [undefined, null, 3, {}, ['a']]) expect(rolledFrom(v)).toBe('');
	});

	it("names a song saved before the line was by its style and its kind; in Any, nothing", () => {
		expect(rolledBefore('daydream', STYLES.find((s) => s.id === 'daydream')!.flavors[0].id))
			.toBe(`Daydream · ${STYLES.find((s) => s.id === 'daydream')!.flavors[0].name}`);
		expect(rolledBefore('beach', 'beach-reggae')).toBe('Beach · Reggae'); // a style that left the list
		expect(rolledBefore(ANY_STYLE, '')).toBe('');
		expect(rolledBefore('club', 'no such kind')).toBe('');
	});

	it("under Roll a song's words: the kind while its style is still the one picked, else the style picked", () => {
		const rolled = rolledParts('Daydream · Gaze: Four chords');
		expect(rolledUnder(rolled, 'daydream')).toBe('Gaze');
		expect(rolledUnder(rolled, 'club')).toBe('Club');
		expect(rolledUnder(rolled, ANY_STYLE)).toBe('');
		expect(rolledUnder(rolledParts('Four chords'), ANY_STYLE)).toBe('Four chords');
		expect(rolledUnder(null, 'club')).toBe('Club');
	});
});
