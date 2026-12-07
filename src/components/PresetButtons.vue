<!-- components/PresetButtons.vue -->
<!-- A box of preset buttons in the transport card, used twice, side by side: Sounds (one per
	 built-in sound, src/lib/presets/) and Patterns (one per built-in pattern,
	 src/lib/patterns/), the machine shown's (Bass's, Drums' kits, Drift's progressions...).
	 DrumSequencer applies the choice; this only shows the buttons and which one is lit (the one
	 the sound or pattern matches). Styled like Pattern Tools' buttons, three across. The dice in
	 the top-right corner (like the wave tiles' dice badges) asks for a random one. Its caption
	 is "Sound presets · Bass" on every machine, only the name changing (item 38; it was "Bass
	 sounds", "Drum kits", "Progressions"...), and its dice "Random Bass sound". -->
<template>
	<div class="preset-bar">
		<div class="preset-box" role="group" :aria-labelledby="titleId">
			<div :id="titleId" class="pt-section-title">{{ kind === 'sound' ? 'Sound' : 'Pattern' }} presets<span class="pb-which"> · {{ machine }}</span></div>
			<button type="button" class="preset-dice hw-cap hw-cap-sm" :class="{ rolling }" :aria-label="`Random ${machine} ${kind}`"
				:title="`Random ${kind} (Ctrl+Z goes back)`" @click="roll" @animationend="rolling = false">
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<rect x="3.5" y="3.5" width="17" height="17" rx="4" />
					<circle cx="8" cy="8" r="1.6" />
					<circle cx="12" cy="12" r="1.6" />
					<circle cx="16" cy="16" r="1.6" />
				</svg>
			</button>
			<div class="pt-btn-group preset-grid">
				<button v-for="p in presets" :key="p.id" type="button" class="pt-btn hw-led-mini"
					:class="{ 'is-active': p.id === active }" :aria-pressed="p.id === active" :title="p.description"
					@click="emit('choose', p.id)">{{ p.label }}</button>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue';

defineProps<{
	kind: 'sound' | 'pattern'; // the box: Sound presets or Pattern presets
	machine: string; // the machine shown, as the headers name it: Synth, Bass, Drums, Drift
	presets: ReadonlyArray<{ id: string; label: string; description: string }>;
	active: string | null; // the lit button's id
}>();

const titleId = `preset-box-${useId()}`;

const emit = defineEmits<{
	(e: 'choose', id: string): void;
	(e: 'random'): void;
}>();

// A quick spin of the dice on each roll (nothing lights up after one)
const rolling = ref(false);
function roll() {
	rolling.value = false;
	requestAnimationFrame(() => { rolling.value = true; });
	emit('random');
}
</script>

<style scoped>
/* A compact panel, three across (DrumSequencer places the two boxes) */
.preset-bar {
	min-width: 0;
}

/* Pattern Tools' section look: an inset panel with a centered title */
.preset-box {
	position: relative;
	width: fit-content;
	margin: 0 auto;
	padding: 6px 8px 8px;
	border-radius: var(--pt-radius);
	background-color: var(--pt-inset);
}

/* 12 px (13 elsewhere), so "Pattern presets · Drums" clears the dice by 10 px where the box is
   narrowest (3 px at 13) */
.preset-box .pt-section-title {
	text-align: center;
	white-space: nowrap;
	font-size: 12px;
}

/* The machine's name in the LEDs' colour, as the Step Sequencer's and Sound's headers have it */
.pb-which {
	color: var(--hw-led, #5dffb0);
}

.preset-grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(56px, 1fr));
	gap: 8px 6px;
}

/* Pattern Tools' button size; a long name (Bassline) stays on one line */
.preset-grid .pt-btn {
	min-height: auto;
	line-height: 1;
	font-size: 0.65rem;
	width: 100%;
	/* 1 px lower than centred, for the LED at the cap's top edge */
	padding: 5px 2px 3px;
	white-space: nowrap;
}

/* The dice: the wave tiles' badge, with its pips showing */
.preset-dice {
	position: absolute;
	top: 4px;
	right: 4px;
	width: 22px;
	height: 22px;
	padding: 0;
	border-radius: 8px;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	border: 1px solid transparent;
}

.preset-dice svg {
	width: 18px;
	height: 18px;
}

.preset-dice svg rect {
	fill: none;
	stroke: color-mix(in oklab, var(--cap-ink) 90%, transparent);
	stroke-width: 1.6px;
}

.preset-dice svg circle {
	fill: color-mix(in oklab, var(--cap-ink) 92%, transparent);
}

.preset-dice.rolling svg {
	animation: dice-roll .35s ease-out;
}

@keyframes dice-roll {
	from {
		transform: rotate(0deg);
	}

	to {
		transform: rotate(360deg);
	}
}

@media (prefers-reduced-motion: reduce) {
	.preset-dice.rolling svg {
		animation: none;
	}
}

/* The preset the sound matches stays down, its LED lit (_hardware.scss) */

/* Narrower than 1200 px the two boxes share a row of their own under the knobs, each filling
   its half */
@media (max-width: 1199.98px) {
	.preset-box {
		width: auto;
	}
}
</style>
