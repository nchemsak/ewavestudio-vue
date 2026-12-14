// src/lib/styles/styles.ts
// Styles (the plan's item 64; docs/patterns.md, "Styles"): eleven styles from the maintainer's
// list, each with a few flavours, which the maintainer kept from the audition page
// (scripts/audition-styles). A style steers every die that rolls a sound, a pattern or a song:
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
	{ id: 'synthwave', name: 'Synthwave', short: 'Synthwave', flavors: [
		{ id: 'synthwave-outrun', name: 'Outrun' },
		{ id: 'synthwave-night', name: 'Night drive' },
		{ id: 'synthwave-sunset', name: 'Sunset' },
	] },
	{ id: 'house', name: 'House', short: 'House', flavors: [
		{ id: 'house-deep', name: 'Deep' },
		{ id: 'house-acid', name: 'Acid' },
	] },
	{ id: 'techno', name: 'Techno', short: 'Techno', flavors: [
		{ id: 'techno-driving', name: 'Driving' },
		{ id: 'techno-hypnotic', name: 'Hypnotic' },
		{ id: 'techno-industrial', name: 'Industrial' },
	] },
	{ id: 'trance', name: 'Trance', short: 'Trance', flavors: [
		{ id: 'trance-uplifting', name: 'Uplifting' },
		{ id: 'trance-progressive', name: 'Progressive' },
	] },
	{ id: 'dnb', name: 'Drum and bass', short: 'Drum&bass', flavors: [
		{ id: 'dnb-liquid', name: 'Liquid' },
		{ id: 'dnb-neuro', name: 'Neuro' },
		{ id: 'dnb-jungle', name: 'Jungle' },
	] },
	{ id: 'idm', name: 'IDM & glitch', short: 'IDM', flavors: [
		{ id: 'idm-warm', name: 'Warm' },
	] },
	{ id: 'pop', name: 'Synth-pop & hyperpop', short: 'Synth-pop', flavors: [
		{ id: 'pop-synthpop', name: 'Synth-pop' },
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
	{ id: 'game', name: 'Video game', short: 'Video game', flavors: [
		{ id: 'game-chip', name: 'Chiptune' },
		{ id: 'game-adventure', name: 'Adventure' },
		{ id: 'game-boss', name: 'Boss battle' },
	] },
];

/** No style: the dice roll as they did before styles (saved as 'any') */
export const ANY_STYLE = 'any';
export const styleById = (id: string | null | undefined): Style | null => STYLES.find((s) => s.id === id) ?? null;
/** A saved style: one of STYLES' ids, else Any */
export const styleIdFrom = (v: unknown): string => (typeof v === 'string' && styleById(v) ? v : ANY_STYLE);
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
