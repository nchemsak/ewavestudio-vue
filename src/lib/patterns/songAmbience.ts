// src/lib/patterns/songAmbience.ts
// The ambient sounds Roll a song puts under some songs (the plan's item 82, part 2;
// docs/patterns.md, "Songs that keep changing"): one more way a song changes as it goes. A style
// whose place has one (rain under lo-fi, waves at the beach, thunder in a haunted house) asks for
// it in its recipe (recipes.ts's AMBIENT); without a style, one song in eight. Mostly where the
// song is quiet, its intro and breakdown, so it comes and goes; sometimes all through. Pure.
import type { AmbientSound, SlotAmbience } from '../machines/ambience';
import type { SlotPart } from './songParts';
import type { Rng } from './random';

/** How often a flavour's songs have one, and which (a pair plays together); their Level stays as it is.
 * `through`: how often it plays all through, where the flavour wants its own (item 87). `distance`, `breathe`: Near–Far and
 * Breathe, between these two (item 101; else both in the middle), `moved`: only for this sound, in this many of its songs */
export type AmbientRecipe = { chance: number; sounds: readonly (readonly AmbientSound[])[]; through?: number;
	distance?: readonly [number, number]; breathe?: readonly [number, number]; moved?: { of: AmbientSound; chance: number } };

const ANY: AmbientRecipe = { chance: 1 / 8, sounds: [['rain'], ['rain'], ['waves'], ['crickets'], ['wind']] };
/** ...and how often it plays all through, not only in the quiet parts */
export const AMBIENT_THROUGH = 0.3;

/** Near–Far and Breathe for the sounds rolled (item 101): the flavour's, else the middle */
export function rollWeather(recipe: AmbientRecipe | null | undefined, under: SlotAmbience, r: Rng): { distance: number; breathe: number } {
	const m = recipe?.moved, moved = !!recipe && under.some((l) => (m ? l.includes(m.of) : l.length > 0)) && (!m || r() < m.chance);
	const at = (x?: readonly [number, number]) => (moved && x ? Math.round((x[0] + r() * (x[1] - x[0])) * 20) / 20 : 0);
	return { distance: at(recipe?.distance), breathe: at(recipe?.breathe) };
}

/** The sounds on in each pattern of a rolled song, or null for none */
export function rollAmbience(recipe: AmbientRecipe | null | undefined, inStyle: boolean, parts: readonly (SlotPart | null)[], r: Rng): SlotAmbience | null {
	const rc = inStyle ? recipe : ANY;
	if (!rc || !(r() < rc.chance)) return null;
	const sounds = rc.sounds[Math.min(rc.sounds.length - 1, Math.floor(r() * rc.sounds.length))]!;
	const quiet = (p: SlotPart | null) => p?.energy === 'intro' || p?.energy === 'breakdown';
	const all = r() < (rc.through ?? AMBIENT_THROUGH) || !parts.some(quiet);
	return parts.map((p) => (p && (all || quiet(p)) ? [...sounds] : []));
}
