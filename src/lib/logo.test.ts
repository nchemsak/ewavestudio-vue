import { describe, expect, it } from 'vitest';
import { ICON_GROUND, ICON_SUN, LOGO_STOPS, LOGO_WAVES, LOGO_WAVES_SMALL, logoSvg } from './logo';

// The logo (item 93): its drawing, and the icons made of it (scripts/render-icons.mjs)
const files = Object.keys(import.meta.glob('../../public/icons/*', { query: '?url' })).map((f) => f.split('/').pop()!);
const manifest = Object.values(import.meta.glob('../../public/manifest.json', { import: 'default', eager: true }))[0] as { icons: { src: string; purpose: string }[] };
const html = Object.values(import.meta.glob('../../index.html', { query: '?raw', import: 'default', eager: true }))[0] as string;

describe('the logo', () => {
	it('cuts waves out of the sun from the horizon down, wider the nearer they are', () => {
		for (const waves of [LOGO_WAVES, LOGO_WAVES_SMALL]) {
			const heights = waves.map((w) => Number(/^M-6 ([\d.]+)/.exec(w.d)![1]));
			expect(heights[0]).toBeGreaterThan(32); // (more sun over the water than under it)
			expect(heights).toEqual([...heights].sort((a, b) => a - b));
			expect(waves.map((w) => w.width)).toEqual(waves.map((w) => w.width).sort((a, b) => a - b));
			// Each crosses the whole box, so no wave ends inside the sun
			for (const w of waves) expect(w.d).toMatch(/ 70 [\d.]+$/);
		}
	});

	it('is drawn in three colours', () => {
		expect([ICON_SUN.length, ICON_GROUND.length, LOGO_STOPS.length]).toEqual([3, 3, 3]);
		const svg = logoSvg('x', ICON_SUN);
		for (const c of ICON_SUN) expect(svg).toContain(c);
		expect(svg.match(/<path/g)).toHaveLength(LOGO_WAVES.length);
	});

	it("is the installed app's icon, the home screen's and the tab's: every file named is there, and no other", () => {
		const named = [...manifest.icons.map((i) => i.src), ...[...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="\/([^"]+)"/g)].map((m) => m[1])];
		expect(named.every((f) => f.startsWith('icons/'))).toBe(true);
		expect(named.map((f) => f.slice('icons/'.length)).sort()).toEqual([...files].sort());
		expect(manifest.icons.map((i) => i.purpose)).toEqual(['any', 'any', 'maskable']);
	});
});
