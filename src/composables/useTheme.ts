// useTheme.ts
import { ref, computed, watchEffect, onMounted } from 'vue';
import { storageKey } from '../lib/storage/namespace';
import { count } from '../lib/analytics';

// Four themes: three dark ones (PR 89) and Sunrise, a light one (item 55, PR 174). 'sand'
// (PR 85), 'slate' and 'light' (PR 89) were removed (the maintainer's call): a browser that had
// one saved opens in Synthwave, the default
export const THEMES = ['dark', 'synthwave', 'analog', 'sunrise'] as const;
export type ThemeName = (typeof THEMES)[number];

const THEME_KEY = storageKey('ui-theme');

// Singleton state
const theme = ref<ThemeName>('synthwave');
const resolved = computed(() => theme.value);
const themeClass = computed(() => `theme-${resolved.value}`);

let initialized = false;

function apply() {
	if (typeof document === 'undefined') return;
	const root = document.documentElement;
	root.classList.remove(...THEMES.map((t) => `theme-${t}`));
	root.classList.add(themeClass.value);
	count(`theme/${theme.value}`); // each theme a visit showed (docs/conventions.md, "Analytics")
}

function init() {
	if (initialized) return;
	initialized = true;

	let raw: ThemeName | 'system' | null = null;
	try {
		raw = localStorage.getItem(THEME_KEY) as any;
	} catch {
		raw = null;
	}

	const initial: ThemeName = (THEMES as readonly string[]).includes(raw as string)
		? (raw as ThemeName)
		: 'synthwave';

	theme.value = initial;

	if (raw === 'system') {
		try {
			localStorage.setItem(THEME_KEY, 'synthwave');
		} catch { }
	}

	onMounted(apply);
	watchEffect(apply);
}

export function useTheme() {
	init();

	function setTheme(next: ThemeName) {
		theme.value = next;
		try {
			localStorage.setItem(THEME_KEY, next);
		} catch { }
	}

	return { theme, resolved, themeClass, setTheme };
}
