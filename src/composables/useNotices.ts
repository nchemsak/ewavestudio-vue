// src/composables/useNotices.ts
// The app's messages, one place for all of them and one at a time (item 88; the maintainer: "check all
// messages and make sure none overlap or get in the way of each other"). Until then each had a corner of
// its own: a new version's Reload lay under "not saved yet", a phone's Phone view key on Back up.
//
// A component says when it has something to show (useNotice()), and draws it only while it's its turn, in a
// box with the class `notice` (_notices.scss: the place, clear of the keys at the page's edge). The first in
// NOTICES goes first; the others wait, and come when it's gone. What a finger has just done is answered at
// once, over a menu or sheet too; the rest waits until those are closed, and until the quick tour is over.
import { computed, onBeforeUnmount, reactive, watch } from 'vue';
import { openLayers } from './useLayer';
import { tour } from './useTour';

/** Every message, the first to show first */
export const NOTICES = [
	'copied',  // "Link copied": 3 s
	'undo',    // "Deleted “Name” · Undo": 8 s
	'nothing', // Play with nothing to play: 8 s
	'told',    // something the person should know (say.ts's tell()), until it's closed
	'learn',   // MIDI learn's bar, while it's on
	'left',    // work left unsaved, open again: 12 s
	'shared',  // a friend's song, until it plays
	'update',  // a new version: Later, Reload
	'backup',  // the one reminder to back up, until it's answered
] as const;
export type NoticeId = typeof NOTICES[number];
/** An answer to what was just done: over a menu, a sheet and the tour (which waits for it) too */
const AT_ONCE: readonly NoticeId[] = ['copied', 'undo', 'nothing', 'told', 'learn'];

/** Which of those wanted shows now; `busy`: a menu, a sheet or the tour is open */
export const nextNotice = (wanted: ReadonlySet<NoticeId>, busy: boolean): NoticeId | null =>
	NOTICES.find((id) => wanted.has(id) && (!busy || AT_ONCE.includes(id))) ?? null;

const wanted = reactive(new Set<NoticeId>());
/** The one on the page */
export const notice = computed(() => nextNotice(wanted, openLayers.value > 0 || tour.value !== ''));

/** `want` says while there's something to show; the answer says while it's its turn */
export function useNotice(id: NoticeId, want: () => boolean) {
	watch(want, (on) => { if (on) wanted.add(id); else wanted.delete(id); }, { immediate: true, flush: 'sync' });
	onBeforeUnmount(() => { wanted.delete(id); });
	return computed(() => want() && notice.value === id);
}
