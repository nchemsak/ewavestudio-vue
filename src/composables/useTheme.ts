// useTheme.ts
import { ref, computed, watchEffect, onMounted } from 'vue';
import { storageKey } from '../lib/storage/namespace';

// Three themes (PR 89). 'sand' (PR 85), 'slate' and 'light' (PR 89) were removed (the
// maintainer's call): a browser that had one saved opens in Synthwave, the default
export const THEMES = ['dark', 'synthwave', 'analog', 'friendly'] as const;
export type ThemeName = (typeof THEMES)[number];

const THEME_KEY = storageKey('ui-theme');

// Singleton state
const theme = ref<ThemeName>('synthwave');
const resolved = computed(() => theme.value);
const themeClass = computed(() => `theme-${resolved.value}`);

let initialized = false;

// MOCK55 START: ?mock55=a|b|c (and c1|c2|c3) shows a friendly theme's candidate (item 55's mockups)
const MOCK55 = typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('mock55') || '');

function apply() {
	if (typeof document === 'undefined') return;
	const root = document.documentElement;
	root.classList.remove(...THEMES.map((t) => `theme-${t}`), 'f55-a', 'f55-b', 'f55-c', 'f55-s1', 'f55-s2', 'f55-s3');
	root.classList.add(themeClass.value);
	// Round 2: c1, c2, c3 are C with light screens and pads (Paper, Tinted, Bold)
	const m = /^c([123])$/.exec(MOCK55);
	if (theme.value === 'friendly') root.classList.add(m ? 'f55-c' : `f55-${MOCK55 || 'a'}`, ...(m ? [`f55-s${m[1]}`] : []));
}
// MOCK55 END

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

	theme.value = MOCK55 ? 'friendly' : initial;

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
