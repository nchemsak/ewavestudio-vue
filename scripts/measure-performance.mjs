// scripts/measure-performance.mjs
// How hard the page works (item 54): on a computer (1600 × 1000), a tablet's Play view
// (1180 × 820, touch) and a phone held sideways (844 × 390, touch), at full speed and with the
// CPU slowed 4× (Chrome's CPU throttling, as a tablet's or phone's). For each: at rest, playing
// a rolled song on all four machines (Roll a song, the same song every run: Math.random is
// seeded), and stopped again, it gives
//   - busy: the main thread's share of the time (Performance.getMetrics' TaskDuration), with
//     its script, style and layout parts;
//   - while playing, fps: the frames the page drew a second, and the longest frame (counted with
//     requestAnimationFrame, which asks for a frame each time: at rest that would make the page
//     draw, so at rest only the busy share is measured);
//   - with --threads, while playing: every thread that draws (main, compositor, raster, the
//     display compositor), from a Chrome trace. Headless Chrome draws in software, so this is
//     where the glows' cost shows (raster and compositing).
//
// Against a build served at :4173 (or another port):
//   npm run build && npm run preview                     (in one terminal)
//   node scripts/measure-performance.mjs                 (in another; about 5 minutes)
//   node scripts/measure-performance.mjs 4174 phone --throttle=4 --threads
// To compare two builds, serve the other one on another port (`npx vite preview --port 4174
// --outDir <its dist>`). Numbers move a few points from run to run: compare runs made together.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const port = args.find((a) => /^\d+$/.test(a)) ?? '4173';
const scenarios = args.filter((a) => ['desktop', 'tablet', 'phone'].includes(a));
const throttles = (args.find((a) => a.startsWith('--throttle='))?.slice(11) ?? '1,4').split(',').map(Number);
const threads = args.includes('--threads');
const SECS = 10;
const URL = `http://localhost:${port}/studio2/`;

async function metrics(cdp) {
	const { metrics } = await cdp.send('Performance.getMetrics');
	return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
}

// The main thread's busy share over `secs`, and (with `frames`) the frame rate meanwhile
async function measure(page, cdp, secs, frames = false) {
	const a = await metrics(cdp);
	const seen = !frames ? (await page.waitForTimeout(secs * 1000), null) : await page.evaluate((secs) => new Promise((resolve) => {
		let n = 0, worst = 0, last = performance.now();
		const start = last;
		function frame(t) {
			n++; worst = Math.max(worst, t - last); last = t;
			if (t - start < secs * 1000) requestAnimationFrame(frame);
			else resolve({ fps: +(n / ((t - start) / 1000)).toFixed(1), worst: Math.round(worst) });
		}
		requestAnimationFrame(frame);
	}), secs);
	const b = await metrics(cdp);
	const dt = b.Timestamp - a.Timestamp;
	const pct = (k) => +((100 * (b[k] - a[k])) / dt).toFixed(1);
	return { busy: pct('TaskDuration'), script: pct('ScriptDuration'), style: pct('RecalcStyleDuration'), layout: pct('LayoutDuration'), ...seen };
}

// Each thread's busy share over `secs`, from a trace's top-level tasks
async function measureThreads(browser, page, secs) {
	await browser.startTracing(page, { categories: ['toplevel', 'disabled-by-default-devtools.timeline'] });
	await page.waitForTimeout(secs * 1000);
	const { traceEvents } = JSON.parse(String(await browser.stopTracing()));
	const names = {}, procs = {}, byThread = {};
	for (const e of traceEvents) {
		if (e.ph === 'M' && e.name === 'thread_name') names[`${e.pid}:${e.tid}`] = e.args.name;
		if (e.ph === 'M' && e.name === 'process_name') procs[e.pid] = e.args.name;
		if (e.ph === 'X' && e.dur != null) (byThread[`${e.pid}:${e.tid}`] ||= []).push(e);
	}
	const out = { main: 0, compositor: 0, raster: 0, display: 0 };
	for (const [k, evs] of Object.entries(byThread)) {
		evs.sort((x, y) => x.ts - y.ts);
		let end = -1, busy = 0;
		for (const e of evs) {
			const to = e.ts + e.dur;
			if (to > end) { busy += to - Math.max(e.ts, end); end = to; }
		}
		const name = names[k] ?? '', proc = procs[k.split(':')[0]] ?? '';
		const pct = busy / 1e4 / secs;
		if (name === 'CrRendererMain') out.main += pct;
		else if (proc === 'Renderer' && name === 'Compositor') out.compositor += pct;
		else if (proc === 'Renderer' && /ThreadPoolForegroundWorker|CompositorTileWorker/.test(name)) out.raster += pct;
		else if (name === 'VizCompositorThread') out.display += pct;
	}
	const r = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, +v.toFixed(1)]));
	return { ...r, all: +(out.main + out.compositor + out.raster + out.display).toFixed(1) };
}

async function run(browser, scenario, throttle) {
	const ctx = await browser.newContext({
		serviceWorkers: 'block',
		...(scenario === 'desktop' ? { viewport: { width: 1600, height: 1000 } } : { viewport: { width: 1180, height: 820 }, hasTouch: true }),
	});
	await ctx.route(/gc\.zgo\.at|goatcounter\.com/, (r) => r.abort());
	const page = await ctx.newPage();
	await page.addInitScript(() => {
		localStorage.setItem('ewave-studio2:visited', '1');
		let s = 12345;
		Math.random = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
	});
	const cdp = await ctx.newCDPSession(page);
	await cdp.send('Performance.enable');
	await page.goto(URL, { waitUntil: 'load' });
	// The phone rolls its song in the tablet's Play view, then turns sideways into phone mode
	const roll = scenario === 'desktop'
		? page.getByRole('button', { name: 'Roll a song', exact: true }).first()
		: page.locator('.pv-transport').getByRole('button', { name: 'Roll a song', exact: true });
	await roll.waitFor();
	const sideways = async () => {
		await page.setViewportSize({ width: 844, height: 390 });
		await page.locator('.phone-layout:not(.pv)').waitFor();
	};
	if (scenario === 'phone') await sideways();
	if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
	await page.waitForTimeout(2000);
	const rest = await measure(page, cdp, SECS);
	if (scenario === 'phone') {
		await page.setViewportSize({ width: 1180, height: 820 });
		await roll.click();
		await sideways();
	} else await roll.click();
	await page.mouse.move(1, 1);
	await page.waitForTimeout(500);
	await page.keyboard.press('Space');
	await page.waitForTimeout(3000);
	const playing = await measure(page, cdp, SECS, true);
	const drawing = threads ? await measureThreads(browser, page, 4) : null;
	await page.keyboard.press('Space');
	await page.waitForTimeout(2500);
	const stopped = await measure(page, cdp, SECS);
	await ctx.close();
	return { rest, playing, stopped, drawing };
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const line = (w) => `busy ${w.busy}% (script ${w.script}, style ${w.style}, layout ${w.layout})${w.fps ? `, ${w.fps} fps, longest frame ${w.worst} ms` : ''}`;
for (const s of scenarios.length ? scenarios : ['desktop', 'tablet', 'phone']) {
	for (const t of throttles) {
		const r = await run(browser, s, t);
		console.log(`${s}, ${t > 1 ? `the CPU slowed ${t}×` : 'full speed'}`);
		console.log(`  at rest:  ${line(r.rest)}`);
		console.log(`  playing:  ${line(r.playing)}`);
		const d = r.drawing;
		if (d) console.log(`  playing, every thread that draws: ${d.all}% (main ${d.main}, compositor ${d.compositor}, raster ${d.raster}, display ${d.display})`);
		console.log(`  stopped:  ${line(r.stopped)}`);
	}
}
await browser.close();
