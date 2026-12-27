// src/lib/styles/rolled.ts
// What was rolled, in words (item 92; docs/patterns.md, "What was rolled"): Roll a song and the Song
// dice leave a line that stays with the song: "Daydream · Gaze: Four chords" in a style, "Four chords"
// in Any. The transport's display has it under KEY ("Daydream · Gaze"; the whole of it in its tip),
// the Simple view's Roll a song key its kind ("Gaze"), and the style's list the row it was rolled in.
// Saved with the song (`patterns.rolled`), so it's still there when the song is opened again and after
// another style is picked for the next one. Pure (no Vue).
import { ANY_STYLE, flavorsOf, styleById } from './styles';

export type Rolled = { style: string; kind: string; more: string }; // style '' for Any

const DOT = ' · ', COLON = ': ';
const LONGEST = 160; // (a Mash-up's: "Experimental · Mash-up: drums from Witch house, bass from …")

/** The line: a style's short name, the kind rolled, and what else to say of it */
export const rolledText = (style: string, kind: string, more = ''): string =>
	`${style ? style + DOT : ''}${kind}${more ? COLON + more : ''}`;

/** A saved line: a string, one line of it, not too long; anything else is none ('') */
export function rolledFrom(v: unknown): string {
	if (typeof v !== 'string') return '';
	return v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, LONGEST);
}

/** The line in its parts, or null for none */
export function rolledParts(text: string): Rolled | null {
	if (!text) return null;
	const colon = text.indexOf(COLON);
	const name = colon < 0 ? text : text.slice(0, colon);
	const more = colon < 0 ? '' : text.slice(colon + COLON.length);
	const dot = name.indexOf(DOT);
	return dot < 0 ? { style: '', kind: name, more } : { style: name.slice(0, dot), kind: name.slice(dot + DOT.length), more };
}

/** A song rolled before the line was saved: its style's and kind's names, which were ('' in Any) */
export function rolledBefore(styleId: string, flavorId: string): string {
	const style = styleId === ANY_STYLE ? null : styleById(styleId);
	const kind = flavorsOf(style).find((f) => f.id === flavorId);
	return style && kind ? rolledText(style.short, kind.name) : '';
}

/** What Roll a song's key says under its words: the kind it rolled, while its style is still the one
 *  picked; else the style picked ('' for Any with nothing rolled) */
export function rolledUnder(rolled: Rolled | null, styleId: string | undefined): string {
	const short = styleById(styleId)?.short ?? '';
	return rolled && rolled.style === short ? rolled.kind : short;
}
