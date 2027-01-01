// src/composables/useGuitar.ts
// The guitar helper's settings (item 98): whether it's on (off until it's turned on in the gear's panel or
// the ☰ menu: the maintainer's "secret option"), and how its neck is held. The person's, not the
// project's: kept in this browser, the same in every view.
import { reactive } from 'vue';
import { storageKey } from '../lib/storage/namespace';
import { count } from '../lib/analytics';

const KEY = storageKey('guitar');
// (`withCapo`, off at first since item 116. Until then it was `capo`, on and saved with the rest whether it was picked or not,
// so what's saved of that says nothing)
const FIRST = { on: false, left: false, withCapo: false };
export type GuitarSettings = typeof FIRST;

function read(): GuitarSettings {
	try {
		const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
		return { on: s.on === true, left: s.left === true, withCapo: s.withCapo === true };
	} catch { return { ...FIRST }; }
}

/** `on`: its key shows; `left`: the neck the other way round; `withCapo`: use one where it makes a song easier */
export const guitar = reactive(read());

export function setGuitar(to: Partial<GuitarSettings>) {
	if (to.on && !guitar.on) count('guitar/on');
	Object.assign(guitar, to);
	try { localStorage.setItem(KEY, JSON.stringify(guitar)); } catch { /* private mode: for this visit only */ }
}
