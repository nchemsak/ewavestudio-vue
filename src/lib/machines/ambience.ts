// src/lib/machines/ambience.ts
// Ambient sounds (the plan's item 82, part 2; docs/effects.md, "Ambient sounds"): rain, waves,
// crickets, wind and thunder under the song, each on or off for each pattern (the row over the
// pattern keys, the Simple view's FX page), and one Level for all of them. Made from noise and
// tones (src/audio/ambienceSounds.ts), played round every pedal (src/audio/ambience.ts).
// Saved as `patterns.ambience`, a list of sounds a slot (null: none), only once one is on; and the
// Level as the snapshot's `ambience` group ({ level, even }), only with a sound on or once it's turned.
// A project from before has none on (File → New the same). Not part of a sound: presets and the
// machines' dice leave them; Roll a song puts them in some songs (src/lib/patterns/songAmbience.ts).

/** (saved: never rename one) */
export const AMBIENT_SOUNDS = ['rain', 'waves', 'crickets', 'wind', 'thunder'] as const;
export type AmbientSound = (typeof AMBIENT_SOUNDS)[number];
/** The sounds on in each pattern, A first, each list in AMBIENT_SOUNDS' order */
export type SlotAmbience = AmbientSound[][];

export const AMBIENT_NAMES: Record<AmbientSound, string> = { rain: 'Rain', waves: 'Waves', crickets: 'Crickets', wind: 'Wind', thunder: 'Thunder' };

/** Under the instruments (AMBIENCE_FULL in src/audio/ambience.ts), with room to turn it up: three of the
 * Simple view's ten bars. Half until item 85 (the maintainer: "At 50% most of them are too loud"); a
 * song saved with a sound on has its Level written down, so it keeps the one it had */
export const AMBIENCE_LEVEL_DEFAULT = 0.3;

/**
 * `even` (item 87): the crickets 4 dB softer and the thunder 4 dB louder than they were, so none of the
 * five stands out. Every new project's; one saved with a sound on before item 87 says nothing of it,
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

export const ambienceLevelFrom = (v: unknown): number =>
	(typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : AMBIENCE_LEVEL_DEFAULT);
