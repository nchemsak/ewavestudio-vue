// The themes, and which view offers which (item 66). Sunrise, the light one (item 55), is the
// Simple view's: it opens in it, a tablet's and a computer's alike. The Full view offers the four
// dark ones only (Flat since item 103), and phone mode all five; both open in Analog since item 89 (the
// maintainer's call; Synthwave until then). Each view remembers its own pick (useTheme.ts), so Simple | Full brings its
// look with it.
export const THEMES = ['dark', 'synthwave', 'analog', 'flat', 'sunrise'] as const;
export type ThemeName = (typeof THEMES)[number];

// The view the theme is for: the Full view (a computer's, or a tablet's or phone's that chose it),
// the Simple view (the Play view), or phone mode (a phone, sideways or upright)
export type ThemeView = 'full' | 'simple' | 'phone';

// Each view's themes, in the buttons' order: the dark ones lightest to darkest (PR 92), Flat beside
// Dark (item 103: two by two in the gear), then Sunrise
export const VIEW_THEMES: Record<ThemeView, readonly ThemeName[]> = {
    full: ['synthwave', 'analog', 'dark', 'flat'],
    simple: ['synthwave', 'analog', 'dark', 'flat', 'sunrise'],
    phone: ['synthwave', 'analog', 'dark', 'flat', 'sunrise'],
};

// The theme a view opens in, until one is picked there
export const FIRST_THEME: Record<ThemeView, ThemeName> = { full: 'analog', simple: 'sunrise', phone: 'analog' };

// The theme a view shows: the one saved for it, if the view offers it, else the view's first (a
// Sunrise saved before item 66 opens the Full view in Analog; a removed theme too, PR 89)
export function themeFor(view: ThemeView, saved: string | null | undefined): ThemeName {
    return (VIEW_THEMES[view] as readonly string[]).includes(saved ?? '') ? (saved as ThemeName) : FIRST_THEME[view];
}
