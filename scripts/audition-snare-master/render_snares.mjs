// Item 68's audition: renders snares.js's candidates as render-drum-kit.mjs renders the kit (in
// Chromium, an OfflineAudioContext, seeded noise; cut 46 dB under the peak, a 10 ms fade, set to
// −1 dBFS, 16-bit PCM in base64), into OUT_DIR/snares.json ({ id: { sampleRate, data } }), the
// form a Drums slot's kept sound takes, so render.cjs can put each into a song's snare slot.
//   node render_snares.mjs OUT_DIR
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const [OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const recipes = readFileSync(new URL('./snares.js', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: `${recipes}\nwindow.SNARE_CANDIDATES = SNARE_CANDIDATES;` });
const rendered = await page.evaluate(async () => {
	const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
	const out = {};
	for (const [id, rcp] of Object.entries(window.SNARE_CANDIDATES)) {
		const ctx = new OfflineAudioContext(1, rcp.rate * 2, rcp.rate);
		const rings = rcp.play(ctx, ctx.destination, seeded(7));
		const d = (await ctx.startRendering()).getChannelData(0);
		let peak = 0;
		for (const v of d) peak = Math.max(peak, Math.abs(v));
		let end = Math.min(d.length, Math.ceil((rings + 0.02) * rcp.rate));
		while (end > 1 && Math.abs(d[end - 1]) < peak * 0.005) end--;
		end = Math.min(d.length, end + Math.round(0.01 * rcp.rate));
		const x = Array.from(d.slice(0, end), (v) => (v / peak) * 0.891);
		const fade = Math.min(x.length, Math.round(0.01 * rcp.rate));
		for (let i = 0; i < fade; i++) x[x.length - 1 - i] *= i / fade;
		out[id] = { rate: rcp.rate, x };
	}
	return out;
});
await browser.close();
const kit = {};
for (const [id, { rate, x }] of Object.entries(rendered)) {
	const bytes = Buffer.alloc(x.length * 2);
	x.forEach((v, i) => bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
	kit[id] = { sampleRate: rate, data: bytes.toString('base64') };
	console.log(`${id}: ${(x.length / rate).toFixed(3)} s, ${kit[id].data.length} characters`);
}
writeFileSync(path.join(OUT, 'snares.json'), JSON.stringify(kit));
