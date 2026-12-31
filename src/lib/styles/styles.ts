// src/lib/styles/styles.ts
// Styles (the plan's item 64; docs/patterns.md, "Styles"): eleven styles from the maintainer's
// list, each with a few flavours, which the maintainer kept from the audition page
// (scripts/audition-styles); item 76 merged five into two and added three
// (scripts/audition-roll-song-3); item 85 tidied the list: four new names, one style and six
// flavours out of it; item 87 put sixteen in, which the maintainer kept from another page
// (scripts/audition-kinds-87); items 90 and 91 four and two more, and item 94 two for three; item 101 put five
// names in and took five out; item 104 put three in and took two of Fuzz's versions out. A style steers every die that rolls a sound, a pattern or a song: each
// machine's Sound and Pattern dice, the Song dice and Roll a song, which also sets the tempo, the
// swing and the scale. This file is their names, the saved values' checks and the loader of their
// recipes (recipes.ts, a chunk of its own, as the drum kit's data: loaded when a style is first
// picked). Pure (no Vue).
// An id is saved in songs and share links: never rename one, nor take one away. What leaves the
// list goes to `gone` (a flavour) or GONE_STYLES, and a song saved in it opens as it is.

export type StyleName = { id: string; name: string };
export type Style = { id: string; name: string; short: string; // short: under Roll a song's words
	flavors: readonly StyleName[]; // what Roll a song picks from, by name (one name can have a few versions)
	gone?: readonly StyleName[] }; // out of the list: only a song saved in one still rolls in it

export const STYLES: readonly Style[] = [
	{ id: 'ambient', name: 'Ambient', short: 'Ambient', flavors: [
		{ id: 'ambient-float', name: 'Float' },
		{ id: 'ambient-pulse', name: 'Pulse' },
		{ id: 'ambient-garden', name: 'Garden' },
		{ id: 'ambient-cinematic', name: 'Cinematic' }, // two versions, as Slipstream has three (item 101)
		{ id: 'ambient-cinematic-keys', name: 'Cinematic' },
		{ id: 'ambient-ritual', name: 'Ritual' }, // slow, huge drums (item 104)
		{ id: 'beach-dub', name: 'Dub' }, // from Beach (item 87)
	// (left the list in item 101, with Phase, Marbles, Wonky and Dungeon)
	], gone: [{ id: 'ambient-bells', name: 'Bells' }] },
	// Synthwave & synth-pop (item 76: the two 80s styles as one)
	{ id: 'synthwave', name: 'Synthwave & synth-pop', short: 'Synthwave', flavors: [
		{ id: 'synthwave-outrun', name: 'Outrun' },
		{ id: 'synthwave-night', name: 'Night drive' },
		{ id: 'synthwave-sunset', name: 'Sunset' },
		{ id: 'pop-synthpop', name: 'Synth-pop' },
		{ id: 'pop-hyperpop', name: 'Hyperpop' }, // from Glitch (item 85)
	] },
	// Club (item 76: House, Techno and Trance as one)
	{ id: 'club', name: 'Club', short: 'Club', flavors: [
		{ id: 'house-deep', name: 'Deep' },
		{ id: 'house-acid', name: 'Acid' },
		{ id: 'techno-driving', name: 'Driving' },
		{ id: 'techno-hypnotic', name: 'Hypnotic' },
		{ id: 'trance-uplifting', name: 'Trance' }, // (Uplifting until item 101: "Did we lose Trance somewhere along the way?")
		{ id: 'trance-progressive', name: 'Progressive' },
		{ id: 'club-jersey', name: 'Jersey' },
		{ id: 'club-dubstep', name: 'Dubstep' }, // (item 101)
		{ id: 'club-dubstep-heavy', name: 'Dubstep' },
		{ id: 'club-garage-night', name: 'UK garage' },
		{ id: 'club-afro', name: 'Afro house' }, // (item 104)
	], gone: [{ id: 'techno-industrial', name: 'Industrial' }] },
	{ id: 'dnb', name: 'Drum and bass', short: 'Drum&bass', flavors: [
		{ id: 'dnb-liquid', name: 'Liquid' },
		{ id: 'dnb-jungle', name: 'Jungle' },
		{ id: 'dnb-halftime', name: 'Halftime' },
		{ id: 'dnb-minimal', name: 'Minimal' },
	], gone: [{ id: 'dnb-neuro', name: 'Neuro' }] },
	// Experimental (IDM until item 76, Glitch until item 85; its saved id kept)
	{ id: 'idm', name: 'Experimental', short: 'Experimental', flavors: [
		{ id: 'idm-arpstorm', name: 'Arp storm' },
		// (item 94: a name of three versions; Roll a song picks the name, then one of them)
		{ id: 'idm-slipstream', name: 'Slipstream' },
		{ id: 'idm-slipstream-silk', name: 'Slipstream' },
		{ id: 'idm-slipstream-jet', name: 'Slipstream' },
		{ id: 'idm-undertow', name: 'Undertow' },
		{ id: 'idm-undertow-machine', name: 'Undertow' },
		{ id: 'idm-undertow-tide', name: 'Undertow' },
		{ id: 'idm-mashup', name: 'Mash-up' }, // the four instruments from four of the others' (recipes.ts)
		{ id: 'idm-homemade', name: 'Homemade' }, // its drums made of the song's own Synth (item 90)
		{ id: 'idm-kitchen', name: 'Kitchen' }, // Homemade's relatives, other things for drums (item 101)
		{ id: 'idm-kitchen-glass', name: 'Kitchen' },
		{ id: 'idm-machine', name: 'Machine room' },
		{ id: 'idm-machine-belt', name: 'Machine room' },
		{ id: 'idm-cascade', name: 'Cascade' },
	// (the first three left the list in item 94)
	], gone: [{ id: 'idm-cutup', name: 'Cut-up' }, { id: 'idm-clockwork', name: 'Clockwork' }, { id: 'idm-deconstructed', name: 'Deconstructed' },
		{ id: 'idm-marbles', name: 'Marbles' }, { id: 'idm-phase', name: 'Phase' }] },
	{ id: 'trap', name: 'Trap & witch house', short: 'Trap', flavors: [
		{ id: 'trap-trap', name: 'Trap' },
		{ id: 'trap-witch', name: 'Witch house' },
		{ id: 'trap-swoon', name: 'Swoon' }, // softer witch house (item 91)
		{ id: 'trap-slowrave', name: 'Slow rave' },
		{ id: 'trap-drag', name: 'Drag' },
		{ id: 'trap-drill', name: 'Drill' },
		{ id: 'trap-sigil', name: 'Sigil' },
	], gone: [{ id: 'trap-dark', name: 'Dark trap' }] },
	{ id: 'lofi', name: 'Lofi', short: 'Lofi', flavors: [
		{ id: 'lofi-lofi', name: 'Lofi' },
		{ id: 'lofi-triphop', name: 'Trip hop' },
		{ id: 'lofi-noir', name: 'Noir' },
		{ id: 'lofi-downtempo', name: 'Downtempo' }, // two versions (item 104)
		{ id: 'lofi-downtempo-desk', name: 'Downtempo' },
	], gone: [{ id: 'lofi-chill', name: 'Chillhop' }, { id: 'idm-wonky', name: 'Wonky' }] }, // (Wonky from Glitch, item 85)
	// Daydream and Nightmare (item 85): Horror in two, its saved id the Nightmare's; Daydream has
	// Beach's place in the list
	{ id: 'daydream', name: 'Daydream', short: 'Daydream', flavors: [
		{ id: 'horror-dream', name: 'Dream' },
		{ id: 'idm-warm', name: 'Warm' }, // from Glitch
		{ id: 'daydream-pop', name: 'Dream pop' },
		{ id: 'daydream-gaze', name: 'Gaze' },
		{ id: 'daydream-fuzz', name: 'Fuzz' }, // heavy shoegaze, on the guitar (item 95)
	// (two of its three versions, with Howl and Clear, left the list in item 104)
	], gone: [{ id: 'daydream-fuzz-heavy', name: 'Fuzz' }, { id: 'daydream-fuzz-bright', name: 'Fuzz' }] },
	{ id: 'horror', name: 'Nightmare', short: 'Nightmare', flavors: [
		{ id: 'horror-haunted', name: 'Haunted' },
		{ id: 'horror-soundtrack', name: 'Soundtrack' },
		{ id: 'horror-chase-hide', name: 'Chase' }, // (item 101)
	], gone: [{ id: 'horror-dungeon', name: 'Dungeon' }] },
	// Boss battle (item 76: Video game renamed, its saved id kept)
	{ id: 'game', name: 'Boss battle', short: 'Boss battle', flavors: [
		{ id: 'game-boss', name: 'Boss' },
		{ id: 'game-chip', name: 'Chip boss' },
		{ id: 'game-final', name: 'Final boss' },
	] },
	{ id: 'underwater', name: 'Underwater level', short: 'Underwater', flavors: [
		{ id: 'underwater-lagoon', name: 'Lagoon' },
		{ id: 'underwater-deep', name: 'Deep sea' },
	] },
];

// Out of the list since item 85 (the maintainer's 4g after PR 206: "BEACH: Remove it"). A song
// saved in one keeps it, its name under Roll a song and its dice, until another style is picked
const GONE_STYLES: readonly Style[] = [
	{ id: 'beach', name: 'Beach', short: 'Beach', flavors: [
		{ id: 'beach-reggae', name: 'Reggae' },
	] },
];
/** Every style a song can be saved in: the list's, then those that left it */
export const ALL_STYLES: readonly Style[] = [...STYLES, ...GONE_STYLES];
/** Every flavour a song in this style can be saved with */
export const flavorsOf = (style: Style | null): readonly StyleName[] => (style ? [...style.flavors, ...(style.gone ?? [])] : []);

/** No style: the dice roll as they did before styles (saved as 'any') */
export const ANY_STYLE = 'any';
export const styleById = (id: string | null | undefined): Style | null => ALL_STYLES.find((s) => s.id === id) ?? null;
// The styles item 76 merged (saved ids are never renamed: an old one leads to its new style): House,
// Techno and Trance to Club; Synth-pop & hyperpop to Synthwave & synth-pop
const MERGED: Readonly<Record<string, string>> = { house: 'club', techno: 'club', trance: 'club', pop: 'synthwave' };
// The flavours that moved (item 85's, and Dub in item 87), with the style their songs were saved in
const MOVED_FROM: Readonly<Record<string, string>> = { 'idm-warm': 'idm', 'idm-wonky': 'idm', 'pop-hyperpop': 'idm', 'horror-dream': 'horror', 'beach-dub': 'beach' };
/** A saved style: one of ALL_STYLES' ids (where its flavour is now, if that moved; an old one's new
 * style), else Any */
export const styleIdFrom = (v: unknown, flavor?: unknown): string => {
	if (typeof v !== 'string') return ANY_STYLE;
	if (typeof flavor === 'string' && MOVED_FROM[flavor] === v) return STYLES.find((st) => flavorsOf(st).some((f) => f.id === flavor))!.id;
	return styleById(v) ? v : MERGED[v] ?? ANY_STYLE;
};
/** A saved flavour: one of the style's, else none ('') */
export const flavorIdFrom = (v: unknown, styleId: string): string =>
	(typeof v === 'string' && flavorsOf(styleById(styleId)).some((f) => f.id === v) ? v : '');

// The recipes, and what rolls in them (recipes.ts): fetched once, when a style is first picked
// or a project in one opens; the dice wait for them only in the moment before they arrive
type Recipes = typeof import('./recipes');
let recipes: Recipes | null = null;
let loading: Promise<Recipes> | null = null;
export function loadRecipes(): Promise<Recipes> {
	// (one that couldn't be fetched is asked for again the next time: item 86)
	loading ??= import('./recipes').then((m) => (recipes = m), (err) => { loading = null; throw err; });
	return loading;
}
export const loadedRecipes = (): Recipes | null => recipes;
