// src/lib/machines/ambience.ts
// Ambient sounds (the plan's item 82, part 2; docs/effects.md, "Ambient sounds"): rain, waves,
// crickets, wind and, since item 118, coyotes, a stream, birds and a train under the song, each on or off for each pattern (the row over the
// pattern keys, the Simple view's FX page), and three knobs for all of them: Level, Near-Far (how
// far away they are) and Breathe (how much they move with the song), both at rest in the middle (item
// 94). Made from noise and tones (src/audio/ambienceSounds.ts), played round every pedal (src/audio/ambience.ts).
// Saved as `patterns.ambience`, a list of sounds a slot (null: none), only once one is on; and the
// knobs as the snapshot's `ambience` group ({ level, even, distance, breathe }), only with a sound on or once
// one is turned; Near-Far and Breathe only away from the middle, so a song from before says the same.
// A project from before has none on (File → New the same). Not part of a sound: presets and the
// machines' dice leave them; Roll a song puts them in some songs (src/lib/patterns/songAmbience.ts).

/** (saved: never rename one, nor take one out) */
export const AMBIENT_SOUNDS = ['rain', 'waves', 'crickets', 'wind', 'thunder', 'coyotes', 'stream', 'birds', 'train'] as const;
export type AmbientSound = (typeof AMBIENT_SOUNDS)[number];
/** The ones with a key: all but thunder, which left the row in item 118 (two claps in 24 s follow nothing). A song saved
 * with it still plays it, and has its key too, last, so it can be switched off */
export const ambientKeys = (a: SlotAmbience): AmbientSound[] => {
	const had = a.some((l) => l.includes('thunder'));
	return [...AMBIENT_SOUNDS.filter((s) => s !== 'thunder'), ...(had ? ['thunder' as const] : [])];
};
/** The sounds on in each pattern, A first, each list in AMBIENT_SOUNDS' order */
export type SlotAmbience = AmbientSound[][];

export const AMBIENT_NAMES: Record<AmbientSound, string> = { rain: 'Rain', waves: 'Waves', crickets: 'Crickets', wind: 'Wind', thunder: 'Thunder', coyotes: 'Coyotes',
	stream: 'Stream', birds: 'Morning birds', train: 'Train tracks' };

/** Under the instruments (AMBIENCE_FULL in src/audio/ambience.ts), with room to turn it up: three of the
 * Simple view's ten bars. Half until item 85 (the maintainer: "At 50% most of them are too loud"); a
 * song saved with a sound on has its Level written down, so it keeps the one it had */
export const AMBIENCE_LEVEL_DEFAULT = 0.3;

/**
 * `even` (item 87): the crickets 4 dB softer and the thunder 4 dB louder than they were, so none of the
 * first five stands out. Every new project's; one saved with a sound on before item 87 says nothing of it,
 * and plays them as it always did.
 */
const BEFORE_EVEN: Partial<Record<AmbientSound, number>> = { crickets: 0.263 / 0.166, thunder: 0.478 / 0.758 };
export const ambientGain = (sound: AmbientSound, even: boolean): number => (even ? 1 : BEFORE_EVEN[sound] ?? 1);
/** A saved project's: evened, unless it has a sound on and doesn't say so */
export const evenFrom = (group: any, sounds: unknown): boolean =>
	group?.even === true || !(Array.isArray(sounds) && sounds.some((l) => ambientList(l).length > 0));

/** A list's sounds, known ones, each once, in AMBIENT_SOUNDS' order */
export const ambientList = (list: unknown): AmbientSound[] => (Array.isArray(list) ? AMBIENT_SOUNDS.filter((s) => list.includes(s)) : []);

/** No pattern with a sound on */
export const noAmbience = (slots: number): SlotAmbience => Array.from({ length: slots }, () => []);

/** The saved lists, checked */
export const ambienceFrom = (saved: unknown, slots: number): SlotAmbience =>
	Array.from({ length: slots }, (_, i) => ambientList(Array.isArray(saved) ? saved[i] : null));

export const anyAmbience = (a: SlotAmbience): boolean => a.some((l) => l.length > 0);

/** A sound switched on or off in one pattern (a new list of lists) */
export function toggleAmbient(a: SlotAmbience, slot: number, sound: AmbientSound): SlotAmbience {
	return a.map((l, i) => (i !== slot ? l : l.includes(sound) ? l.filter((s) => s !== sound) : ambientList([...l, sound])));
}

/** Near-Far (item 94): -1 right around you, 0 as they always were, 1 behind a closed window. Breathe: -1 a
 * swell a bar, 0 still, 1 a dip on each beat. Both for every sound and pattern; saved as `distance`, `breathe` */
export const ambienceSideFrom = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(-1, v)) : 0);
/** What each knob reads */
const side = (v: number, rest: string, left: string, right: string) => { const n = Math.round(v * 100); return n ? `${n < 0 ? left : right} ${Math.abs(n)}%` : rest; };
export const distanceWords = (v: number): string => side(v, 'Middle', 'Near', 'Far');
export const breatheWords = (v: number): string => side(v, 'Off', 'Swell', 'Dip');

export const ambienceLevelFrom = (v: unknown): number =>
	(typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : AMBIENCE_LEVEL_DEFAULT);
