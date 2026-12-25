// src/composables/useProjectSync.ts
// Connects the app's settings to the project store (stores/projectStore.ts):
// - every change to the settings is copied into the store (UI -> store), once they have been
//   still for SYNC_MS; the store is what ProjectControls saves, exports and compares to show
//   unsaved changes;
// - a project put into the store (opened, imported, new) is applied to the settings
//   (store -> UI);
// - File -> New, and deleting the open project, start from factory defaults: the store's
//   newProject({ reset }) calls the reset registered here (setResetHook), for that new project
//   only;
// - work an earlier page left unsaved opens again, still not saved (item 84: its safety copy,
//   src/lib/storage/draft.ts, which useSafetyCopy keeps);
// - else the last opened project is remembered and reopened when the page loads. Unless the page
//   was opened from a share link (`#p=…`, src/lib/storage/share.ts): then that project opens,
//   as an unsaved copy (project.openShared()), and so does a share link pasted into the
//   address bar of an open page (hashchange; asking first if there are unsaved changes);
// - the very first visit in a browser (no last project, no share link, never opened before:
//   the 'visited' flag) opens a starter beat (opts.startFirstVisit) instead of empty pads. So does
//   the first plain one of someone who came by a friend's link; the quick tour shows over either
//   (item 57: useTour.ts).
// Saving to IndexedDB happens only in ProjectControls, on an explicit Save.
//
// Call once, from DrumSequencer's setup: it registers watchers and a mount hook.

import { watch, onMounted, onUnmounted, toRaw } from 'vue';
import { useProjectStore } from '../stores/projectStore';
import { oweTour, tour, tourOwed } from './useTour';
import { remember, remembered, storageKey } from '../lib/storage/namespace';
import { tell } from '../lib/say';
import { count } from '../lib/analytics';
import { BrokenProjectError, brokenProjectMessage } from '../lib/storage/projects';
import { leaveDraft, takeDraft } from '../lib/storage/draft';
import { NewerVersionError, newerMessage } from '../lib/schema/projectSchema';
import { shareCodeFrom } from '../lib/storage/shareCode';

export const BROKEN_SHARE_MESSAGE =
	'This share link couldn’t be opened: it is incomplete (perhaps cut short when it was sent) or damaged, ' +
	'or it was made by a newer version of the app.';
// The last project couldn't even be looked for (item 84): the browser won't let the app at its
// storage, or a newer version of the app has changed it
const unreadMessage = (err: unknown) => err instanceof NewerVersionError ? newerMessage('Your list of saves') :
	'Your saved projects can’t be read just now. Close the app and open it again, or restart the browser. ' +
	'Until then, Save to a file in the menu keeps what you make.';

export const SAVING_OFF_MESSAGE = 'Saving is off: this browser won’t let the app keep anything. Save to a file, in the menu, keeps your song.';

// How long the settings must be still before a change is copied into the store
export const SYNC_MS = 100;
// A first visit's quick tour comes this long after its project has opened: the page is seen first
const TOUR_AFTER_MS = 1000;

export function useProjectSync(opts: {
	// The saved settings' refs (DrumSequencer's projectState): watched, never changed here.
	// buildSnapshot() must read nothing else, or a change to it would be missed.
	settings: object;
	// All saved settings as a plain object (snapshot.ts)
	buildSnapshot: () => any;
	// Restore settings from a snapshot (snapshot.ts)
	applySnapshot: (s: any) => void;
	// Factory defaults for File -> New, including UI-only parts such as closing menus
	resetUiToFactoryDefaults: () => void;
	// The very first visit in this browser: set up the starter beat (a sound and a pattern),
	// before the first project is made from the settings
	startFirstVisit?: () => void | Promise<void>;
}) {
	const { settings, buildSnapshot, applySnapshot, resetUiToFactoryDefaults, startFirstVisit } = opts;

	const project = useProjectStore();

	// Remember last opened project id, once it has a record to reopen (a share link's copy has none
	// until it's saved, nor has a new project where the browser couldn't write it: the project opened
	// before should come back on the next visit). Nor a project started because the last one couldn't
	// be read: it may be back on the next visit
	let unread = false;
	watch(() => [project.projectId, project.stored, project.hasSave] as const, ([id, stored, hasSave]) => {
		if (id && stored && (hasSave || !unread)) remember('lastProjectId', id);
	});

	// File -> New and deleting the open project (the store's newProject with `reset`): the
	// settings back to the factory's, as the new project's starting snapshot. Until item 74 this
	// was a stored one-shot flag ('reset-ui-next') read whenever the project changed; deleting the
	// open project set it too late, so it waited, even across a reload, and the next project
	// opened was reset and saved empty over itself (the maintainer's note 26). A flag an older
	// version left in this browser is removed, never read.
	project.setResetHook(() => {
		resetUiToFactoryDefaults();
		return buildSnapshot();
	});
	try { localStorage.removeItem(storageKey('reset-ui-next')); } catch { /* private mode */ }
	onUnmounted(() => project.setResetHook(null));

	// The project store holds the settings as one snapshot (snapshot.ts). Building it and
	// turning it into JSON costs more as the project grows, so it isn't done on every change
	// (every frame of a knob drag): a deep watch on the settings refs (cheap: it only reads
	// them) notices a change, and the snapshot is built once the settings have been still for
	// SYNC_MS. flushToStore() does it at once; the store calls it before saving, and
	// ProjectControls before exporting and before the page is left.
	let timer: ReturnType<typeof setTimeout> | null = null;
	let storedJson = '';     // JSON of project.data, as last written or applied here
	let written: any = null; // the last snapshot written here (not to be applied back)

	function flushToStore() {
		if (timer) { clearTimeout(timer); timer = null; }
		const snap = buildSnapshot();
		const json = JSON.stringify(snap);
		if (json === storedJson) return;
		storedJson = json;
		written = snap;
		project.data = snap;
	}
	project.setFlushHook(flushToStore);
	onUnmounted(() => {
		if (timer) clearTimeout(timer);
		project.setFlushHook(null);
	});

	// UI -> Store
	// (a getter: `settings` is a plain object of refs, which `deep` reads through)
	watch(() => settings, () => {
		if (timer) clearTimeout(timer);
		timer = setTimeout(flushToStore, SYNC_MS);
	}, { deep: true });

	// Store -> UI: a project put into the store (opened, imported, new)
	function applyFromStore(data: any) {
		// Whatever was pending belongs to the settings being replaced
		if (timer) { clearTimeout(timer); timer = null; }
		applySnapshot(data);
		storedJson = JSON.stringify(data);
		written = null;
		// applySnapshot() may correct what it loads (an older project's delay time is
		// recomputed from its division, values are fitted to this device). Store the result
		// right away, so the project, its export and its undo history hold what the settings
		// are. This runs before ProjectControls notes the loaded project as saved, so it doesn't
		// count as an unsaved change.
		flushToStore();
	}
	watch(
		() => project.data,
		(data) => {
			if (!data || toRaw(data) === written) return; // our own write: the settings already match
			applyFromStore(data);
		},
		{ deep: false, flush: 'sync' }
	);

	// SHARE LINK START
	// The share code in the address bar, taken out of it once read, so a reload or a bookmark
	// doesn't open the link again over the work done since.
	function takeShareCode(): string | null {
		const code = shareCodeFrom(window.location.hash);
		if (code) history.replaceState(history.state, '', window.location.pathname + window.location.search);
		return code;
	}
	// Opens a share link's project as an unsaved copy; false (with a message) if it can't
	async function openShareCode(code: string): Promise<boolean> {
		let shared: { name: string; data: any };
		try {
			// (the code's unpacking is a chunk of its own: item 78)
			shared = await (await import('../lib/storage/share')).readShare(code);
		} catch (err) {
			console.error('Share link failed:', err);
			const msg = err instanceof NewerVersionError ? newerMessage('This share link') : BROKEN_SHARE_MESSAGE;
			setTimeout(() => window.alert(msg), 0);
			return false;
		}
		project.openShared(shared.name, shared.data);
		tour.value = ''; // (never over a friend's song)
		count('share/opened');
		return true;
	}
	// A share link pasted into the address bar of this open page only changes the fragment
	async function onHashChange() {
		if (!shareCodeFrom(window.location.hash)) return;
		if (project.hasUnsavedChanges() &&
			!window.confirm('Open the shared project? Unsaved changes to this one will be lost.')) {
			takeShareCode();
			return;
		}
		const code = takeShareCode();
		if (code) await openShareCode(code);
	}
	window.addEventListener('hashchange', onHashChange);
	onUnmounted(() => window.removeEventListener('hashchange', onHashChange));
	// SHARE LINK END

	// On first mount: a share link's project, else the work an earlier page left unsaved, else the
	// last project, else a new one from current defaults. If the last project fails the project
	// check, or can't be read at all, say so and start a new one, so the app plays and Save works
	// (it needs a loaded project). The broken record stays in IndexedDB, untouched.
	onMounted(async () => {
		const shareCode = takeShareCode();
		const visited = remembered('visited');
		if (!visited) oweTour();
		let opened = !!shareCode && await openShareCode(shareCode);
		if (opened) leaveDraft(); // (work this tab had left unsaved waits for a later start)
		else if (visited) {
			const left = await takeDraft();
			if (left) {
				project.openDraft(left.draft, left.savedName, left.stored);
				opened = true;
				count('project/unsaved_back');
			}
		}
		const lastId = opened ? null : remembered('lastProjectId');
		// The first visit: nothing to reopen, and this browser has never opened the app (a
		// browser from before the flag has a last project), or only by a friend's link, so it's still
		// owed the tour, which starts with a beat. File → New stays empty.
		const firstVisit = !shareCode && !lastId && (!visited || tourOwed());
		remember('visited', '1');
		let trouble = '';
		if (lastId) {
			try {
				opened = await project.load(lastId);
			} catch (err) {
				console.error(err, (err as any).cause);
				if (err instanceof BrokenProjectError) {
					trouble = brokenProjectMessage(err, 'Your last project', 'A new project was started instead.');
				} else {
					unread = true;
					trouble = unreadMessage(err);
				}
			}
		}
		if (!opened) {
			if (firstVisit) await startFirstVisit?.();
			await project.newProject('Untitled', buildSnapshot());
			// Its record couldn't be written (item 86): a browser set to keep nothing, or a full one
			if (!project.stored && !trouble) tell(SAVING_OFF_MESSAGE);
		}
		// After the page has drawn the new project
		if (trouble) setTimeout(() => window.alert(trouble), 0);
		// The quick tour, by itself this once: not over a link's song, work left unsaved or bad news
		else if (tourOwed() && !shareCode && !project.leftOpen) {
			setTimeout(() => { if (!project.fromLink && !tour.value) tour.value = 'first'; }, TOUR_AFTER_MS);
		}
		// (Nothing is applied here: the watch above did it as the project went into the store. Until
		// item 84 it was applied once more, after a new project's record had been written, which took
		// back a pad or knob touched in those first moments.)
	});

	return { project };
}
