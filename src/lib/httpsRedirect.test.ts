import { describe, expect, it } from 'vitest';

// index.html's first script (item 74, note 16): opened over plain http on the real site, the app
// moves to https; anywhere else (localhost, the preview, the tests) it stays.

// Read through Vite, as linkPreview.test.ts reads it (the type check has no Node types)
const html = Object.values(import.meta.glob('../../index.html', { query: '?raw', import: 'default', eager: true }))[0] as string;
const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

/** Runs the script at `url`: where it sent the page, or null */
function visit(url: string): string | null {
    const u = new URL(url);
    let went: string | null = null;
    const location = {
        protocol: u.protocol, hostname: u.hostname, host: u.host, pathname: u.pathname, search: u.search, hash: u.hash,
        replace: (to: string) => { went = to; },
    };
    new Function('location', script)(location);
    return went;
}

describe('the https redirect (item 74)', () => {
    it('is the first script in the page, before the app loads', () => {
        expect(script).toContain('location.replace');
        expect(html.indexOf(script)).toBeLessThan(html.indexOf('src/main.ts'));
    });

    it('moves the real site from http to https, keeping the path, the query and a share link', () => {
        expect(visit('http://www.ephemeralwave.com/studio2/')).toBe('https://www.ephemeralwave.com/studio2/');
        expect(visit('http://ephemeralwave.com/studio2/?perf#s=abc')).toBe('https://ephemeralwave.com/studio2/?perf#s=abc');
    });

    it('leaves https, localhost and other hosts alone', () => {
        expect(visit('https://www.ephemeralwave.com/studio2/')).toBeNull();
        expect(visit('http://localhost:4173/studio2/')).toBeNull();
        expect(visit('http://127.0.0.1:5173/studio2/')).toBeNull();
        expect(visit('http://notephemeralwave.com/studio2/')).toBeNull();
        expect(visit('http://ephemeralwave.com.example.org/studio2/')).toBeNull();
    });
});
