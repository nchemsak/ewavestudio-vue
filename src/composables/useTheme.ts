// useTheme.ts
import { reactive, computed, shallowRef, watchEffect, onMounted } from 'vue';
import { storageKey } from '../lib/storage/namespace';
import { count } from '../lib/analytics';
import { THEMES, VIEW_THEMES, themeFor, type ThemeName, type ThemeView } from '../lib/themes';
import { usePhoneMode } from './usePhoneMode';
import { usePlayView } from './usePlayView';

// Four themes: three dark ones (PR 89) and Sunrise, a light one (item 55, PR 174). 'sand'
// (PR 85), 'slate' and 'light' (PR 89) were removed (the maintainer's call): a browser that had
// one saved opens in its view's first theme. Since item 66 each view has its own (src/lib/themes.ts):
// the Simple view opens in Sunrise, the Full view offers the dark ones only, phone mode all four.
export { THEMES };
export type { ThemeName, ThemeView };

// Where each view's pick is kept: the Full view's and phone mode's where every pick was before
// item 66 (`ui-theme`, never renamed), the Simple view's beside it
const KEYS: Record<ThemeView, string> = {
	full: storageKey('ui-theme'),
	phone: storageKey('ui-theme'),
	simple: storageKey('ui-theme-simple'),
};

// Singleton state: the picks saved, by storage name
const saved = reactive<Record<string, string | null>>({});
// The view showing: phone mode on a phone (sideways or upright) unless it chose the Full layout,
// the Simple view (the Play view), or the Full view
const sources = shallowRef<{ phone: ReturnType<typeof usePhoneMode>; play: ReturnType<typeof usePlayView> } | null>(null);
const view = computed<ThemeView>(() => {
	const s = sources.value;
	if (!s) return 'full';
	return s.phone.onPhone.value && !s.phone.full.value ? 'phone' : s.play.active.value ? 'simple' : 'full';
});
const theme = computed<ThemeName>(() => themeFor(view.value, saved[KEYS[view.value]]));
const resolved = computed(() => theme.value);
const themeClass = computed(() => `theme-${resolved.value}`);
// The themes the view showing offers (the gear's and the ☰ menu's buttons)
const offered = computed(() => VIEW_THEMES[view.value]);

let initialized = false;

function apply() {
	if (typeof document === 'undefined') return;
	const root = document.documentElement;
	root.classList.remove(...THEMES.map((t) => `theme-${t}`));
	root.classList.add(themeClass.value);
	count(`theme/${theme.value}`); // each theme a visit showed (docs/conventions.md, "Analytics")
}

function read(key: string): string | null {
	try { return localStorage.getItem(key); } catch { return null; }
}

function init() {
	if (initialized) return;
	initialized = true;

	sources.value = { phone: usePhoneMode(), play: usePlayView() };
	for (const key of new Set(Object.values(KEYS))) saved[key] = read(key);
	// A browser that once followed the system's theme opens in Synthwave
	if (saved[KEYS.full] === 'system') {
		saved[KEYS.full] = 'synthwave';
		try { localStorage.setItem(KEYS.full, 'synthwave'); } catch { }
	}

	onMounted(apply);
	watchEffect(apply);
}

export function useTheme() {
	init();

	// A pick is the view's own: the Simple view's leaves the Full view's as it is
	function setTheme(next: ThemeName) {
		if (!offered.value.includes(next)) return;
		const key = KEYS[view.value];
		saved[key] = next;
		try {
			localStorage.setItem(key, next);
		} catch { }
	}

	return { theme, resolved, themeClass, offered, view, setTheme };
}
