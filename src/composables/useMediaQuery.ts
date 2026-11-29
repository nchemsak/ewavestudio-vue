// src/composables/useMediaQuery.ts
// Whether a media query matches now, as a ref that follows it (for layout that must render a
// control in one place or another, not both: Play and REC in the rail from 1200 px).

import { ref, onBeforeUnmount, getCurrentInstance } from 'vue';

export function useMediaQuery(query: string) {
	const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null;
	const matches = ref(!!mq?.matches);
	if (mq) {
		const on = (e: MediaQueryListEvent) => { matches.value = e.matches; };
		mq.addEventListener('change', on);
		if (getCurrentInstance()) onBeforeUnmount(() => mq.removeEventListener('change', on));
	}
	return matches;
}
