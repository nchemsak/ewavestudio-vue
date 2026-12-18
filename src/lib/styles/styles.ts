// src/lib/styles/styles.ts
// Styles (the plan's item 64; docs/patterns.md, "Styles"): eleven styles from the maintainer's
// list, each with a few flavours, which the maintainer kept from the audition page
// (scripts/audition-styles); item 76 merged five into two and added three
// (scripts/audition-roll-song-3). A style steers every die that rolls a sound, a pattern or a song:
// each machine's Sound and Pattern dice, the Song dice and Roll a song, which also sets the
// tempo, the swing and the scale. This file is their names, the saved values' checks and the
// loader of their recipes (recipes.ts, a chunk of its own, as the drum kit's data: loaded when a
// style is first picked). Pure (no Vue).

export type StyleName = { id: string; name: string };
export type Style = { id: string; name: string; short: string; flavors: readonly StyleName[] }; // short: under Roll a song's words

export const STYLES: readonly Style[] = [
	{ id: 'ambient', name: 'Ambient', short: 'Ambient', flavors: [
		{ id: 'ambient-float', name: 'Float' },
		{ id: 'ambient-pulse', name: 'Pulse' },
		{ id: 'ambient-bells', name: 'Bells' },
	] },
	// Synthwave & synth-pop (item 76: the two 80s styles as one)
	{ id: 'synthwave', name: 'Synthwave & synth-pop', short: 'Synthwave', flavors: [
		{ id: 'synthwave-outrun', name: 'Outrun' },
		{ id: 'synthwave-night', name: 'Night drive' },
		{ id: 'synthwave-sunset', name: 'Sunset' },
		{ id: 'pop-synthpop', name: 'Synth-pop' },
	] },
	// Club (item 76: House, Techno and Trance as one)
	{ id: 'club', name: 'Club', short: 'Club', flavors: [
		{ id: 'house-deep', name: 'Deep' },
		{ id: 'house-acid', name: 'Acid' },
		{ id: 'techno-driving', name: 'Driving' },
		{ id: 'techno-hypnotic', name: 'Hypnotic' },
		{ id: 'techno-industrial', name: 'Industrial' },
		{ id: 'trance-uplifting', name: 'Uplifting' },
		{ id: 'trance-progressive', name: 'Progressive' },
	] },
	{ id: 'dnb', name: 'Drum and bass', short: 'Drum&bass', flavors: [
		{ id: 'dnb-liquid', name: 'Liquid' },
		{ id: 'dnb-neuro', name: 'Neuro' },
		{ id: 'dnb-jungle', name: 'Jungle' },
	] },
	// Glitch (item 76: IDM, its saved id kept, with new flavours; Hyperpop joins it)
	{ id: 'idm', name: 'Glitch', short: 'Glitch', flavors: [
		{ id: 'idm-warm', name: 'Warm' },
		{ id: 'idm-cutup', name: 'Cut-up' },
		{ id: 'idm-wonky', name: 'Wonky' },
		{ id: 'idm-clockwork', name: 'Clockwork' },
		{ id: 'pop-hyperpop', name: 'Hyperpop' },
	] },
	{ id: 'trap', name: 'Trap & witch house', short: 'Trap', flavors: [
		{ id: 'trap-trap', name: 'Trap' },
		{ id: 'trap-witch', name: 'Witch house' },
		{ id: 'trap-dark', name: 'Dark trap' },
	] },
	{ id: 'lofi', name: 'Lo-fi hip-hop & trip hop', short: 'Lo-fi', flavors: [
		{ id: 'lofi-lofi', name: 'Lo-fi' },
		{ id: 'lofi-triphop', name: 'Trip hop' },
		{ id: 'lofi-chill', name: 'Chillhop' },
	] },
	{ id: 'horror', name: 'Horror', short: 'Horror', flavors: [
		{ id: 'horror-haunted', name: 'Haunted' },
		{ id: 'horror-slasher', name: 'Slasher' },
		{ id: 'horror-dream', name: 'Dream' },
	] },
	{ id: 'beach', name: 'Beach', short: 'Beach', flavors: [
		{ id: 'beach-ska', name: 'Ska' },
		{ id: 'beach-reggae', name: 'Reggae' },
		{ id: 'beach-dub', name: 'Dub' },
	] },
	// Boss battle (item 76: Video game renamed, its saved id kept)
	{ id: 'game', name: 'Boss battle', short: 'Boss battle', flavors: [
		{ id: 'game-boss', name: 'Boss' },
		{ id: 'game-chip', name: 'Chip boss' },
		{ id: 'game-final', name: 'Final boss' },
		{ id: 'game-adventure', name: 'Adventure' },
	] },
	{ id: 'underwater', name: 'Underwater level', short: 'Underwater', flavors: [
		{ id: 'underwater-lagoon', name: 'Lagoon' },
		{ id: 'underwater-coral', name: 'Coral' },
		{ id: 'underwater-deep', name: 'Deep sea' },
	] },
];

/** No style: the dice roll as they did before styles (saved as 'any') */
export const ANY_STYLE = 'any';
export const styleById = (id: string | null | undefined): Style | null => STYLES.find((s) => s.id === id) ?? null;
// The styles item 76 merged (saved ids are never renamed: an old one leads to its new style): House,
// Techno and Trance to Club; Synth-pop & hyperpop to Synthwave & synth-pop, its Hyperpop to Glitch
const MERGED: Readonly<Record<string, string>> = { house: 'club', techno: 'club', trance: 'club', pop: 'synthwave' };
/** A saved style: one of STYLES' ids (an old one's new style, by its flavour where it moved), else Any */
export const styleIdFrom = (v: unknown, flavor?: unknown): string => {
	if (typeof v !== 'string') return ANY_STYLE;
	if (styleById(v)) return v;
	const moved = STYLES.find((st) => st.flavors.some((f) => f.id === flavor))?.id;
	return MERGED[v] ? (v === 'pop' && moved ? moved : MERGED[v]) : ANY_STYLE;
};
/** A saved flavour: one of the style's, else none ('') */
export const flavorIdFrom = (v: unknown, styleId: string): string =>
	(typeof v === 'string' && styleById(styleId)?.flavors.some((f) => f.id === v) ? v : '');

// The recipes, and what rolls in them (recipes.ts): fetched once, when a style is first picked
// or a project in one opens; the dice wait for them only in the moment before they arrive
type Recipes = typeof import('./recipes');
let recipes: Recipes | null = null;
let loading: Promise<Recipes> | null = null;
export function loadRecipes(): Promise<Recipes> {
	loading ??= import('./recipes').then((m) => (recipes = m));
	return loading;
}
export const loadedRecipes = (): Recipes | null => recipes;
