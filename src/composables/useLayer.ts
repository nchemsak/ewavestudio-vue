// src/composables/useLayer.ts
// What opens over the page takes the keyboard with it (item 86, "Works for everyone"): a sheet, a
// menu, a list, a dialog. Until then most of them left it on the page behind, and in the Simple view
// and on a phone Escape did nothing.
//
// useLayer(open, el, close, { list }):
// - Opened, the focus goes in: to the sheet itself, so nothing is ringed and no phone brings up its
//   own keyboard; in a list to the row that's chosen (or, opened with no pointer, the first), and
//   ↑ and ↓ go through the rows. A list that would run past the page's foot or top opens the other way, or scrolls.
// - Tab stays in, round its ends.
// - Escape closes the one on top, wherever the focus is (a finger leaves it on the page).
// - Closed, the focus goes back to the key that opened it, unless something else has it by then.
//
// `open` is falsy while it's closed. One sheet may give way to another (the phone's Edit to its
// patterns: another truthy value), which stays one layer.
import { nextTick, onBeforeUnmount, ref, watch, type WatchSource } from 'vue';
import { lastPress } from '../lib/press';
import { pageFloor } from '../lib/pageFloor';

interface Layer { el: () => HTMLElement | null | undefined; close: () => void; list: boolean; back: (HTMLElement | null)[] }
const layers: Layer[] = [];
/** How many are open: the quick tour waits meanwhile (QuickTour.vue) */
export const openLayers = ref(0);

const shown = (el: HTMLElement) => el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const stops = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')]
	.filter((n) => n.tabIndex >= 0 && !(n as HTMLButtonElement).disabled && shown(n));
// Once the page is drawn again (the watcher below runs before its redraw is even asked for)
const drawn = async () => { await Promise.resolve(); await nextTick(); };
const focused = () => {
	const at = document.activeElement;
	return at instanceof HTMLElement && at !== document.body ? at : null;
};

// Past the window's foot, or behind a small window's instruments (pageFloor()), where at the page's end no scrolling
// showed the rest (the Scale list on a phone: item 120, the maintainer's note 3 after PR 239), or over its top: on the
// side of its key with more room, no taller than that
function intoSight(el: HTMLElement) {
	const key = el.offsetParent?.getBoundingClientRect(), at = el.getBoundingClientRect(), floor = pageFloor();
	if (!key || el.getAttribute('role') !== 'listbox' || getComputedStyle(el).position !== 'absolute' || (at.top >= 0 && at.bottom <= floor - 4)) return;
	const over = key.top - 12, under = floor - key.bottom - 12, up = over > under, room = Math.max(120, Math.floor(up ? over : under));
	Object.assign(el.style, up ? { top: 'auto', bottom: 'calc(100% + 4px)' } : { top: 'calc(100% + 4px)', bottom: 'auto' },
		at.height > room ? { maxHeight: `${room}px`, overflowY: 'auto' } : {});
}

function onKey(e: KeyboardEvent) {
	const top = layers[layers.length - 1];
	if (!top || e.defaultPrevented) return;
	if (e.key === 'Escape') {
		e.preventDefault();
		top.close();
		return;
	}
	const el = top.el();
	const rows = top.list && (e.key === 'ArrowDown' || e.key === 'ArrowUp');
	if (!el || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'Tab' && !rows)) return;
	const all = stops(el);
	if (!all.length) return;
	const at = focused();
	const i = at ? all.indexOf(at) : -1;
	const back = e.key === 'Tab' ? e.shiftKey : e.key === 'ArrowUp';
	// Tab is the browser's, but at the ends (and from the page behind)
	if (e.key === 'Tab' && i >= 0 && i !== (back ? 0 : all.length - 1)) return;
	if (e.key === 'Tab' && i < 0 && at && at !== el && el.contains(at)) return;
	e.preventDefault();
	all[i < 0 ? (back ? all.length - 1 : 0) : (i + (back ? -1 : 1) + all.length) % all.length].focus();
}

export function useLayer(open: WatchSource<unknown>, el: Layer['el'], close: () => void, { list = false } = {}) {
	const layer: Layer = { el, close, list, back: [] };

	function enter() {
		const from = focused() ?? lastPress.on;
		// (opened from a sheet that closes as this one opens: that one's key next)
		const under = from && layers.find((l) => l.el()?.contains(from));
		layer.back = [from, ...(under ? under.back : [])];
		if (!layers.length) window.addEventListener('keydown', onKey);
		layers.push(layer);
		openLayers.value = layers.length;
	}
	async function land() {
		await drawn();
		const sheet = el();
		if (!sheet || !layers.includes(layer)) return;
		if (list) intoSight(sheet);
		const at = focused();
		if (at && sheet.contains(at)) return;
		layer.back.push(at);
		const rows = list ? stops(sheet) : [];
		const to = rows.find((n) => n.matches('[aria-selected="true"], [aria-checked="true"], [aria-pressed="true"]')) ?? (lastPress.plain ? rows[0] : null) ?? sheet;
		if (to === sheet) {
			if (!sheet.hasAttribute('tabindex')) sheet.tabIndex = -1;
			sheet.style.outline = 'none';
		}
		to.focus({ preventScroll: true });
	}
	async function leave() {
		layers.splice(layers.indexOf(layer), 1);
		openLayers.value = layers.length;
		if (!layers.length) window.removeEventListener('keydown', onKey);
		const sheet = el();
		await drawn();
		const at = focused();
		if (at && !sheet?.contains(at)) return;
		layer.back.find((b) => b && shown(b))?.focus({ preventScroll: true });
	}

	watch(open, (now, was) => {
		if (now && !was) enter();
		if (now) land();
		else if (was) leave();
	}, { immediate: true, flush: 'sync' });
	onBeforeUnmount(() => { if (layers.includes(layer)) leave(); });
}
