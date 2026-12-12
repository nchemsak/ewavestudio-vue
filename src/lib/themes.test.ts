import { describe, it, expect } from 'vitest';
import { THEMES, VIEW_THEMES, FIRST_THEME, themeFor } from './themes';

describe('themes for each view (item 66)', () => {
    it('opens the Simple view in Sunrise, the Full view and phone mode in Synthwave', () => {
        expect(themeFor('simple', null)).toBe('sunrise');
        expect(themeFor('full', null)).toBe('synthwave');
        expect(themeFor('phone', null)).toBe('synthwave');
    });

    it('offers Sunrise everywhere but the Full view, which keeps the dark ones', () => {
        expect(VIEW_THEMES.full).toEqual(['synthwave', 'analog', 'dark']);
        expect(VIEW_THEMES.simple).toEqual(['synthwave', 'analog', 'dark', 'sunrise']);
        expect(VIEW_THEMES.phone).toEqual(VIEW_THEMES.simple);
        for (const v of ['full', 'simple', 'phone'] as const) {
            expect(VIEW_THEMES[v]).toContain(FIRST_THEME[v]);
            for (const t of VIEW_THEMES[v]) expect(THEMES).toContain(t);
        }
    });

    it('shows the theme saved for a view when the view offers it', () => {
        expect(themeFor('simple', 'dark')).toBe('dark');
        expect(themeFor('full', 'analog')).toBe('analog');
        expect(themeFor('phone', 'sunrise')).toBe('sunrise');
    });

    it('opens the Full view in Synthwave when Sunrise, or a removed theme, was saved', () => {
        expect(themeFor('full', 'sunrise')).toBe('synthwave');
        for (const gone of ['sand', 'slate', 'light', 'system', '']) {
            expect(themeFor('full', gone)).toBe('synthwave');
            expect(themeFor('simple', gone)).toBe('sunrise');
        }
    });
});
