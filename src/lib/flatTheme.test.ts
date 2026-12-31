import { describe, it, expect } from 'vitest';
import postcss from 'postcss'; // (Vite's own, which runs the plugin)
import { flatBackground, flatFilter, flatRadius, flatShadow, flatTheme, split, underFlat } from '../../build-plugins/flatTheme.js';

const built = (css: string) => postcss([flatTheme() as any]).process(css, { from: undefined }).css.replace(/\s+/g, ' ').trim();
/** What the flat theme's twin of `css`'s one rule holds */
const twin = (css: string) => built(css).match(/:where\(\.theme-flat \*\)[^{]*\{ ?([^}]*?) ?\}/)?.[1] ?? null;

describe('the Flat theme\'s twins (item 103, build-plugins/flatTheme.js)', () => {
    it('splits a list outside its brackets', () => {
        expect(split('0 0 2px rgb(0 0 0 / .5), inset 0 1px 0 rgba(1, 2, 3, .4)')).toEqual(['0 0 2px rgb(0 0 0 / .5)', 'inset 0 1px 0 rgba(1, 2, 3, .4)']);
    });

    it('takes a shadow\'s depth and glow, and keeps the rings and the coloured edges', () => {
        expect(flatShadow('0 2px 0 rgb(0 0 0 / .5), 0 8px 20px #000')).toBe('none');
        expect(flatShadow('0 0 12px var(--hw-led)')).toBe('none');
        expect(flatShadow('inset 0 1px 0 rgb(255 255 255 / .16), inset 0 -3px 5px rgba(0, 0, 0, .4)')).toBe('none');
        // What's chosen or focused is a ring: it says something
        expect(flatShadow('0 0 0 2px var(--mc), 0 0 14px var(--mc)')).toBe('0 0 0 2px var(--mc)');
        expect(flatShadow('inset 0 0 0 1.5px hsl(18 80% 60% / .5), 0 2px 0 #111')).toBe('inset 0 0 0 1.5px hsl(18 80% 60% / .5)');
        // The instrument's colour along the top of its pads, and a shadow with a name (_flat.scss says which)
        expect(flatShadow('inset 0 3px 0 var(--mc), var(--piece-drop)')).toBe('inset 0 3px 0 var(--mc), var(--piece-drop)');
        for (const same of ['none', 'inherit', 'var(--e-2)']) expect(flatShadow(same)).toBe(same);
    });

    it('makes a shaded surface one colour, half way, and drops a shine', () => {
        expect(flatBackground('linear-gradient(180deg, #444, #222)')).toBe('linear-gradient(color-mix(in oklab, #444, #222) 0 0)');
        expect(flatBackground('linear-gradient(160deg, var(--a), var(--b) 70%) padding-box')).toBe('linear-gradient(color-mix(in oklab, var(--a), var(--b)) 0 0) padding-box');
        expect(flatBackground('radial-gradient(120% 70% at 50% 0%, rgba(255, 255, 255, .1), transparent 60%), linear-gradient(#444, #222)')).toBe('linear-gradient(color-mix(in oklab, #444, #222) 0 0)');
        expect(flatBackground('radial-gradient(120% 70% at 50% 0%, rgba(255, 255, 255, .1), transparent 60%)')).toBe('none');
        // "Nothing taken away" isn't a fade
        expect(flatBackground('linear-gradient(180deg, color-mix(in oklab, red, transparent 0%), blue)')).toContain('0 0)');
    });

    it('leaves a gradient that draws hard edges: a grid, a level, a hole', () => {
        for (const drawn of [
            'linear-gradient(to right, rgb(255 255 255 / .1) 1px, transparent 1px)',
            'linear-gradient(to top, red 40%, blue 0)',
            'radial-gradient(circle, #111 0 32%, #888 34% 40%)',
            'repeating-linear-gradient(90deg, #26252a 0 3px, #3a383f 3px 6px)',
            'conic-gradient(#d9d4c8 0 40deg, #6c655a 40deg 120deg)',
            'var(--pt-page)', '#123', 'url("dots.png")',
        ]) expect(flatBackground(drawn), drawn).toBe(drawn);
    });

    it('makes corners small, and leaves circles, pills and sharp ones', () => {
        expect(flatRadius('10px')).toBe('3px');
        expect(flatRadius('18px')).toBe('5px');
        expect(flatRadius('0 8px 8px 0')).toBe('0 3px 3px 0');
        expect(flatRadius('.75rem')).toBe('5px');
        for (const same of ['50%', '999px', '3px', '0', 'var(--piece-r)']) expect(flatRadius(same)).toBe(same);
    });

    it('takes the drop-shadows off a filter, and leaves the line round a picture', () => {
        expect(flatFilter('brightness(1.3) drop-shadow(0 2px 3px #000)')).toBe('brightness(1.3)');
        expect(flatFilter('drop-shadow(0 0 4px red)')).toBe('none');
        expect(flatFilter('drop-shadow(0 0 1px #fff)')).toBe('drop-shadow(0 0 1px #fff)');
    });

    it('writes a twin after its rule, only what changes, weighing no more than it', () => {
        expect(built('.a { color: red; box-shadow: 0 2px 3px #000; }')).toMatch(/^\.a \{ color: red; box-shadow: 0 2px 3px #000; \} ?\.a:where\(\.theme-flat \*\) \{ box-shadow: none; \}$/);
        expect(twin('.a { color: red; border-radius: 2px; }')).toBeNull();
        expect(underFlat('.a .b::before')).toBe('.a .b:where(.theme-flat *)::before');
        expect(underFlat('.pedals :deep(.switch::after)')).toBe('.pedals :deep(.switch:where(.theme-flat *)::after)');
        expect(built('@media (max-width: 700px) { .a { box-shadow: 0 1px 2px #000; } }')).toMatch(/^@media .*theme-flat \*\).*\} \}$/);
    });

    it('leaves another theme\'s rules, keyframes and what says "flat: keep" alone', () => {
        for (const css of ['.theme-sunrise .a { box-shadow: 0 2px 3px #000; }', 'html.theme-analog .a { border-radius: 9px; }', '@keyframes glow { to { box-shadow: 0 0 9px red; } }',
            '.a { /* flat: keep */ box-shadow: 0 0 9px red; }', '.theme-flat .a { border-radius: 9px; }', ':root { box-shadow: 0 0 9px red; }']) expect(twin(css), css).toBeNull();
        // One for every theme but one is everyone's
        expect(twin('html:not(.theme-sunrise) .a { border-radius: 9px; }')).toBe('border-radius: 3px;');
    });

    it('says nothing a later line of the rule says again, and carries on a part set after it', () => {
        expect(twin('body { background: linear-gradient(red, blue); background: var(--pt-page); }')).toBeNull();
        expect(twin('.a { background: linear-gradient(red, blue); background-size: 3px 3px; }')).toContain('background-size: 3px 3px');
    });
});
