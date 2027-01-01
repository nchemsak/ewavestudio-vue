// src/composables/useUndoHistory.ts
// Undo/redo for the project's settings (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z or Ctrl+Y, and the
// buttons in ProjectControls).
//
// - Each entry is a full project snapshot (snapshot.ts) without its `ui` part: the theme and
//   which panels are open are not undone.
// - A change is recorded once the settings have stayed the same for SETTLE_MS and no pointer
//   is held down, so a knob drag, a slider drag or a burst of arrow keys is one undo step.
// - Opening, importing or creating a project (a new projectId) starts a fresh history (not
//   File → Save a copy…, the same work under a new name: store.isContinued), so
//   File → New and Open can't be undone; their own project is the starting point. It's noted as
//   the project opens, so what's done in its first moments is a step like any other (item 84;
//   until then it was noted once the settings had been still for SETTLE_MS, and a song rolled
//   before that left Undo grey).
// - After an undo or redo, or as a project opens, settings may adjust by themselves (a panel
//   reacting to its props, or a watcher such as the synced delay time). Those follow-ups are
//   folded into the entry, so they don't count as a new change that would throw away the redo side.
// - Which pattern slot is showing isn't a change (PR 110: the chain switches slots every bar):
//   a state that differs only in that (comparableProject() in slots.ts) overwrites the current
//   entry instead of adding one, so undo still lands on the slot that was showing.
//
// The history is in memory only; it isn't saved with the project. Call once, from
// DrumSequencer's setup.

import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { useProjectStore } from '../stores/projectStore';
import { createHistory } from '../lib/project/history';
import { comparableProject } from '../lib/patterns/slots';

export const SETTLE_MS = 400;

export function useUndoHistory(opts: {
	// All saved settings as a plain object (snapshot.ts)
	buildSnapshot: () => any;
	// Restore settings from a snapshot (snapshot.ts)
	applySnapshot: (s: any) => void;
}) {
	const { buildSnapshot, applySnapshot } = opts;
	const project = useProjectStore();
	const history = createHistory<any>();

	const canUndo = ref(false);
	const canRedo = ref(false);
	const updateFlags = () => {
		canUndo.value = history.canUndo();
		canRedo.value = history.canRedo();
	};

	// The part of a snapshot that undo restores
	const undoable = () => {
		const { ui, ...rest } = buildSnapshot();
		return rest;
	};

	// Whether the state differs from the current entry by more than the slot showing
	const sameAsCurrent = (state: any) => {
		const cur = history.current();
		return !!cur && JSON.stringify(comparableProject(cur)) === JSON.stringify(comparableProject(state));
	};

	let timer: ReturnType<typeof setTimeout> | null = null;
	let changePending = false; // a change seen but not recorded yet
	let startFresh = true;     // no project's start is noted yet: the next record is one
	let applying = false;      // an undo/redo is being applied, or a project opened
	let pointerHeld = false;

	function record() {
		if (timer) { clearTimeout(timer); timer = null; }
		changePending = false;
		if (applying) return;
		const state = undoable();
		if (startFresh) {
			history.reset(state);
			startFresh = false;
		} else if (sameAsCurrent(state)) {
			history.replaceCurrent(state);
		} else {
			history.record(state);
		}
		updateFlags();
	}

	function scheduleRecord() {
		changePending = true;
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => {
			timer = null;
			// Still dragging: wait for the pointer to come up (onPointerUp)
			if (!pointerHeld) record();
		}, SETTLE_MS);
	}

	// ProjectSync copies every settings change into project.data (a new object each time, once
	// the settings have been still for its SYNC_MS), so a shallow watch sees each change without
	// building another snapshot
	watch(() => project.data, () => {
		if (!applying) scheduleRecord();
	});
	watch(() => project.projectId, () => {
		// File → Save a copy… gives the same work a new id: its history carries on
		if (project.isContinued) return;
		// (its settings are in place: the store puts them in with its id)
		startFresh = false;
		withFollowUps(() => history.reset(undoable()));
	});

	// `apply` makes an entry the current one; what the panels answer to its settings (their props,
	// their watchers and what they emit back) is part of it
	async function withFollowUps(apply: () => void) {
		applying = true;
		try {
			apply();
			await nextTick();
			await nextTick();
			history.replaceCurrent(undoable());
		} finally {
			if (timer) { clearTimeout(timer); timer = null; }
			changePending = false;
			applying = false;
			updateFlags();
		}
	}

	// Record what's pending now, so undo goes back past the latest change even if it hasn't
	// settled yet
	// (a change can also be too recent to have reached project.data: ProjectSync waits for the
	// settings to settle, so compare the settings themselves)
	function flush() {
		if (changePending || startFresh || !history.isCurrent(undoable())) record();
	}

	async function step(dir: 'undo' | 'redo') {
		if (applying) return;
		flush();
		const state = dir === 'undo' ? history.undo() : history.redo();
		if (!state) return;
		await withFollowUps(() => applySnapshot(state));
	}

	const undo = () => step('undo');
	const redo = () => step('redo');

	function onPointerDown() { pointerHeld = true; }
	function onPointerUp() {
		pointerHeld = false;
		if (changePending && !timer) scheduleRecord();
	}
	onMounted(() => {
		window.addEventListener('pointerdown', onPointerDown, true);
		window.addEventListener('pointerup', onPointerUp, true);
		window.addEventListener('pointercancel', onPointerUp, true);
	});
	onUnmounted(() => {
		window.removeEventListener('pointerdown', onPointerDown, true);
		window.removeEventListener('pointerup', onPointerUp, true);
		window.removeEventListener('pointercancel', onPointerUp, true);
		if (timer) clearTimeout(timer);
	});

	return { canUndo, canRedo, undo, redo };
}
