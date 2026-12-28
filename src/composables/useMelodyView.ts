// src/composables/useMelodyView.ts
// How the Melody Maker's screen shows the pattern (item 99; the maintainer, picking look B of three:
// "can we add a switch … to change the view to Falling notes so we can see both?"): across the bar, or
// falling onto the piano under it (FallingNotes.vue). Kept in this browser, one for the Full view and the
// Simple view; phone mode, whose piano is beside its screen, has no switch.
import { ref } from 'vue';
import { storageKey } from '../lib/storage/namespace';
import { count } from '../lib/analytics';

const KEY = storageKey('melody-view');
const read = () => { try { return localStorage.getItem(KEY) === 'falling'; } catch { return false; } };

export const fallingNotes = ref(read());

export function setFallingNotes(on: boolean) {
	fallingNotes.value = on;
	if (on) count('melody/falling');
	try { localStorage.setItem(KEY, on ? 'falling' : 'across'); } catch { /* private mode: for this visit only */ }
}
