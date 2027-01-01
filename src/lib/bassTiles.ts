// src/lib/bassTiles.ts
// What Bass plays, as its tiles choose it (BassSound.vue, and the Simple view's BassWaves.vue): the
// two plain waves, and item 105's three that move (src/audio/bassMove.ts), which are saws. One is lit.

import type { BassWave } from '../audio/bass';
import type { BassMove, MoveSpeed } from '../audio/bassMove';

export type BassTile = BassWave | Exclude<BassMove, 'off'>;

const line = (f: (x: number) => number) => Array.from({ length: 113 }, (_, i) => `${i ? 'L' : 'M'}${(2 + i / 2).toFixed(1)} ${(15 - f(i / 112)).toFixed(1)}`).join(' ');
const { sin, abs, sign, PI } = Math;

export const BASS_TILES: readonly { id: BassTile; name: string; tip: string; icon: string; fine?: boolean }[] = [
	{ id: 'saw', name: 'Saw', tip: 'Saw: bright and buzzy', icon: 'M2 26 L20 4 L20 26 L39 4 L39 26 L58 4' },
	{ id: 'square', name: 'Square', tip: 'Square: hollow and woody', icon: 'M2 26 L2 4 L16 4 L16 26 L30 26 L30 4 L44 4 L44 26 L58 26' },
	{ id: 'churn', name: 'Churn', tip: 'Churn: wide saws that pull apart and back together, as in drum and bass', fine: true,
		icon: line((x) => 11 * sin(x * 44) * (0.35 + 0.65 * abs(sin(x * 4.2 + 0.5)))) },
	{ id: 'growl', name: 'Growl', tip: 'Growl: rough, through a mouth that opens and shuts, as in dubstep', fine: true,
		icon: line((x) => 12 * sign(sin(x * 38)) * abs(sin(x * 38)) ** 0.35 * (0.35 + 0.65 * abs(sin(x * 6.28))) * (1 - 0.25 * abs(sin(x * 150)))) },
	{ id: 'wobble', name: 'Wobble', tip: 'Wobble: its filter swings open and shut in time',
		icon: line((x) => -11 + 22 * abs(sin(x * PI * 3)) ** 1.3) },
];
export const SUB_ICON = 'M2 15 C 9 2, 23 2, 30 15 S 51 28, 58 15';

export const bassTile = (b: { wave: BassWave; move: BassMove }): BassTile => (b.move === 'off' ? b.wave : b.move);
/** What a tile sets */
export const tileSets = (id: BassTile): { wave: BassWave; move: BassMove } =>
	(id === 'saw' || id === 'square' ? { wave: id, move: 'off' } : { wave: 'saw', move: id });

export const SPEED_NAMES: Record<MoveSpeed, string> = {
	'2/1': '2 bars', '1/1': '1 bar', '1/2': '1/2', '1/4': '1/4', '1/4T': '1/4T', '1/8': '1/8', '1/8T': '1/8T', '1/16': '1/16', mix: 'Mixed', note: 'By note',
};
export const SPEED_TIPS: Record<MoveSpeed, string> = {
	'2/1': 'Opens and shuts once in two bars', '1/1': 'Once a bar', '1/2': 'Twice a bar', '1/4': 'Once a beat', '1/4T': 'Three times in two beats',
	'1/8': 'Twice a beat', '1/8T': 'Three times a beat', '1/16': 'Four times a beat', mix: 'Another speed each half bar', note: 'Once over each note, however long it is',
};
