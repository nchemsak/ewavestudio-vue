// scripts/render-preview.mjs
// Renders public/preview.jpg, the picture a link to the app shows in a chat or a post (the
// `og:image` in index.html; items 48 and 85), 1200 × 630: the logo (item 93) and the app's name, what it is in a
// line, and the app itself close up under them, playing: its instruments and the first pads. A chat
// shows the picture about 280 px wide, so it's a few things, large. (Until item 85 it was the whole
// app at 1600 × 840: its name was nowhere on it, and its words were a pixel or two tall.)
// The Synth plays its Keys and Bounce, the Drums their Kit and Breaks, Bass its Acid and Rolling,
// Drift its Strings and Rise. In Analog, the theme the app opens in (item 89).
//
// Run it when the app's look has changed, against a build served at :4173:
//   npm run build && npm run preview      (in one terminal)
//   node scripts/render-preview.mjs       (in another; APP=<address> for another server; Node 22.18 or later)
// Link previews are cached by the sites that show them, so a new picture can take days to show.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { ICON_SUN, logoSvg } from '../src/lib/logo.ts';

const APP = process.env.APP ?? 'http://localhost:4173/studio2/';
const file = (path) => new URL(`../${path}`, import.meta.url);
const inline = (path) => readFileSync(file(path)).toString('base64');
const OUT = file('public/preview.jpg');

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({
	viewport: { width: 1440, height: 1000 },
	deviceScaleFactor: 3,
	serviceWorkers: 'block',
});
// Not a first visit (no starter beat), and no "Press Generate" hint
await ctx.addInitScript(() => {
	localStorage.setItem('ewave-studio2:visited', '1');
	localStorage.setItem('ewave-studio2:mm-generated', '1');
});
const page = await ctx.newPage();
await page.goto(APP);
await page.getByRole('tab', { name: 'Sound' }).waitFor();
await page.waitForTimeout(800);

// From the headers' preset steppers (item 50): the name opens the list
const preset = async (kind, machine, label) => {
	const box = page.getByRole('group', { name: `${kind} presets · ${machine}`, exact: true });
	await box.getByRole('button', { name: new RegExp(`^${kind}: `) }).click();
	await box.getByRole('option', { name: label, exact: true }).click();
};
const pick = async (machine, sound, pattern) => {
	await page.getByRole('button', { name: `Show ${machine}`, exact: true }).first().click();
	await preset('Sound', machine, sound);
	await preset('Pattern', machine, pattern);
};
await pick('Drums', 'Kit', 'Breaks');
await pick('Bass', 'Acid', 'Rolling');
await pick('Drift', 'Strings', 'Rise');
await pick('Synth', 'Keys', 'Bounce');

// Playing for a moment, so the instruments' lights are lit. 760 × 262 px of the page, from under the
// blue line the transport ends on
await page.getByRole('button', { name: 'Play', exact: true }).click();
await page.mouse.move(5, 5);
await page.waitForTimeout(3000);
const rail = await page.locator('.ds-instruments').boundingBox();
const app = await page.screenshot({ clip: { x: rail.x - 1, y: rail.y + 3, width: 760, height: 262 } });

const card = await (await browser.newContext({ viewport: { width: 1200, height: 630 } })).newPage();
await card.setContent(`<style>
	@font-face { font-family: Recursive; font-weight: 400 800; src: url(data:font/woff2;base64,${inline('src/assets/fonts/recursive-mono.woff2')}) }
	body { margin: 0 }
	.card { position: relative; width: 1200px; height: 630px; overflow: hidden; color: #fff; font-family: Recursive;
		background: radial-gradient(90% 120% at 12% 0%, #7a563b 0%, #46301f 48%, #24170f 100%) }
	.head { position: absolute; left: 56px; top: 44px; display: flex; align-items: center; gap: 30px }
	.head svg { flex: none; width: 140px; height: 140px; margin: -4px -4px -4px 0 }
	h1 { margin: 0; font-size: 72px; line-height: 1; font-weight: 800; letter-spacing: -.02em; white-space: nowrap }
	p { margin: 16px 0 0; font-size: 34px; line-height: 1.1; font-weight: 500; color: #efe0c6 }
	.app { position: absolute; left: 56px; top: 222px; width: 1190px; border-radius: 26px 0 0 0; box-shadow: 0 0 0 3px #7cc8ff, 0 18px 60px rgb(0 0 0 / .6) }
</style>
<div class="card">
	<div class="head"><svg viewBox="2 2 60 60">${logoSvg('s', ICON_SUN)}</svg>
		<div><h1>Ephemeral Wave Studio</h1><p>Make a song in your browser. It’s free.</p></div></div>
	<img class="app" src="data:image/png;base64,${app.toString('base64')}">
</div>`);
await card.evaluate(() => document.fonts.ready);
await card.waitForTimeout(300);
await card.screenshot({ path: OUT.pathname, type: 'jpeg', quality: 88 });
await browser.close();
console.log(`Wrote ${OUT.pathname}`);
