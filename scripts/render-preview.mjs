// scripts/render-preview.mjs
// Renders public/preview.jpg, the picture a link to the app shows in a chat or a post (the
// `og:image` in index.html; item 48): the app at 1600 × 840, playing, scaled to 1200 × 630.
// Every machine has a sound and a pattern: the Drums' Kit and Breaks, Bass's Acid and Rolling,
// Drift's Strings and Rise, the Synth's Keys and Bounce, in a project named "Night drive".
//
// Run it when the app's look has changed, against a build served at :4173:
//   npm run build && npm run preview      (in one terminal)
//   node scripts/render-preview.mjs       (in another)
// Link previews are cached by the sites that show them, so a new picture can take days to show.
import { chromium } from 'playwright';

const OUT = new URL('../public/preview.jpg', import.meta.url);

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({
	viewport: { width: 1600, height: 840 },
	deviceScaleFactor: 0.75,
	serviceWorkers: 'block',
});
// Not a first visit (no starter beat), and no "Press Generate" hint
await ctx.addInitScript(() => {
	localStorage.setItem('ewave-studio2:visited', '1');
	localStorage.setItem('ewave-studio2:mm-generated', '1');
});
const page = await ctx.newPage();
await page.goto('http://localhost:4173/studio2/');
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

const name = page.getByRole('textbox').first();
await name.click();
await name.fill('Night drive');
await name.press('Enter');

// Playing for a few seconds, so the scope and the spectrogram have something to show
await page.getByRole('button', { name: 'Play', exact: true }).click();
await page.mouse.move(5, 5);
await page.waitForTimeout(6000);
await page.screenshot({ path: OUT.pathname, type: 'jpeg', quality: 86 });
await browser.close();
console.log(`Wrote ${OUT.pathname}`);
