// src/composables/useSafetyCopy.ts
// Keeps the safety copy (item 84: src/lib/storage/draft.ts) of work that isn't saved: at most KEEP_MS
// after the store has a change (0.1 s after it's made), and at once as the page is hidden or left. A
// copy takes 0.5 ms, 2.4 on a device six times slower. Safari drops what a page writes as it's left, so
// the wait is short, and the copy is made before the browser's question on leaving too.
// It goes as soon as there's nothing to lose: a Save, a Save a copy…, or another project opened or made in
// its place (which asks first).
// ProjectControls calls it, as it knows when work would be lost; useProjectSync opens a copy left by
// an earlier page.

import { watch, onMounted, onUnmounted } from 'vue';
import { useProjectStore } from '../stores/projectStore';
import { dropDraft, keepDraft } from '../lib/storage/draft';

const KEEP_MS = 500;
// The first one after a start waits until the app is surely up: it's also what says that the work an
// earlier page left could be opened (`tries` in draft.ts)
const FIRST_MS = 2000;

// `atRisk`: there's work that would be lost; `hash`: its settings, to tell whether they changed
export function useSafetyCopy(atRisk: () => boolean, hash: () => string) {
	const store = useProjectStore();
	let timer: ReturnType<typeof setTimeout> | null = null;
	// What the copy holds (null: there's none; undefined: whatever an earlier page left)
	let kept: string | null | undefined;

	function keep(leaving = false) {
		if (timer) clearTimeout(timer);
		timer = null;
		if (!store.loaded) return;
		// As the page is left, a change made just now counts. Otherwise only what has settled in the store:
		// handed over halfway through a burst of changes, it would be an undo step of its own
		if (leaving) store.flushPending();
		const work = atRisk() ? [store.projectId, store.name, hash()].join('\n') : null;
		if (work === kept) return;
		kept = work;
		const { projectId, name, fromLink, data } = store;
		(work ? keepDraft({ projectId, name, fromLink, data: JSON.parse(JSON.stringify(data)) }) : dropDraft()).catch((err) => {
			console.warn('Safety copy not kept:', err);
			kept = undefined; // the next change tries again
		});
	}

	watch(() => [atRisk(), hash(), store.name] as const, ([risk]) => {
		if (!risk) keep();
		else timer ??= setTimeout(keep, kept === undefined ? FIRST_MS : KEEP_MS);
	});
	const onLeave = () => keep(true);
	const onHide = () => { if (document.visibilityState === 'hidden') onLeave(); };
	onMounted(() => {
		document.addEventListener('visibilitychange', onHide);
		window.addEventListener('beforeunload', onLeave);
		window.addEventListener('pagehide', onLeave);
	});
	onUnmounted(() => {
		if (timer) clearTimeout(timer);
		document.removeEventListener('visibilitychange', onHide);
		window.removeEventListener('beforeunload', onLeave);
		window.removeEventListener('pagehide', onLeave);
	});
}
