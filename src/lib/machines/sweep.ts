// src/lib/machines/sweep.ts
// The song's sweep (the plan's item 106; docs/patterns.md, "The song's sweep"): which one it is, its Level
// and its Length, one for the whole song, as its crash is; where it plays is marked on the chain's cells
// (`patterns.chainSweep`). Its sound is in src/audio/sweep.ts, fetched when a cell is first marked.

// Saved (`patterns.sweep`): never rename one
export const SWEEP_SOUNDS = ['boom', 'wind', 'both'] as const;
export type SweepSound = (typeof SWEEP_SOUNDS)[number];
export const SWEEP_NAMES: Record<SweepSound, string> = { boom: 'Boom', wind: 'Wind', both: 'Both' };
/** `level`: 1 as loud as it's meant; `bars`: how many bars the Wind blows for */
export type SongSweep = { sound: SweepSound; level: number; bars: number };
export const sweepDefaults = (): SongSweep => ({ sound: 'boom', level: 1, bars: 4 });
export const SWEEP_BARS = [1, 2, 4, 8] as const;
export const SWEEP_LEVEL = [0, 2] as const;
/** At Level 1, with the Drums machine at its usual level: their loudest moments 5 and 6 dB under the drop */
export const SWEEP_GAINS = { boom: .108, wind: .25 };

/** The saved sweep, checked */
export function sweepFrom(saved: any): SongSweep {
	const d = sweepDefaults(), level = saved?.level;
	return {
		sound: (SWEEP_SOUNDS as readonly unknown[]).includes(saved?.sound) ? saved.sound : d.sound,
		level: typeof level === 'number' && Number.isFinite(level) ? Math.min(SWEEP_LEVEL[1], Math.max(SWEEP_LEVEL[0], level)) : d.level,
		bars: (SWEEP_BARS as readonly unknown[]).includes(saved?.bars) ? saved.bars : d.bars,
	};
}
/** Whether it's another than every song starts with (it's saved only then) */
export const sweepChanged = (s: SongSweep): boolean => { const d = sweepDefaults(); return s.sound !== d.sound || s.level !== d.level || s.bars !== d.bars; };
export const sweepPct = (s: SongSweep): string => `${Math.round(s.level * 100)}%`;
export const sweepLength = (s: SongSweep): string => `${s.bars} bar${s.bars > 1 ? 's' : ''}`;
