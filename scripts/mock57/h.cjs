// Helpers: a first visit in each view, on a built copy of the app
const { chromium } = require('playwright');
let browser;
const VIEWS = {
	full: { width: 1440, height: 900 }, laptop: { width: 1366, height: 660 },
	simple: { width: 1180, height: 820, touch: true }, upright: { width: 820, height: 1180, touch: true },
	phone: { width: 844, height: 390, touch: true, mobile: true }, small: { width: 568, height: 320, touch: true, mobile: true },
	desk: { width: 1440, height: 900, simple: true },
};
async function open(port, view, { seed = 7, query = '', scale = 1, theme, visited = false } = {}) {
	browser ??= await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
	const v = VIEWS[view];
	const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, hasTouch: !!v.touch, isMobile: !!v.mobile, deviceScaleFactor: scale, serviceWorkers: 'block' });
	await ctx.route(/goatcounter|gc\.zgo/, (r) => r.abort());
	await ctx.addInitScript(({ seed, simple, theme, visited }) => {
		let s = seed >>> 0;
		Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
		if (simple) localStorage.setItem('ewave-studio2:view', 'simple');
	}, { seed, simple: !!v.simple, theme, visited });
	const page = await ctx.newPage();
	page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
	await page.goto(`http://localhost:${port}/studio2/${query}`);
	await page.waitForSelector('.drum-sequencer', { state: 'attached' });
	await page.waitForTimeout(900);
	return page;
}
const close = async () => { await browser?.close(); };
module.exports = { open, close, VIEWS };
