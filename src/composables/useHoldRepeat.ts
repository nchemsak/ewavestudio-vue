// src/composables/useHoldRepeat.ts
// The Simple view's and phone mode's tempo and swing keys (item 72, note 17; the arithmetic in
// src/lib/tempoKeys.ts):
// - hold(step): a − / + key that steps once when pressed and, held, runs, faster the longer it's
//   held. The step lands when the finger does (pointerdown); a click with no press before it
//   (the keyboard's Enter, a screen reader's: press.ts) steps once. The Full view's − / + since
//   item 86, at their own pace (`pace`).
// - drag(get, set, onTap): the tempo's number, dragged up or down to change it; a press that
//   hardly moves is a tap (the dial: TempoDial.vue). From the keyboard: Enter taps, ↑ / ↓ step.
// Bound with v-bind="hold(() => …)", as Vue takes `onX` keys for listeners.

import { onBeforeUnmount } from 'vue';
import { holdDelay, dragTempo, DRAG_SLOP, MIN_BPM, MAX_BPM } from '../lib/tempoKeys';
import { isPlainClick } from '../lib/press';

/** `pace(n)`: how long until the nth repeat, in ms */
export function useHoldRepeat(pace: (n: number) => number = holdDelay) {
	let timer: ReturnType<typeof setTimeout> | null = null;
	const stop = () => {
		if (timer != null) clearTimeout(timer);
		timer = null;
	};
	onBeforeUnmount(stop);

	function start(step: () => void) {
		stop();
		step();
		let n = 0;
		const tick = () => {
			step();
			timer = setTimeout(tick, pace(++n));
		};
		timer = setTimeout(tick, pace(0));
	}

	const hold = (step: () => void) => ({
		onPointerdown: (e: PointerEvent) => {
			if (e.button !== 0) return;
			(e.currentTarget as Element).setPointerCapture?.(e.pointerId);
			start(step);
		},
		onPointerup: stop,
		onPointercancel: stop,
		onLostpointercapture: stop,
		onClick: (e: MouseEvent) => {
			if (isPlainClick(e)) step();
		},
		// A long press on a touch screen opens no menu
		onContextmenu: (e: Event) => e.preventDefault(),
	});

	let press: { id: number; y: number; from: number; moved: boolean } | null = null;
	const drag = (get: () => number, set: (v: number) => void, onTap: () => void) => ({
		onPointerdown: (e: PointerEvent) => {
			if (e.button !== 0) return;
			(e.currentTarget as Element).setPointerCapture?.(e.pointerId);
			press = { id: e.pointerId, y: e.clientY, from: get(), moved: false };
		},
		onPointermove: (e: PointerEvent) => {
			if (!press || e.pointerId !== press.id) return;
			const dy = e.clientY - press.y;
			if (!press.moved && Math.abs(dy) < DRAG_SLOP) return;
			press.moved = true;
			set(dragTempo(press.from, dy));
		},
		onPointerup: (e: PointerEvent) => {
			if (!press || e.pointerId !== press.id) return;
			const tapped = !press.moved;
			press = null;
			if (tapped) onTap();
		},
		onPointercancel: () => { press = null; },
		onClick: (e: MouseEvent) => {
			if (isPlainClick(e)) onTap();
		},
		onKeydown: (e: KeyboardEvent) => {
			const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
			if (!d) return;
			e.preventDefault();
			set(Math.max(MIN_BPM, Math.min(MAX_BPM, get() + d)));
		},
		onContextmenu: (e: Event) => e.preventDefault(),
	});

	return { hold, drag, stop };
}
