// src/lib/machines/drummer.ts
// The drummer (the plan's item 106; docs/drums.md, "The drummer"): who plays Drums' pattern, the
// machine (each slot its sound, as ever) or a drummer, and how: its kit, its style and its knobs.
// Saved with the drums as `drums.drummer`, once it isn't as every project starts; the sound and
// what it plays are in src/audio/drummer.ts, fetched when one is first on.
//
// It plays the kick's, the snare's and the hats' rows (slots 1, 2 and 4) and adds to them; slot 3
// stays the machine's. Each of its three has a Tune, a Decay and a Level of its own, so changing
// over and back leaves the slots as they were.

// Saved: never rename one
export const DRUMMER_KITS = ['recorded', 'made'] as const;
export type DrummerKit = (typeof DRUMMER_KITS)[number];
export const DRUMMER_KIT_NAMES: Record<DrummerKit, string> = { recorded: 'Recorded', made: 'Made' };
export const DRUMMER_STYLES = ['steady', 'breaks', 'rolling', 'dusty', 'lazy', 'heavy'] as const;
export type DrummerStyle = (typeof DRUMMER_STYLES)[number];

/** A drum's Tune (semitones, in halves), Decay and Level, as a slot's */
export type DrummerPart = { tune: number; decay: number; level: number };
export type Drummer = {
	on: boolean;
	kit: DrummerKit;
	style: DrummerStyle;
	busy: number;   // 0..1: how much it plays between the pattern's hits
	room: number;   // 0..1: the room's microphones beside the close ones
	grit: number;   // 0..1: driven, as a break off a record is
	behind: number; // ms the snare sits behind the beat (below 0: ahead of it)
	parts: DrummerPart[]; // the kick, the snare, the hats
};

export const DRUMMER_RANGES = { busy: [0, 1], room: [0, 1], grit: [0, 1], behind: [-10, 25], tune: [-12, 12], decay: [0.05, 1], level: [0, 1] } as const;
export const PART_LEVEL = 0.7; // a part's Level as it's meant

/** What a style sets on the knobs (how else it plays: DRUMMER_HOW, src/audio/drummer.ts). Each was heard, and picked
 * by ear, in a song of the kind it's named for */
export const STYLE_KNOBS: Record<DrummerStyle, { name: string; description: string; busy: number; room: number; grit: number; behind: number; tune: number }> = {
	steady: { name: 'Steady', description: 'Steady: even hats, a few soft snares, the ride halfway, a fill round the toms', busy: 0.25, room: 0.6, grit: 0.1, behind: 4, tune: 0 },
	breaks: { name: 'Breaks', description: 'Breaks: a busy break off a record, sped up and driven', busy: 1, room: 0.5, grit: 0.7, behind: -1, tune: 4 },
	rolling: { name: 'Rolling', description: 'Rolling: a light, quick break that keeps moving, with the ride', busy: 0.75, room: 0.3, grit: 0.25, behind: 0, tune: 2 },
	dusty: { name: 'Dusty', description: 'Dusty: slowed down and worn, the hats half open, the snare late', busy: 0.6, room: 0.4, grit: 0.5, behind: 14, tune: -3 },
	lazy: { name: 'Lazy', description: 'Lazy: laid back, a little worn, the snare late', busy: 0.5, room: 0.3, grit: 0.35, behind: 12, tune: -1.5 },
	heavy: { name: 'Heavy', description: 'Heavy: hard and slow in a big room, the hats half open, a fill round the toms', busy: 0.15, room: 0.9, grit: 0.3, behind: 8, tune: -2 },
};

const newParts = (tune = 0): DrummerPart[] => Array.from({ length: 3 }, () => ({ tune, decay: 1, level: PART_LEVEL }));
export const drummerDefaults = (): Drummer => {
	const { busy, room, grit, behind } = STYLE_KNOBS.steady;
	return { on: false, kit: 'recorded', style: 'steady', busy, room, grit, behind, parts: newParts() };
};

/** A style picked: its knobs and its tuning; the kit, and each drum's Decay and Level, stay */
export function setDrummerStyle(d: Drummer, style: DrummerStyle) {
	const { busy, room, grit, behind, tune } = STYLE_KNOBS[style];
	Object.assign(d, { style, busy, room, grit, behind, parts: d.parts.map((p) => ({ ...p, tune })) });
}
/** A rolled song's drummer: its style as it was heard, on its kit, its three drums at the kind's Level (item 113: as
 * loud as the drums it plays instead of); null: the machine plays */
export function rolledDrummer(how: { style: DrummerStyle; kit: DrummerKit; level?: number } | null | undefined): Drummer {
	const d = drummerDefaults();
	if (how) { setDrummerStyle(d, how.style); d.on = true; d.kit = how.kit; }
	if (how?.level != null) for (const p of d.parts) p.level = how.level;
	return d;
}

/** Which of the drummer's three plays a slot's row (slot 3, and any while the machine plays: null) */
export const drummerPart = (slot: number): number | null => [0, 1, null, 2][slot] ?? null;
export const PART_NAMES = ['Kick', 'Snare', 'Hats'] as const;
/** What a slot's Tune, Decay and Level turn: the drummer's drum while it plays, else the slot */
export function knobsOf<T extends DrummerPart>(d: { slots: T[]; drummer: Drummer }, slot: number): T | DrummerPart {
	const part = d.drummer.on ? drummerPart(slot) : null;
	return part == null ? d.slots[slot]! : d.drummer.parts[part]!;
}

// A drum solo START
// (item 113; docs/drums.md, "Drum solos"): a pattern's own, as its ambient sounds are (`patterns.solos`, one a
// slot). The drummer then plays four bars of its own in place of the pattern's beat: what, in src/audio/solo.ts
// Saved: never rename one. 'open': the groove opens up (with the bass); 'round': round the kit (alone)
export const SOLO_WAYS = ['open', 'round'] as const;
export type SoloWay = (typeof SOLO_WAYS)[number];
export const SOLO_BARS = 4;
/** A bar of one: which, and which of its four bars */
export type SoloBar = { way: SoloWay; bar: number };
export type PatternSolos = (SoloWay | null)[];
export const noSolos = (slots: number): PatternSolos => Array(slots).fill(null);
/** The saved ones, checked (a project from before them: none) */
export const solosFrom = (saved: unknown, slots: number): PatternSolos =>
	Array.from({ length: slots }, (_, i) => { const w = Array.isArray(saved) ? saved[i] : null; return (SOLO_WAYS as readonly unknown[]).includes(w) ? w : null; });
/** The solo's bar in a song's cell played `repeats` times: its last one ends the cell, so a shorter cell has its end */
export const soloBarIn = (repeats: number, rep: number): number => (((rep - repeats) % SOLO_BARS) + SOLO_BARS) % SOLO_BARS;
// A drum solo END

// Saving START
const num = (x: unknown, [lo, hi]: readonly [number, number], or: number) =>
	(typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : or);

/** A saved drummer, checked (a project from before it: the machine plays) */
export function drummerFrom(s: any): Drummer {
	const d = drummerDefaults();
	const parts = Array.isArray(s?.parts) ? s.parts : [];
	return {
		on: s?.on === true,
		kit: (DRUMMER_KITS as readonly unknown[]).includes(s?.kit) ? s.kit : d.kit,
		style: (DRUMMER_STYLES as readonly unknown[]).includes(s?.style) ? s.style : d.style,
		busy: num(s?.busy, DRUMMER_RANGES.busy, d.busy),
		room: num(s?.room, DRUMMER_RANGES.room, d.room),
		grit: num(s?.grit, DRUMMER_RANGES.grit, d.grit),
		behind: Math.round(num(s?.behind, DRUMMER_RANGES.behind, d.behind)),
		parts: d.parts.map((p, i) => ({
			tune: Math.round(2 * num(parts[i]?.tune, DRUMMER_RANGES.tune, p.tune)) / 2,
			decay: num(parts[i]?.decay, DRUMMER_RANGES.decay, p.decay),
			level: num(parts[i]?.level, DRUMMER_RANGES.level, p.level),
		})),
	};
}
export const drummerSaved = (d: Drummer): Drummer => ({ ...d, parts: d.parts.map((p) => ({ ...p })) });
/** Whether it's another than every project starts with (it's saved only then) */
export const drummerChanged = (d: Drummer): boolean => JSON.stringify(drummerFrom(d)) !== JSON.stringify(drummerDefaults());
// Saving END
