// scripts/render-icons.mjs
// Draws the app's icons from the logo (src/lib/logo.ts, item 93), into public/icons/: a sunset's gold,
// orange and pink on Analog's brown, whatever theme the app is in.
//   sun-192.png, sun-512.png       an installed app's (rounded corners, nothing behind them)
//   sun-maskable-512.png           Android's, which cuts its own shape: the ground to the edges, the sun
//                                  within the middle 60 %, which every phone maker's shape leaves whole
//   apple-touch-icon.png           an iPhone's or iPad's home screen, 180 px, which rounds it itself
//   tab-64.png                     a browser's tab: the sun alone, with two bolder waves (at 16 px three
//                                  run together)
//
// Run it when the logo changes:  node scripts/render-icons.mjs   (Node 22.18 or later: it reads a .ts file)
// then scripts/render-preview.mjs, whose picture has the logo too. **Give a changed icon a new name**, in
// public/manifest.json as well: Chrome only looks for a new icon at a new address.
import { chromium } from 'playwright';
import { ICON_GROUND, ICON_SUN, LOGO_WAVES_SMALL, logoSvg } from '../src/lib/logo.ts';

const OUT = new URL('../public/icons/', import.meta.url).pathname;

/** The sun at `size` of a picture 64 across, on a ground with corners of `round`, or on nothing */
const icon = ({ size, round, ground = true, waves }) => {
	const at = size / 58;
	const stops = [0, 0.6, 1].map((o, i) => `<stop offset="${o}" stop-color="${ICON_GROUND[i]}"/>`).join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">${ground
		? `<defs><radialGradient id="g" cx=".5" cy=".28" r=".85">${stops}</radialGradient></defs><rect width="64" height="64" rx="${round}" fill="url(#g)"/>` : ''}
		<g transform="translate(32 32) scale(${at}) translate(-32 -32)">${logoSvg('s', ICON_SUN, waves)}</g></svg>`;
};

const ICONS = [
	['sun-192.png', 192, { size: 42, round: 14 }],
	['sun-512.png', 512, { size: 42, round: 14 }],
	['sun-maskable-512.png', 512, { size: 37, round: 0 }],
	['apple-touch-icon.png', 180, { size: 43, round: 0 }],
	['tab-64.png', 64, { size: 62, ground: false, waves: LOGO_WAVES_SMALL }],
];

const browser = await chromium.launch();
for (const [name, px, how] of ICONS) {
	const page = await browser.newPage({ viewport: { width: px, height: px } });
	await page.setContent(`<style>body{margin:0;width:${px}px;height:${px}px}svg{display:block}</style>${icon(how)}`);
	await page.screenshot({ path: OUT + name, omitBackground: true });
	await page.close();
	console.log(`Wrote public/icons/${name}`);
}
await browser.close();
