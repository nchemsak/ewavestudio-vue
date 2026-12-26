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
 * `through`: how often it plays all through, where the flavour wants its own (item 87) */
export type AmbientRecipe = { chance: number; sounds: readonly (readonly AmbientSound[])[]; through?: number };

const ANY: AmbientRecipe = { chance: 1 / 8, sounds: [['rain'], ['rain'], ['waves'], ['crickets'], ['wind']] };
/** ...and how often it plays all through, not only in the quiet parts */
export const AMBIENT_THROUGH = 0.3;

/** The sounds on in each pattern of a rolled song, or null for none */
export function rollAmbience(recipe: AmbientRecipe | null | undefined, inStyle: boolean, parts: readonly (SlotPart | null)[], r: Rng): SlotAmbience | null {
	const rc = inStyle ? recipe : ANY;
	if (!rc || !(r() < rc.chance)) return null;
	const sounds = rc.sounds[Math.min(rc.sounds.length - 1, Math.floor(r() * rc.sounds.length))]!;
	const quiet = (p: SlotPart | null) => p?.energy === 'intro' || p?.energy === 'breakdown';
	const all = r() < (rc.through ?? AMBIENT_THROUGH) || !parts.some(quiet);
	return parts.map((p) => (p && (all || quiet(p)) ? [...sounds] : []));
}
