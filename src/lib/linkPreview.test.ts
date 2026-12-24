import { describe, expect, it } from 'vitest';
import { SKIP } from '../../build-plugins/serviceWorker.js';
import { SLOT_COUNT } from './patterns/slots';

// What a link to the app shows in a chat or a post (items 48 and 85): index.html's og: tags, and the
// picture, public/preview.jpg (made by scripts/render-preview.mjs).

// Read through Vite, as docs.test.ts reads the notes (the type check has no Node types)
const html = Object.values(import.meta.glob('../../index.html', { query: '?raw', import: 'default', eager: true }))[0] as string;
const pictures = import.meta.glob('../../public/*.jpg', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
/** A public file's bytes, from its inline data URL */
function publicBytes(file: string): Uint8Array {
	const url = pictures[`../../public/${file}`];
	if (!url) return new Uint8Array();
	const binary = atob(url.slice(url.indexOf(',') + 1));
	return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
const meta = (property: string) => {
	const m = new RegExp(`<meta (?:property|name)="${property}"\\s+content="([^"]*)"`).exec(html);
	return m ? m[1] : null;
};
const SITE = `https://www.ephemeralwave.com${import.meta.env.BASE_URL}`;

/** A JPEG's size, from its frame header */
function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
	for (let i = 2; i + 9 < bytes.length;) {
		if (bytes[i] !== 0xff) return null;
		const marker = bytes[i + 1];
		const length = (bytes[i + 2] << 8) | bytes[i + 3];
		if (marker >= 0xc0 && marker <= 0xc2) {
			return { height: (bytes[i + 5] << 8) | bytes[i + 6], width: (bytes[i + 7] << 8) | bytes[i + 8] };
		}
		i += 2 + length;
	}
	return null;
}

describe('link previews', () => {
	it('name the app, say what it is, and point to its own address', () => {
		// One name everywhere (item 85): the tab, a link, the installed app
		expect(meta('og:title')).toBe('Ephemeral Wave Studio');
		expect(/<title>([^<]*)</.exec(html)![1]).toBe('Ephemeral Wave Studio');
		const manifest = Object.values(import.meta.glob('../../public/manifest.json', { import: 'default', eager: true }))[0] as { name: string; short_name: string; description: string };
		expect([manifest.name, manifest.short_name]).toEqual(['Ephemeral Wave Studio', 'Ephemeral Wave Studio']);
		// What it says is true: six patterns (it said four)
		for (const words of [meta('og:description')!, meta('description')!, manifest.description]) {
			expect(words.length).toBeGreaterThan(60);
			expect(words).toContain(`${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][SLOT_COUNT]} patterns`);
		}
		expect(meta('og:url')).toBe(SITE);
		expect(meta('twitter:card')).toBe('summary_large_image');
	});

	it('show a 1200 × 630 picture at a full address under the app (never /studio/)', () => {
		const image = meta('og:image')!;
		expect(image.startsWith(SITE)).toBe(true);
		const file = image.slice(SITE.length);
		const size = jpegSize(publicBytes(file));
		expect(size).toEqual({ width: 1200, height: 630 });
		expect(meta('og:image:width')).toBe('1200');
		expect(meta('og:image:height')).toBe('630');
		// The page never loads it, so installed apps don't keep a copy
		expect(SKIP).toContain(file);
	});
});
