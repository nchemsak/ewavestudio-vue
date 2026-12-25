// src/composables/usePlayView.ts
// The Play view (the plan's item 51, option C of three mockups): a layout for tablets and the
// computer's Simple, built from phone mode's parts (PhoneLayout.vue with `play`). A tablet (a
// touch screen more than 500 px on its short side) opens in it, a computer in the Full view (the
// whole synth); Simple | Full in either top bar switches, remembered on that device (localStorage
// `view`). A phone keeps phone mode (usePhoneMode.ts), whichever is remembered.
import { ref, computed } from 'vue';
import { storageKey } from '../lib/storage/namespace';
import { usePhoneMode } from './usePhoneMode';

const KEY = storageKey('view');
export const TABLET = '(pointer: coarse) and (min-width: 501px) and (min-height: 501px)';
// Room for it: the smallest tablets are about 600 × 960. A computer's window with less keeps the Full
// view, and its Simple | Full doesn't show. A window 870 px wide may be any height (item 86): zoomed
// in to 200 %, a full-size window is about 960 × 470, and the view jumped to the Full view. Under
// 560 px it scrolls instead (PhoneLayout.vue, "A short window"); narrower, its pads would be slivers
export const FITS = '(min-width: 600px) and (min-height: 560px), (min-width: 870px)';
export type View = 'simple' | 'full';

const tablet = ref(false);
const fits = ref(true);
const chosen = ref<View | null>(null);
let started = false;

function start() {
	if (started || typeof window === 'undefined' || !window.matchMedia) return;
	started = true;
	try {
		const v = localStorage.getItem(KEY);
		if (v === 'simple' || v === 'full') chosen.value = v;
	} catch { /* private mode */ }
	// Read once, as the app opens: a keyboard's trackpad attached to an iPad later (a fine
	// pointer) doesn't swap the view under the hand
	tablet.value = window.matchMedia(TABLET).matches;
	const f = window.matchMedia(FITS);
	const read = () => { fits.value = f.matches; };
	read();
	f.addEventListener?.('change', read);
}

// The view picked, or the device's first: Simple on a tablet, Full on a computer
const view = computed<View>(() => chosen.value ?? (tablet.value ? 'simple' : 'full'));

function setView(v: View) {
	chosen.value = v;
	try { localStorage.setItem(KEY, v); } catch { /* private mode: for this visit only */ }
}

export function usePlayView() {
	start();
	const phone = usePhoneMode();
	// Simple | Full can be chosen: not on a phone (phone mode, or the Full view a phone chose),
	// and with room for the Play view
	const offered = computed(() => fits.value && !phone.onPhone.value);
	// The Play view shows: Simple, where it's offered
	const active = computed(() => view.value === 'simple' && offered.value);
	return { active, offered, view, tablet, setView };
}
