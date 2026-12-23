// The pick page's live copy of the app (item 83's mockups; no PR): node scripts/mock83/live-copy.mjs OUT
// One plain script and relative paths, so it also runs in a frame that allows no modules, storage or
// service workers (an artifact's). The page loads it as app/index.html#mock83=a|b|c|d|e|f&roll=1.
import { build, loadConfigFromFile, mergeConfig } from 'vite';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const out = resolve(process.argv[2] ?? 'dist-live');
const { config } = await loadConfigFromFile({ command: 'build', mode: 'production' }, 'vite.config.js');
config.plugins = config.plugins.flat(9).filter((p) => p && !/service-worker/.test(p.name));
await build(mergeConfig(config, {
    configFile: false, base: './', logLevel: 'error',
    build: { outDir: out, emptyOutDir: true, modulePreload: false, chunkSizeWarningLimit: 4000, rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } } },
}));

for (const extra of ['manifest.json', 'preview.jpg', 'icons']) rmSync(join(out, extra), { recursive: true, force: true });

const page = join(out, 'index.html');
const standIns = `	<script>
	// Where the frame refuses storage or service workers: stand-ins that last as long as the page
	try { localStorage.length; } catch {
		const kept = new Map();
		Object.defineProperty(window, 'localStorage', { value: {
			getItem: (k) => kept.get(String(k)) ?? null, setItem: (k, v) => { kept.set(String(k), String(v)); },
			removeItem: (k) => { kept.delete(String(k)); }, clear: () => kept.clear(), key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; } } });
	}
	try { Object.defineProperty(navigator, 'serviceWorker', { value: undefined }); } catch { /* it asks, and is told no */ }
	const said = setInterval(() => { if (document.querySelector('.ds-grid')) { clearInterval(said); parent.postMessage('the app is up', '*'); } }, 250);
	</script>
`;
const html = readFileSync(page, 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script>\s*if \(location\.protocol[\s\S]*?<\/script>/g, '') // http → https
    .replace(/\s*<link rel="(manifest|apple-touch-icon|modulepreload)"[^>]*>/g, '')
    .replace(/\s*<meta (property="og:|name="twitter:)[^>]*>/g, '')
    .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, '<script defer src="$1"></script>')
    .replace('\t<title>', () => `${standIns}\t<title>`)
    .replace(/\n\s*\n+/g, '\n');
if (!html.includes('<script defer src=') || !html.includes('the app is up')) throw new Error('index.html has changed: update this script');
writeFileSync(page, html);
