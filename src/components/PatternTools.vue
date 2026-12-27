<!-- components/PatternTools.vue -->
<!-- Pattern Tools: what changes all 16 steps at once. Since item 96 (look B of three mockups, the
	 maintainer's note 4 after PR 217: "hard to know what each function does") a screen shows the
	 pattern, each step a bar as tall as it's loud with its note on it, and what a key will do while the
	 pointer is on it, or the keyboard, before it's pressed: a step that comes is half lit, one that goes
	 is red. Every key has a small picture of what it does. The moves are where they go: Earlier and Later
	 under the screen, Octave and Note up and down beside it. Until then three boxes of words: Step Fills,
	 Loudness and Move. What each key does: src/lib/patterns/tools.ts -->
<template>
	<div ref="root" class="pattern-tools" @pointerover="onOver" @pointerleave="pointed = null" @focusin="onFocus" @focusout="focused = null">
		<div class="pt-live">
			<div class="pt-lcd" role="img" :aria-label="`${title}, ${onCount} of ${steps.length} steps on`">
				<span class="pt-lcd-cap" :class="{ aim: !!aim }"><b>{{ aim ? aim.says : title }}</b><span>{{ aim ? hint : stepsText }}</span></span>
				<div class="pt-cols">
					<i v-for="(c, i) in cols" :key="i" :class="{ beat: i % 4 === 0 }">
						<b v-for="b in c.bars" :key="b.kind" :class="b.kind" :style="{ height: `${b.h}%` }"></b>
						<span v-if="c.name">{{ c.name }}<small v-if="c.octave">{{ c.octave }}</small></span>
					</i>
				</div>
			</div>

			<!-- Drums have no notes to move: Octave and Note rest -->
			<div class="pt-pitch" role="group" aria-label="Octave and note">
				<button v-for="k in PITCH" :key="k.id" type="button" class="pt-btn pt-key" :data-tool="k.id" :aria-label="k.name" :disabled="noOctave"
					:title="noOctave ? 'A drum hit has no note to move' : k.tip" @click="k.go"><svg viewBox="0 0 10 10" aria-hidden="true"><path :d="k.icon" /></svg>{{ k.label }}</button>
			</div>
			<div class="pt-moves" role="group" aria-label="Move">
				<button v-for="k in MOVES" :key="k.id" type="button" class="pt-btn pt-key" :data-tool="k.id" :aria-label="k.name" :title="k.tip"
					@click="k.go"><svg viewBox="0 0 10 10" aria-hidden="true"><path :d="k.icon" /></svg>{{ k.label }}</button>
			</div>

			<div class="pt-row pt-fills" role="group" aria-label="Which steps are on">
				<template v-for="k in FILLS" :key="k.id">
					<!-- Random steps are rolled, so a die (item 50: a button called Random until then) -->
					<button v-if="k.id === 'random'" type="button" class="pt-die" data-tool="random" aria-label="Random steps"
						title="Random steps: roll which steps are on (Ctrl+Z goes back)" @click="fillRolls++; fill('random')"><DiceFace :size="26" :rolls="fillRolls" :start="3" /></button>
					<button v-else type="button" class="pt-btn pt-tile" :class="{ 'pt-danger': k.id === 'clear' }" :data-tool="k.id" @click="fill(k.id)"><svg viewBox="0 0 48 16" aria-hidden="true"><path
						v-for="(d, lit) in k.picture" :key="lit" :d="d" :class="{ lit }" /></svg>{{ k.label }}</button>
				</template>
			</div>
			<!-- Loudness (item 87; Humanize until then). `nudge`: a card's VEL switch was turned on while
				 every step is at full velocity, so these keys glow for a moment: they make the softer steps
				 VEL needs -->
			<div class="pt-row pt-loud" :class="{ 'pt-nudged': nudged }" role="group" aria-label="Loudness of the steps">
				<template v-for="k in SHAPES" :key="k.id">
					<button v-if="k.id === 'random'" type="button" class="pt-die" data-tool="v-random" aria-label="Random loudness"
						title="Random loudness: roll each step's (Ctrl+Z goes back)" @click="shapeRolls++; shape('random')"><DiceFace :size="26" :rolls="shapeRolls" :start="2" /></button>
					<button v-else type="button" class="pt-btn pt-tile" :class="{ 'pt-danger': k.id === 'reset' }" :data-tool="`v-${k.id}`" @click="shape(k.id)"><svg viewBox="0 0 48 16" aria-hidden="true"><path
						:d="k.picture" class="lit" /></svg>{{ k.label }}</button>
				</template>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import DiceFace from './DiceFace.vue';
import { VELOCITY_SHAPES, velocityShape, type VelocityShapeId } from '../lib/patterns/velocityShapes';
import { fillSteps, preview, type FillId, type Tool } from '../lib/patterns/tools';
import type { MoveKind } from '../lib/patterns/move';
import type { KeyScale } from '../lib/melody/theory';

const props = defineProps<{
	steps: boolean[];
	velocities: number[];
	pitches: number[];
	/** Whose steps they are, on the screen: "Pattern B", or "Pattern B · Snare" */
	title: string;
	/** The key and the range the notes move in, and a note's name (C#3) */
	keyRoot: string;
	keyScale: KeyScale;
	minHz: number;
	maxHz: number;
	noteName: (hz: number) => string;
	nudge?: number; // a new value makes Loudness glow for a moment
	noOctave?: boolean; // Drums: Octave and Note rest (a drum hit has no note)
}>();
const emit = defineEmits<{
	(e: 'update:steps', v: boolean[]): void;
	(e: 'update:velocities', v: number[]): void;
	(e: 'octave-shift', delta: number): void;
	(e: 'note-step', delta: number): void;
	(e: 'move', kind: MoveKind): void;
}>();

const nudged = ref(false);
let nudgeTimer: ReturnType<typeof setTimeout> | null = null;
watch(() => props.nudge, () => {
	nudged.value = false;
	if (nudgeTimer) clearTimeout(nudgeTimer);
	// One frame off, so a second nudge restarts the glow
	requestAnimationFrame(() => {
		nudged.value = true;
		nudgeTimer = setTimeout(() => { nudged.value = false; }, 2400);
	});
});
onBeforeUnmount(() => { if (nudgeTimer) clearTimeout(nudgeTimer); });

// THE KEYS START
const fillRolls = ref(0), shapeRolls = ref(0); // the dice's tumbles
const fill = (id: FillId) => emit('update:steps', fillSteps(id, props.steps));
const shape = (id: VelocityShapeId) => emit('update:velocities', velocityShape(id, props.velocities.length));

// Their pictures: 16 steps, those that are off faint, or each as tall as it's loud
const SIXTEEN = [...Array(16).keys()];
const cell = (i: number, h: number, foot = 16) => `M${i * 3 + 0.3} ${(foot - h).toFixed(1)}h2.200v${h.toFixed(1)}h-2.200z`;
const ofSteps = (on: (i: number) => boolean) => [false, true].map((lit) => SIXTEEN.filter((i) => on(i) === lit).map((i) => cell(i, 14, 15)).join(''));
const FILLS: { id: FillId; label: string; picture: string[] }[] = [
	{ id: 'all', label: 'All', picture: ofSteps(() => true) },
	{ id: 'every2', label: 'Every 2', picture: ofSteps((i) => i % 2 === 0) },
	{ id: 'every4', label: 'Every 4', picture: ofSteps((i) => i % 4 === 0) },
	// (a bar, and what's off in it)
	{ id: 'invert', label: 'Invert', picture: [false, true].map((lit) => SIXTEEN.map((i) => cell(i, 7, (i % 4 === 0) === lit ? 7 : 16)).join('')) },
	{ id: 'random', label: 'Random steps', picture: [] },
	{ id: 'clear', label: 'Clear', picture: ofSteps(() => false) },
];
const SHAPES = VELOCITY_SHAPES.map((s) => ({ ...s, picture: s.id === 'random' ? '' : velocityShape(s.id, 16).map((v, i) => cell(i, 1.5 + v * 14)).join('') }));

type Key = { id: string; label: string; name: string; tip: string; icon: string; tool: Tool; go: () => void };
const LEFT = 'M7.500 1L2 5l5.500 4z', RIGHT = 'M2.500 1L8 5l-5.500 4z', UP = 'M5 2.500L9 8H1z', DOWN = 'M5 8L1 2.500h8z';
const OCTAVE_UP = 'M1 .600h8v1.400H1zM5 3l3.600 3.800H6v3H4v-3H1.400z', OCTAVE_DOWN = 'M1 8h8v1.400H1zM5 7L1.400 3.200H4v-3h2v3h2.600z';
const PITCH: Key[] = [
	{ id: 'octave-up', label: 'Octave', name: 'Octave up', tip: 'Every pad an octave up', icon: OCTAVE_UP, tool: { octave: 1 }, go: () => emit('octave-shift', 1) },
	{ id: 'note-up', label: 'Note', name: 'Note up', tip: 'Every pad one note up the scale', icon: UP, tool: { note: 1 }, go: () => emit('note-step', 1) },
	{ id: 'note-down', label: 'Note', name: 'Note down', tip: 'Every pad one note down the scale', icon: DOWN, tool: { note: -1 }, go: () => emit('note-step', -1) },
	{ id: 'octave-down', label: 'Octave', name: 'Octave down', tip: 'Every pad an octave down', icon: OCTAVE_DOWN, tool: { octave: -1 }, go: () => emit('octave-shift', -1) },
];
const MOVES: Key[] = [
	{ id: 'earlier', label: 'Earlier', name: 'Shift earlier', tip: 'Every step one to the left; step 1 comes round to the end', icon: LEFT, tool: { move: 'left' }, go: () => emit('move', 'left') },
	{ id: 'reverse', label: 'Reverse', name: 'Reverse', tip: 'The pattern backwards', icon: 'M3.500 0L0 2.800l3.500 2.800V3.700h5V1.900h-5zM6.500 4.400L10 7.200 6.500 10V8.100h-5V6.300h5z', tool: { move: 'reverse' }, go: () => emit('move', 'reverse') },
	{ id: 'later', label: 'Later', name: 'Shift later', tip: 'Every step one to the right; step 16 comes round to the start', icon: RIGHT, tool: { move: 'right' }, go: () => emit('move', 'right') },
];
// THE KEYS END

// THE SCREEN START
/** What each key would do, by its `data-tool`, and what the screen calls it */
const TOOLS: Record<string, { says: string; tool: Tool }> = {};
for (const k of FILLS) TOOLS[k.id] = { says: k.label, tool: { fill: k.id } };
for (const k of SHAPES) TOOLS[`v-${k.id}`] = { says: k.id === 'random' ? 'Random loudness' : k.label, tool: { shape: k.id } };
for (const k of [...PITCH, ...MOVES]) TOOLS[k.id] = { says: k.name, tool: k.tool };

// The key pointed at (a mouse or a pen: a finger has pressed it by then), or the one the keyboard is on
const root = ref<HTMLElement | null>(null);
const pointed = ref<string | null>(null), focused = ref<string | null>(null);
const toolOf = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('[data-tool]:not(:disabled)')?.dataset.tool ?? null;
function onOver(e: PointerEvent) { if (e.pointerType !== 'touch') pointed.value = toolOf(e); }
function onFocus(e: FocusEvent) { focused.value = (e.target as HTMLElement).matches(':focus-visible') ? toolOf(e) : null; }
const aim = computed(() => {
	const by = pointed.value ?? focused.value;
	return by && !(props.noOctave && PITCH.some((k) => k.id === by)) ? { ...TOOLS[by], byKey: !pointed.value } : null;
});

const lane = computed(() => ({ steps: props.steps, velocities: props.velocities, pitches: props.pitches }));
const then = computed(() => (aim.value ? preview(aim.value.tool, lane.value, { root: props.keyRoot, scale: props.keyScale, minHz: props.minHz, maxHz: props.maxHz }) : null));
const onCount = computed(() => props.steps.filter(Boolean).length);
const stepsText = computed(() => `${onCount.value} step${onCount.value === 1 ? '' : 's'}`);
const same = computed(() => !!then.value && props.steps.every((on, i) => on === then.value!.steps[i]
	&& (!on || (Math.abs(props.velocities[i] - then.value!.velocities[i]) < 0.005 && Math.abs(props.pitches[i] / then.value!.pitches[i] - 1) < 1e-4))));
const hint = computed(() => (!then.value ? 'a new roll each time' : same.value ? 'as it is now' : aim.value?.byKey ? 'press Enter to keep it' : 'click to keep it'));

type Bar = { kind: 'on' | 'new' | 'gone' | 'off'; h: number };
/** A bar's height, a share of the screen's: room for its note's name, then its loudness */
const tall = (v: number) => 30 + 70 * Math.max(0, Math.min(1, v));
const cols = computed(() => {
	const now = lane.value, next = then.value ?? now, tool = aim.value?.tool;
	const moves = !!tool && 'move' in tool, tunes = !!tool && ('octave' in tool || 'note' in tool);
	return next.steps.map((on, i) => {
		const h = tall(next.velocities[i]), was = moves ? on : now.steps[i], wasH = moves ? h : tall(now.velocities[i]);
		// (behind first: what goes over what stays, or what comes over what's there)
		const bars: Bar[] = !on ? [{ kind: was ? 'gone' : 'off', h: was ? wasH : 16 }]
			: !was ? [{ kind: 'new', h }]
				: h > wasH + 1 ? [{ kind: 'new', h }, { kind: 'on', h: wasH }]
					: h < wasH - 1 ? [{ kind: 'gone', h: wasH }, { kind: 'on', h }] : [{ kind: 'on', h }];
		// Its note, whose octave shows while a key would move it
		const [, name, octave] = on && !props.noOctave ? props.noteName(next.pitches[i]).match(/^(\D+)(-?\d+)$/) ?? [] : [];
		return { bars, name, octave: tunes ? octave : '' };
	});
});
// THE SCREEN END
</script>

<style scoped>
/* The card's width decides the layout (container queries), not the window's */
.pattern-tools {
	--lcd-bg: #0c1118;
	--lcd-ink: #cfe0ff;
	--gone: #ff8a76;
	flex: 1 1 auto;
	display: flex;
	flex-direction: column;
	max-width: none;
	container: pattern-tools / inline-size;
}

.theme-analog .pattern-tools {
	--lcd-bg: #160f05;
	--lcd-ink: #ffcf8a;
}

/* Beside the Melody Maker (item 83's Compose part) and in a narrow window: the screen with its keys
   round it, over the two rows of pictures */
.pt-live {
	flex: 1 1 auto;
	display: grid;
	grid-template: "screen pitch" minmax(96px, 1.7fr) "moves pitch" 28px "fills fills" minmax(54px, 1fr) "loud loud" minmax(54px, 1fr) / minmax(0, 1fr) 84px;
	gap: 9px 8px;
}

/* A tablet's Compose tab: the pictures beside them */
@container pattern-tools (min-width: 600px) {
	.pt-live {
		grid-template: "screen pitch fills" 60px "screen pitch loud" 23px "moves pitch loud" 28px / minmax(0, 1fr) 84px minmax(0, 1.2fr);
		column-gap: 10px;
	}
}

.pt-lcd {
	grid-area: screen;
	display: flex;
	flex-direction: column;
	gap: 6px;
	min-width: 0;
	padding: 8px 9px 7px;
	border-radius: 7px;
	background: var(--lcd-bg);
	box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 8px rgb(0 0 0 / .7);
	color: var(--lcd-ink);
}

.pt-lcd-cap {
	display: flex;
	justify-content: space-between;
	gap: 8px;
	font: 700 10px/11px var(--pt-font);
	letter-spacing: .04em;
	text-transform: uppercase;
	white-space: nowrap;
	opacity: .75;
}

.pt-lcd-cap b {
	overflow: hidden;
	text-overflow: ellipsis;
}

.pt-lcd-cap.aim {
	color: var(--hw-led);
	opacity: 1;
}

.pt-cols {
	flex: 1 1 auto;
	display: grid;
	grid-template-columns: repeat(16, minmax(0, 1fr));
	gap: 2px;
}

.pt-cols i {
	position: relative;
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
	min-width: 0;
	font-style: normal;
}

.pt-cols b {
	position: absolute;
	inset: auto 0 0;
	border-radius: 2.5px;
	background: var(--lcd-ink);
}

.pt-cols .off { opacity: .1; }
.pt-cols .beat .off { opacity: .2; }
.pt-cols .new { opacity: .5; }
.pt-cols .gone { background: var(--gone); opacity: .45; }

.pt-cols span {
	position: relative;
	padding-bottom: 3px;
	font: 700 10px/10px var(--pt-font);
	letter-spacing: -.05em;
	text-align: center;
	color: var(--lcd-bg);
}

.pt-cols small {
	display: block;
	font: inherit;
}

/* (high contrast drops every fill, and the bars are fills: the screen keeps its own colours) */
@media (forced-colors: active) {
	.pt-lcd {
		forced-color-adjust: none;
	}
}

/* Each key: its picture and its word */
.pt-key,
.pt-tile {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	min-width: 0;
	min-height: 0;
	padding: 0 2px;
	font: 700 11px/1 var(--pt-font);
	white-space: nowrap;
}

.pt-tile {
	flex-direction: column;
	gap: 7px;
}

.pt-key svg {
	flex: none;
	width: 10px;
	height: 10px;
	fill: currentColor;
}

/* (what comes after its word points that way: Later) */
.pt-key[data-tool="later"] {
	flex-direction: row-reverse;
}

.pt-tile svg {
	width: min(48px, 82%);
	height: 17px;
}

.pt-tile path {
	fill: rgb(255 255 255 / .16);
}

.pt-tile path.lit {
	fill: var(--lcd-ink);
}

.pt-tile.pt-danger path.lit {
	fill: var(--gone);
}

.pt-btn:disabled {
	opacity: .4;
	cursor: not-allowed;
}

.pt-pitch {
	grid-area: pitch;
	display: grid;
	grid-template-rows: repeat(4, minmax(0, 1fr));
	gap: 6px;
}

.pt-moves {
	grid-area: moves;
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 7px;
}

.pt-row {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr)) 34px minmax(0, 1fr);
	gap: 7px;
}

.pt-fills { grid-area: fills; }
.pt-loud { grid-area: loud; }

/* Random steps and loudness: the die in a key's place (item 50); it sinks a pixel when pressed */
.pt-die {
	display: grid;
	place-items: center;
	padding: 0;
	border: 0;
	background: none;
	cursor: pointer;
}

.pt-die:active {
	transform: translateY(1px);
}

.pt-die:focus-visible {
	outline: 2px solid var(--pt-ring);
	outline-offset: 1px;
	border-radius: 6px;
}

/* Loudness, nudged by a VEL switch: its keys glow in the accent, twice */
.pt-nudged .pt-btn {
	animation: pt-nudge 1.2s ease-in-out 2;
}

@keyframes pt-nudge {
	50% {
		box-shadow: 0 0 0 2px hsl(var(--pt-accent) 80% 62% / 0.9), 0 0 14px hsl(var(--pt-accent) 80% 62% / 0.7);
	}
}

/* A phone held upright: Octave and Note in a row of their own */
@container pattern-tools (max-width: 339.98px) {
	.pt-live {
		grid-template: "screen" 104px "moves" 32px "pitch" 32px "fills" 54px "loud" 54px / minmax(0, 1fr);
	}

	.pt-pitch {
		grid-template: none / repeat(4, minmax(0, 1fr));
	}

	.pt-row {
		grid-template-columns: repeat(4, minmax(0, 1fr)) 28px minmax(0, 1fr);
		gap: 5px;
	}
}

@media (prefers-reduced-motion: reduce) {
	.pt-nudged .pt-btn {
		animation: none;
		box-shadow: 0 0 0 2px hsl(var(--pt-accent) 80% 62% / 0.9);
	}
}
</style>
