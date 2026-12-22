// Item 79's audition: the Sizzles (sizzles.js) rendered as scripts/render-drum-kit.mjs renders a
// kit sound (seeded, cut 46 dB under its peak with a 10 ms fade, at −1 dBFS, 16-bit), and the
// kit's China copied from src/audio/drumKitData.ts: OUT/cymbals.json ({ id: SampleData }) and
// OUT/<id>.wav. node render_sizzles.mjs OUT
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const OUT = process.argv[2];
mkdirSync(OUT, { recursive: true });
const recipes = readFileSync(new URL('./sizzles.js', import.meta.url), 'utf8');
const kit = readFileSync(new URL('../../src/audio/drumKitData.ts', import.meta.url), 'utf8');
const china = kit.match(/\tchina: \{ sampleRate: (\d+), data: '([^']+)' \}/);
const out = { china: { sampleRate: +china[1], data: china[2] } };
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: `${recipes}\nwindow.SIZZLE_RECIPES = SIZZLE_RECIPES;` });
const rendered = await page.evaluate(async () => {
	const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
	const res = {};
	for (const [id, rcp] of Object.entries(window.SIZZLE_RECIPES)) {
		const ctx = new OfflineAudioContext(1, rcp.rate * 3.5, rcp.rate);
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
		res[id] = { rate: rcp.rate, x };
	}
	return res;
});
await browser.close();
const wav = (rate, bytes) => {
	const h = Buffer.alloc(44);
	h.write('RIFF', 0); h.writeUInt32LE(36 + bytes.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
	h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
	h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(bytes.length, 40);
	return Buffer.concat([h, bytes]);
};
for (const [id, { rate, x }] of Object.entries(rendered)) {
	const bytes = Buffer.alloc(x.length * 2);
	x.forEach((v, i) => bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
	out[id] = { sampleRate: rate, data: bytes.toString('base64') };
	console.log(`${id}: ${(x.length / rate).toFixed(3)} s, ${out[id].data.length} characters`);
}
for (const [id, s] of Object.entries(out)) writeFileSync(`${OUT}/${id}.wav`, wav(s.sampleRate, Buffer.from(s.data, 'base64')));
writeFileSync(`${OUT}/cymbals.json`, JSON.stringify(out));
