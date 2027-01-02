// src/composables/useBarShown.ts
// The bar at the piano's keys as falling notes come down onto it, and the one over it (item 116). The song goes
// on to the next bar as the engine builds it, a few hundredths of a second before or after that bar is at the
// keys: until both have, what's shown goes on from the last bar's middle, so nothing jumps and the key that
// lights is the note that sounds
import { computed, shallowRef, watch } from 'vue';
import type { RollSeg } from '../lib/melody/roll';

/** `at`: which bar of the song (a loop's: which pattern). Every bar has its own: a pattern's last repeat has another
 * pattern after it, which the one before hasn't (item 119: told apart by their pattern alone, the next one's
 * notes showed a beat early, then went again). `now`: its hits; `next`: the bar's after it, null where it's
 * the same again */
export type Bars = { at: number | string; now: readonly RollSeg[]; next: readonly RollSeg[] | null };

export function useBarShown(bars: () => Bars, pos: () => number | null | undefined) {
	const given = computed(bars);
	const where = computed(() => { const p = pos(); return p == null ? 'stopped' : p < 3 ? 'start' : p < 13 ? 'middle' : 'end'; });
	const middle = shallowRef<Bars | null>(null);
	// (not at once: a pattern's hits, the next one's and which it is change one after the other)
	watch([where, given], ([w, b]) => {
		if (w === 'stopped') middle.value = null;
		else if (w === 'middle' || (w === 'end' && b.at === middle.value?.at)) middle.value = b;
	}, { immediate: true });
	return computed((): Bars => {
		const b = given.value, m = middle.value;
		if (m && where.value === 'end' && b.at !== m.at) return m;
		if (m?.next && where.value === 'start' && b.at === m.at) return { at: m.at, now: m.next, next: null };
		return b;
	});
}
