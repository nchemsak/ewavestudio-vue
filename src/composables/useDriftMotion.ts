// src/composables/useDriftMotion.ts
// Drift's Motion on the X/Y pad (the plan's item 19): where the engine has the pad's dot now
// (its driftMotionNow(), pad units), read on the views' clock (30 times a second,
// src/lib/viewClock.ts; every frame until item 54) into one reactive object while Motion moves
// something and the sequencer plays (or the dot is still gliding home after Stop), as the LFO
// visualizer's clock (useLfoVisual.ts). Only the pad reads its fields, so only it redraws with it. With prefers-reduced-motion it never runs: the pad shows the path only.

import { reactive, watch, onBeforeUnmount, type Ref } from 'vue';
import { everyViewFrame } from '../lib/viewClock';

export type DriftMotionView = { x: number | null; y: number | null };

export function useDriftMotion(opts: {
	now: () => { x: number; y: number } | null;
	active: Ref<boolean>; // Depth above 0 and playing
}) {
	const view = reactive<DriftMotionView>({ x: null, y: null });
	const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
	let stopClock: (() => void) | null = null;

	function tick() {
		const p = mq?.matches ? null : opts.now();
		view.x = p ? Math.round(p.x * 1000) / 1000 : null;
		view.y = p ? Math.round(p.y * 1000) / 1000 : null;
		// Keeps going while playing, and after Stop until the dot is home
		if (!opts.active.value && !p) { stopClock?.(); stopClock = null; }
	}

	watch(opts.active, (on) => {
		if (on && !stopClock) stopClock = everyViewFrame(tick);
	}, { immediate: true });

	onBeforeUnmount(() => { stopClock?.(); stopClock = null; });
	return view;
}
