// src/composables/useSafetyCopy.ts
// Keeps the safety copy (item 84: src/lib/storage/draft.ts) of work that isn't saved: at most KEEP_MS
// after a change, and at once as the page is hidden or left. It goes as soon as there's nothing to
// lose: a Save, a Save as…, or another project opened or made in its place (which asks first).
// ProjectControls calls it, as it knows when work would be lost; useProjectSync opens a copy left by
// an earlier page.

import { watch, onMounted, onUnmounted } from 'vue';
import { useProjectStore } from '../stores/projectStore';
import { dropDraft, keepDraft } from '../lib/storage/draft';

const KEEP_MS = 2000;

// `atRisk`: there's work that would be lost; `hash`: its settings, to tell whether they changed
export function useSafetyCopy(atRisk: () => boolean, hash: () => string) {
	const store = useProjectStore();
	let timer: ReturnType<typeof setTimeout> | null = null;
	// What the copy holds (null: there's none; undefined: whatever an earlier page left)
	let kept: string | null | undefined;

	function keep() {
		if (timer) clearTimeout(timer);
		timer = null;
		if (!store.loaded) return;
		store.flushPending(); // a change made just now counts
		const work = atRisk() ? JSON.stringify([store.projectId, store.name, hash()]) : null;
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
		else timer ??= setTimeout(keep, KEEP_MS);
	});
	const onHide = () => { if (document.visibilityState === 'hidden') keep(); };
	onMounted(() => {
		document.addEventListener('visibilitychange', onHide);
		window.addEventListener('pagehide', keep);
	});
	onUnmounted(() => {
		if (timer) clearTimeout(timer);
		document.removeEventListener('visibilitychange', onHide);
		window.removeEventListener('pagehide', keep);
	});
}
