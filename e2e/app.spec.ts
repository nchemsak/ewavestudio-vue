import { test, expect, type Page, type Locator, type Dialog } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PRESETS } from '../src/lib/presets/library';
import { PATTERNS } from '../src/lib/patterns/library';
import { noteHz } from '../src/lib/patterns/patterns';
import { padHue } from '../src/lib/padColour';
import { drumRow, drumStepPlays } from '../src/audio/drums';
import { DETENT_HOLD, SWING_DETENTS, TEMPO_DETENTS } from '../src/lib/knobDetents';
import { waveSeries } from '../src/audio/waves';
import { GOATCOUNTER_CODE, GOATCOUNTER_SCRIPT } from '../build-plugins/goatCounter.js';
import { FEEDBACK_EMAIL, SUPPORT_URL, VERSION } from '../src/lib/about';
import { DRIFT_LEVEL, RECIPES } from '../src/lib/styles/recipes';
import { STYLES } from '../src/lib/styles/styles';
import { REPEAT_CELLS } from '../src/lib/patterns/song';

// Injected before the app loads. Keeps a handle on the app's AudioContext (__ctx), records
// every note it schedules, tracks nodes that feed an audio parameter (the per-note LFO taps),
// taps the output for level measurements (__peakOver), tracks keydown listeners on window,
// and lets a test pause requestAnimationFrame the way browsers do in a hidden tab.
function instrument() {
	const w = window as any;
	const OrigAudioContext = window.AudioContext;
	window.AudioContext = class extends OrigAudioContext {
		constructor(...args: any[]) {
			super(...args);
			w.__ctx = this;
		}
	} as typeof AudioContext;
	w.__starts = [];
	const origStart = AudioScheduledSourceNode.prototype.start;
	AudioScheduledSourceNode.prototype.start = function (this: AudioScheduledSourceNode, when = 0, ...rest: any[]) {
		if (this.context instanceof AudioContext) {
			w.__starts.push({ osc: this instanceof OscillatorNode, when, now: this.context.currentTime });
		}
		return (origStart as any).call(this, when, ...rest);
	};
	w.__paramSources = new Set();
	const origConnect = AudioNode.prototype.connect;
	(AudioNode.prototype as any).connect = function (dest: any, ...rest: any[]) {
		if (dest instanceof AudioParam && this.context instanceof AudioContext) w.__paramSources.add(this);
		if (dest instanceof AudioDestinationNode && this.context instanceof AudioContext) {
			// Whatever goes to the speakers also goes to a probe the tests can measure
			if (!w.__probe) {
				w.__probe = this.context.createAnalyser();
				w.__probe.fftSize = 4096;
				// Chromium stops updating an analyser whose input has gone silent, so it would
				// keep showing the last sound. A silent source keeps it reading the real level.
				const keepAlive = this.context.createConstantSource();
				keepAlive.offset.value = 1e-6; // zero would count as silent too
				(origConnect as any).call(keepAlive, w.__probe);
				(origStart as any).call(keepAlive);
				// And each channel on its own (ping-pong)
				w.__split = this.context.createChannelSplitter(2);
				w.__probeLR = [0, 1].map((ch) => {
					const a = this.context.createAnalyser();
					a.fftSize = 1024;
					(origConnect as any).call(w.__split, a, ch);
					(origConnect as any).call(keepAlive, a);
					return a;
				});
			}
			(origConnect as any).call(this, w.__probe);
			(origConnect as any).call(this, w.__split);
		}
		return (origConnect as any).call(this, dest, ...rest);
	};
	// Loudest sample reaching the speakers during the next `ms` milliseconds
	w.__peakOver = (ms: number) => new Promise<number>((resolve) => {
		const probe: AnalyserNode = w.__probe;
		const buf = new Float32Array(probe.fftSize);
		let peak = 0;
		const id = setInterval(() => {
			probe.getFloatTimeDomainData(buf);
			for (const x of buf) peak = Math.max(peak, Math.abs(x));
		}, 15);
		setTimeout(() => { clearInterval(id); resolve(peak); }, ms);
	});
	// The left and right peaks at the speakers, every 15 ms for the next `ms` milliseconds
	w.__channelPeaksOver = (ms: number) => new Promise<number[][]>((resolve) => {
		const bufs = [new Float32Array(1024), new Float32Array(1024)];
		const out: number[][] = [];
		const id = setInterval(() => {
			out.push(w.__probeLR.map((a: AnalyserNode, i: number) => {
				a.getFloatTimeDomainData(bufs[i]);
				let peak = 0;
				for (const x of bufs[i]) peak = Math.max(peak, Math.abs(x));
				return peak;
			}));
		}, 15);
		setTimeout(() => { clearInterval(id); resolve(out); }, ms);
	});
	// Peak-to-peak swing at the speakers during the next `ms` milliseconds. Unlike __peakOver it
	// ignores a steady offset: the output carries a small constant one (about 0.004) from the
	// drive stage, even when nothing is playing.
	w.__swingOver = (ms: number) => new Promise<number>((resolve) => {
		const probe: AnalyserNode = w.__probe;
		const buf = new Float32Array(probe.fftSize);
		let lo = Infinity, hi = -Infinity;
		const id = setInterval(() => {
			probe.getFloatTimeDomainData(buf);
			for (const x of buf) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
		}, 15);
		setTimeout(() => { clearInterval(id); resolve(hi - lo); }, ms);
	});
	// Keydown listeners on window, as (listener, capture) pairs, which is what identifies one
	w.__keydown = [];
	const captureOf = (opts: any) => (typeof opts === 'boolean' ? opts : !!opts?.capture);
	const origAdd = EventTarget.prototype.addEventListener;
	EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, fn: any, opts?: any) {
		if (this === window && type === 'keydown' && fn
			&& !w.__keydown.some((l: any) => l.fn === fn && l.capture === captureOf(opts))) {
			w.__keydown.push({ fn, capture: captureOf(opts) });
		}
		return (origAdd as any).call(this, type, fn, opts);
	};
	const origRemove = EventTarget.prototype.removeEventListener;
	EventTarget.prototype.removeEventListener = function (this: EventTarget, type: string, fn: any, opts?: any) {
		if (this === window && type === 'keydown') {
			const i = w.__keydown.findIndex((l: any) => l.fn === fn && l.capture === captureOf(opts));
			if (i >= 0) w.__keydown.splice(i, 1);
		}
		return (origRemove as any).call(this, type, fn, opts);
	};
	const origDisconnect = AudioNode.prototype.disconnect;
	(AudioNode.prototype as any).disconnect = function (...args: any[]) {
		if (args.length === 0) w.__paramSources.delete(this);
		return (origDisconnect as any).apply(this, args);
	};
	// The automation on each live note's oscillator detune (the pitch envelope's sweep):
	// [kind, value, time, timeConstant?]
	w.__detuneCalls = [];
	const detunes = new WeakSet();
	const origCreateOsc = BaseAudioContext.prototype.createOscillator;
	BaseAudioContext.prototype.createOscillator = function (this: BaseAudioContext) {
		const osc = origCreateOsc.call(this);
		if (this instanceof AudioContext) detunes.add(osc.detune);
		return osc;
	};
	// ...and on each live note's filter detune (the filter envelope's sweep)
	w.__filterDetuneCalls = [];
	const filterDetunes = new WeakSet();
	const origCreateBiquad = BaseAudioContext.prototype.createBiquadFilter;
	BaseAudioContext.prototype.createBiquadFilter = function (this: BaseAudioContext) {
		const f = origCreateBiquad.call(this);
		if (this instanceof AudioContext) filterDetunes.add(f.detune);
		return f;
	};
	const origSetValue = AudioParam.prototype.setValueAtTime;
	AudioParam.prototype.setValueAtTime = function (this: AudioParam, v: number, t: number) {
		if (detunes.has(this)) w.__detuneCalls.push(['set', v, t]);
		if (filterDetunes.has(this)) w.__filterDetuneCalls.push(['set', v, t]);
		return origSetValue.call(this, v, t);
	};
	const origSetTarget = AudioParam.prototype.setTargetAtTime;
	AudioParam.prototype.setTargetAtTime = function (this: AudioParam, v: number, t: number, tau: number) {
		if (detunes.has(this)) w.__detuneCalls.push(['target', v, t, tau]);
		if (filterDetunes.has(this)) w.__filterDetuneCalls.push(['target', v, t, tau]);
		return origSetTarget.call(this, v, t, tau);
	};
	// Counts JSON.stringify calls that turn a whole project snapshot into text (anything that
	// long), to check that change tracking doesn't do it on every change
	w.__bigJson = 0;
	const origStringify = JSON.stringify;
	JSON.stringify = function (...args: any[]) {
		const out = (origStringify as any).apply(JSON, args);
		if (typeof out === 'string' && out.length > 2000) w.__bigJson++;
		return out;
	} as typeof JSON.stringify;
	w.__rafPaused = false;
	const queued: FrameRequestCallback[] = [];
	const origRaf = window.requestAnimationFrame.bind(window);
	window.requestAnimationFrame = (cb) => (w.__rafPaused ? (queued.push(cb), 0) : origRaf(cb));
	w.__resumeRaf = () => {
		w.__rafPaused = false;
		queued.splice(0).forEach((cb) => origRaf(cb));
	};
}

const notesPlayed = (page: Page) =>
	page.evaluate(() => (window as any).__starts.filter((s: any) => s.osc).length as number);
const scheduledCount = (page: Page) => page.evaluate(() => (window as any).__starts.length as number);
// Notes scheduled more than 50 ms in the past, i.e. played late, all at once
const lateNotes = (page: Page, from: number) =>
	page.evaluate((from) => (window as any).__starts.slice(from)
		.filter((s: any) => s.osc && s.now - s.when > 0.05).length as number, from);
// The page hidden or shown again, as when a phone's screen turns off and on (item 74)
const setHidden = (page: Page, hidden: boolean) => page.evaluate((h) => {
	Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
	Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
	document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
const audioState = (page: Page) => page.evaluate(() => (window as any).__ctx.state as string);

const pads = (page: Page) => page.locator('.pad-row .padTEST');
// The hit (PR 94; behind the Envelope card's curve since PR 108), and what it says to screen readers
const envelopeCard = (page: Page) => page.locator('.ds-sound section[aria-label="Envelope"]');
const hitCanvas = (page: Page) => envelopeCard(page).locator('canvas.env-hit');
const hitCaption = (page: Page) => envelopeCard(page).locator('.visually-hidden');
// The machine rail (PR 108), where the big screen was; from 1200 px it's the Song part (item 83)
const rail = (page: Page) => page.locator('.machine-rail');
// From 1200 px one part of the Full view is open at a time under the pads, by its box (item 83), and
// a test opens the one it works on, as anyone would. In a narrower window they're the tabs, and the
// rail is always in sight
type Part = 'Song' | 'Compose' | 'Sound' | 'Pedals';
async function openPart(page: Page, part: Part) {
	const wide = page.viewportSize()!.width >= 1200;
	if (!wide && part === 'Song') return;
	const tab = wide ? page.getByRole('tablist', { name: 'Parts' }).getByRole('tab', { name: part })
		: page.getByRole('tab', { name: part === 'Pedals' ? 'Effects' : part, exact: true });
	// (a click on the box that's open already turns its part round)
	if (await tab.getAttribute('aria-selected') !== 'true') await tab.click();
	await expect(tab).toHaveAttribute('aria-selected', 'true');
	if (wide) await atRest(page);
}
/** In a low window the page glides down to show what a click opened: wait until it has stopped, or a
 *  place measured in the window is one it was passing */
const atRest = (page: Page) => page.evaluate(() => new Promise<void>((done) => {
	if (document.documentElement.scrollHeight <= innerHeight) return done();
	let at = scrollY, still = 0;
	const look = () => {
		still = scrollY === at ? still + 1 : 0;
		at = scrollY;
		if (still >= 8) done(); else requestAnimationFrame(look);
	};
	requestAnimationFrame(look);
}));
// An instrument's key: beside the pads from 1200 px (item 83), its name in the rail in a narrower window
const showKey = (page: Page, name: string) => page.getByRole('button', { name: `Show ${name}`, exact: true }).first();
// Each machine's presets (item 50; two boxes of buttons in the transport card until then): a
// stepper in the header of the section they change, Sound's or the Step Sequencer's (◂ name ▸,
// the name opening the list), its dice beside it
const soundsBox = (page: Page) => page.getByRole('group', { name: 'Sound presets · Synth', exact: true });
const patternsBox = (page: Page) => page.getByRole('group', { name: 'Pattern presets · Synth', exact: true });
// A preset picked from its stepper's list
async function pick(box: Locator, label: string) {
	await box.getByRole('button', { name: /^(Sound|Pattern): / }).click();
	await box.getByRole('option', { name: label, exact: true }).click();
}
// What the stepper names: the preset the sound or pattern matches, "Rolled" after a dice, or "—"
const shown = (box: Locator) => box.locator('.ps-val');
// The names in a stepper's list (it opens, and closes again)
async function listed(box: Locator) {
	await box.getByRole('button', { name: /^(Sound|Pattern): / }).click();
	const names = (await box.getByRole('option').allTextContents()).map((t) => t.trim());
	await box.page().keyboard.press('Escape');
	return names;
}

let problems: string[] = [];

test.beforeEach(async ({ page }) => {
	problems = [];
	// Never send test visits to the real counter: its script is stubbed out, and a stand-in
	// records what the app counts (window.__counted: each path, as GoatCounter would get it)
	await page.route(/gc\.zgo\.at|goatcounter\.com/, (route) =>
		route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
	await page.addInitScript(() => {
		const w = window as any;
		w.__counted = [];
		w.goatcounter = { count: (v: { path: string; event?: boolean }) => w.__counted.push(v.event ? v.path : `page ${v.path}`) };
	});
	page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
	page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
	page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
	await page.addInitScript(instrument);
	// Every test but the first visit's starts from empty pads and the factory sound: the very
	// first visit in a browser opens a starter beat (useProjectSync's startFirstVisit)
	await page.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	await page.goto('./');
	await expect(pads(page)).toHaveCount(16);
});

test.afterEach(() => {
	expect(problems, 'page errors or failed requests').toEqual([]);
});

async function turnOnPads(page: Page, indexes: number[]) {
	for (const i of indexes) await pads(page).nth(i).click();
}

// The tempo, one BPM per arrow key (for tests whose timings were worked out at a given tempo)
async function setTempo(page: Page, bpm: number) {
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	const now = Number(await tempo.getAttribute('aria-valuenow'));
	await tempo.focus();
	for (let i = 0; i < Math.abs(bpm - now); i++) await page.keyboard.press(bpm > now ? 'ArrowUp' : 'ArrowDown');
	await expect(tempo).toHaveAttribute('aria-valuenow', String(bpm));
	await tempo.blur();
}

test('loads as version 2 with the synth lane and the machine rail', async ({ page }) => {
	await expect(page).toHaveTitle('Ephemeral Wave Synth 2');
	await openPart(page, 'Song');
	await expect(rail(page)).toBeVisible();
	await expect(rail(page).locator('.mr-row')).toHaveCount(4); // Rhythm, Bass (PR 115), Drums (PR 119) and Drift (PR 122)
	await expect(rail(page).locator('.mr-name')).toHaveText(['Synth', 'Bass', 'Drums', 'Drift']);
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('Play\'s first notes are scheduled ahead of the audio clock, not at "now" (they sounded a block or two late)', async ({ page }) => {
	await turnOnPads(page, [0]);
	const from = await scheduledCount(page);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
	const first = await page.evaluate((from) => (window as any).__starts.slice(from).find((s: any) => s.osc && s.when > 0), from);
	expect(first.when - first.now).toBeGreaterThan(0.02);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('plays the pattern, and keeps playing while the tab is in the background', async ({ page }) => {
	await turnOnPads(page, [0, 2, 4, 6, 8, 10, 12, 14]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(1500);
	expect(await notesPlayed(page)).toBeGreaterThan(0);

	// Browsers stop requestAnimationFrame in hidden tabs; playback must not depend on it
	await page.evaluate(() => { (window as any).__rafPaused = true; });
	const before = await notesPlayed(page);
	await page.waitForTimeout(2000);
	expect(await notesPlayed(page) - before).toBeGreaterThanOrEqual(3);

	// Coming back must not fire a burst of missed notes
	const from = await scheduledCount(page);
	await page.evaluate(() => (window as any).__resumeRaf());
	await page.waitForTimeout(600);
	expect(await lateNotes(page, from)).toBeLessThanOrEqual(1);

	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('skips missed steps after the page freezes, instead of playing them all at once', async ({ page }) => {
	await turnOnPads(page, [0, 2, 4, 6, 8, 10, 12, 14]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(1000);
	const from = await scheduledCount(page);
	await page.evaluate(() => { const t = performance.now(); while (performance.now() - t < 1500) { /* frozen */ } });
	await page.waitForTimeout(600);
	expect(await lateNotes(page, from)).toBeLessThanOrEqual(1);
	expect(await notesPlayed(page)).toBeGreaterThan(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test("disconnects each note's LFO tap when the note ends", async ({ page }) => {
	await turnOnPads(page, [0, 2, 4, 6, 8, 10, 12, 14]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(3000);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.waitForTimeout(1500);
	expect(await notesPlayed(page)).toBeGreaterThanOrEqual(6);
	// Before the fix, every note played stayed connected. What stays is the engine's own: among
	// them the tape pedal's four (its saturation's gain, and three sines on its delay's time)
	expect(await page.evaluate(() => (window as any).__paramSources.size)).toBeLessThanOrEqual(6);
});

// Item 56: GoatCounter, cookieless, in Google Analytics' place (src/lib/analytics.ts). The build
// adds its script once the site's code is set (build-plugins/goatCounter.js); `npm run dev`
// never does. The app counts what a visit used, each thing once, as kind/what paths
test('the counter: its script in the build, and what a visit used, each counted once', async ({ page }) => {
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	const tag = await page.evaluate(() => document.getElementById('goatcounter')?.outerHTML ?? '');
	if (GOATCOUNTER_CODE) {
		expect(tag).toContain(`src="${GOATCOUNTER_SCRIPT}"`);
		expect(tag).toContain(`data-goatcounter="https://${GOATCOUNTER_CODE}.goatcounter.com/count"`);
	} else expect(tag).toBe('');
	// No Google Analytics left
	expect(await page.evaluate(() => [typeof (window as any).gtag, !!document.querySelector('script[src*="googletagmanager"]')])).toEqual(['undefined', false]);
	// As the app opens: the device and the view (a computer's window, the Full view) and the theme
	await expect.poll(counted).toEqual(expect.arrayContaining(['device/computer', 'view/full', 'theme/synthwave']));
	expect(await counted()).not.toContain('play');
	// Play, with the Synth's pads on: a visit that played, and the machine it heard (Bass,
	// Drums and Drift have nothing to play)
	await turnOnPads(page, [0, 4]);
	const play = page.getByRole('button', { name: 'Play', exact: true });
	await play.click();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await play.click();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.getByRole('button', { name: 'Roll a song', exact: true }).click();
	await page.getByRole('button', { name: 'Roll a song', exact: true }).click();
	await expect.poll(counted).toContain('dice/roll_a_song');
	const list = await counted();
	expect(list.filter((p) => p === 'play')).toHaveLength(1);
	expect(list.filter((p) => p === 'dice/roll_a_song')).toHaveLength(1);
	expect(list).toContain('machine/synth');
	expect(list.filter((p) => p.startsWith('machine/'))).toEqual(['machine/synth']);
	// Every path is kind/what, in lower case: nothing of the project, no numbers
	for (const p of list) expect(p).toMatch(/^[a-z]+(\/[a-z_]+)?$/);
	// A return within a week: the last visit's day is kept here, never sent
	const day = Math.floor(Date.now() / 86_400_000);
	await page.evaluate((d) => localStorage.setItem('ewave-studio2:last-visit', String(d)), day - 3);
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	await expect.poll(counted).toContain('visit/back_within_a_week');
	expect(await page.evaluate(() => localStorage.getItem('ewave-studio2:last-visit'))).toBe(String(day));
	// Simple: the view switch counts the view shown
	await toSimpleView(page);
	await expect.poll(counted).toContain('view/simple');
});

// Item 56: the About panel (option A of three mockups, AboutPanel.vue): what the app is, three
// first steps, the keys, the privacy note; Send feedback and Support at its foot once their
// address and link are set (src/lib/about.ts). The top bar's "?" key opens it; under 576 px the
// gear's panel does, and the key gives the project's name its room.
test('the About panel: the "?" key, its pages and arrow keys, Escape closes it with focus back on the key, Feedback and Support once set, counted; the gear under 576 px', async ({ page }) => {
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	const key = page.locator('.about-key');
	const about = page.getByRole('dialog', { name: 'Ephemeral Wave Studio' });
	await expect(key).toHaveAccessibleName('About and help');
	await key.click();
	await expect(about).toBeVisible();
	await expect(about).toBeFocused();
	await expect(about.getByRole('tab')).toHaveText(['About', 'Start here', 'Keys', 'Privacy']);
	await expect(about.getByRole('tab', { name: 'About' })).toHaveAttribute('aria-selected', 'true');
	await expect(about.getByRole('tabpanel')).toContainText('A percussion synthesizer and step sequencer that runs in your browser');
	await about.getByRole('tab', { name: 'Start here' }).click();
	await expect(about.getByRole('tabpanel')).toContainText('Roll a song');
	// The index's arrow keys, Home and End
	await page.keyboard.press('ArrowDown');
	await expect(about.getByRole('tab', { name: 'Keys' })).toBeFocused();
	await expect(about.getByRole('tab', { name: 'Keys' })).toHaveAttribute('aria-selected', 'true');
	await expect(about.getByRole('tabpanel')).toContainText('Undo');
	// Item 67: the keys most people want; Shift in words, Redo as Ctrl Y off a Mac (⌘ Shift Z on
	// one); Shift+click on a pattern and the pads' arrows left out, though they still work
	const keysPage = about.getByRole('tabpanel');
	await expect(keysPage.locator('dd')).toHaveText(['Play and stop', 'Undo', 'Redo', 'Save', 'Closes a menu, or this panel']);
	await expect(keysPage.locator('dt').nth(2).locator('kbd')).toHaveText(['Ctrl', 'Y']);
	await expect(keysPage).not.toContainText('⇧');
	await page.keyboard.press('End');
	await expect(about.getByRole('tabpanel')).toContainText('GoatCounter');
	await expect(about.getByRole('tabpanel')).toContainText('No cookies, no account, no ads.');
	// Send feedback shows the address (a mailto link and Copy); Support opens Ko-fi in a new tab
	const feedback = about.getByRole('button', { name: /Send feedback/ });
	const support = about.getByRole('link', { name: /Support on Ko-fi/ });
	if (FEEDBACK_EMAIL) {
		await feedback.click();
		await expect(about.getByRole('link', { name: FEEDBACK_EMAIL })).toHaveAttribute('href', `mailto:${FEEDBACK_EMAIL}`);
		await expect(about.getByRole('button', { name: 'Copy' })).toBeVisible();
	} else await expect(feedback).toHaveCount(0);
	if (SUPPORT_URL) {
		await expect(support).toHaveAttribute('href', SUPPORT_URL);
		await expect(support).toHaveAttribute('target', '_blank');
	} else await expect(support).toHaveCount(0);
	await expect(about).toContainText(VERSION);
	// Escape closes it, focus back on the key; it opens again on its first page
	await page.keyboard.press('Escape');
	await expect(about).toBeHidden();
	await expect(key).toBeFocused();
	await key.click();
	await expect(about.getByRole('tab', { name: 'About' })).toHaveAttribute('aria-selected', 'true');
	await about.getByRole('button', { name: 'Close' }).click();
	await expect(about).toBeHidden();
	expect(await counted()).toEqual(expect.arrayContaining(['about/open', 'about/start', 'about/keys', 'about/privacy', ...(FEEDBACK_EMAIL ? ['about/feedback'] : [])]));
	// Under 576 px: no key in the top bar; the gear's panel has About and help; the index two by two
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(key).toBeHidden();
	await page.getByRole('button', { name: 'Settings', exact: true }).click();
	await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'About and help' }).click();
	await expect(about).toBeVisible();
	await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
	const sheet = (await about.boundingBox())!;
	const boxes = await about.getByRole('tab').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right]; }));
	// (a pressed cap sits a little lower: a row is anything within 10 px)
	const tops = boxes.map((b) => b[1]).sort((a, b) => a - b);
	expect(tops.filter((t, i) => i === 0 || t - tops[i - 1] > 10).length, 'two rows').toBe(2);
	for (const b of boxes) expect(b[2]).toBeLessThanOrEqual(sheet.x + sheet.width);
	await page.keyboard.press('Escape');
	await expect(about).toBeHidden();
});

// Item 59 (the maintainer's list after PR 175): small fixes.
// 2a: a preset list opened in a card's header is over everything under it. The step numbers and
// the notes' names under the Synth's pads were at z-index 1000 and showed through the list.
test('item 59: the Step Sequencer\'s and the Sound section\'s preset lists open over the pads, nothing showing through', async ({ page }) => {
	await page.setViewportSize({ width: 1600, height: 1000 });
	await turnOnPads(page, [6, 7]);
	// What doesn't take clicks still paints: let everything take them, so elementFromPoint finds
	// whatever is on top
	await page.addStyleTag({ content: '* { pointer-events: auto !important; }' });
	for (const box of [patternsBox(page), soundsBox(page)]) {
		await box.locator('.ps-name').click();
		const list = box.getByRole('listbox');
		await expect(list).toBeVisible();
		const through = await list.evaluate((l) => {
			const r = l.getBoundingClientRect(), out: string[] = [];
			for (let y = r.top + 3; y < r.bottom - 2; y += 5) for (let x = r.left + 3; x < r.right - 2; x += 6) {
				const e = document.elementFromPoint(x, y);
				if (e && !l.contains(e)) out.push(`${e.className} at ${Math.round(x)}, ${Math.round(y)}`);
			}
			return out;
		});
		expect(through).toEqual([]);
		await page.keyboard.press('Escape');
		await expect(list).toHaveCount(0);
	}
});

// 2c: the Sounds dice gave every pad the one wave; about one roll in four now rolls the pads'
// waves too, from the waves ticked (the Random tile's roll)
test('item 59: the Synth\'s Sounds dice sometimes gives the pads a mix of waves, mostly one wave', async ({ page }) => {
	await page.addInitScript(() => { let s = 4242; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	const tile = page.locator('.rw-cell .rw-tile');
	const dice = soundsBox(page).getByRole('button', { name: 'Random Synth sound' });
	// The sound as the knobs show it
	const knobs = () => page.locator('[role="slider"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-valuenow')).join());
	let mixed = 0, one = 0, undone = false;
	let before = await knobs(), wasMixed = false;
	for (let i = 0; i < 20; i++) {
		await dice.click();
		await expect(shown(soundsBox(page))).toHaveText('Rolled');
		// Until the undo is tried, each roll is recorded before the next (the history waits for
		// changes to settle, so quick rolls would be one step)
		if (!undone) await page.waitForTimeout(SETTLED);
		await page.evaluate(() => new Promise(requestAnimationFrame));
		const isMixed = await tile.evaluate((e) => e.classList.contains('is-mixed'));
		if (isMixed) mixed++; else one++;
		// The first mix after one wave: still one undo step, the sound and the waves together
		if (isMixed && !wasMixed && !undone) {
			undone = true;
			const after = await knobs();
			await page.locator('body').click({ position: { x: 5, y: 5 } });
			await page.keyboard.press('Control+z');
			await expect(tile).not.toHaveClass(/is-mixed/);
			await expect.poll(knobs).toBe(before);
			await page.keyboard.press('Control+y');
			await expect(tile).toHaveClass(/is-mixed/);
			await expect.poll(knobs).toBe(after);
		}
		wasMixed = isMixed;
		before = await knobs();
	}
	expect(mixed, 'rolls with a mix').toBeGreaterThan(0);
	expect(one, 'rolls with one wave').toBeGreaterThan(mixed);
	expect(undone, 'a mixed roll undone').toBe(true);
});

// 5: Drift's Particle knob over Fine | Drops (item 52 put it among the knobs beside the screen,
// the grains under the screen's left end)
test('item 59: Drift\'s Particle knob is right over Fine | Drops, at every width', async ({ page }) => {
	await showKey(page, 'Drift').click();
	for (const width of [1600, 1280, 1024, 820]) {
		await page.setViewportSize({ width, height: 1000 });
		const knob = (await page.locator('.df-swarm .sp-mini').filter({ hasText: 'Particle' }).boundingBox())!;
		const grains = (await page.locator('.df-swarm .df-grains').boundingBox())!;
		const gap = grains.y - (knob.y + knob.height);
		expect(gap, `the gap at ${width}`).toBeGreaterThanOrEqual(0);
		expect(gap, `the gap at ${width}`).toBeLessThan(16);
		const mid = knob.x + knob.width / 2;
		expect(mid, `over the keys at ${width}`).toBeGreaterThan(grains.x);
		expect(mid, `over the keys at ${width}`).toBeLessThan(grains.x + grains.width);
	}
});

// 7: while playing, Drift's plates show the bar playing; a bar picked holds them until Stop, or
// until the bar playing is picked again
test('item 59: Drift\'s plates follow the bar playing; a bar picked holds them; Stop lets go', async ({ page }) => {
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await tempo.focus();
	await page.keyboard.press('End'); // 300 BPM: a bar is 0.8 s
	await tempo.blur();
	await showKey(page, 'Drift').click();
	const bars = page.getByRole('radiogroup', { name: 'Bar the plates edit' }).getByRole('radio');
	await expect(bars).toHaveCount(4);
	const picked = () => bars.evaluateAll((els) => els.findIndex((e) => e.classList.contains('picked')));
	const now = () => bars.evaluateAll((els) => els.findIndex((e) => e.classList.contains('now')));
	// Polled every 100 ms: a bar is 0.8 s, and expect.poll's own steps grow to a second, so they
	// could step over one (in item 78's run they did, every time, on main too)
	const often = { timeout: 4000, intervals: [100] };
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	// Following: bar 2, 3, 4 in turn
	for (const b of [1, 2, 3]) {
		await expect.poll(now, often).toBe(b);
		await expect.poll(picked, often).toBe(b);
	}
	// Bar 1 picked while bar 4 plays: held there while the others play
	await bars.nth(0).click();
	await expect.poll(now, often).toBe(1);
	await expect.poll(now, often).toBe(2);
	expect(await picked()).toBe(0);
	await expect(page.getByRole('group', { name: 'Plates, bar 1' })).toBeVisible();
	// The bar playing picked: following again
	await bars.nth(2).click();
	await expect.poll(now, often).toBe(3);
	await expect.poll(picked, often).toBe(3);
	// Stopped: the plates stay where they were; Play follows from bar 1
	await bars.nth(1).click();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(await picked()).toBe(1);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(picked, often).toBe(0);
	await expect.poll(picked, often).toBe(1);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

// 8: the transport's display without the pattern and the chain's cells; a clock in their place
test('item 59: the transport\'s display: the bar, a clock of the song and its length, the key; no pattern boxes', async ({ page }) => {
	const display = page.getByRole('group', { name: 'Where the song is' });
	await expect(display.locator('.sd-cells, .sd-slot')).toHaveCount(0);
	await expect(display).not.toContainText('Pattern');
	await expect(display.locator('.sd-now')).toHaveText('0:00');
	await expect(display.locator('.sd-total')).toBeHidden();
	await expect(display.locator('.sd-key')).toHaveText('A min');
	const height = (await display.boundingBox())!.height;
	// A two-bar song (A×2), Chain on: its length beside the clock, "of 2" under the bar, one height
	await turnOnPads(page, [0]);
	await openPart(page, 'Song');
	await chainCell(page, 1).click();
	await chainRep(page, 1).click();
	await page.locator('.mr-chain').getByRole('switch', { name: 'Chain' }).click();
	await expect(display.locator('.sd-total')).toHaveText('of 0:04');
	await expect(display.locator('.sd-of')).toHaveText('of 2');
	expect((await display.boundingBox())!.height).toBe(height);
	// At 60 BPM, twice as long
	await setTempo(page, 60);
	await expect(display.locator('.sd-total')).toHaveText('of 0:08');
	// Playing: the clock agrees with the bar (60 BPM: a beat a second, 0:02 in beat 3)
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(display.locator('.sd-now')).toHaveText('0:02', { timeout: 5000 });
	const [bar, time] = await display.evaluate((d) => [d.querySelector('.sd-bar-num')!.textContent!, d.querySelector('.sd-now')!.textContent!]);
	expect(`${bar} ${time}`).toMatch(/^1\.3 0:02$|^1\.4 0:03$/);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(display.locator('.sd-now')).toHaveText('0:00');
	// Chain off: no length, "of 2" hidden but its line kept
	await page.locator('.mr-chain').getByRole('switch', { name: 'Chain' }).click();
	await expect(display.locator('.sd-now')).toHaveText('0:00');
	await expect(display.locator('.sd-of')).toBeHidden();
	await expect(display.locator('.sd-total')).toBeHidden();
	expect((await display.boundingBox())!.height).toBe(height);
});

test('the machine rail: its screens draw while something plays, and Rhythm mutes and sets the level', async ({ page }) => {
	// No big screen, no F-keys, and the number keys no longer pick views (PR 108)
	await expect(page.locator('.fkey')).toHaveCount(0);
	const scope = rail(page).locator('.mr-screen canvas').nth(0);
	const spec = rail(page).locator('.mr-screen canvas').nth(1);
	await openPart(page, 'Song');
	await expect(scope).toBeVisible();
	await expect(spec).toBeVisible();
	// How much of a canvas differs from its own corner (the screen's background), and the most
	// any pixel does; or, given `since`, how much differs from the picture kept then
	const painted = (c: typeof scope, since = false) => c.evaluate((el: HTMLCanvasElement & { kept?: Uint8ClampedArray }, since) => {
		const ctx = el.getContext('2d')!;
		const { data } = ctx.getImageData(0, 0, el.width, el.height);
		if (!since) el.kept = data.slice();
		const ref = since ? el.kept! : null;
		let n = 0, most = 0;
		for (let i = 0; i < data.length; i += 4) {
			const j = ref ? i : 0, from = ref ?? data;
			const d = Math.abs(data[i] - from[j]) + Math.abs(data[i + 1] - from[j + 1]) + Math.abs(data[i + 2] - from[j + 2]);
			if (d > 60) n++;
			most = Math.max(most, d);
		}
		return { share: n / (data.length / 4), most };
	}, since);
	// At rest, each shows its resting picture (item 48: until then they were empty strips, and at
	// a first visit the rail's top looked broken): the scope's graticule and flat line, the
	// spectrogram's faint lines at 100 Hz and 1 kHz
	const restScope = await painted(scope);
	const restSpec = await painted(spec);
	expect(restScope.share, "the scope's resting picture").toBeGreaterThan(0.01);
	expect(restSpec.share, "the spectrogram's lines").toBeGreaterThan(0.002);
	expect(restSpec.share).toBeLessThan(0.03);
	expect(restSpec.most, 'faint, under anything that sounds').toBeLessThan(150);

	// The row's steps follow the pads, in their colours
	await turnOnPads(page, [0, 4, 8, 12]);
	await expect(rail(page).locator('.mr-cells i.on')).toHaveCount(4);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(rail(page).locator('.mr-cells i.now')).toHaveCount(4); // one per row (Drift's: the bar playing)
	await page.waitForTimeout(1500);
	expect((await painted(spec, true)).share, 'the spectrogram draws the notes').toBeGreaterThan(0.005);
	expect((await painted(scope, true)).share, 'the scope draws the wave').toBeGreaterThan(0.002);

	// The LED mutes Rhythm: no more notes (counted by their filters' sweeps: one per note; a bar
	// at 120 BPM has four)
	const notes = () => page.evaluate(() => ((window as any).__filterDetuneCalls ?? []).filter((c: any) => c[0] === 'set').length as number);
	const led = rail(page).getByRole('switch', { name: 'Synth on' });
	await expect(led).toHaveAttribute('aria-checked', 'true');
	await led.click();
	await expect(led).toHaveAttribute('aria-checked', 'false');
	await expect(page.locator('.ik').getByRole('switch', { name: 'Synth on' })).toHaveAttribute('aria-checked', 'false'); // (its key beside the pads says so too)
	await page.waitForTimeout(300);
	const before = await notes();
	await page.waitForTimeout(2100);
	expect(await notes()).toBe(before);
	await led.click();
	await expect.poll(notes, { timeout: 3000 }).toBeGreaterThan(before);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	// Its level is the lane's volume (hidden since PR 92), saved with the project, and MIDI-learnable
	const level = rail(page).getByRole('slider', { name: 'Synth level' });
	await expect(level).toHaveAttribute('aria-valuetext', '50%');
	await level.focus();
	await page.keyboard.press('Shift+ArrowUp');
	await expect(level).toHaveAttribute('aria-valuetext', '60%');
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(saved.data.instruments.find((i: any) => i.name === 'synth-voice').channelVolume).toBeCloseTo(0.6, 5);
	await expect(level).toHaveAttribute('data-midi-id', 'synth.volume');
});

test('the XY scope (item 31): a click on the rail\'s scope switches Wave | XY, remembered; a mono sound on the diagonal, unison off it', async ({ page }) => {
	const xy = rail(page).getByRole('switch', { name: 'XY scope' });
	await openPart(page, 'Song');
	await expect(xy).toHaveAttribute('aria-checked', 'false');
	await expect(xy.locator('.mr-label')).toHaveText('Scope');
	await xy.click();
	await expect(xy).toHaveAttribute('aria-checked', 'true');
	await expect(xy.locator('.mr-label')).toHaveText('XY · L → R ↑');
	// The share of the lit pixels (well over the screen's own background, so not the faint guides) that
	// sit on the rising diagonal, where left = right
	// Ten frames 100 ms apart, the middle left out (a quiet moment's dot is on every line)
	const frame = () => xy.locator('canvas').evaluate((el: HTMLCanvasElement) => {
		const ctx = el.getContext('2d')!;
		const W = el.width, H = el.height;
		const { data } = ctx.getImageData(0, 0, W, H);
		const bg = [data[0], data[1], data[2]];
		const pad = 3 * (window.devicePixelRatio || 1);
		let lit = 0, near = 0;
		for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
			const i = (y * W + x) * 4;
			if (Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) <= 180) continue;
			const u = (x - W / 2) / (W / 2 - pad), v = -(y - H / 2) / (H / 2 - pad);
			if (Math.abs(u) < 0.1 && Math.abs(v) < 0.2) continue;
			lit++;
			if (Math.abs(u - v) < 0.12) near++;
		}
		return { lit, near };
	});
	const onDiagonal = async () => {
		let lit = 0, near = 0;
		for (let k = 0; k < 10; k++) {
			const f = await frame();
			lit += f.lit; near += f.near;
			await page.waitForTimeout(100);
		}
		return { lit, share: lit ? near / lit : 0 };
	};
	await turnOnPads(page, [0, 2, 4, 6, 8, 10, 12, 14]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(1200);
	const mono = await onDiagonal();
	expect(mono.lit, 'the XY view draws while playing').toBeGreaterThan(30);
	expect(mono.share, 'a mono sound is the rising diagonal').toBeGreaterThan(0.9);
	// Unison spreads the voices left to right: the shape leaves the diagonal
	await openPart(page, 'Sound');
	await page.getByRole('switch', { name: 'Unison' }).click();
	await page.waitForTimeout(1200);
	await openPart(page, 'Song');
	const wide = await onDiagonal();
	expect(wide.share, 'a wide sound leaves the diagonal').toBeLessThan(mono.share - 0.2);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	// Remembered in this browser, and back to the wave with another click
	await page.reload();
	await openPart(page, 'Song');
	await expect(rail(page).getByRole('switch', { name: 'XY scope' })).toHaveAttribute('aria-checked', 'true');
	await rail(page).getByRole('switch', { name: 'XY scope' }).click();
	await expect(rail(page).getByRole('switch', { name: 'XY scope' })).toHaveAttribute('aria-checked', 'false');
	await expect(rail(page).locator('.mr-scope .mr-label')).toHaveText('Scope');
});

test('the views draw 30 times a second, and nothing while out of sight (item 54)', async ({ page }) => {
	await openPart(page, 'Song');
	// Counts the spectrogram's ticks: it scrolls its picture (one drawImage) on each
	await page.evaluate(() => {
		const w = window as any;
		const g = (document.querySelectorAll('.machine-rail .mr-screen canvas')[1] as HTMLCanvasElement).getContext('2d')!;
		const draw = g.drawImage;
		w.__specTicks = 0;
		g.drawImage = function (this: CanvasRenderingContext2D, ...a: any[]) { w.__specTicks++; return (draw as any).apply(this, a); };
	});
	const ticksOver = async (ms: number) => {
		const a = await page.evaluate(() => (window as any).__specTicks as number);
		await page.waitForTimeout(ms);
		return (await page.evaluate(() => (window as any).__specTicks as number)) - a;
	};
	await turnOnPads(page, [0, 2, 4, 6, 8, 10, 12, 14]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(500);
	const ticks = await ticksOver(2000);
	expect(ticks, 'about 60 in two seconds (every frame of a 60 Hz screen was 120)').toBeGreaterThan(30);
	expect(ticks).toBeLessThan(85);
	// The rail scrolled out of sight (it's under the pads, item 83), or another part open in its
	// place: it draws nothing, and again once it's back
	await page.setViewportSize({ width: 1600, height: 500 });
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.waitForTimeout(300);
	expect(await ticksOver(1000)).toBe(0);
	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await page.waitForTimeout(300);
	expect(await ticksOver(1000)).toBeGreaterThan(10);
	await openPart(page, 'Compose');
	await page.waitForTimeout(300);
	expect(await ticksOver(1000)).toBe(0);
	await openPart(page, 'Song');
	// At rest the clock stops: once the views' resting pictures are up (they show the sound for
	// 1.5 s after the last note, then the meters fall), no frame is asked for at all. (A window
	// that shows the pads and the rail: clicking Play would scroll the rail away.)
	await page.setViewportSize({ width: 1600, height: 1200 });
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.waitForTimeout(2500);
	await page.evaluate(() => {
		const w = window as any;
		const raf = window.requestAnimationFrame.bind(window);
		w.__rafs = 0;
		window.requestAnimationFrame = (cb: FrameRequestCallback) => { w.__rafs++; return raf(cb); };
	});
	await page.waitForTimeout(1000);
	expect(await page.evaluate(() => (window as any).__rafs), 'frames asked for at rest (60 a second until item 54)').toBe(0);
	// Play wakes them
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(300);
	expect(await ticksOver(1000)).toBeGreaterThan(10);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('Play and REC (item 32): rubber keys at the transport\'s right end, over the pads (item 83; in the rail until then); Record a take', async ({ page }) => {
	// Where they sit: in the transport at every width, one set of them
	for (const [width, height] of [[1024, 900], [1600, 900]]) {
		await page.setViewportSize({ width, height });
		await expect(page.locator('.ds-transport .tk')).toHaveCount(1);
		await expect(page.locator('.tk')).toHaveCount(1);
		await expect(page.locator('.ds-transport .tk-word')).toHaveText('PLAY');
	}
	const [play, transport] = await page.evaluate(() => ['.tk-play', '.ds-transport'].map((q) => document.querySelector(q)!.getBoundingClientRect().right));
	expect(transport - play, 'at the right end').toBeLessThan(40);
	// From 1200 px Play is in sight whichever part is open: the transport's own or, where the page
	// has moved down past it to show the part (a window lower than the page), a second one over the boxes
	const main = page.locator('.ds-transport .tk-play'), again = page.locator('.ds-play .tk-play');
	for (const part of ['Song', 'Pedals', 'Sound', 'Compose'] as const) {
		await openPart(page, part);
		const past = await main.evaluate((el) => el.getBoundingClientRect().top < -30);
		await expect(again, `${part}: the page is ${past ? '' : 'not '}past Play`).toHaveCount(past ? 1 : 0);
		await expect(past ? again : main).toBeInViewport({ ratio: 0.6 });
	}
	// (Compose, the tallest, always moves it that far.) It plays and stops, as the first does; the
	// keyboard and screen readers have only the first
	await expect(again).toHaveCount(1);
	await again.click();
	await expect(main).toHaveAttribute('aria-pressed', 'true');
	await expect(again).toHaveText('STOP');
	await again.click();
	await expect(main).toHaveAttribute('aria-pressed', 'false');
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCount(1);
	await expect(again).toHaveAttribute('tabindex', '-1');
	// Back up, it goes; a window tall enough never shows it
	await page.evaluate(() => scrollTo(0, 0));
	await expect(again).toHaveCount(0);
	await page.setViewportSize({ width: 1600, height: 1200 });
	await openPart(page, 'Compose');
	await expect(again).toHaveCount(0);

	const rec = page.getByRole('button', { name: 'Record a take', exact: true });
	const recText = rec.locator('.tk-rec-text');
	await expect(recText).toHaveText('REC');
	await expect(rec).toHaveAttribute('aria-pressed', 'false');
	await turnOnPads(page, [0]);

	// The onset of the first hit after `fromS` seconds, in a WAV's left channel
	const onset = (bytes: Buffer, fromS = 0) => {
		const { rate, samples } = wavSamples(bytes);
		for (let i = Math.round(fromS * rate); i < samples.length; i++) if (Math.abs(samples[i]) > 0.01) return i / rate;
		return -1;
	};

	// Armed, then Play: the take starts with the first step; the sun on Play while recording
	await rec.click();
	await expect(recText).toHaveText('ARMED');
	await expect(rec).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(recText).toHaveText(/^0:0\d$/);
	await expect(page.locator('.tk-sun')).toBeVisible();
	await page.waitForTimeout(2600); // a bar (2 s at 120 BPM) and the next bar's first hit
	// Stop: the take ends once the hit has faded
	const [first] = await Promise.all([
		page.waitForEvent('download', { timeout: 20000 }),
		page.getByRole('button', { name: 'Stop', exact: true }).click(),
	]);
	await expect(page.locator('.tk-sun')).toHaveCount(0);
	expect(first.suggestedFilename()).toBe('Untitled_120bpm_Amin_take1.wav');
	const wav = readFileSync((await first.path())!);
	expect(wav.readUInt16LE(20)).toBe(3);  // 32-bit float
	expect(wav.readUInt16LE(22)).toBe(2);  // stereo
	const rate = wav.readUInt32LE(24);
	expect(rate).toBe(await page.evaluate(() => (window as any).__ctx.sampleRate));
	const { samples } = wavSamples(wav);
	// The first hit at the very start; the next bar's 2 s later, to the ms
	expect(onset(wav)).toBeLessThan(0.025);
	expect(Math.abs(onset(wav, 1) - 2 - onset(wav))).toBeLessThan(0.003);
	// It ends once the tail has faded: not long after the last hit, faded to silence
	expect(samples.length / rate).toBeGreaterThan(2.6);
	expect(samples.length / rate).toBeLessThan(4.6);
	expect(Math.abs(samples[samples.length - 1])).toBeLessThan(1e-4);
	await expect(recText).toHaveText('REC');
	await expect(rec).toHaveAttribute('aria-pressed', 'false');

	// While playing, an armed take waits for the next bar; REC ends it at once, playing on
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(700);
	await rec.click();
	await expect(recText).toHaveText('ARMED');
	await expect(recText).toHaveText(/^0:0\d$/, { timeout: 3000 });
	await page.waitForTimeout(1000);
	const [second] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), rec.click()]);
	await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
	expect(second.suggestedFilename()).toBe('Untitled_120bpm_Amin_take2.wav');
	const wav2 = readFileSync((await second.path())!);
	expect(onset(wav2), 'it starts on the bar\'s first hit, not mid-bar').toBeLessThan(0.025);
	const len2 = wavSamples(wav2).samples.length / rate;
	expect(len2).toBeGreaterThan(0.8);
	expect(len2).toBeLessThan(1.5);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('the hit is drawn behind the Envelope card\'s curve, redrawn as the sound changes', async ({ page }) => {
	const caption = hitCaption(page);
	const drawn = () => hitCanvas(page).evaluate((c: HTMLCanvasElement) => c.toDataURL());
	// A fresh page: the hit of the factory sound (A3, the sine), its length and peak
	await expect(hitCanvas(page)).toBeVisible();
	await expect(caption).toHaveText(/^Hit: A3 Sine, \d+ ms, peak −\d+\.\d dB$/);
	const lengthOf = async () => Number(/, (\d+) ms,/.exec((await caption.textContent())!)![1]);
	const factoryLength = await lengthOf();
	// Attack 20 ms + Decay 400 ms, give or take where it fades below −80 dBFS
	expect(factoryLength).toBeGreaterThan(250);
	expect(factoryLength).toBeLessThan(700);
	// Something is drawn early on (the square-root scale: 400 ms is past 40 % of the width), and
	// nothing near the end of the card's 2.1 s
	const share = (x0: number, x1: number) => hitCanvas(page).evaluate((c: HTMLCanvasElement, [x0, x1]) => {
		const ctx = c.getContext('2d')!;
		const { data } = ctx.getImageData(Math.round(c.width * x0), 0, Math.max(1, Math.round(c.width * (x1 - x0))), c.height);
		let n = 0;
		for (let i = 3; i < data.length; i += 4) if (data[i] > 20) n++;
		return n / (data.length / 4);
	}, [x0, x1]);
	await expect.poll(() => share(0.1, 0.3)).toBeGreaterThan(0.2);
	expect(await share(0.8, 1)).toBe(0);

	// A shorter Decay: shorter, drawn again
	const before = await drawn();
	const decay = envelopeCard(page).getByRole('slider', { name: 'Decay', exact: true });
	await decay.focus();
	await page.keyboard.press('Home');
	await expect.poll(lengthOf).toBeLessThan(factoryLength / 2);
	await expect.poll(drawn).not.toBe(before);

	// A sound preset redraws it, also while playing
	await turnOnPads(page, [0, 8]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const playing = await drawn();
	await pick(soundsBox(page), 'Bell');
	await expect(caption).toHaveText(/^Hit: A3 Glass, [\d.]+ s, peak/); // the long ring of its reverb
	await expect.poll(drawn).not.toBe(playing);
	await expect(hitCanvas(page)).toBeVisible();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

// A fake microphone (PR 95): a quiet room, then a drum-like hit 0.4 s after the browser asks
// for it: a tone falling from 330 to 90 Hz, gone after half a second
function fakeMicrophone() {
	navigator.mediaDevices.getUserMedia = async () => {
		const ctx = new AudioContext();
		const dest = ctx.createMediaStreamDestination();
		const osc = ctx.createOscillator();
		const g = ctx.createGain();
		const t = ctx.currentTime + 0.4;
		osc.frequency.setValueAtTime(330, t);
		osc.frequency.exponentialRampToValueAtTime(90, t + 0.25);
		g.gain.setValueAtTime(0, ctx.currentTime);
		g.gain.setValueAtTime(0.8, t);
		g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
		osc.connect(g).connect(dest);
		osc.start();
		return dest.stream;
	};
}

// Upward zero crossings in the first `seconds` of a sound, from where it starts
function crossingsFromStart(samples: Float32Array, rate: number, seconds: number) {
	const start = samples.findIndex((v) => Math.abs(v) > 0.01);
	let n = 0;
	for (let i = start + 1; i < start + seconds * rate && i < samples.length; i++) if (samples[i - 1] < 0 && samples[i] >= 0) n++;
	return n;
}

test('Sample: a sound recorded from the microphone plays on every pad at its pitch, is saved and undone', async ({ page }) => {
	await page.evaluate(fakeMicrophone);
	const strip = page.locator('.st-pick');
	await expect(strip).toHaveAttribute('aria-label', 'Sample: record a sound');
	await expect(strip).toHaveAttribute('aria-pressed', 'false');

	// REC listens, keeps the hit from just before it starts, and puts it on every pad
	await page.getByRole('button', { name: 'Record a sample' }).click();
	await expect(strip).toHaveAttribute('aria-pressed', 'true', { timeout: 6000 });
	await expect(strip).toHaveAttribute('aria-label', 'Sample: play the recording on every pad');
	await expect(page.getByRole('button', { name: 'Record a new sample' })).toBeVisible();
	const seconds = Number(/\(([\d.]+) s\)/.exec((await strip.getAttribute('title'))!)![1]);
	expect(seconds).toBeGreaterThan(0.3);
	expect(seconds).toBeLessThan(0.6);

	// Saved with the project: the recording, every pad's wave and the main wave
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(saved.data.synth.sample.data).toMatch(/^[A-Za-z0-9+/]+=*$/);
	expect(saved.data.synth.sample.sampleRate).toBeGreaterThanOrEqual(44100);
	expect(saved.data.selectedWaveform).toBe('sample');
	expect(saved.data.instruments.find((i: any) => i.name === 'synth-voice').waveforms).toEqual(Array(16).fill('sample'));

	// Played at each note's pitch, as recorded on A3: an octave up is twice as fast
	const oneShot = async (note: string) => wavSamples((await exportAudio(page, {
		mix: false, stems: false, midi: false, oneShot: true, oneShotNote: note, normalize: false,
	})).bytes);
	const a3 = await oneShot('A3 (220 Hz)');
	const a4 = await oneShot('A4 (440 Hz)');
	// (the hit falls from 330 Hz, so: the same cycles in half the time)
	const onA3 = crossingsFromStart(a3.samples, a3.rate, 0.1);
	expect(onA3).toBeGreaterThan(15);
	expect(Math.abs(crossingsFromStart(a4.samples, a4.rate, 0.05) - onA3)).toBeLessThanOrEqual(2);
	expect(crossingsFromStart(a4.samples, a4.rate, 0.1)).toBeGreaterThan(onA3 * 1.3);

	// A pad's ⋮ menu offers it too
	await page.locator('.pad-row .pad-settings-dot').first().click();
	const pop = page.locator('.pad-popover');
	await expect(pop.getByRole('button', { name: 'Sample', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await pop.getByRole('button', { name: 'Close' }).click();

	// Item 38: the picture plays the recording (as recorded, dry), without putting it on the pads;
	// the rest of the strip, SAMPLE with its LED, does that. While playing it plays nothing
	await page.locator('.wave-row').getByRole('radio', { name: 'SAW', exact: true }).click();
	await expect(strip).toHaveAttribute('aria-pressed', 'false');
	const hear = page.getByRole('button', { name: /^Hear the recording, full, \d+ ms$/ });
	await expect(hear).toHaveAttribute('title', 'Click to hear the recording');
	const [hb, pb] = await Promise.all([hear.boundingBox(), page.locator('.st-pick .st-pic').boundingBox()]);
	expect(Math.abs(hb!.x - pb!.x) + Math.abs(hb!.width - pb!.width), 'over the picture').toBeLessThanOrEqual(2);
	const heard = page.evaluate(() => (window as any).__peakOver(700) as Promise<number>);
	await hear.click();
	expect(await heard).toBeGreaterThan(0.1);
	await expect(strip).toHaveAttribute('aria-pressed', 'false');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(hear).toHaveAttribute('title', 'The recording (stop to hear it)');
	const quiet = page.evaluate(() => (window as any).__swingOver(700) as Promise<number>);
	await hear.click();
	expect(await quiet, 'nothing while playing').toBeLessThan(0.01);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// SAMPLE, at the strip's left, puts it on every pad again
	await strip.click({ position: { x: 62, y: 20 } });
	await expect(strip).toHaveAttribute('aria-pressed', 'true');

	// File → New leaves no recording; the project file brings it back
	await chooseFromFileMenu(page, 'New');
	await expect(strip).toHaveAttribute('aria-label', 'Sample: record a sound');
	await importFiles(page, {
		name: 'With sample.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)),
	});
	await expect(strip).toHaveAttribute('aria-pressed', 'true');

	// A recording is one undo step: the recording and the pads' waves go back together
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.getByRole('button', { name: 'Record a new sample' }).click();
	await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Record a new sample' })).toBeVisible({ timeout: 6000 });
	await page.waitForTimeout(600);
	await page.locator('.wave-row').getByRole('radio', { name: 'SAW', exact: true }).click();
	await expect(strip).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(600);
	await page.keyboard.press('Control+z'); // the saw
	await expect(strip).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(100);
	await page.keyboard.press('Control+z'); // the new recording: the imported one again
	await expect(strip).toHaveAttribute('aria-pressed', 'true');
	const after = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(after.data.synth.sample).toEqual(saved.data.synth.sample);
});

// Where a one-shot's sound ends: its last sample above −50 dB of its peak, in seconds
function soundSeconds(samples: Float32Array, rate: number) {
	let peak = 0;
	for (const v of samples) peak = Math.max(peak, Math.abs(v));
	let end = samples.length;
	while (end > 0 && Math.abs(samples[end - 1]) < peak * 0.00316) end--;
	return end / rate;
}

test('Sample: Length plays the whole recording or a share of it; its dice badge puts it in Random', async ({ page }) => {
	await page.evaluate(fakeMicrophone);
	const length = page.getByRole('slider', { name: 'Sample length' });
	// Before a recording: Length is there but greyed out, and there's no dice badge
	await expect(length).toBeVisible();
	await expect(page.getByRole('switch', { name: /Sample (in|from) Random/ })).toHaveCount(0);

	await page.getByRole('button', { name: 'Record a sample' }).click();
	const strip = page.locator('.st-pick');
	await expect(strip).toHaveAttribute('aria-pressed', 'true', { timeout: 6000 });
	const seconds = Number(/\(([\d.]+) s\)/.exec((await strip.getAttribute('title'))!)![1]);
	await expect(length).toHaveAttribute('aria-valuetext', 'Full');

	// Full: the whole recording, past the Envelope's Attack + Decay (20 + 400 ms: the hit lasts
	// about half a second); the Decay knob no longer cuts it
	const oneShot = async () => {
		const w = wavSamples((await exportAudio(page, {
			mix: false, stems: false, midi: false, oneShot: true, oneShotNote: 'A3 (220 Hz)', normalize: false,
		})).bytes);
		return soundSeconds(w.samples, w.rate);
	};
	const full = await oneShot();
	expect(full).toBeGreaterThan(seconds * 0.85);
	expect(full).toBeGreaterThan(0.43);

	// A quarter: about a quarter as long; one undo step
	const picAt = async () => (await page.locator('.st-pic').boundingBox())!;
	const before = await picAt();
	await length.focus();
	await page.keyboard.press('Home');
	for (let i = 0; i < 2; i++) await page.keyboard.press('PageUp');
	const v = Number(await length.getAttribute('aria-valuenow'));
	expect(v).toBeGreaterThan(0.15);
	expect(v).toBeLessThan(0.35);
	await expect(length).toHaveAttribute('aria-valuetext', /^\d+% · \d+ ms$/);
	// No readout while it turns (item 48): the caption stays, so the picture doesn't move (it
	// read "25% · 120 ms", and the picture, which follows the caption, jumped); the shading shows
	// the cut, and the knob's title says the value
	await expect(page.locator('.st-label')).toHaveText('Sample');
	expect(await picAt()).toEqual(before);
	await expect(page.locator('.st-cut')).toHaveCount(1);
	await expect(length).toHaveAttribute('title', /^Sample length: \d+% · \d+ ms$/);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	const part = await oneShot();
	expect(part).toBeLessThan(seconds * v + 0.03);
	expect(part).toBeGreaterThan(seconds * v * 0.5);
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(saved.data.synth.sampleLength).toBeCloseTo(v);
	await page.waitForTimeout(600);
	await page.keyboard.press('Control+z');
	await expect(length).toHaveAttribute('aria-valuetext', 'Full');

	// The dice badge, lit by the recording: with every wave's badge off, Random puts it on every pad
	const dice = page.getByRole('switch', { name: 'Exclude Sample from Random' });
	await expect(dice).toHaveAttribute('aria-checked', 'true');
	for (const w of ['SINE', 'TRIANGLE', 'SAW', 'SQUARE', 'PULSE', 'ORGAN', 'HOLLOW', 'GLASS']) {
		await page.getByRole('switch', { name: `Exclude ${w} from Random` }).click();
	}
	await page.getByRole('radio', { name: 'SAW', exact: true }).click();
	await page.getByRole('button', { name: /^Random waves/ }).click();
	await expect(strip).toHaveAttribute('aria-pressed', 'true');
	// Its badge off too: Random picks from every wave (as with no badge lit), never the recording
	await dice.click();
	await expect(page.getByRole('switch', { name: 'Include Sample in Random' })).toHaveAttribute('aria-checked', 'false');
	await page.getByRole('switch', { name: 'Include GLASS in Random' }).click();
	await page.getByRole('button', { name: /^Random waves/ }).click();
	await expect(page.getByRole('radio', { name: 'GLASS', exact: true })).toHaveAttribute('aria-checked', 'true');
	const file = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(file.data.synth.randomWaves).toEqual(['glass']);
});

test("An iPhone's silent switch doesn't mute the app: it asks for a playback session, and play-and-record while recording", async ({ page }) => {
	// Chromium has no Audio Session API (Safari 16.4+): a stand-in that keeps every type set
	await page.addInitScript(() => {
		const types: string[] = [];
		let type = 'auto';
		(window as any).__sessionTypes = types;
		Object.defineProperty(navigator, 'audioSession', {
			configurable: true,
			value: { get type() { return type; }, set type(v: string) { type = v; types.push(v); } },
		});
	});
	await page.reload();
	await page.getByRole('button', { name: 'Record a sample' }).waitFor();
	// The page says it plays music before it makes any sound (Safari's default, "ambient", is
	// muted by the switch)
	expect(await page.evaluate(() => (window as any).__sessionTypes)).toEqual(['playback']);

	// Recording from the microphone: play and record while it's open, then playback again
	await page.evaluate(fakeMicrophone);
	await page.getByRole('button', { name: 'Record a sample' }).click();
	await expect(page.locator('.st-pick')).toHaveAttribute('aria-pressed', 'true', { timeout: 6000 });
	expect(await page.evaluate(() => (window as any).__sessionTypes)).toEqual(['playback', 'play-and-record', 'playback']);
});

test('Sample: a quiet microphone on an interface\'s input 2 (the right channel) is heard', async ({ page }) => {
	// PR 96: a Focusrite's "Analogue 1 + 2" sends input 2 as the right channel, which PR 95
	// never read, and a usual preamp gain peaks far under the −36 dBFS it waited for
	await page.evaluate(() => {
		navigator.mediaDevices.getUserMedia = async () => {
			const ctx = new AudioContext();
			const dest = ctx.createMediaStreamDestination();
			const merge = ctx.createChannelMerger(2);
			const osc = ctx.createOscillator();
			const g = ctx.createGain();
			const t = ctx.currentTime + 0.4;
			osc.frequency.value = 220;
			g.gain.setValueAtTime(0, ctx.currentTime);
			g.gain.setValueAtTime(0.01, t); // about −40 dBFS
			g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
			g.gain.setValueAtTime(0, t + 0.41);
			osc.connect(g).connect(merge, 0, 1); // right only
			merge.connect(dest);
			osc.start();
			return dest.stream;
		};
	});
	const strip = page.locator('.st-pick');
	await page.getByRole('button', { name: 'Record a sample' }).click();
	await expect(strip).toHaveAttribute('aria-pressed', 'true', { timeout: 5000 });
	const seconds = Number(/\(([\d.]+) s\)/.exec((await strip.getAttribute('title'))!)![1]);
	expect(seconds).toBeGreaterThan(0.2);
	expect(seconds).toBeLessThan(0.6);
});

test('Sample: a blocked microphone says so and changes nothing', async ({ page }) => {
	await page.evaluate(() => {
		navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Permission denied', 'NotAllowedError'); };
	});
	await page.getByRole('button', { name: 'Record a sample' }).click();
	await expect(page.locator('.st [role="status"]')).toHaveText('Microphone blocked');
	await expect(page.locator('.st-pick')).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('.st-pick')).toHaveAttribute('aria-label', 'Sample: record a sound');
});

test('the spectrogram draws a note in its pad\'s colour', async ({ page }) => {
	await openPart(page, 'Song');
	// Every pad on A3 (220 Hz, a blue pad), the default sine
	await turnOnPads(page, [0, 4, 8, 12]);
	const padHueNow = await pads(page).nth(0).evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--heat-h')));
	expect(padHueNow).toBe(padHue(220));
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(2500);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// The hues drawn in the rows round 220 Hz (the rail's spectrogram: 40 Hz–10 kHz, log, low at
	// the bottom), where the note's fundamental is
	const hues = await rail(page).locator('.mr-screen canvas').nth(1).evaluate((c: HTMLCanvasElement) => {
		const ctx = c.getContext('2d')!;
		const row = 1 - Math.log(220 / 40) / Math.log(10000 / 40);
		const { data } = ctx.getImageData(0, Math.floor(c.height * (row - 0.08)), c.width, Math.ceil(c.height * 0.16));
		// The screen's background: the most common colour of what's been drawn (columns not yet
		// scrolled in are still transparent)
		const counts = new Map<number, number>();
		for (let i = 0; i < data.length; i += 4) {
			if (data[i + 3] < 255) continue;
			const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
			counts.set(k, (counts.get(k) ?? 0) + 1);
		}
		const bgKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
		const bg = [bgKey >> 16, (bgKey >> 8) & 255, bgKey & 255];
		const out: number[] = [];
		for (let i = 0; i < data.length; i += 4) {
			if (data[i + 3] < 255) continue;
			if (Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2]) < 40) continue;
			const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
			const max = Math.max(r, g, b), min = Math.min(r, g, b);
			if (max - min < 0.15) continue; // greys
			const d = max - min;
			let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
			h = Math.round(h * 60);
			out.push(h < 0 ? h + 360 : h);
		}
		return out;
	});
	expect(hues.length, 'the note is drawn').toBeGreaterThan(20);
	// Most of what's drawn there is the pad's blue (hue 206), give or take rounding
	const near = hues.filter((h) => Math.abs(h - padHue(220)) <= 12).length;
	expect(near / hues.length).toBeGreaterThan(0.6);
});

test('the spectrum behind the Filter card\'s curve draws a played note at its frequency, in its pad\'s colour; the note badge names it', async ({ page }) => {
	await turnOnPads(page, [0, 4, 8, 12]); // A3, 220 Hz, the default sine
	const spectrum = page.locator('.ds-sound .filter-card canvas.filter-spectrum');
	await expect(spectrum).toBeVisible();
	const badge = page.locator('.ds-compose .note-badge');
	await expect(badge).not.toHaveClass(/\bon\b/); // nothing playing yet
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(800);
	// The column at 220 Hz on the card's 20 Hz–20 kHz log axis, and one at 40 Hz (the old
	// screen's empty wall: below 70 Hz nothing was drawn), read while it plays
	const hues = (hz: number) => spectrum.evaluate((c: HTMLCanvasElement, hz) => {
		const ctx = c.getContext('2d')!;
		const x = Math.round((Math.log(hz / 20) / Math.log(1000)) * c.width);
		const { data } = ctx.getImageData(x, 0, 1, c.height);
		const out: number[] = [];
		for (let i = 0; i < data.length; i += 4) {
			if (data[i + 3] < 30) continue; // transparent: nothing drawn
			const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
			const max = Math.max(r, g, b), min = Math.min(r, g, b);
			const d = max - min;
			if (d < 0.1) continue;
			let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
			h = Math.round(h * 60);
			out.push(h < 0 ? h + 360 : h);
		}
		return out;
	}, hz);
	const reading = await hues(220);
	expect(reading.length, 'the note is drawn there').toBeGreaterThan(10);
	const near = reading.filter((h) => Math.abs(h - padHue(220)) <= 14).length;
	expect(near / reading.length).toBeGreaterThan(0.6);
	// The note badge in the Melody Maker's screen (PR 125): the written note, A3, no cents
	await expect(badge).toHaveClass(/\bon\b/);
	await expect(badge).toHaveText('A3');
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// Once quiet, the columns fall away and the badge fades
	await expect.poll(async () => (await hues(220)).length, { timeout: 5000 }).toBe(0);
	await expect(badge).not.toHaveClass(/\bon\b/, { timeout: 4000 });
});

test('PR 125: File → Open\'s list stays open for a mouse heading to it diagonally, over Save as…; it closes going straight down', async ({ page }) => {
	await page.getByRole('button', { name: 'File ▾' }).click();
	const open = page.locator('.pc-has-sub');
	const list = page.locator('.pc-open-submenu');
	const saveAs = page.getByRole('menuitem', { name: 'Save as…' });
	const o = (await open.boundingBox())!;
	await page.mouse.move(o.x + 30, o.y + o.height / 2);
	await expect(list).toBeVisible();
	// Down and to the right, crossing Save as… on the way to the list
	const l = (await list.boundingBox())!;
	const sa = (await saveAs.boundingBox())!;
	const steps = 8;
	const from = { x: o.x + 30, y: o.y + o.height / 2 }, to = { x: l.x + 20, y: Math.min(l.y + l.height - 10, sa.y + sa.height + 40) };
	for (let k = 1; k <= steps; k++) {
		await page.mouse.move(from.x + ((to.x - from.x) * k) / steps, from.y + ((to.y - from.y) * k) / steps);
		await expect(list).toBeVisible();
	}
	// Back on the row, then straight down onto Save as…: the list closes
	await page.mouse.move(o.x + 30, o.y + o.height / 2);
	await expect(list).toBeVisible();
	await page.mouse.move(o.x + 30, sa.y + sa.height / 2, { steps: 3 });
	await expect(list).toBeHidden();
	// Left there (a pause on a row that isn't toward the list) it stays closed
	await page.waitForTimeout(700);
	await expect(list).toBeHidden();
});

test('PR 125: the note badge names the written notes, steady with FM and unison on; Drift shows its chord', async ({ page }) => {
	const badge = page.locator('.ds-compose .note-badge');
	await pick(patternsBox(page), 'Bassline');
	// FM and unison bend and smear what's heard; the badge names what's written
	await page.getByRole('switch', { name: 'FM' }).click();
	await page.getByRole('switch', { name: 'Unison' }).click();
	const written = new Set((await pads(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? '')))
		.map((n) => n.split(', ')[1]).filter(Boolean));
	expect(written.size).toBeGreaterThan(1);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const seen = new Set<string>();
	for (let k = 0; k < 20; k++) {
		await page.waitForTimeout(120);
		const t = (await badge.textContent())?.trim();
		if (t) seen.add(t);
	}
	expect([...seen].every((n) => written.has(n)), `${[...seen]} within ${[...written]}`).toBe(true);
	expect(seen.size).toBeGreaterThan(1);
	await expect(badge).not.toContainText('¢');
	// Drift shown: the chord playing
	await showKey(page, 'Drift').click();
	await pick(page.getByRole('group', { name: 'Pattern presets · Drift', exact: true }), 'Rise');
	await expect(badge).toHaveText(/^(Am|C|Em|G)$/, { timeout: 5000 });
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(badge).not.toHaveClass(/\bon\b/, { timeout: 4000 });
});

test('knobs work from the keyboard', async ({ page }) => {
	// One step per arrow on a knob with few steps (tempo: 1 BPM)
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');
	await tempo.focus();
	await page.keyboard.press('ArrowUp');
	await expect(tempo).toHaveAttribute('aria-valuenow', '121');
	await page.keyboard.press('ArrowLeft');
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');
	await page.keyboard.press('Shift+ArrowUp'); // about 10% of 20..300
	await expect(tempo).toHaveAttribute('aria-valuenow', '148');
	await page.keyboard.press('End');
	await expect(tempo).toHaveAttribute('aria-valuenow', '300');
	await page.keyboard.press('Home');
	await expect(tempo).toHaveAttribute('aria-valuenow', '20');
	expect((JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'))).data.transport.tempo).toBe(20);

	// About 1% of the range on a knob with many steps (cutoff: 100..10000 Hz in 1 Hz steps),
	// and a value a screen reader can say
	const cutoff = page.getByRole('slider', { name: 'Cutoff' });
	await expect(cutoff).toHaveAttribute('aria-valuetext', '5000 Hz');
	await cutoff.focus();
	await page.keyboard.press('ArrowDown');
	await expect(cutoff).toHaveAttribute('aria-valuetext', '4901 Hz');

	// Attack too, with a value a screen reader can say
	const attack = page.getByRole('slider', { name: 'Attack' });
	await attack.focus();
	await page.keyboard.press('ArrowUp');
	await expect(attack).toHaveAttribute('aria-valuetext', /^\d+ ms$/);
});

test('the step pads are one Tab stop: arrows move, Enter switches a pad, Space still plays', async ({ page }) => {
	const pad = (i: number) => pads(page).nth(i);
	const inTabOrder = page.locator('.pad-row .padTEST[tabindex="0"]');
	await expect(inTabOrder).toHaveCount(1);

	// Tab from the first pad's settings button reaches the pads
	await page.locator('.pad-row .pad-settings-dot').first().focus();
	await page.keyboard.press('Tab');
	await expect(pad(0)).toBeFocused();
	await expect(pad(0)).toHaveAttribute('aria-label', 'Step 1');

	await page.keyboard.press('Enter');
	await expect(pad(0)).toHaveAttribute('aria-pressed', 'true');
	await expect(pad(0)).toHaveAttribute('aria-label', /^Step 1, [A-G]/); // with its note

	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(pad(2)).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(2);
	await expect(inTabOrder).toHaveCount(1);
	await expect(pad(2)).toHaveAttribute('tabindex', '0'); // Tab comes back here

	await page.keyboard.press('End');
	await expect(pad(15)).toBeFocused();
	await page.keyboard.press('ArrowRight'); // already at the end
	await expect(pad(15)).toBeFocused();
	await page.keyboard.press('Home');
	await expect(pad(0)).toBeFocused();

	// Space plays and stops, as everywhere, and leaves the pad alone
	await page.keyboard.press('Space');
	await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
	await page.keyboard.press('Space');
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	await expect(pad(0)).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(2);
});

test("saves a project, restores it after a reload, and keeps it in /studio2/'s own storage", async ({ page }) => {
	await turnOnPads(page, [0, 5, 10]);
	await openPart(page, 'Compose');
	await page.getByRole('button', { name: 'Arpeggio', exact: true }).click();
	await page.getByRole('button', { name: 'Arp pattern' }).click();
	await page.getByRole('option', { name: 'Down', exact: true }).click();
	await chooseRate(page, '1/8');
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.fill('E2E Song');
	await name.press('Enter');
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+s');

	// Wait until the save has reached IndexedDB
	await expect.poll(() => page.evaluate(() => new Promise((resolve) => {
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const id = localStorage.getItem('ewave-studio2:lastProjectId');
			const get = req.result.transaction('projects').objectStore('projects').get(id!);
			get.onsuccess = () => resolve(get.result?.meta?.name ?? null);
			get.onerror = () => resolve(null);
		};
		req.onerror = () => resolve(null);
	}))).toBe('E2E Song');

	const storage = await page.evaluate(async () => ({
		databases: (await indexedDB.databases()).map((d) => d.name),
		keys: Object.keys(localStorage),
	}));
	expect(storage.databases).toContain('ewave-studio2-db');
	expect(storage.databases).not.toContain('ewave-db'); // the original /studio/ app's database
	for (const key of storage.keys) expect(key.startsWith('ewave-studio2:'), key).toBe(true);

	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	await expect(name).toHaveValue('E2E Song');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(3);
	await openPart(page, 'Compose');
	await expect(page.getByRole('button', { name: 'Arpeggio', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: 'Arp pattern' })).toContainText('Down');
	await expect(arpRate(page, '1/8')).toHaveAttribute('aria-checked', 'true');
});

test('File → Save as… saves a copy under a new name, leaves the original, and keeps undo', async ({ page }) => {
	// Answers the browser's dialogs in turn; records what each asked
	const answers: (string | boolean)[] = [];
	const asked: string[] = [];
	page.on('dialog', async (d) => {
		asked.push(d.type() === 'prompt' ? `${d.message()} [${d.defaultValue()}]` : d.message());
		const a = answers.shift();
		if (a === false || a === undefined) await d.dismiss();
		else await d.accept(typeof a === 'string' ? a : undefined);
	});
	const name = page.getByRole('textbox', { name: 'Project name' });
	const saveBtn = page.locator('.pc-primary');
	const selected = page.locator('.pad-row .padTEST.selected');
	const openNames = async () => {
		await page.getByRole('button', { name: 'File ▾' }).click();
		await page.getByRole('button', { name: 'Open ▸' }).hover();
		const items = page.locator('.pc-open-submenu .pc-title');
		await expect(items.first()).toBeVisible();
		const list = (await items.allTextContents()).map((t) => t.trim()).sort();
		await page.keyboard.press('Escape');
		await page.locator('body').click({ position: { x: 5, y: 5 } });
		return list;
	};
	const open = async (n: string) => {
		await page.getByRole('button', { name: 'File ▾' }).click();
		await page.getByRole('button', { name: 'Open ▸' }).hover();
		await page.locator('.pc-open-submenu .pc-menu-item', { hasText: n }).click();
		await expect(name).toHaveValue(n);
	};

	// "Song A", saved with two steps
	await turnOnPads(page, [0, 4]);
	await page.waitForTimeout(SETTLED); // an undo step of its own
	await name.fill('Song A');
	await name.press('Enter');
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+s');
	await expect(saveBtn).toHaveText('Saved');

	// A third step, not saved, then Save as… "Song B" (it suggests "Song A copy")
	await turnOnPads(page, [8]);
	await page.waitForTimeout(SETTLED);
	await expect(saveBtn).toHaveText('Save');
	await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeEnabled();
	answers.push('Song B');
	await chooseFromFileMenu(page, 'Save as…');
	await expect(name).toHaveValue('Song B');
	await expect(saveBtn).toHaveText('Saved');
	expect(asked[0]).toBe('Save as a new project, named: [Song A copy]');
	await expect(selected).toHaveCount(3);

	// The same work under a new name: undo still steps back (to two steps)
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(selected).toHaveCount(2);
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(selected).toHaveCount(3);

	// Both are saved; Song A as it was, Song B with the third step
	expect(await openNames()).toEqual(['Song A', 'Song B']);
	await open('Song A');
	await expect(selected).toHaveCount(2);
	await open('Song B');
	await expect(selected).toHaveCount(3);

	// Ctrl+Shift+S asks too; cancelled, nothing changes
	answers.push(false);
	await page.keyboard.press('Control+Shift+s');
	await expect.poll(() => asked.length).toBe(2);
	await expect(name).toHaveValue('Song B');

	// Another project's name: asked first, then that project is replaced
	answers.push('song a', true);
	await chooseFromFileMenu(page, 'Save as…');
	await expect.poll(() => asked[3]).toBe('“Song A” already exists. Replace it with this project?');
	await expect(name).toHaveValue('song a');
	expect(await openNames()).toEqual(['Song B', 'song a']);
	await open('Song B');
	await open('song a');
	await expect(selected).toHaveCount(3);
});

// The maintainer's note 26 (item 74): deleting the open project left a stored "reset" flag that
// waited, and the next project opened was reset and saved empty over itself
test('deleting the open project leaves every other project as it was; a flag an older version left wipes nothing (note 26)', async ({ page }) => {
	page.on('dialog', (d) => d.accept());
	const name = page.getByRole('textbox', { name: 'Project name' });
	const selected = page.locator('.pad-row .padTEST.selected');
	const steps = (projectName: string) => page.evaluate((n) => new Promise<number>((res) => {
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const get = req.result.transaction('projects').objectStore('projects').getAll();
			get.onsuccess = () => res((get.result.find((r: any) => r.meta.name === n)?.data?.instruments?.[0]?.steps ?? []).filter(Boolean).length);
		};
	}), projectName);
	const save = async (n: string) => {
		await name.fill(n);
		await name.press('Enter');
		await page.locator('body').click({ position: { x: 5, y: 5 } });
		await page.keyboard.press('Control+s');
		await expect(page.locator('.pc-primary')).toHaveText('Saved');
	};
	const openList = async () => {
		await page.getByRole('button', { name: 'File ▾' }).click();
		await page.getByRole('button', { name: 'Open ▸' }).hover();
		await expect(page.locator('.pc-open-submenu')).toBeVisible();
	};
	const open = async (n: string) => {
		await openList();
		await page.locator('.pc-open-submenu .pc-menu-item', { hasText: n }).click();
		await expect(name).toHaveValue(n);
	};

	await turnOnPads(page, [0, 4, 8, 12]);
	await page.waitForTimeout(SETTLED);
	await save('Keep me');
	await chooseFromFileMenu(page, 'New');
	await expect(selected).toHaveCount(0);
	await turnOnPads(page, [2, 6]);
	await page.waitForTimeout(SETTLED);
	await save('Delete me');

	// The open one deleted: an empty project in its place, no flag left behind
	await openList();
	await page.locator('.pc-open-submenu .pc-row', { hasText: 'Delete me' }).getByRole('button', { name: 'Delete project' }).click();
	await expect(selected).toHaveCount(0);
	await expect(name).toHaveValue('');
	expect(await page.evaluate(() => localStorage.getItem('ewave-studio2:reset-ui-next'))).toBeNull();
	await page.keyboard.press('Escape');
	await page.locator('body').click({ position: { x: 5, y: 5 } });

	// The next project opened is as it was saved, and stays so
	await open('Keep me');
	await expect(selected).toHaveCount(4);
	expect(await steps('Keep me')).toBe(4);

	// A flag an older version left in this browser is never read: the reload reopens Keep me
	await page.evaluate(() => localStorage.setItem('ewave-studio2:reset-ui-next', '1'));
	await page.reload();
	await expect(name).toHaveValue('Keep me');
	await expect(selected).toHaveCount(4);
	expect(await steps('Keep me')).toBe(4);
	expect(await page.evaluate(() => localStorage.getItem('ewave-studio2:reset-ui-next'))).toBeNull();
});

test('a delete has Undo; New, Open and Import ask before unsaved changes are lost; Back up all projects zips them (item 74)', async ({ page }) => {
	const asked: string[] = [];
	const answers: boolean[] = [];
	page.on('dialog', async (d) => {
		asked.push(d.message());
		if (answers.shift() === false) await d.dismiss(); else await d.accept();
	});
	const name = page.getByRole('textbox', { name: 'Project name' });
	const selected = page.locator('.pad-row .padTEST.selected');
	const listed = async () => {
		// (a question answered No leaves the File menu open)
		if (!(await page.getByRole('button', { name: 'Open ▸' }).isVisible())) await page.getByRole('button', { name: 'File ▾' }).click();
		await page.getByRole('button', { name: 'Open ▸' }).hover();
		await expect(page.locator('.pc-open-submenu')).toBeVisible();
		const names = (await page.locator('.pc-open-submenu .pc-title').allTextContents()).map((t) => t.trim()).sort();
		return names;
	};
	const closeMenus = async () => {
		await page.keyboard.press('Escape');
		await page.locator('body').click({ position: { x: 5, y: 5 } });
	};
	const save = async (n: string) => {
		await name.fill(n);
		await name.press('Enter');
		await page.locator('body').click({ position: { x: 5, y: 5 } });
		await page.keyboard.press('Control+s');
		await expect(page.locator('.pc-primary')).toHaveText('Saved');
	};

	// A fresh New with nothing done to it has nothing to lose: no question (the menu closes once
	// the new project is saved)
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await chooseFromFileMenu(page, 'New');
	expect(asked).toEqual([]);

	await turnOnPads(page, [0, 8]);
	await page.waitForTimeout(SETTLED);
	await save('Other');
	await chooseFromFileMenu(page, 'New');
	await turnOnPads(page, [4]);
	await page.waitForTimeout(SETTLED);
	await save('Mine');

	// A change not saved: New asks, and No keeps it
	await turnOnPads(page, [12]);
	answers.push(false);
	await chooseFromFileMenu(page, 'New');
	expect(asked.pop()).toBe('“Mine” has changes that aren\'t saved. Start a new project anyway?');
	await expect(name).toHaveValue('Mine');
	await expect(selected).toHaveCount(2);
	// Opening another asks too
	answers.push(false);
	await listed();
	await page.locator('.pc-open-submenu .pc-menu-item', { hasText: 'Other' }).click();
	expect(asked.pop()).toBe('“Mine” has changes that aren\'t saved. Open “Other” anyway?');
	await closeMenus();
	await expect(name).toHaveValue('Mine');
	// And Import file
	const pick = async (files: { name: string; mimeType: string; buffer: Buffer }[]) => {
		const [chooser] = await Promise.all([page.waitForEvent('filechooser'), chooseFromFileMenu(page, 'Import file')]);
		await chooser.setFiles(files);
	};
	answers.push(false);
	await pick([{ name: 'Theirs.json', mimeType: 'application/json', buffer: Buffer.from('{"version":2,"data":{}}') }]);
	expect(asked.pop()).toBe('“Mine” has changes that aren\'t saved. Open “Theirs.json” anyway?');
	await expect(name).toHaveValue('Mine');
	await expect(selected).toHaveCount(2);
	await closeMenus();
	await page.keyboard.press('Control+s');
	await expect(page.locator('.pc-primary')).toHaveText('Saved');

	// Back up all projects: one .zip, each project the file Export file makes
	await page.getByRole('button', { name: 'File ▾' }).click();
	const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Back up all projects' }).click()]);
	expect(download.suggestedFilename()).toMatch(/^Ephemeral Wave projects \d{4}-\d\d-\d\d\.zip$/);
	const files = unzip(readFileSync((await download.path())!));
	expect(Object.keys(files).sort()).toEqual(['Mine.json', 'Other.json']);
	const mine = JSON.parse(files['Mine.json'].toString('utf8'));
	expect(mine.meta.name).toBe('Mine');
	expect(mine.data.instruments[0].steps.filter(Boolean)).toHaveLength(2);
	await expect.poll(() => page.evaluate(() => (window as any).__counted)).toContain('project/backup');

	// Deleting one that isn't open, then Undo: it's back, with its date
	const before = await listed();
	await page.locator('.pc-open-submenu .pc-row', { hasText: 'Other' }).getByRole('button', { name: 'Delete project' }).click();
	expect(asked.pop()).toBe('Delete “Other”?');
	await closeMenus();
	const undo = page.getByRole('status').filter({ hasText: 'Deleted “Other”' }).getByRole('button', { name: 'Undo' });
	await expect(undo).toBeVisible();
	await undo.click();
	await expect(undo).toBeHidden();
	expect(await listed()).toEqual(before);
	await closeMenus();

	// Deleting the open one, then Undo: it opens again, as it was saved
	await expect(name).toHaveValue('Mine');
	await page.getByRole('button', { name: 'File ▾' }).click();
	await page.getByRole('button', { name: 'Open ▸' }).hover();
	await page.locator('.pc-open-submenu .pc-row', { hasText: 'Mine' }).getByRole('button', { name: 'Delete project' }).click();
	await closeMenus();
	await expect(name).toHaveValue('');
	await expect(selected).toHaveCount(0);
	await page.getByRole('status').filter({ hasText: 'Deleted “Mine”' }).getByRole('button', { name: 'Undo' }).click();
	await expect(name).toHaveValue('Mine');
	await expect(selected).toHaveCount(2);
	expect(await listed()).toEqual(['Mine', 'Other']);
});

// Item 74's layout fixes on a computer: a long Open list stops at the window's bottom with its own
// scroll bar (note 3); the name box keeps clear of Redo at 820 px; Chop off fades its windows but
// not their lists, which open solid and on top (note 6b)
test('a long Open list scrolls inside the window; the name box clears Redo at 820 px; Chop off, its lists are solid (item 74)', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	// Forty saved projects
	await page.evaluate(async () => {
		const req = indexedDB.open('ewave-studio2-db');
		await new Promise((res) => { req.onsuccess = res; });
		const tx = req.result.transaction('projects', 'readwrite');
		for (let i = 0; i < 40; i++) tx.objectStore('projects').put({ projectId: `p${i}`, meta: { name: `Song ${i}`, createdAt: Date.now(), updatedAt: Date.now() - i * 1000 }, data: {} });
		await new Promise((res) => { tx.oncomplete = res; });
		req.result.close();
	});
	const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
	const before = await pageHeight();
	await page.getByRole('button', { name: 'File ▾' }).click();
	await page.getByRole('button', { name: 'Open ▸' }).hover(); // the submenu opens on hover
	const list = page.locator('.pc-open-submenu');
	await expect(list.locator('.pc-row')).toHaveCount(40);
	const box = (await list.boundingBox())!;
	expect(box.y + box.height).toBeLessThanOrEqual(720);
	expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
	expect(await pageHeight()).toBe(before);
	await page.keyboard.press('Escape');
	await page.keyboard.press('Escape');

	await page.setViewportSize({ width: 820, height: 1000 });
	const redo = (await page.getByRole('button', { name: 'Redo' }).boundingBox())!;
	const name = (await page.getByRole('textbox', { name: 'Project name' }).boundingBox())!;
	expect(name.x).toBeGreaterThanOrEqual(redo.x + redo.width);

	await page.setViewportSize({ width: 1280, height: 900 });
	const chop = page.getByRole('group', { name: 'Chop' });
	await openPart(page, 'Song');
	await expect(chop.getByRole('switch', { name: 'Chop' })).toHaveAttribute('aria-checked', 'false');
	const opacity = (el: Element) => { let o = 1; for (let p: Element | null = el; p; p = p.parentElement) o *= parseFloat(getComputedStyle(p).opacity); return o; };
	const cut = chop.getByRole('button', { name: /^Cut:/ });
	expect(await cut.evaluate(opacity)).toBeLessThan(0.5);
	await cut.click();
	const cuts = page.getByRole('listbox', { name: 'Cut' });
	expect(await cuts.evaluate(opacity)).toBe(1);
	// Every choice can be clicked: the list opens upwards where the window ends too soon (item 83)
	expect(await cuts.getByRole('option').evaluateAll((els) => els.every((it) => {
		const r = it.getBoundingClientRect();
		return it.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
	}))).toBe(true);
});

test('File → Share link… copies a link that opens the project as an unsaved copy', async ({ page }) => {
	// The clipboard, recorded
	await page.evaluate(() => {
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: { writeText: async (t: string) => { (window as any).__copied = t; } },
		});
	});
	const name = page.getByRole('textbox', { name: 'Project name' });
	const selected = (p: Page) => p.locator('.pad-row .padTEST.selected');

	// "Beat", saved with three steps at 100 BPM; a fourth step not saved
	await turnOnPads(page, [0, 4, 9]);
	await setTempo(page, 100);
	await name.fill('Beat');
	await name.press('Enter');
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+s');
	await expect(page.locator('.pc-primary')).toHaveText('Saved');
	await turnOnPads(page, [12]);

	await chooseFromFileMenu(page, 'Share link…');
	await expect(page.locator('.pc-toast')).toContainText('Link copied');
	const url = await page.evaluate(() => (window as any).__copied as string);
	// Its changes from a new project (item 78): about 210 characters (a whole project, 'z', until
	// then: about 2,100)
	expect(url).toMatch(/\/studio2\/#p=d[A-Za-z0-9_-]+$/);
	expect(url.length).toBeLessThan(300);

	// Opened in another tab of this browser: the project as shared (unsaved step included),
	// unsaved here, saying to press Play; the link leaves the address bar
	const other = await page.context().newPage();
	await other.addInitScript(instrument);
	await other.route(/gc\.zgo\.at|goatcounter\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
	await other.addInitScript(() => { const w = window as any; w.__counted = []; w.goatcounter = { count: (v: { path: string }) => w.__counted.push(v.path) }; });
	await other.goto(url);
	await expect(selected(other)).toHaveCount(4);
	await expect(other.getByRole('slider', { name: 'Tempo', exact: true })).toHaveAttribute('aria-valuenow', '100');
	await expect(other.getByRole('textbox', { name: 'Project name' })).toHaveValue('Beat');
	await expect(other.locator('.pc-primary')).toHaveText('Save');
	const notice = other.getByRole('region', { name: 'Shared project' });
	await expect(notice).toContainText('Shared pattern: Beat. Press Play');
	expect(new URL(other.url()).hash).toBe('');
	// The counter (item 56) counts a link opened, and nothing of what it carries
	const counted: string[] = await other.evaluate(() => (window as any).__counted);
	expect(counted).toContain('share/opened');
	for (const p of counted) expect(p).toMatch(/^[a-z]+(\/[a-z_]+)?$/);

	// Its Play plays, and the notice goes
	await notice.getByRole('button', { name: '▶ Play' }).click();
	await expect(notice).toBeHidden();
	await expect.poll(() => notesPlayed(other)).toBeGreaterThan(0);
	await other.getByRole('button', { name: 'Stop', exact: true }).click();

	// Nothing was written over the saved "Beat": a reload (no link now) reopens it, three steps
	await other.reload();
	await expect(selected(other)).toHaveCount(3);
	await expect(other.locator('.pc-primary')).toHaveText('Saved');
	await expect(other.getByRole('region', { name: 'Shared project' })).toBeHidden();

	// A link pasted into an open page with unsaved changes asks first; declined, nothing changes
	await turnOnPads(other, [15]);
	const asked: string[] = [];
	let accept = false;
	other.on('dialog', async (d) => { asked.push(d.message()); accept ? await d.accept() : await d.dismiss(); });
	const hash = new URL(url).hash;
	await other.evaluate((h) => { location.hash = h; }, hash);
	await expect.poll(() => asked.length).toBe(1);
	expect(asked[0]).toContain('Open the shared project?');
	await expect(selected(other)).toHaveCount(4);
	expect(new URL(other.url()).hash).toBe('');
	accept = true;
	await other.evaluate((h) => { location.hash = h; }, hash);
	await expect(other.getByRole('region', { name: 'Shared project' })).toBeVisible();
	await expect(selected(other)).toHaveCount(4);
	await expect(pads(other).nth(15)).not.toHaveClass(/selected/);

	// Saving the copy makes it a project of this browser's
	await other.locator('.pc-primary').click();
	await expect(other.locator('.pc-primary')).toHaveText('Saved');

	// A link cut short says so, and the last project opens instead
	await other.goto(url.slice(0, url.length - Math.floor(hash.length / 2)));
	await expect.poll(() => asked.length).toBe(3);
	expect(asked[2]).toContain('This share link couldn’t be opened');
	await expect(selected(other)).toHaveCount(4);

	// A link made before item 78 (the whole project, deflated: 'z') still opens
	const oldLink = await other.evaluate(async () => {
		const json = new TextEncoder().encode(JSON.stringify({ version: 2, meta: { name: 'Old link' }, data: { transport: { tempo: 88 } } }));
		const z = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
		return location.origin + location.pathname + '#p=z' + btoa(String.fromCharCode(...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
	});
	await other.goto(oldLink);
	await expect(other.getByRole('textbox', { name: 'Project name' })).toHaveValue('Old link');
	await expect(other.getByRole('slider', { name: 'Tempo', exact: true })).toHaveAttribute('aria-valuenow', '88');
	await other.close();
});

test('exports a WAV file with sound in it, and a project file that imports again', async ({ page }) => {
	await turnOnPads(page, [0, 3, 6, 10]);
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.fill('Export Test');
	await name.press('Enter');

	const bytes = await exportWav(page);
	expect(bytes.subarray(0, 4).toString('latin1')).toBe('RIFF');
	expect(bytes.subarray(8, 12).toString('latin1')).toBe('WAVE');
	expect(bytes.readUInt16LE(20)).toBe(3); // 32-bit float
	let peak = 0;
	for (let i = 44; i + 4 <= bytes.length; i += 4) peak = Math.max(peak, Math.abs(bytes.readFloatLE(i)));
	expect(peak).toBeGreaterThan(0.01);

	if (!(await page.getByRole('menuitem', { name: 'Export file' }).isVisible())) {
		await page.getByRole('button', { name: 'File ▾' }).click();
	}
	const [json] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('menuitem', { name: 'Export file' }).click(),
	]);
	const projectFile = (await json.path())!;

	await chooseFromFileMenu(page, 'New');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(0);

	await importFiles(page, {
		name: 'Export Test.json',
		mimeType: 'application/json',
		buffer: readFileSync(projectFile),
	});
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(4);
	await expect(name).toHaveValue('Export Test');
});

// --- Second batch of fixes -----------------------------------------------------------------

// The top bar's gear (PR 92): Theme and MIDI
async function openSettings(page: Page) {
	const gear = page.getByRole('button', { name: 'Settings', exact: true });
	if ((await gear.getAttribute('aria-expanded')) !== 'true') await gear.click();
}

// Item 71: the Full view's Simple view key; the Simple view's way back is its ☰ menu's Full view
async function toSimpleView(page: Page) {
	await page.getByRole('button', { name: 'Simple view', exact: true }).click();
}
async function toFullView(page: Page) {
	const menu = page.getByRole('dialog', { name: 'Menu' });
	if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await menu.getByRole('button', { name: 'Full view' }).click();
}

async function chooseFromFileMenu(page: Page, item: string) {
	if (!(await page.getByRole('menuitem', { name: item }).isVisible())) {
		await page.getByRole('button', { name: 'File ▾' }).click();
	}
	await sayYes(page, () => page.getByRole('menuitem', { name: item }).click());
}

// File → New, a project opened and Import ask first when there are unsaved changes (item 74). A
// test that does one means it: yes, unless the test answers the page's dialogs itself.
async function sayYes(page: Page, act: () => Promise<unknown>) {
	if (page.listenerCount('dialog') > 0) return act();
	const yes = (d: Dialog) => d.accept();
	page.on('dialog', yes);
	try { await act(); } finally { page.off('dialog', yes); }
}

// A first Save asks for a name (item 84): take the one it fills in
const takeTheName = (page: Page) => page.once('dialog', (d) => d.accept(d.defaultValue()));

// File → Import file, with these files chosen in the browser's picker
async function importFiles(page: Page, files: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]) {
	await sayYes(page, () => page.locator('input[type="file"][accept*="json"]').setInputFiles(files));
}

async function downloadFromFileMenu(page: Page, item: string) {
	const [download] = await Promise.all([page.waitForEvent('download'), chooseFromFileMenu(page, item)]);
	return readFileSync((await download.path())!);
}

type ExportChoices = {
	bars?: 1 | 2 | 4 | 8; ending?: 'Loop' | 'With tail';
	mix?: boolean; stems?: boolean; machineStems?: boolean; midi?: boolean; oneShot?: boolean; oneShotNote?: string; normalize?: boolean;
};

// File → Export audio…, with these choices (the rest as the dialog has them); the download
async function exportAudio(page: Page, c: ExportChoices) {
	await chooseFromFileMenu(page, 'Export audio…');
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	await expect(dialog).toBeVisible();
	if (c.bars) await dialog.getByRole('group', { name: 'Bars' }).getByRole('button', { name: String(c.bars), exact: true }).click();
	if (c.ending) await dialog.getByRole('group', { name: 'Ending' }).getByRole('button', { name: c.ending, exact: true }).click();
	const boxes: [keyof ExportChoices, RegExp][] = [
		['mix', /^Mix/], ['stems', /^Effects stems/], ['machineStems', /^Instrument stems/], ['midi', /^MIDI file/], ['oneShot', /^One-shot at/], ['normalize', /^Normalize/],
	];
	for (const [key, name] of boxes) {
		if (c[key] !== undefined) await dialog.getByRole('checkbox', { name }).setChecked(!!c[key]);
	}
	if (c.oneShotNote) await dialog.getByRole('combobox', { name: 'One-shot note' }).selectOption({ label: c.oneShotNote });
	const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Export', exact: true }).click()]);
	await expect(dialog).toBeHidden();
	return { name: download.suggestedFilename(), bytes: readFileSync((await download.path())!) };
}

// As the File menu's "Export WAV" did before the Export audio dialog: one bar with its tail,
// the mix only, at the level it plays
async function exportWav(page: Page) {
	return (await exportAudio(page, {
		bars: 1, ending: 'With tail', mix: true, stems: false, midi: false, oneShot: false, normalize: false,
	})).bytes;
}

// The files in a stored (uncompressed) zip, by name
function unzip(bytes: Buffer) {
	const files: Record<string, Buffer> = {};
	const eocd = bytes.length - 22;
	expect(bytes.readUInt32LE(eocd)).toBe(0x06054b50);
	let at = bytes.readUInt32LE(eocd + 16);
	for (let i = 0; i < bytes.readUInt16LE(eocd + 10); i++) {
		const size = bytes.readUInt32LE(at + 24);
		const nameLen = bytes.readUInt16LE(at + 28);
		const local = bytes.readUInt32LE(at + 42);
		const name = bytes.subarray(at + 46, at + 46 + nameLen).toString('utf8');
		const dataAt = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
		files[name] = bytes.subarray(dataAt, dataAt + size);
		at += 46 + nameLen;
	}
	return files;
}

// A 32-bit float WAV file's samples (channel 0, or the channel given), sample rate and length
function wavSamples(bytes: Buffer, channel = 0) {
	const channels = bytes.readUInt16LE(22);
	const rate = bytes.readUInt32LE(24);
	const frames = Math.floor((bytes.length - 44) / 4 / channels);
	const samples = new Float32Array(frames);
	for (let i = 0; i < frames; i++) samples[i] = bytes.readFloatLE(44 + (i * channels + channel) * 4);
	return { rate, frames, samples };
}

// Peak and RMS of channel 0 from `fromS` to `toS` seconds into the file
function wavWindow(bytes: Buffer, fromS: number, toS: number) {
	const { rate, samples } = wavSamples(bytes);
	const part = samples.subarray(Math.round(fromS * rate), Math.round(toS * rate));
	let peak = 0, sq = 0;
	for (const x of part) { peak = Math.max(peak, Math.abs(x)); sq += x * x; }
	return { peak, rms: Math.sqrt(sq / Math.max(1, part.length)) };
}

// Zero crossings per millisecond of the first channel of a 32-bit float WAV file, from
// `fromMs` to `toMs` after the first sound: a rough measure of its pitch over time
function wavCrossingRate(bytes: Buffer, fromMs: number, toMs: number) {
	const channels = bytes.readUInt16LE(22);
	const rate = bytes.readUInt32LE(24);
	const n = Math.floor((bytes.length - 44) / 4 / channels);
	const at = (i: number) => bytes.readFloatLE(44 + i * channels * 4);
	let onset = 0;
	while (onset < n && Math.abs(at(onset)) < 1e-4) onset++;
	const a = onset + Math.round((fromMs / 1000) * rate);
	const b = Math.min(n, onset + Math.round((toMs / 1000) * rate));
	let crossings = 0;
	for (let i = a + 1; i < b; i++) if ((at(i - 1) < 0) !== (at(i) < 0)) crossings++;
	return crossings / (toMs - fromMs);
}

// Share of samples above 0, mean (DC) and RMS of the first channel of a 32-bit float WAV file,
// from `fromMs` to `toMs` after the first sound
function wavStats(bytes: Buffer, fromMs: number, toMs: number) {
	const channels = bytes.readUInt16LE(22);
	const rate = bytes.readUInt32LE(24);
	const n = Math.floor((bytes.length - 44) / 4 / channels);
	const at = (i: number) => bytes.readFloatLE(44 + i * channels * 4);
	let onset = 0;
	while (onset < n && Math.abs(at(onset)) < 1e-4) onset++;
	const a = onset + Math.round((fromMs / 1000) * rate);
	const b = Math.min(n, onset + Math.round((toMs / 1000) * rate));
	let above = 0, sum = 0, sq = 0;
	for (let i = a; i < b; i++) { const x = at(i); if (x > 0) above++; sum += x; sq += x * x; }
	const len = Math.max(1, b - a);
	return { above: above / len, mean: sum / len, rms: Math.sqrt(sq / len) };
}

// How long the first channel of a 32-bit float WAV file stays above `fraction` of its peak,
// in ms from the first sound: a note's length, for a single note
function wavSoundMs(bytes: Buffer, fraction = 0.01) {
	const channels = bytes.readUInt16LE(22);
	const rate = bytes.readUInt32LE(24);
	const n = Math.floor((bytes.length - 44) / 4 / channels);
	const at = (i: number) => bytes.readFloatLE(44 + i * channels * 4);
	let peak = 0;
	for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(at(i)));
	let first = -1, last = -1;
	for (let i = 0; i < n; i++) if (Math.abs(at(i)) > peak * fraction) { if (first < 0) first = i; last = i; }
	return ((last - first) / rate) * 1000;
}

// Loudest sample in a 32-bit float WAV file
function wavPeak(bytes: Buffer) {
	let peak = 0;
	for (let i = 44; i + 4 <= bytes.length; i += 4) peak = Math.max(peak, Math.abs(bytes.readFloatLE(i)));
	return peak;
}

test('asks before leaving with unsaved changes, and not once they are saved', async ({ page }) => {
	await turnOnPads(page, [0]);
	await expect(page.locator('.pc-dot')).toHaveClass(/\bunsaved\b/);

	const dialogs: string[] = [];
	page.on('dialog', async (dialog) => {
		dialogs.push(dialog.type());
		if (dialog.type() === 'prompt') await dialog.accept(dialog.defaultValue()); // (Save's: a name)
		else await dialog.dismiss(); // "Stay on page"
	});
	await page.close({ runBeforeUnload: true });
	await expect.poll(() => dialogs).toEqual(['beforeunload']);
	expect(page.isClosed()).toBe(false);

	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+s');
	await expect(page.locator('.pc-dot')).toHaveClass(/\bsaved\b/);
	await page.close({ runBeforeUnload: true });
	await expect.poll(() => page.isClosed()).toBe(true);
	expect(dialogs).toEqual(['beforeunload', 'prompt']); // not asked a second time
});

test('MIDI notes wake the audio engine, even before Play has been pressed', async ({ page }) => {
	// A fake MIDI keyboard, installed before the app loads
	await page.addInitScript(() => {
		const w = window as any;
		w.__midiInput = { id: 'test-keyboard', name: 'Test Keyboard', onmidimessage: null };
		const access = { inputs: new Map([['test-keyboard', w.__midiInput]]), outputs: new Map(), onstatechange: null };
		(navigator as any).requestMIDIAccess = async () => access;
	});
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	const audioState = () => page.evaluate(() => (window as any).__ctx.state as string);

	// Visitors' browsers keep audio suspended until the page is clicked. The test browser
	// allows audio up front, so suspend it to start from what visitors get.
	await page.evaluate(() => (window as any).__ctx.suspend());
	await openSettings(page);
	await page.getByRole('button', { name: 'Enable MIDI' }).click();
	await expect.poll(audioState).toBe('running');
	await page.locator('#midi-input-select').selectOption('test-keyboard');

	// A key pressed while audio is suspended wakes it and plays
	await page.evaluate(() => (window as any).__ctx.suspend());
	const before = await notesPlayed(page);
	await page.evaluate(() => (window as any).__midiInput.onmidimessage({ data: new Uint8Array([0x90, 60, 100]) }));
	await expect.poll(audioState).toBe('running');
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(before);
});

test('after a minute of silence the audio rests, never while playing, and Play wakes it (item 54)', async ({ page }) => {
	// The page's clock, to skip the minute (the audio's own clock runs as ever)
	await page.clock.install();
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	const audioState = () => page.evaluate(() => (window as any).__ctx.state as string);
	await turnOnPads(page, [0, 4, 8, 12]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
	// Playing, it never rests
	await page.clock.fastForward(90_000);
	await page.waitForTimeout(300);
	expect(await audioState()).toBe('running');
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// Stopped: once the tail has faded, a minute of silence, then the rest. (The app listens after
	// the views' 10 Hz high-pass: the drive's DC offset, which the speakers' probe reads at rest,
	// isn't a sound.)
	await page.waitForTimeout(2500);
	await page.clock.fastForward(40_000);
	await page.waitForTimeout(300);
	expect(await audioState()).toBe('running');
	await page.clock.fastForward(25_000);
	await expect.poll(audioState).toBe('suspended');
	// Play wakes it, and the pads play
	const before = await notesPlayed(page);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(audioState).toBe('running');
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(before);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

// Item 74, note 2: on a phone or tablet the song stops when the screen turns off (the Play view's
// tests); on a computer a hidden tab plays on, as music does in the background
test('on a computer a hidden tab plays on (item 74)', async ({ page }) => {
	await turnOnPads(page, [0, 4, 8, 12]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
	await setHidden(page, true);
	const before = await notesPlayed(page);
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(before);
	await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
	expect(await audioState(page)).toBe('running');
	await setHidden(page, false);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

// Item 74, note 18: …/studio2/?perf shows how the scheduler keeps up, for a slow device; nothing
// shows it otherwise
test('?perf shows the scheduler\'s readout; without it there is none (item 74)', async ({ page }) => {
	const readout = page.getByRole('status', { name: 'Performance' });
	await expect(readout).toHaveCount(0);
	await page.goto('./?perf');
	await expect(pads(page)).toHaveCount(16);
	await expect(readout).toBeVisible();
	await expect(readout).toContainText(/\d+ Hz · base/);
	await turnOnPads(page, [0, 4, 8, 12]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(readout).toContainText('playing');
	// A second's ticks: their longest gap, and the margin, in ms
	await expect(readout).toContainText(/tick gap \d+(\.\d)? ms · margin -?\d+(\.\d)? ms/);
	// The sound itself (PR 201): what's lost, the audio thread's longest wait, the views' rate, the browser
	await expect(readout).toContainText(/sound lost \d+(\.\d)? ms · audio gap \d+(\.\d)? ms · views (30|15)\/s/);
	await expect(readout).toContainText(/playing · running · Chrome \d+/);
	expect(Number(/sound lost ([\d.]+)/.exec(await readout.innerText())![1])).toBeLessThan(250);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(readout).toContainText('stopped');
	// The ways to try: the sound at 32 kHz; no worklets
	await page.goto('./?perf=32k');
	await expect(readout).toContainText(/^32000 Hz · base/);
	await expect(readout).toContainText(/ · 32k/);
	await page.goto('./?perf=plain');
	await expect(readout).toContainText(/ · plain/);
	// (The pads are on as they were left, item 84's safety copy: a click would turn them off)
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(4);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	expect(await page.evaluate(() => (window as any).__swingOver(900) as Promise<number>)).toBeGreaterThan(0.01);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

// "Smooth playback" (PR 201): an older iPad's sound crackled, and a pedal that was off was still
// worked out. Which parts of the pedals can reach the speakers now, by the app's own connections
function trackGraph() {
	const w = window as any;
	const live = (n: any) => n.context instanceof AudioContext;
	const to = new Map<AudioNode, Set<AudioNode>>();
	const P = AudioNode.prototype as any, connect = P.connect, disconnect = P.disconnect;
	P.connect = function (this: AudioNode, dest: any, ...rest: any[]) {
		if (live(this) && dest instanceof AudioNode) { if (!to.has(this)) to.set(this, new Set()); to.get(this)!.add(dest); }
		return connect.call(this, dest, ...rest);
	};
	P.disconnect = function (this: AudioNode, dest?: any, ...rest: any[]) {
		if (dest === undefined) { to.delete(this); return disconnect.call(this); }
		if (dest instanceof AudioNode) to.get(this)?.delete(dest);
		return disconnect.call(this, dest, ...rest);
	};
	const parts: [AudioNode, string | (() => string)][] = [];
	const B = BaseAudioContext.prototype as any;
	for (const [make, name] of [
		['createConvolver', () => 'reverb'],
		['createDelay', (_n: any, max: number) => (max === 5 ? 'delay' : max === 0.1 ? 'lo-fi' : '')],
		['createWaveShaper', (n: WaveShaperNode) => () => (n.oversample === '2x' ? 'drive' : n.oversample === '4x' ? 'comparator' : '')],
	] as [string, (n: any, ...a: any[]) => string | (() => string)][]) {
		const orig = B[make];
		B[make] = function (this: BaseAudioContext, ...a: any[]) { const n = orig.apply(this, a); if (this instanceof AudioContext) parts.push([n, name(n, ...a)]); return n; };
	}
	const Worklet = window.AudioWorkletNode;
	w.AudioWorkletNode = class extends Worklet {
		constructor(ctx: BaseAudioContext, name: string, opts?: AudioWorkletNodeOptions) { super(ctx, name, opts); if (/crush/.test(name) && ctx instanceof AudioContext) parts.push([this, 'crush']); }
	};
	w.__made = () => parts.map(([, name]) => (typeof name === 'function' ? name() : name));
	w.__inGraph = () => {
		const reaches = (from: AudioNode) => {
			const seen = new Set<AudioNode>([from]), todo = [from];
			while (todo.length) for (const d of to.get(todo.pop()!) ?? []) { if (d instanceof AudioDestinationNode) return true; if (!seen.has(d)) { seen.add(d); todo.push(d); } }
			return false;
		};
		return [...new Set(parts.filter(([n]) => reaches(n)).map(([, name]) => (typeof name === 'function' ? name() : name)).filter(Boolean))].sort();
	};
}

test('Smooth playback: what\'s off is out of the graph; a pedal joins switched on, and leaves once its tail is out', async ({ page }) => {
	await page.addInitScript(trackGraph);
	await page.goto('./');
	await expect(pads(page)).toHaveCount(16);
	const inGraph = () => page.evaluate(() => (window as any).__inGraph() as string[]);
	const pedal = (name: string) => page.getByRole('button', { name: `${name} pedal` }).first();
	const isOn = async (name: string) => (await pedal(name).getAttribute('aria-pressed')) === 'true';
	const all = ['Delay', 'Overdrive', 'Reverb', 'Lo-fi'];
	await openPart(page, 'Pedals');
	for (const name of all) if (await isOn(name)) await pedal(name).click();
	await turnOnPads(page, [0, 4, 8, 12]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
	await expect.poll(inGraph, { timeout: 15_000 }).toEqual([]);
	// Each in turn, on at once
	const parts: Record<string, string> = { Delay: 'delay', Overdrive: 'drive', Reverb: 'reverb', 'Lo-fi': 'lo-fi' };
	for (const name of all) {
		await pedal(name).click();
		expect(await isOn(name)).toBe(true);
		await expect.poll(inGraph).toContain(parts[name]);
		// Off, and on again before its tail is over: it stays
		await pedal(name).click();
		await pedal(name).click();
		await page.waitForTimeout(700);
		expect(await inGraph()).toContain(parts[name]);
		await pedal(name).click();
	}
	// CRUSH only with its own switch on
	await expect.poll(inGraph, { timeout: 15_000 }).toEqual([]);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('Smooth playback: a Pulse is one oscillator, as loud as with the comparator, which the LFO on its width brings back', async ({ page }) => {
	await page.addInitScript(trackGraph);
	await page.goto('./');
	await expect(pads(page)).toHaveCount(16);
	await turnOnPads(page, [0]);
	await page.locator('.wave-row').getByRole('radio', { name: 'PULSE', exact: true }).click();
	const comparators = () => page.evaluate(() => ((window as any).__made() as string[]).filter((x) => x === 'comparator').length);
	const play = async () => {
		const from = await notesPlayed(page);
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect.poll(() => notesPlayed(page)).toBeGreaterThan(from);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
	};
	const width = page.getByRole('slider', { name: 'Pulse Width', exact: true });
	await width.focus();
	await page.keyboard.press('Home'); // 5 %
	for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowUp');
	await expect(width).toHaveAttribute('aria-valuenow', '30');
	await play();
	expect(await comparators()).toBe(0);
	const one = wavStats(await exportWav(page), 40, 200);
	// The LFO on the width, at almost no depth: the comparator, at the same width
	await page.locator('button[title="Modulate the pulse wave\'s width"]').click();
	const depth = page.getByRole('slider', { name: 'Depth', exact: true });
	await depth.focus();
	await page.keyboard.press('Home');
	await page.keyboard.press('ArrowUp');
	await play();
	expect(await comparators()).toBeGreaterThan(0);
	const two = wavStats(await exportWav(page), 40, 200);
	expect(20 * Math.log10(one.rms / two.rms), 'dB apart').toBeGreaterThan(-0.5);
	expect(20 * Math.log10(one.rms / two.rms), 'dB apart').toBeLessThan(0.5);
});

test('with the envelope off, notes are as loud as with it on, live and in WAV exports', async ({ page }) => {
	await turnOnPads(page, [0, 4, 8, 12]);
	// Square has the biggest loudness correction of the four waves
	await page.getByRole('radio', { name: 'SQUARE', exact: true }).click();

	const livePeak = async () => {
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		const peak = await page.evaluate(() => (window as any).__peakOver(1500) as Promise<number>);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		await page.waitForTimeout(600); // let the last note die away
		return peak;
	};
	const liveOn = await livePeak();
	const wavOn = wavPeak(await exportWav(page));

	// The Envelope switch is hidden in the interface, but saved projects can have the envelope
	// off; import one that does
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(project.data.synth.envelope.enabled).toBe(true);
	project.data.synth.envelope.enabled = false;
	await importFiles(page, {
		name: 'envelope-off.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify(project)),
	});
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(4);

	const liveOff = await livePeak();
	const wavOff = wavPeak(await exportWav(page));

	// Before the fix, square notes with the envelope off came out about twice as loud
	expect(liveOn).toBeGreaterThan(0.01);
	expect(wavOn).toBeGreaterThan(0.01);
	expect(liveOff / liveOn).toBeGreaterThan(0.8);
	expect(liveOff / liveOn).toBeLessThan(1.25);
	expect(wavOff / wavOn).toBeGreaterThan(0.8);
	expect(wavOff / wavOn).toBeLessThan(1.25);
});

test('delay, drive and reverb are in the signal path', async ({ page }) => {
	await turnOnPads(page, [0]);

	// Play pad 1 once, then measure what reaches the speakers after the note itself has
	// ended (attack 20 ms + decay 400 ms): only an effect can still be sounding then
	const tailSwing = async () => {
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.waitForTimeout(150);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		await page.waitForTimeout(750);
		const swing = await page.evaluate(() => (window as any).__swingOver(500) as Promise<number>);
		await page.waitForTimeout(3000); // let any tail die away before the next round
		return swing;
	};
	// Delay and Drive have no on/off switch in the interface; import a project that turns them on
	const importWith = async (name: string, fx: Record<string, any>) => {
		const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
		for (const [key, on] of Object.entries(fx)) project.data.fx[key].enabled = on;
		await importFiles(page, {
			name: `${name}.json`,
			mimeType: 'application/json',
			buffer: Buffer.from(JSON.stringify(project)),
		});
		await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
	};

	expect(await tailSwing()).toBeLessThan(0.0001); // dry: silent once the note has ended

	const reverbSwitch = page.locator('.fx .reverb-pedal .footswitch');
	await openPart(page, 'Pedals');
	await reverbSwitch.click();
	await expect(reverbSwitch).toHaveAttribute('aria-pressed', 'true');
	// the reverb tail is quiet at the default mix, and its impulse response is random on each page
	// load: 0.0002–0.0012 measured (0.0003 until PR 137, which failed now and then, on main too)
	expect(await tailSwing()).toBeGreaterThan(0.00015);
	await reverbSwitch.click();
	await expect(reverbSwitch).toHaveAttribute('aria-pressed', 'false');

	await importWith('delay-on', { delay: true });
	expect(await tailSwing()).toBeGreaterThan(0.005);

	// Drive reroutes every note through the shaper; the notes must still be heard
	await importWith('drive-on', { delay: false, drive: true });
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const driven = await page.evaluate(() => (window as any).__swingOver(600) as Promise<number>);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(driven).toBeGreaterThan(0.01);
});

// Imports the current project with `change` applied to its data (a fresh project id)
// The project as File → Export file saves it, from the ☰ menu of phone mode or the Simple view
async function exportFromMenu(page: Page) {
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	const menu = page.getByRole('dialog', { name: 'Menu' });
	const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
	await expect(menu).toBeHidden();
	return JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
}

async function importChanged(page: Page, id: string, change: (data: any) => void) {
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	project.projectId = id;
	if (project.meta) project.meta.name = id;
	project.data.meta = { ...project.data.meta, name: id };
	change(project.data);
	await importFiles(page, {
		name: `${id}.json`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
	});
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue(id);
}

test('the pedals’ CRUSH and PING PONG switches: greyed out while the pedal is off, saved, one undo step', async ({ page }) => {
	const projectFx = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.fx;
	const pingPong = page.getByRole('switch', { name: 'Ping-pong delay' });
	const crush = page.getByRole('switch', { name: 'Bit crusher' });
	await openPart(page, 'Pedals');
	await expect(pingPong).toHaveAttribute('aria-checked', 'false');
	await expect(crush).toHaveAttribute('aria-checked', 'false');
	await expect(pingPong).toBeDisabled();
	await expect(crush).toBeDisabled();
	await page.waitForTimeout(SETTLED); // the opened project becomes the starting point

	await page.locator('.fx .footswitch').nth(0).click(); // delay on
	await page.locator('.fx .footswitch').nth(1).click(); // overdrive on
	await expect(pingPong).toBeEnabled();
	await page.waitForTimeout(SETTLED);
	await pingPong.click();
	await page.waitForTimeout(SETTLED);
	await crush.click();
	await page.waitForTimeout(SETTLED);
	await expect(pingPong).toHaveAttribute('aria-checked', 'true');
	await expect(crush).toHaveAttribute('aria-checked', 'true');
	const fx = await projectFx();
	expect(fx.delay.pingPong).toBe(true);
	expect(fx.drive.crush).toBe(true);

	// Each click was its own change: undo takes back the crush, then the ping-pong
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	await undo.click();
	await expect(crush).toHaveAttribute('aria-checked', 'false');
	await expect(pingPong).toHaveAttribute('aria-checked', 'true');
	await undo.click();
	await expect(pingPong).toHaveAttribute('aria-checked', 'false');

	// File → New turns them off
	await pingPong.click();
	await crush.click();
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(pingPong).toHaveAttribute('aria-checked', 'false');
	await expect(crush).toHaveAttribute('aria-checked', 'false');
});

test('ping-pong echoes alternate left and right, live and in the export', async ({ page }) => {
	await turnOnPads(page, [0]);
	// A short note, so the echoes stand alone: the first at 375 ms (dotted 1/8 at 120 BPM)
	const setup = (pingPong: boolean) => (d: any) => {
		d.synth.envelope.decayMs = 60;
		d.synth.unison.enabled = false;
		Object.assign(d.fx.delay, { enabled: true, mix: 0.5, feedback: 0.5, pingPong });
	};
	const echoes = async (pingPong: boolean) => {
		await importChanged(page, `pp-${pingPong}`, setup(pingPong));
		const wav = await exportWav(page);
		const left = wavSamples(wav, 0), right = wavSamples(wav, 1);
		let onset = 0;
		while (Math.abs(left.samples[onset]) < 1e-4 && Math.abs(right.samples[onset]) < 1e-4) onset++;
		const rms = (s: Float32Array, fromS: number) => {
			const a = onset + Math.round(fromS * left.rate), b = a + Math.round(0.1 * left.rate);
			let sq = 0;
			for (let i = a; i < b; i++) sq += s[i] * s[i];
			return Math.sqrt(sq / (b - a));
		};
		return [0.375, 0.75, 1.125].map(t => [rms(left.samples, t), rms(right.samples, t)]);
	};

	const plain = await echoes(false);
	for (const [l, r] of plain) {
		expect(l).toBeGreaterThan(0.001);
		expect(r / l).toBeGreaterThan(0.9);
		expect(r / l).toBeLessThan(1.1);
	}
	const pp = await echoes(true);
	const [[l1, r1], [l2, r2], [l3, r3]] = pp;
	expect(l1).toBeGreaterThan(0.001);
	expect(r1).toBeLessThan(l1 * 0.01);  // first echo: left
	expect(r2).toBeGreaterThan(0.0005);
	expect(l2).toBeLessThan(r2 * 0.01);  // second: right
	expect(r3).toBeLessThan(l3 * 0.01);  // third: left again
	// As loud as the plain delay's echoes (in the one channel they play in)
	expect(l1 / plain[0][0]).toBeGreaterThan(0.9);
	expect(l1 / plain[0][0]).toBeLessThan(1.1);
	expect(r2 / plain[1][1]).toBeGreaterThan(0.9);
	expect(r2 / plain[1][1]).toBeLessThan(1.1);

	// Live, with the delay's MIX at full (only the echoes): one hit, then echoes on one side at
	// a time, left first; with the switch off, both sides at once
	const liveEchoes = async () => {
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.waitForTimeout(100);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		const peaks = await page.evaluate(() => (window as any).__channelPeaksOver(1300) as Promise<number[][]>);
		await page.waitForTimeout(2500); // the echoes die away
		// Echoes peak around 0.05–0.25; the speakers carry a small offset (about 0.006, see
		// __swingOver) even in silence
		const loud = peaks.filter(([l, r]) => Math.max(l, r) > 0.04);
		const quiet = (x: number) => x < 0.015;
		return {
			left: loud.filter(([, r]) => quiet(r)).length,
			right: loud.filter(([l]) => quiet(l)).length,
			both: loud.filter(([l, r]) => l > 0.04 && r > 0.04).length,
			firstLeft: loud.length > 0 && quiet(loud[0][1]),
		};
	};
	await importChanged(page, 'pp-live', (d) => {
		setup(true)(d);
		d.fx.delay.mix = 1;
	});
	const live = await liveEchoes();
	expect(live.left).toBeGreaterThan(0);
	expect(live.right).toBeGreaterThan(0);
	expect(live.both).toBe(0);
	expect(live.firstLeft).toBe(true);
	await openPart(page, 'Pedals');
	await page.getByRole('switch', { name: 'Ping-pong delay' }).click();
	const liveOff = await liveEchoes();
	expect(liveOff.both).toBeGreaterThan(1);
	expect(liveOff.left + liveOff.right).toBe(0);
});

test("unison voices' waves, rebuilt from the spec's series, are the browser's own shapes", async ({ page }) => {
	// waveSeries() rebuilds sine, triangle, saw and square from the Web Audio spec's series; at
	// no shift they must sound exactly like the oscillator's own types
	const series = Object.fromEntries((['sine', 'triangle', 'sawtooth', 'square'] as const)
		.map((w) => [w, Array.from(waveSeries(w).imag)]));
	const diffs = await page.evaluate(async (series: Record<string, number[]>) => {
		const out: Record<string, number> = {};
		for (const [type, imag] of Object.entries(series)) {
			const render = async (custom: boolean) => {
				const ctx = new OfflineAudioContext(1, 4800, 48000);
				const osc = ctx.createOscillator();
				osc.frequency.value = 220;
				if (custom) osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(imag.length), Float32Array.from(imag)));
				else osc.type = type as OscillatorType;
				osc.connect(ctx.destination);
				osc.start();
				return (await ctx.startRendering()).getChannelData(0);
			};
			const own = await render(false), rebuilt = await render(true);
			let worst = 0;
			for (let i = 0; i < own.length; i++) worst = Math.max(worst, Math.abs(own[i] - rebuilt[i]));
			out[type] = worst;
		}
		return out;
	}, series);
	for (const [type, worst] of Object.entries(diffs)) expect(worst, type).toBeLessThan(1e-4);
});

test('unison: 2–4 voices, wide from the start of a hit, as loud; a 1-voice project opens with it off', async ({ page }) => {
	await turnOnPads(page, [0]);
	// Voices: keys under the card's screen (a knob until PR 77)
	const voices = page.locator('.module.unison').getByRole('radiogroup', { name: 'Voices' }).getByRole('radio');
	await expect(voices).toHaveText(['2 voices', '3 voices', '4 voices']);
	const chosen = page.locator('.module.unison').getByRole('radio', { checked: true });

	// An exported hit: how wide its first 50 ms are (side/mid), and how loud (both channels)
	const hit = async (id: string, spread: number) => {
		await importChanged(page, id, (d) => {
			Object.assign(d.synth.unison, { enabled: true, voices: 3, detuneCents: 12, stereoSpread: spread });
			d.selectedWaveform = 'sawtooth';
			const lane = d.instruments.find((l: any) => l.name === 'synth-voice');
			lane.waveforms = lane.steps.map(() => 'sawtooth');
		});
		const wav = await exportWav(page);
		const left = wavSamples(wav, 0), right = wavSamples(wav, 1);
		let on = 0;
		while (Math.abs(left.samples[on]) < 1e-4 && Math.abs(right.samples[on]) < 1e-4) on++;
		let mid = 0, side = 0, power = 0;
		for (let i = on; i < on + Math.round(0.05 * left.rate); i++) {
			mid += (left.samples[i] + right.samples[i]) ** 2;
			side += (left.samples[i] - right.samples[i]) ** 2;
			power += left.samples[i] ** 2 + right.samples[i] ** 2;
		}
		return { width: Math.sqrt(side / mid), level: Math.sqrt(power) };
	};
	const centred = await hit('uni-0', 0);
	const wide = await hit('uni-100', 100);
	expect(centred.width).toBeLessThan(0.01); // Spread 0: the voices in step and in the middle
	// Before the voices started apart, full Spread measured 0.35 here
	expect(wide.width).toBeGreaterThan(0.6);
	// Spread itself costs some level (the pan law): 0.86 of the centred hit before; starting
	// the voices apart may cost up to 1.5 dB more (0.78 measured, 0.9 dB)
	expect(wide.level / centred.level).toBeGreaterThan(0.86 * 10 ** (-1.5 / 20));
	expect(wide.level / centred.level).toBeLessThan(1);

	// A project saved with one voice (which sounded as unison off) opens with it off
	await importChanged(page, 'uni-1', (d) => Object.assign(d.synth.unison, { enabled: true, voices: 1 }));
	await expect(page.getByRole('switch', { name: 'Unison' })).toHaveAttribute('aria-checked', 'false');
	await expect(chosen).toHaveText('3 voices');
	// and one with 6 as 4
	await importChanged(page, 'uni-6', (d) => Object.assign(d.synth.unison, { enabled: true, voices: 6 }));
	await expect(page.getByRole('switch', { name: 'Unison' })).toHaveAttribute('aria-checked', 'true');
	await expect(chosen).toHaveText('4 voices');
});

// The cards' screens (PR 77, ShapePad.vue): press at a point of one, as fractions of its box, and
// drag to another
async function dragPad(page: Page, pad: Locator, from: [number, number], to: [number, number]) {
	await pad.scrollIntoViewIfNeeded();
	const b = (await pad.boundingBox())!;
	await page.mouse.move(b.x + b.width * from[0], b.y + b.height * from[1]);
	await page.mouse.down();
	await page.mouse.move(b.x + b.width * to[0], b.y + b.height * to[1], { steps: 6 });
	await page.mouse.up();
}

test('Envelope, Pitch, Filter, FM and Unison: dragging a card\'s screen changes its settings, one undo step a drag; keys pick the ratio and the voices', async ({ page }) => {
	const knob = (card: string, name: string) => page.locator(`.module.${card}`).getByRole('slider', { name, exact: true });
	const pad = (card: string) => page.locator(`.module.${card} .sp-pad`);
	const text = (l: Locator) => l.getAttribute('aria-valuetext');
	const ms = async (l: Locator) => parseInt((await text(l))!, 10);

	// Envelope: the peak sideways is Attack, the end point sideways is Decay
	const attack = knob('envelope', 'Attack'), decay = knob('envelope', 'Decay');
	expect([await ms(attack), await ms(decay)]).toEqual([20, 400]);
	await dragPad(page, pad('envelope'), [0.1, 0.1], [0.2, 0.3]);
	expect(await ms(attack)).toBeGreaterThan(60);
	expect(await ms(decay)).toBe(400);
	await dragPad(page, pad('envelope'), [0.5, 0.8], [0.9, 0.8]);
	expect(await ms(decay)).toBeGreaterThan(1200);
	await expect(page.locator('.module.envelope .sp-title small')).toHaveText(`${await ms(attack)} ms · ${await ms(decay)} ms`);

	// Pitch: the start up or down is Amount (above the middle: drops into the note), the settle
	// point sideways is Decay
	const amount = knob('pitch-env', 'Amount');
	await expect(amount).toHaveAttribute('aria-valuenow', '0');
	await dragPad(page, pad('pitch-env'), [0.06, 0.5], [0.06, 0.25]);
	expect(Number(await amount.getAttribute('aria-valuenow'))).toBeGreaterThan(15);
	expect(await text(amount)).toContain('above');
	await dragPad(page, pad('pitch-env'), [0.06, 0.25], [0.06, 0.8]);
	expect(Number(await amount.getAttribute('aria-valuenow'))).toBeLessThan(-15);
	const pitchDecay = knob('pitch-env', 'Decay');
	const before = await ms(pitchDecay);
	await dragPad(page, pad('pitch-env'), [0.4, 0.5], [0.8, 0.5]);
	expect(await ms(pitchDecay)).toBeGreaterThan(before * 2);

	// Filter: sideways is Cutoff, up is Resonance; one drag is one undo step for both
	const cutoff = knob('filter', 'Cutoff'), reso = knob('filter', 'Resonance');
	await page.waitForTimeout(SETTLED);
	await dragPad(page, pad('filter'), [0.8, 0.42], [0.5, 0.1]);
	const hz = parseInt((await text(cutoff))!, 10);
	expect(hz).toBeGreaterThan(400);
	expect(hz).toBeLessThan(900); // the middle of 20 Hz–20 kHz on a log axis is 632 Hz
	expect(parseFloat((await text(reso))!.slice(2))).toBeGreaterThan(5);
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(cutoff).toHaveAttribute('aria-valuetext', '5000 Hz');
	await expect(reso).toHaveAttribute('aria-valuetext', 'Q 0.5');

	// FM: the ribbon switches it on; up and down on the screen is Amount; the keys pick the ratio
	const fm = page.getByRole('switch', { name: 'FM' });
	const fmAmount = knob('fm', 'Amount');
	const flat = await page.locator('.module.fm .sp-line').getAttribute('d');
	await fm.click();
	await expect(fm).toHaveAttribute('aria-checked', 'true');
	expect(await page.locator('.module.fm .sp-line').getAttribute('d'), 'the wave bends once FM is on').not.toBe(flat);
	await dragPad(page, pad('fm'), [0.5, 0.5], [0.5, 0.2]);
	expect(Number(await fmAmount.getAttribute('aria-valuenow'))).toBeCloseTo(40, 0);
	const ratios = page.getByRole('group', { name: 'FM Ratio Presets' });
	await expect(ratios.getByRole('button')).toHaveText(['Lock', 'Metal', 'Bell', 'Free']);
	const freq = knob('fm', 'Mod Freq');
	await expect(freq).toHaveAttribute('aria-disabled', 'true');
	await ratios.getByRole('button', { name: 'Free' }).click();
	await expect(ratios.getByRole('button', { name: 'Free' })).toHaveAttribute('aria-pressed', 'true');
	await expect(freq).not.toHaveAttribute('aria-disabled', 'true');

	// Unison: sideways is Detune, up is Spread; the keys pick the voices, a wave drawn for each
	const unison = page.getByRole('switch', { name: 'Unison' });
	await unison.click();
	await dragPad(page, pad('unison'), [0.2, 0.5], [0.5, 0.75]);
	await expect(knob('unison', 'Detune')).toHaveAttribute('aria-valuenow', '50');
	await expect(knob('unison', 'Spread')).toHaveAttribute('aria-valuenow', '25');
	await expect(page.locator('.module.unison .sp-voice')).toHaveCount(3);
	await page.locator('.module.unison').getByRole('radio', { name: '4 voices' }).click();
	await expect(page.locator('.module.unison .sp-voice')).toHaveCount(4);
	await unison.click();
	await expect(page.locator('.module.unison .sp-voice')).toHaveCount(1);
	// Off, its screen doesn't take a drag
	await dragPad(page, pad('unison'), [0.2, 0.5], [0.9, 0.1]);
	await expect(knob('unison', 'Detune')).toHaveAttribute('aria-valuenow', '50');
});

test('the bit crusher changes the driven sound, live and in the export, without clipping', async ({ page }) => {
	await turnOnPads(page, [0, 4, 8, 12]);
	const setup = (crush: boolean) => (d: any) => {
		Object.assign(d.fx.drive, { enabled: true, amount: 1, mix: 1, tone: 10000, crush });
	};
	const exportWith = async (crush: boolean) => {
		await importChanged(page, `crush-${crush}`, setup(crush));
		return wavSamples(await exportWav(page)).samples;
	};
	const plain = await exportWith(false);
	const crushed = await exportWith(true);
	let diff = 0, sq = 0, peak = 0;
	for (let i = 0; i < Math.min(plain.length, crushed.length); i++) {
		diff += (plain[i] - crushed[i]) ** 2;
		sq += plain[i] ** 2;
	}
	for (const x of crushed) peak = Math.max(peak, Math.abs(x));
	expect(Math.sqrt(diff / sq)).toBeGreaterThan(0.1); // a different sound
	expect(peak).toBeGreaterThan(0.1);                 // not silent
	expect(peak).toBeLessThan(1.05);                   // not clipping

	// Live: the crusher's worklet loads and the notes go through it. With MIX at full, only the
	// crushed sound reaches the speakers: at full DRIVE, 4 bits, so at most 17 levels (−8..8 of
	// 1/8, times the drive's makeup and the volume). Without it, every sample is new.
	const levelsLive = async () => {
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		const r = await page.evaluate(() => new Promise<{ swing: number; levels: number }>((resolve) => {
			const probe: AnalyserNode = (window as any).__probe;
			const buf = new Float32Array(probe.fftSize);
			const seen = new Set<number>();
			let lo = Infinity, hi = -Infinity;
			const id = setInterval(() => {
				probe.getFloatTimeDomainData(buf);
				for (const x of buf) { seen.add(Math.round(x * 1e4)); lo = Math.min(lo, x); hi = Math.max(hi, x); }
			}, 15);
			setTimeout(() => { clearInterval(id); resolve({ swing: hi - lo, levels: seen.size }); }, 800);
		}));
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		await page.waitForTimeout(500);
		return r;
	};
	await openPart(page, 'Pedals');
	await expect(page.getByRole('switch', { name: 'Bit crusher' })).toHaveAttribute('aria-checked', 'true');
	const live = await levelsLive();
	expect(live.swing).toBeGreaterThan(0.1);
	expect(live.swing).toBeLessThan(2 * 1.05);
	expect(live.levels).toBeLessThanOrEqual(17);
	await page.getByRole('switch', { name: 'Bit crusher' }).click();
	await expect(page.getByRole('switch', { name: 'Bit crusher' })).toHaveAttribute('aria-checked', 'false');
	expect((await levelsLive()).levels).toBeGreaterThan(100);
});

test('File → New gives the same settings as a freshly opened page', async ({ page }) => {
	const projectData = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	// The page's starting settings are the refs' initial values in DrumSequencer.vue; File → New
	// sets them from resetToFactoryDefaults() in src/lib/project/snapshot.ts. They must agree.
	const fresh = await projectData();

	// Load a project with other settings, then start a new one
	const changed = JSON.parse(JSON.stringify(fresh));
	changed.transport.tempo = 140;
	changed.synth.envelope.decayMs = 900;
	changed.fx.reverb.enabled = true;
	changed.melody.keyScale = 'dorian';
	changed.selectedWaveform = 'square';
	changed.fx.delay.division = '1/4';
	changed.fx.delay.toneHz = 2000;
	changed.instruments.find((i: any) => i.name === 'synth-voice').steps[0] = true;
	await importFiles(page, {
		name: 'Changed.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ version: 2, projectId: 'changed', meta: { name: 'Changed' }, data: changed })),
	});
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
	expect((await projectData()).transport.tempo).toBe(140);

	await chooseFromFileMenu(page, 'New');
	// The menu closes once the new project has been created; until then, the File menu can
	// close under the next click
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(0);
	const afterNew = await projectData();

	// Only the screen layout (which panels are open) may differ. That includes the delay time
	// (synced: dotted 1/8 at 120 BPM) and tone, which the Delay panel used to set by itself.
	expect(fresh.fx.delay).toMatchObject({ division: '1/8.', time: 0.375, toneHz: 5000 });
	const settings = ({ ui, ...rest }: any) => rest;
	expect(settings(afterNew)).toEqual(settings(fresh));
});

test("the first visit opens a starter beat; File → New stays empty; no drum samples are fetched", async ({ page, browser }) => {
	const projectData = async (p: Page) =>
		JSON.parse((await downloadFromFileMenu(p, 'Export file')).toString('utf8')).data;
	const settings = ({ ui, ...rest }: any) => rest;
	const synthLane = (d: any) => d.instruments.find((i: any) => i.name === 'synth-voice');
	// A visit that isn't the first (every other test's): empty pads, the factory sound, Minor
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(0);
	const factory = await projectData(page);
	expect(factory.melody.keyScale).toBe('naturalMinor');
	await openPart(page, 'Compose');
	await expect(page.getByRole('button', { name: 'Scale: Minor' }).first()).toBeVisible();

	// A browser that has never opened the app (a context of its own, without the test's
	// 'visited' flag)
	const ctx = await browser.newContext({
		baseURL: 'http://localhost:4173/studio2/', viewport: { width: 1600, height: 1200 }, serviceWorkers: 'block',
	});
	const first = await ctx.newPage();
	const requested: string[] = [];
	first.on('request', (r) => requested.push(r.url()));
	first.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
	await first.route(/gc\.zgo\.at|goatcounter\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
	await first.addInitScript(instrument);
	await first.goto('./');
	await expect(pads(first)).toHaveCount(16);

	// A built-in sound and a built-in pattern, their steppers naming them
	const sound = (await shown(soundsBox(first)).textContent())!.trim();
	const pattern = (await shown(patternsBox(first)).textContent())!.trim();
	expect(PRESETS.map((p) => p.label)).toContain(sound);
	expect(PATTERNS.map((p) => p.label)).toContain(pattern);
	expect(await first.locator('.pad-row .padTEST.selected').count()).toBeGreaterThan(0);
	const starter = await projectData(first);
	expect(starter.melody.keyScale).toBe('naturalMinor');

	// Play plays it
	await first.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => notesPlayed(first)).toBeGreaterThan(0);
	await first.getByRole('button', { name: 'Stop', exact: true }).click();

	// A reload is no longer a first visit: the same project comes back, no new roll
	await first.reload();
	await expect(pads(first)).toHaveCount(16);
	expect(synthLane(await projectData(first))).toEqual(synthLane(starter));

	// File → New stays empty: the same settings as a page that isn't the first visit
	await chooseFromFileMenu(first, 'New');
	await expect(first.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(first.locator('.pad-row .padTEST.selected')).toHaveCount(0);
	expect(settings(await projectData(first))).toEqual(settings(factory));

	// No mp3 is downloaded (the old drum lanes' samples are gone since PR 120)
	expect(requested.filter((u) => /\.mp3(\?|$)/.test(u))).toEqual([]);
	await ctx.close();
});

test('PR 88: TAP sets the tempo from four taps; Move rotates and reverses the whole pattern, one undo step', async ({ page }) => {
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	const tap = page.getByRole('button', { name: /^Tap tempo/ });
	// Three taps change nothing yet; the fourth sets it (about 100 BPM: 600 ms apart, plus each
	// click's own time; the arithmetic is unit-tested in src/lib/tapTempo.test.ts)
	for (let i = 0; i < 3; i++) { await tap.click(); await page.waitForTimeout(600); }
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');
	await expect(tap).toHaveAccessibleName('Tap tempo: 1 more');
	await tap.click();
	const bpm = Number(await tempo.getAttribute('aria-valuenow'));
	expect(bpm).toBeGreaterThanOrEqual(85);
	expect(bpm).toBeLessThanOrEqual(101);

	// A pattern whose every per-step list differs from step to step
	const projectData = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const base = await projectData();
	const lane = base.instruments.find((i: any) => i.name === 'synth-voice');
	const n = lane.steps.length;
	lane.steps = lane.steps.map((_: any, i: number) => i === 0 || i === 3 || i === 9);
	lane.velocities = lane.steps.map((_: any, i: number) => 0.3 + i * 0.04);
	lane.pitches = lane.steps.map((_: any, i: number) => 220 * Math.pow(2, i / 12));
	lane.waveforms = lane.steps.map((_: any, i: number) => (i === 3 ? 'square' : 'sine'));
	lane.ratchets = lane.steps.map((_: any, i: number) => (i === 9 ? 3 : 1));
	lane.repeatNotes = lane.steps.map((_: any, i: number) => (i === 9 ? 'up' : 'same'));
	base.synth.noise.mask = lane.steps.map((_: any, i: number) => i === 3);
	await importFiles(page, {
		name: 'Move.json', mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ version: 2, projectId: 'move', meta: { name: 'Move' }, data: base })),
	});
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Move');
	// A project's first moments are its starting point for undo
	await page.waitForTimeout(SETTLED);
	const loaded = await projectData();
	const fields = (d: any) => {
		const l = d.instruments.find((i: any) => i.name === 'synth-voice');
		return { steps: l.steps, velocities: l.velocities, pitches: l.pitches, waveforms: l.waveforms,
			ratchets: l.ratchets, repeatNotes: l.repeatNotes, mask: d.synth.noise.mask };
	};
	const before = fields(loaded);
	const rotated = (list: any[], by: number) => list.map((_, i) => list[(i - by + n) % n]);
	const each = (f: any, fn: (l: any[]) => any[]) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fn(v as any[])]));

	// Shift later: every step one later, the last round to the first; all the lists together
	await openPart(page, 'Compose');
	await page.getByRole('button', { name: 'Shift later' }).click();
	await expect(page.locator('.pad-row .padTEST').nth(1)).toHaveClass(/\bselected\b/);
	expect(fields(await projectData())).toEqual(each(before, (l) => rotated(l, 1)));
	// Shift earlier twice: one earlier than at first
	await page.getByRole('button', { name: 'Shift earlier' }).click();
	await page.getByRole('button', { name: 'Shift earlier' }).click();
	expect(fields(await projectData())).toEqual(each(before, (l) => rotated(l, -1)));
	// Reverse
	await page.getByRole('button', { name: 'Shift later' }).click();
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Reverse', exact: true }).click();
	expect(fields(await projectData())).toEqual(each(before, (l) => [...l].reverse()));

	// One undo step: Undo puts the pattern back the way it was before Reverse
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.locator('.pad-row .padTEST').nth(0)).toHaveClass(/\bselected\b/);
	expect(fields(await projectData())).toEqual(before);
});

test('the synced delay time follows the TIME knob, the tempo and a loaded project', async ({ page }) => {
	const projectData = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	const time = page.getByRole('slider', { name: 'TIME', exact: true });
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await openPart(page, 'Pedals');
	await expect(time).toHaveAttribute('aria-valuetext', '1/8., 375 ms'); // at 120 BPM, the starting tempo
	await setTempo(page, 80); // the times below are at 80 BPM
	await expect(time).toHaveAttribute('aria-valuetext', '1/8., 563 ms');

	// Turning the knob sets the division and the time (it works while the delay is on)
	const delaySwitch = page.locator('.fx .footswitch').first();
	await delaySwitch.click();
	await expect(delaySwitch).toHaveAttribute('aria-pressed', 'true');
	await time.focus();
	await page.keyboard.press('ArrowRight');
	await expect(time).toHaveAttribute('aria-valuetext', '1/4, 750 ms');
	expect((await projectData()).data.fx.delay).toMatchObject({ division: '1/4', time: 0.75 });

	// A tempo change moves the time
	await tempo.focus();
	await page.keyboard.press('ArrowUp');
	await expect(tempo).toHaveAttribute('aria-valuenow', '81');
	await expect(time).toHaveAttribute('aria-valuetext', `1/4, ${Math.round(60000 / 81)} ms`);

	// A project's saved division is shown, and its time follows it even if the saved time
	// doesn't match (projects saved before the division was saved)
	const project = await projectData();
	project.projectId = 'delay-div';
	project.data.transport.tempo = 120;
	project.data.fx.delay = { ...project.data.fx.delay, sync: true, division: '1/16', time: 0.2 };
	await importFiles(page, {
		name: 'delay-div.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
	});
	await expect(time).toHaveAttribute('aria-valuetext', '1/16, 125 ms');
	expect((await projectData()).data.fx.delay).toMatchObject({ division: '1/16', time: 0.125 });

	// An older project without a division: the one matching its saved time
	delete project.data.fx.delay.division;
	project.projectId = 'delay-old';
	project.data.fx.delay.time = 0.25;
	await importFiles(page, {
		name: 'delay-old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
	});
	await expect(time).toHaveAttribute('aria-valuetext', '1/8, 250 ms');
	expect((await projectData()).data.fx.delay).toMatchObject({ division: '1/8', time: 0.25 });
	// Upgrading it on opening isn't an unsaved change
	await expect(page.locator('.pc-dot')).toHaveClass(/\bsaved\b/);
});

test('a burst of changes is copied into the project once, and Save or Export right after includes it', async ({ page }) => {
	const projectData = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await page.waitForTimeout(1000); // let the page's start-up settle
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');

	// 30 tempo steps, 10 ms apart, like a knob drag: the snapshot used to be built and turned
	// into JSON several times for each one (about 100 times in all)
	const before = await page.evaluate(() => (window as any).__bigJson as number);
	await page.evaluate(async () => {
		const knob = document.querySelector('[role="slider"][aria-label="Tempo"]') as HTMLElement;
		for (let i = 0; i < 30; i++) {
			knob.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
			await new Promise((r) => setTimeout(r, 10));
		}
	});
	await expect(tempo).toHaveAttribute('aria-valuenow', '150');
	await page.waitForTimeout(1000); // until the change is in the project and the undo history
	const during = (await page.evaluate(() => (window as any).__bigJson as number)) - before;
	expect(during).toBeLessThan(10);
	expect((await projectData()).transport.tempo).toBe(150);

	// Export right after a change, before it has settled, includes it
	await tempo.focus();
	await page.keyboard.press('ArrowUp');
	expect((await projectData()).transport.tempo).toBe(151);

	// So does Save
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.fill('Burst');
	await name.press('Enter');
	await page.waitForTimeout(300);
	await tempo.focus();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('Control+s');
	await expect(page.locator('.pc-dot')).toHaveClass(/\bsaved\b/);
	await page.reload();
	await expect(tempo).toHaveAttribute('aria-valuenow', '152');
});

test('the pitch envelope sweeps each note down from Amount, and short decays are easy to reach', async ({ page }) => {
	// The "Pitch" card in the Envelope / Pitch / Filter row
	const card = page.locator('.module.pitch-env');
	const amount = card.getByRole('slider', { name: 'Amount', exact: true });
	const decay = card.getByRole('slider', { name: 'Decay', exact: true });
	await expect(amount).toHaveAttribute('aria-valuenow', '0'); // off by default
	const detuneCalls = () => page.evaluate(() => (window as any).__detuneCalls as any[]);

	// Amount 0: the notes' pitch doesn't move
	await turnOnPads(page, [0]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(async () => (await detuneCalls()).length).toBeGreaterThan(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect((await detuneCalls()).every((c) => c[0] === 'set' && c[1] === 0)).toBe(true);

	// Amount is bipolar (zero in the middle): right of centre starts above and drops
	await amount.focus();
	for (let i = 0; i < 24; i++) await page.keyboard.press('ArrowUp');
	await expect(amount).toHaveAttribute('aria-valuetext', 'starts 24 semitones above, drops into the note');

	// Decay's knob is logarithmic (5–2000 ms): half a turn is about 100 ms. Arrow keys move
	// it 1% of the turn (or at least 1 ms), so from the top, 50 presses down are half a turn.
	await decay.focus();
	await page.keyboard.press('End');
	await expect(decay).toHaveAttribute('aria-valuenow', '2000');
	for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowDown');
	const half = Number(await decay.getAttribute('aria-valuenow'));
	expect(half).toBeGreaterThanOrEqual(95);
	expect(half).toBeLessThanOrEqual(105);

	await page.evaluate(() => { (window as any).__detuneCalls = []; });
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(async () => (await detuneCalls()).length).toBeGreaterThanOrEqual(2);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const [start, sweep] = await detuneCalls();
	// Starts 2400 cents up, then decays back to the note (time constant: Decay / 4)
	expect(start.slice(0, 2)).toEqual(['set', 2400]);
	expect(sweep[0]).toBe('target');
	expect(sweep[1]).toBe(0);
	expect(sweep[2]).toBe(start[2]);
	expect(sweep[3]).toBeCloseTo(half / 1000 / 4, 6);

	// The WAV export has the same sweep: the note starts about two octaves up (A 220 Hz → 880
	// Hz) and is back at its pitch well before 150 ms
	const wav = await exportWav(page);
	const early = wavCrossingRate(wav, 0, 8);
	const late = wavCrossingRate(wav, 150, 250);
	expect(late).toBeGreaterThan(0.4); // 220 Hz: 0.44 crossings per ms
	expect(late).toBeLessThan(0.5);
	expect(early).toBeGreaterThan(late * 3);

	// Left of centre starts below and rises (saved as mode 'down'); Scatter (Random until item 50) is mode 'random', and
	// turning it off goes back to the knob's side
	const pitchEnv = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.pitchEnv;
	expect(await pitchEnv()).toMatchObject({ semitones: 24, mode: 'up' });
	await amount.focus();
	for (let i = 0; i < 36; i++) await page.keyboard.press('ArrowDown');
	await expect(amount).toHaveAttribute('aria-valuenow', '-12');
	expect(await pitchEnv()).toMatchObject({ semitones: 12, mode: 'down' });
	// Scatter since item 50 (only dice roll): Random until then, RND until PR 74
	const rnd = card.getByRole('button', { name: 'Scatter', exact: true });
	await expect(rnd).toHaveText('Scatter');
	await rnd.click();
	await expect(rnd).toHaveAttribute('aria-pressed', 'true');
	expect(await pitchEnv()).toMatchObject({ semitones: 12, mode: 'random' });
	await rnd.click();
	expect(await pitchEnv()).toMatchObject({ semitones: 12, mode: 'down' });
	await expect(amount).toHaveAttribute('aria-valuenow', '-12');
});

// The plan's item 10: switching machines moves nothing. The Step Sequencer card is as tall on
// every machine (Drums', the tallest), so the rail beside it, its screens and the sections under
// it stay put; from 1200 px Sound and Compose are as tall on every machine too (Rhythm's)
test('steady: switching instruments moves nothing', async ({ page }) => {
	const boxes = () => page.evaluate(() => {
		const r = (sel: string) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.height ? [Math.round(b.top), Math.round(b.left), Math.round(b.width), Math.round(b.height)].join() : 'hidden'; };
		const screens = [...document.querySelectorAll('.machine-rail .mr-screen')].map((e) => Math.round(e.getBoundingClientRect().height)).join();
		return { steps: r('.ds-steps'), keys: r('.ds-instruments'), boxes: r('.parts'), rail: r('.ds-rail'), screens, tabs: r('.ds-tabs'), sound: r('.ds-sound'), page: document.documentElement.scrollHeight };
	});
	// Item 38: each machine's first row (the Synth's and Bass's pads, Drums' cells, Drift's plates)
	// at one height from the card's top, under the header, the pads at the top
	const firstRow = () => page.evaluate(() => {
		const card = document.querySelector('.ds-steps')!.getBoundingClientRect();
		const row = [...document.querySelectorAll('.ds-steps .padTEST, .ds-steps .dp-cell, .ds-steps .dr-plate')]
			.find((e) => (e as HTMLElement).offsetParent !== null)!.getBoundingClientRect();
		return Math.round(row.top - card.top);
	});
	// The pedals' part (the Effects tab under 1200 px): the pedals alone, in one place on every
	// machine (on the page: opening a part or a click on a rail row may scroll it)
	const pedals = () => page.evaluate(() => {
		const seen = (sel: string) => [...document.querySelectorAll(`.ds-sound ${sel}`)].filter((e) => (e as HTMLElement).offsetParent !== null).length;
		const at = (sel: string) => { const b = document.querySelector(`.ds-sound ${sel}`)!.getBoundingClientRect(); return [b.top + window.scrollY, b.left + window.scrollX, b.width, b.height].map(Math.round).join(); };
		return { at: ['#effects-panel', '.delay-pedal', '.drive-pedal', '.reverb-pedal', '.tape-pedal'].map(at), others: seen('.bs-card, .ds-slots, .ds-shelf, .df-card, .keep-drum, .module.generators') };
	});
	const show = async (name: string) => {
		await showKey(page, name).click();
		await expect(page.locator('.step-card .ds-head b')).toHaveText(name);
	};
	for (const width of [1600, 1280, 1024, 820]) {
		await page.setViewportSize({ width, height: 900 });
		const at = `${width} px`, wide = width >= 1200;
		await openPart(page, 'Sound');
		await show('Synth');
		const rhythm = await boxes();
		// Wide: everything holds still, every instrument's Sound as tall as the Synth's. Tablets: the
		// tab showing (Sound) is each machine's own size, but nothing above it moves
		const steady = (b: any) => (wide ? b : { steps: b.steps, rail: b.rail, screens: b.screens, tabs: b.tabs });
		const row = await firstRow(); // 75 px, or a pixel less in the pads' piece, whose card has no edge of its own on top
		expect(Math.abs(row - 75), `${at}: the Synth's first row, ${row} px down`).toBeLessThanOrEqual(1);
		for (const name of ['Bass', 'Drums', 'Drift', 'Synth']) {
			await show(name);
			expect(steady(await boxes()), `${at}: ${name}`).toEqual(steady(rhythm));
			expect(await firstRow(), `${at}: ${name}'s first row`).toBe(row);
		}
		// The Synth's pads at the top: the room under them is for its rows (item 42)
		const under = await page.evaluate(() => {
			const card = document.querySelector('.ds-steps')!.getBoundingClientRect();
			const pads = [...document.querySelectorAll('.ds-steps .padTEST')].map((e) => e.getBoundingClientRect().bottom);
			return card.bottom - Math.max(...pads);
		});
		expect(under, `${at}: room under the Synth's pads`).toBeGreaterThan(100);
		// The pedals alone, in one place, on every machine (Bass's Effects tab showed its Sound cards
		// beside the pedals, Drums' over them, from PRs 115 and 119 to item 38)
		await openPart(page, 'Pedals');
		const synthFx = await pedals();
		expect(synthFx.others, `${at}: only the pedals`).toBe(0);
		for (const name of ['Bass', 'Drums', 'Drift', 'Synth']) {
			await show(name);
			expect(await pedals(), `${at}: the pedals with ${name}`).toEqual(synthFx);
		}
	}
	// A phone held upright (one column, pads in two rows): each machine's own height (the
	// Synth's with its rows, item 42, about as tall as Bass's; Drift's far shorter)
	await page.setViewportSize({ width: 390, height: 900 });
	await show('Drift');
	const h = async () => Math.round((await page.locator('.ds-steps').boundingBox())!.height);
	const upright = await h();
	await show('Synth');
	expect(await h()).toBeGreaterThan(upright + 100);
});

test('laid out like hardware: the pads\' piece, four boxes, the open part, their columns ending on one line (item 83); tabs on tablets', async ({ page }) => {
	// (on the page, not in the window: opening a part may scroll it)
	const rect = (sel: string) => page.locator(sel).first().evaluate((el) => {
		const b = el.getBoundingClientRect(), y = window.scrollY;
		return { left: b.left, right: b.right, top: b.top + y, bottom: b.bottom + y, height: b.height };
	});
	const near = (a: number, b: number) => Math.abs(a - b) <= 1;
	/** Whether what's in a part ends on one line, and starts on one */
	const level = async (part: string, sels: string[]) => {
		const boxes = await Promise.all(sels.map(rect));
		expect(boxes.every((b) => near(b.bottom, boxes[0].bottom)), `${part} ends on one line: ${boxes.map((b) => b.bottom)}`).toBe(true);
		expect(boxes.every((b) => near(b.top, boxes[0].top)), `${part} starts on one line`).toBe(true);
	};
	// Titles on one line, every control inside its card, and nothing wider than the window
	const tidy = async (at: string) => {
		const cards = await page.locator('.ds-section .module').evaluateAll((els) => els.filter((el) => el.getClientRects().length).map((el) => {
			const box = el.getBoundingClientRect();
			const title = el.querySelector('.pt-title') as HTMLElement | null;
			const lh = title ? parseFloat(getComputedStyle(title).lineHeight) || parseFloat(getComputedStyle(title).fontSize) * 1.3 : 0;
			const inside = [...el.querySelectorAll('.knob-wrapper, .pt-btn, button')].every((c) => {
				const b = c.getBoundingClientRect();
				return b.width === 0 || (b.left >= box.left - 0.5 && b.right <= box.right + 0.5);
			});
			return { cls: el.className, oneLine: !title || title.textContent!.trim() === '' || title.getBoundingClientRect().height < lh * 1.5, inside };
		}));
		for (const c of cards) expect(c, at).toMatchObject({ oneLine: true, inside: true });
		expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), `${at}: no sideways scroll`).toBe(false);
	};
	for (const width of [1600, 1280, 1200]) {
		await page.setViewportSize({ width, height: 900 });
		const at = `${width} px`;
		await expect(page.locator('.ds-tabs'), `${at}: no tabs`).toBeHidden();
		// The pads' piece: the transport over the instruments' keys and the steps, which end on one line
		const [transport, keys, steps, boxes] = await Promise.all(['.ds-transport', '.ds-instruments', '.ds-steps', '.parts-boxes'].map(rect));
		expect([keys.left, steps.right, keys.top, steps.top].map((v, i) => near(v, [transport.left, transport.right, transport.bottom, transport.bottom][i])), `${at}: one piece`).toEqual([true, true, true, true]);
		expect(near(keys.right, steps.left) && near(keys.bottom, steps.bottom), `${at}: the keys beside the steps, as tall`).toBe(true);
		// A gap for the cord, then four boxes across the page
		expect(boxes.top - steps.bottom, `${at}: the gap`).toBeGreaterThan(80);
		expect(near(boxes.left, transport.left) && near(boxes.right, transport.right), `${at}: the boxes as wide as the pads' piece`).toBe(true);
		const each = await page.locator('.parts-box').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.top), Math.round(b.height)].join(); }));
		expect(each, at).toHaveLength(4);
		expect(new Set(each).size, `${at}: four alike: ${each}`).toBe(1);

		// One part at a time, as wide as all of it, 12 px under its box
		for (const [part, sel] of [['Song', '.ds-rail'], ['Compose', '.ds-compose'], ['Pedals', '.ds-sound'], ['Sound', '.ds-sound']] as const) {
			await openPart(page, part);
			const [its, over] = await Promise.all([sel, '.parts-boxes'].map(rect));
			expect(near(its.left, transport.left) && near(its.right, transport.right), `${at}: ${part} as wide as the page`).toBe(true);
			expect(near(its.top, over.bottom + 12), `${at}: ${part} right under the boxes`).toBe(true);
			for (const other of ['.ds-rail', '.ds-compose', '.ds-sound'].filter((o) => o !== sel)) await expect(page.locator(other), `${at}: ${part} alone`).toBeHidden();
			await tidy(`${at}, ${part}`);
			if (part === 'Song') {
				// The instruments' rows over the screens, beside Chop, the ambient sounds and the patterns
				const [rows, screens, chop, patterns] = await Promise.all(['.mr-rows', '.mr-monitor', '.chop-box', '.mr-patterns'].map(rect));
				expect(near(rows.top, chop.top) && near(screens.bottom, patterns.bottom), `${at}: Song's two columns`).toBe(true);
				expect(chop.left, at).toBeGreaterThan(rows.right);
			}
			if (part === 'Compose') await level(`${at}: Compose`, ['.module.pattern-tools', '.module.melody']);
			if (part === 'Pedals') {
				// The three pedals and the lo-fi deck in one row, in the middle
				const four = await Promise.all(['.delay-pedal', '.drive-pedal', '.reverb-pedal', '.tape-pedal'].map((p) => rect(`.ds-grid .module.fx ${p}`)));
				for (let i = 1; i < 4; i++) expect(four[i].left, at).toBeGreaterThan(four[i - 1].right);
				expect(Math.abs((four[0].left - its.left) - (its.right - four[3].right)), `${at}: in the middle`).toBeLessThanOrEqual(2);
				expect(Math.abs((four[0].top + four[0].bottom) / 2 - (four[3].top + four[3].bottom) / 2), `${at}: the deck level with them`).toBeLessThanOrEqual(1);
			}
		}

		// Sound: the waves, FM and Unison at the left, as tall as the shapes over Noise and the LFO
		const [one, two, three] = await Promise.all(['.sound-row-1', '.sound-row-2', '.sound-row-3'].map(rect));
		expect(near(one.top, two.top) && near(one.bottom, three.bottom), `${at}: Sound's two columns`).toBe(true);
		for (const row of ['.sound-row-1', '.sound-row-2', '.sound-row-3>.sound-stack']) {
			const bottoms = await page.locator(`${row} > *`).evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().bottom)));
			expect(Math.max(...bottoms) - Math.min(...bottoms), `${at}: ${row} cells end level`).toBeLessThanOrEqual(1);
		}
		// Envelope, Pitch and Filter (PR 77): three screens on one line, as tall as each other,
		// their eight mini knobs beside them; each card the height it was before (115 px)
		const pads = await page.locator('.sound-row-2 .sp-pad').evaluateAll((els) => els.map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; }));
		expect(pads, at).toHaveLength(3);
		expect(new Set(pads.map((p) => p.join())).size, `${at}: the screens on one line`).toBe(1);
		await expect(page.locator('.sound-row-2 .knob-wrapper'), at).toHaveCount(8);
		// FM and Unison: cards of their own, a ribbon as the switch, off at first
		await expect(page.getByRole('switch', { name: 'FM' })).toHaveAttribute('aria-checked', 'false');
		await expect(page.getByRole('switch', { name: 'Unison' })).toHaveAttribute('aria-checked', 'false');
		for (const card of ['.module.envelope', '.module.pitch-env', '.module.filter']) {
			expect(Math.abs((await rect(card)).height - 115), `${at}: ${card}'s height`).toBeLessThanOrEqual(1);
		}
		// The LFO's knobs, Wave switch and RETRIG stay on one line
		expect((await rect('.module.mod .lfo-row')).height, `${at}: LFO one row`).toBeLessThan(80);
	}

	// Tablets and phones: Sound, Effects and Compose as tabs under the steps
	for (const width of [1024, 820, 390]) {
		await page.setViewportSize({ width, height: 900 });
		const at = `${width} px`;
		const tab = (name: string) => page.getByRole('tab', { name, exact: true });
		await tab('Sound').click();
		await expect(tab('Sound')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('.module.generators'), at).toBeVisible();
		await expect(page.locator('.module.fx'), at).toBeHidden();
		await expect(page.locator('.module.melody'), at).toBeHidden();
		await tab('Effects').click();
		await expect(page.locator('.module.fx'), at).toBeVisible();
		await expect(page.locator('.module.generators'), at).toBeHidden();
		await expect(page.locator('.module.noise'), at).toBeHidden();
		// The pedals keep their desktop size (118 × 239 at 1600 px), centred: stretched, they were
		// 190 px wide on a tablet and 168 on a phone. Three across from 720 px, one column below
		const pedals = await page.locator('.ds-grid .module.fx .fx-pair > *').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
		const fx = await rect('.ds-grid .module.fx .fx-pair');
		// Three pedals on one row, and the tape deck under them, as wide as the three
		expect(pedals, at).toHaveLength(4);
		const deck = pedals.pop()!;
		for (const p of pedals) expect(p.width, `${at}: a pedal's width`).toBeLessThanOrEqual(121);
		expect(new Set(pedals.map((p) => Math.round(p.y))).size, `${at}: pedals on one row`).toBe(1);
		expect(deck.y, `${at}: the deck under the pedals`).toBeGreaterThan(pedals[0].y + pedals[0].height);
		expect(Math.abs(deck.x - pedals[0].x) + Math.abs(deck.x + deck.width - (pedals[2].x + pedals[2].width)), `${at}: the deck as wide as the pedals`).toBeLessThanOrEqual(2);
		const last = pedals[2];
		const sideL = pedals[0].x - fx.left, sideR = fx.right - (last.x + last.width);
		expect(Math.abs(sideL - sideR), `${at}: pedals centred`).toBeLessThanOrEqual(2);
		// The arrow keys move between the tabs
		await page.keyboard.press('ArrowRight');
		await expect(tab('Compose')).toBeFocused();
		await expect(tab('Compose')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('.module.melody'), at).toBeVisible();
		await expect(page.locator('.module.pattern-tools'), at).toBeVisible();
		await expect(page.locator('.ds-sound'), at).toBeHidden();
		// The Melody Maker's white keys keep about the desktop's shape (51 × 88 px): 67 px wide
		// on a 1024 px tablet before
		const key = await rect('.ds-grid .mm-kb .kb-white');
		expect(key.right - key.left, `${at}: a white key's width`).toBeLessThanOrEqual(58);
		expect(key.height, `${at}: a white key's height`).toBe(88);
		expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), `${at}: no sideways scroll`).toBe(false);
		await tab('Sound').click();
		// The LFO card is no taller than before its redesign (PR 75: its knobs beside the screen)
		expect((await rect('.module.mod')).height, `${at}: LFO card's height`).toBeLessThanOrEqual(155);
	}
});

test('every control can be clicked, none drawn over by another, at every width, on every machine and in every tab', async ({ page }) => {
	// Each control's centre, once scrolled into view, must reach the control itself (PR 41's
	// stretched Noise card was drawn over the Noise switch)
	const covered = () => page.evaluate(() => {
		const sel = 'button, [role=button], [role=switch], [role=slider], [role=radio], [role=tab], input, select, a[href]';
		const out: string[] = [];
		for (const el of document.querySelectorAll<HTMLElement>(sel)) {
			const box = el.getBoundingClientRect();
			if (box.width === 0 || box.height === 0 || getComputedStyle(el).visibility === 'hidden') continue;
			// Dimmed on purpose: an inert card (the Melody Maker on Drums, Pattern Tools on Drift), or
			// a control that takes no clicks (Generate on Drift)
			if (el.closest('[inert]') || getComputedStyle(el).pointerEvents === 'none') continue;
			el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' as ScrollBehavior });
			const b = el.getBoundingClientRect();
			const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
			const label = hit?.closest('label');
			if (hit && (hit === el || el.contains(hit) || (label && label.contains(el)))) continue;
			out.push(`${el.getAttribute('aria-label') || el.textContent!.trim().slice(0, 30)} (under ${hit ? hit.className : 'nothing'})`);
		}
		return out;
	});
	// Every machine (item 38: the Synth's alone until then, so Bass's and Drums' Effects tabs,
	// their Sound cards over the pedals, went unseen)
	for (const [width, tabs] of [[1600, ['']], [1280, ['']], [1024, ['Sound', 'Effects', 'Compose']], [390, ['Sound', 'Effects', 'Compose']]] as const) {
		await page.setViewportSize({ width, height: 900 });
		for (const machine of ['Synth', 'Bass', 'Drums', 'Drift']) {
			await showKey(page, machine).click();
			for (const tab of tabs) {
				if (tab) await page.getByRole('tab', { name: tab, exact: true }).click();
				expect(await covered(), `${width} px, ${machine}${tab ? `, ${tab} tab` : ''}`).toEqual([]);
			}
		}
		await showKey(page, 'Synth').click();
	}
	// From 1200 px one part's in sight at a time, and each has a back (item 83): every part, its own
	// back, and all four at once with everything pulled out, whose plugs hang about the most
	for (const width of [1600, 1200]) {
		await page.setViewportSize({ width, height: 900 });
		for (const part of ['Song', 'Compose', 'Sound', 'Pedals'] as const) {
			await openPart(page, part);
			expect(await covered(), `${width} px, ${part}`).toEqual([]);
			await partBox(page, part).click();
			await backShown(page, 'part');
			for (const machine of part === 'Sound' ? ['Synth', 'Bass', 'Drums', 'Drift'] : ['Synth']) {
				await showKey(page, machine).click();
				expect(await covered(), `${width} px, ${part}'s back, ${machine}`).toEqual([]);
			}
			await showKey(page, 'Synth').click();
			await partBox(page, part).click();
			await frontShown(page);
		}
		await page.getByRole('button', { name: 'All cables', exact: true }).click();
		const back = await backShown(page, 'all');
		for (const name of ['Synth', 'Bass', 'Drums', 'Drift']) await back.getByRole('button', { name: `${name} is plugged in`, exact: true }).click();
		expect(await covered(), `${width} px, all four backs`).toEqual([]);
		for (const name of ['Synth', 'Bass', 'Drums', 'Drift']) await back.getByRole('button', { name: `${name} is plugged in`, exact: true }).click();
		await page.getByRole('button', { name: 'All cables', exact: true }).click();
		await frontShown(page);
	}

	// The Noise switch turns noise on and off with a real click (its card shows the static)
	await page.setViewportSize({ width: 1600, height: 900 });
	const noise = page.getByRole('button', { name: 'Toggle noise' });
	await openPart(page, 'Sound');
	await noise.click();
	await expect(noise).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.module.noise .noise-overlay')).toBeVisible();
	await noise.click();
	await expect(noise).toHaveAttribute('aria-pressed', 'false');
});

test('the filter envelope sweeps each note\'s cutoff, and is saved', async ({ page }) => {
	const card = page.locator('.module.filter');
	const amount = card.getByRole('slider', { name: 'Env Amt', exact: true });
	const decay = card.getByRole('slider', { name: 'Decay', exact: true });
	const calls = () => page.evaluate(() => (window as any).__filterDetuneCalls as any[]);
	await expect(amount).toHaveAttribute('aria-valuenow', '0'); // off by default
	await expect(decay).toHaveAttribute('aria-valuenow', '200');

	// Off: each note's filter gets no sweep
	await turnOnPads(page, [0]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(async () => (await calls()).length).toBeGreaterThan(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect((await calls()).every((c) => c[0] === 'set' && c[1] === 0)).toBe(true);

	// +2 octaves (bipolar knob, 0.1 octave per step)
	await amount.focus();
	for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowUp');
	await expect(amount).toHaveAttribute('aria-valuetext', 'cutoff starts 2.0 octaves higher and closes');
	await decay.focus();
	await page.keyboard.press('Home'); // 5 ms
	for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowUp'); // log knob: about half a turn
	const ms = Number(await decay.getAttribute('aria-valuenow'));
	await page.keyboard.press('Tab');

	await page.evaluate(() => { (window as any).__filterDetuneCalls = []; });
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(async () => (await calls()).length).toBeGreaterThanOrEqual(2);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const [start, sweep] = await calls();
	expect(start.slice(0, 2)).toEqual(['set', 2400]); // 2 octaves up
	expect(sweep.slice(0, 2)).toEqual(['target', 0]); // back to the cutoff
	expect(sweep[3]).toBeCloseTo(ms / 1000 / 4, 6); // time constant: Decay / 4

	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.filter;
	expect(saved).toMatchObject({ envAmount: 2, envDecayMs: ms });
});

test('every wave sounds, at a similar level, and the pulse follows its Width', async ({ page }) => {
	await turnOnPads(page, [0]);
	const tile = (label: string) => page.locator('.wave-row').getByRole('radio', { name: label, exact: true });
	const level = async () => wavStats(await exportWav(page), 40, 200);

	// Every wave plays, within about ±6 dB of the sine (the waves' loudness balance)
	await tile('SINE').click();
	const sineStats = await level();
	const sine = sineStats.rms;
	expect(sine).toBeGreaterThan(0.01);
	for (const label of ['TRIANGLE', 'SAW', 'SQUARE', 'PULSE', 'ORGAN', 'HOLLOW', 'GLASS']) {
		await tile(label).click();
		await expect(tile(label)).toHaveAttribute('aria-checked', 'true');
		const { rms } = await level();
		expect(rms / sine, label).toBeGreaterThan(0.5);
		expect(rms / sine, label).toBeLessThan(2);
	}
	expect(JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.selectedWaveform).toBe('glass');

	// Pulse: high for Width % of each cycle, and centred on 0 (its DC is cancelled)
	await tile('PULSE').click();
	const width = page.getByRole('slider', { name: 'Pulse Width', exact: true });
	await expect(width).toHaveAttribute('aria-valuenow', '50');
	let s = await level();
	expect(s.above).toBeGreaterThan(0.45);
	expect(s.above).toBeLessThan(0.55);
	await width.focus();
	await page.keyboard.press('Home'); // 5%
	for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowUp');
	await expect(width).toHaveAttribute('aria-valuenow', '25');
	s = await level();
	expect(s.above).toBeGreaterThan(0.2);
	expect(s.above).toBeLessThan(0.3);
	// Without the DC cancelling, a 25% pulse would sit about 0.58 × its RMS below 0. The WAV
	// also has a small offset from the drive stage whatever the wave (planned to be fixed with
	// the master limiter), so compare with the sine's and allow a little
	expect(Math.abs(s.mean - sineStats.mean)).toBeLessThan(s.rms * 0.15);
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(saved.synth.pulse).toEqual({ width: 25 });

	// The LFO can move the width
	await page.locator('button[title="Modulate the pulse wave\'s width"]').click();
	expect(JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.lfo.target).toBe('pwm');
});

test('Pulse Width sits on the Pulse tile, and the LFO says when PW has no pulse to move', async ({ page }) => {
	const width = page.getByRole('slider', { name: 'Pulse Width', exact: true });
	const sine = page.locator('.wave-row').getByRole('radio', { name: 'SINE', exact: true });
	const pulse = page.locator('.wave-row').getByRole('radio', { name: 'PULSE', exact: true });
	// On the Waveforms panel (not under Unison), and turning it doesn't pick the Pulse wave
	await expect(page.locator('.module.generators').getByRole('slider', { name: 'Pulse Width' })).toHaveCount(1);
	await expect(page.locator('.module.unison').getByRole('slider', { name: 'Pulse Width' })).toHaveCount(0);
	await expect(sine).toHaveAttribute('aria-checked', 'true');
	await width.focus();
	await page.keyboard.press('PageDown');
	await expect(width).not.toHaveAttribute('aria-valuenow', '50');
	await expect(sine).toHaveAttribute('aria-checked', 'true');
	await expect(pulse).toHaveAttribute('aria-checked', 'false');

	// One side of the pulse only: from 5% (thinnest) to 50% (the square, fullest), and the
	// tile's bar follows: thinnest at 5%, widest at 50%
	const barWidth = () => pulse.locator('svg.wave-svg path:not(.lfo-ghost)').first().getAttribute('d')
		.then((d) => { const [a, b] = [...d!.matchAll(/H(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1])); return b - a; });
	await width.focus();
	await page.keyboard.press('Home');
	await expect(width).toHaveAttribute('aria-valuenow', '5');
	const thin = await barWidth();
	await page.keyboard.press('End');
	await expect(width).toHaveAttribute('aria-valuenow', '50');
	expect(await barWidth()).toBeGreaterThan(thin * 3);

	// The LFO on PW with no pulse playing: PW looks dimmer and says why; the screen says No Pulse
	const pw = page.locator('.module.mod').getByRole('radio', { name: 'Pulse width' });
	await expect(pw).toHaveText('Pulse'); // spelled out: "PW" meant little to a newcomer
	const status = page.locator('.module.mod .lfo-status');
	await expect(pw).toHaveAttribute('title', /None do right now/);
	await pw.click();
	await expect(status).toHaveText('No Pulse');
	// A pad set to Pulse (here: every pad, from its tile) and it's on again
	await turnOnPads(page, [0]);
	await pulse.click();
	await expect(status).toContainText('Pulse'); // the target and its depth again
	await expect(status).not.toHaveText('No Pulse');
	await expect(pw).toHaveAttribute('title', "Modulate the pulse wave's width");
	// Back to Sine: no pulse again
	await sine.click();
	await expect(status).toHaveText('No Pulse');
});

// A project with pads 1, 5, 9 and 13 on (a hit every 0.5 s at 120 BPM), no effects, and this LFO
async function importLfoProject(page: Page, id: string, lfo: Record<string, unknown>, change?: (data: any) => void) {
	await importChanged(page, id, (data) => {
		const lane = data.instruments.find((i: any) => i.name === 'synth-voice');
		lane.steps = lane.steps.map((_: boolean, i: number) => i % 4 === 0);
		lane.velocities = lane.velocities.map(() => 1);
		for (const fx of ['delay', 'drive', 'reverb']) if (data.fx[fx]) data.fx[fx].enabled = false;
		data.synth.envelope = { ...data.synth.envelope, decayMs: 150 };
		data.synth.lfo = { ...data.synth.lfo, enabled: true, sync: true, waveform: 'sine', ...lfo };
		change?.(data);
	});
}
// The loudest sample of each of the four hits in an exported bar
const hitPeaks = (wav: Buffer) => [0, 1, 2, 3].map((k) => wavWindow(wav, k * 0.5, k * 0.5 + 0.3).peak);
const spread = (xs: number[]) => (Math.max(...xs) - Math.min(...xs)) / Math.max(...xs);
// Each hit's level with the LFO as a share of its level without it (the hits differ a little
// by themselves: the drive's offset, where each note's waves start)
const lfoShares = (wav: Buffer, plain: number[]) => hitPeaks(wav).map((p, k) => p / plain[k]);

test('LFO Retrigger: every hit gets the same movement, live and in the export; RETRIG is saved', async ({ page }) => {
	// Level (tremolo) at full depth, a dotted 1/8 apart from the hits' 1/4: free-running, each hit
	// lands at another point of the wave, so the four hits come out at different levels
	await importLfoProject(page, 'lfo-none', { target: 'amp', depth: 0, division: '1/8.', retrigger: false });
	const plain = hitPeaks(await exportWav(page));
	await importLfoProject(page, 'lfo-free', { target: 'amp', depth: 100, division: '1/8.', retrigger: false });
	const sw = page.getByRole('switch', { name: 'LFO retrigger' });
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	const free = lfoShares(await exportWav(page), plain);
	expect(spread(free)).toBeGreaterThan(0.3);

	// Retrigger: each hit starts the wave afresh, so all four come out the same
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	const retrig = lfoShares(await exportWav(page), plain);
	expect(spread(retrig)).toBeLessThan(0.03); // against more than 0.3 free-running
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.lfo;
	expect(saved.retrigger).toBe(true);
	expect(saved.target).toBe('amp');

	// Live: each note starts its own LFO oscillator (one more oscillator per note than without)
	const oscStarts = async () => {
		await page.evaluate(() => { (window as any).__starts.length = 0; });
		const play = page.getByRole('button', { name: 'Play', exact: true });
		await play.click();
		await page.waitForTimeout(1200);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		return page.evaluate(() => (window as any).__starts.filter((s: any) => s.osc).length as number);
	};
	const withRetrig = await oscStarts();
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	await page.waitForTimeout(300);
	const without = await oscStarts();
	// One oscillator per note either way; Retrigger adds one LFO oscillator per note
	expect(withRetrig).toBeGreaterThanOrEqual(without + 2);

	// Greyed out while the LFO is off
	await page.getByRole('button', { name: 'LFO on' }).click();
	await expect(sw).toBeDisabled();
});

test('LFO targets Level and FM: on their own line, in the export, and FM says when FM is off', async ({ page }) => {
	const target = page.getByRole('radiogroup', { name: 'LFO Target' });
	await expect(target.getByRole('radio')).toHaveText(['Pitch', 'Filter', 'Pulse', 'Level', 'FM']);

	// FM with the FM card off: its socket is dimmed and the screen says so
	await target.getByRole('radio', { name: 'FM amount' }).click();
	await expect(target.getByRole('radio', { name: 'FM amount' })).toHaveAttribute('aria-checked', 'true');
	await expect(page.locator('.module.mod .lfo-status')).toHaveText('FM off');
	await expect(target.getByRole('radio', { name: 'FM amount' })).toHaveAttribute('title', /FM is on/);

	// With FM on, the LFO moves its Amount: the export changes with the LFO's depth
	const fmOn = (data: any) => { data.synth.fm = { ...data.synth.fm, enabled: true, index: 4, ratio: 2 }; };
	await importLfoProject(page, 'lfo-fm-0', { target: 'fm', depth: 0, division: '1/16', retrigger: true }, fmOn);
	await expect(page.locator('.module.mod .lfo-status')).not.toHaveText('FM off');
	const still = wavSamples(await exportWav(page)).samples;
	await importLfoProject(page, 'lfo-fm-100', { target: 'fm', depth: 100, division: '1/16', retrigger: true }, fmOn);
	const moved = wavSamples(await exportWav(page)).samples;
	let diff = 0;
	for (let i = 0; i < Math.min(still.length, moved.length); i++) diff = Math.max(diff, Math.abs(still[i] - moved[i]));
	expect(diff).toBeGreaterThan(0.05);

	// Level: the Depth knob reads in % of the level
	await importLfoProject(page, 'lfo-amp', { target: 'amp', depth: 40, division: '1/8' });
	await expect(target.getByRole('radio', { name: 'Level' })).toHaveAttribute('aria-checked', 'true');
	await expect(page.getByRole('slider', { name: 'Depth', exact: true })).toHaveAttribute('aria-valuetext', '40% level');
});

test("the LFO card: a ribbon switch, a screen that draws the wave over the bar, and a patch bay with one cable", async ({ page }) => {
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.lfo;
	const lfo = page.locator('.module.mod');
	const ribbon = lfo.getByRole('button', { name: 'LFO on' });
	const wave = () => lfo.locator('.lv-wave').getAttribute('d');
	const ys = (d: string) => d.slice(1).split(' L').map((pt) => Number(pt.split(' ')[1]));
	const height = (d: string) => Math.max(...ys(d)) - Math.min(...ys(d));
	// crossings of the middle line, going up: one per cycle
	const cycles = (d: string) => { const y = ys(d), mid = (Math.max(...y) + Math.min(...y)) / 2; let n = 0; for (let i = 1; i < y.length; i++) if (y[i - 1] > mid && y[i] <= mid) n++; return n; };
	const cable = () => lfo.locator('.lv-cable').getAttribute('d');
	const cableEnd = async () => Number((await cable())!.split(' ').at(-2));
	await page.waitForTimeout(SETTLED);

	// No header: the ribbon names the card and switches it; RETRIG is on the card
	await expect(lfo.locator('.pt-title')).toBeHidden();
	await expect(ribbon).toHaveText('LFO');
	await expect(lfo.getByRole('switch', { name: 'LFO retrigger' })).toBeVisible();

	// Depth 0: a flat line. Depth up: the wave grows. The readout names the target and depth.
	expect(height((await wave())!)).toBe(0);
	const depth = lfo.getByRole('slider', { name: 'Depth' });
	await depth.focus();
	for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
	const low = height((await wave())!);
	for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
	expect(low).toBeGreaterThan(2);
	expect(height((await wave())!)).toBeGreaterThan(low * 1.5);
	await expect(lfo.locator('.lfo-status')).toHaveText(/^Filter\s+\d+ Hz$/); // Filter by default (item 67)

	// Rate: as many cycles across the bar as the division has (1/4: four; 1/8: eight); a 4-bar
	// rate shows its whole cycle over four bars of steps
	const rate = lfo.getByRole('slider', { name: 'Rate' });
	const setRate = async (label: string) => {
		await rate.focus();
		await page.keyboard.press('Home');
		for (let i = 0; i < 12 && (await rate.getAttribute('aria-valuetext')) !== label; i++) await page.keyboard.press('ArrowUp');
		await expect(rate).toHaveAttribute('aria-valuetext', label);
	};
	await setRate('1/4');
	expect(cycles((await wave())!)).toBe(4);
	await expect(lfo.locator('.lv-read--l')).toHaveText('1/4');
	await setRate('1/8');
	expect(cycles((await wave())!)).toBe(8);
	await expect(lfo.locator('.lv-step')).toHaveCount(16);
	await setRate('4 bars');
	expect(cycles((await wave())!)).toBeLessThanOrEqual(1);
	await expect(lfo.locator('.lv-step')).toHaveCount(64);
	await expect(lfo.locator('.lv-read--l')).toHaveText('4 bars · 4 bars shown');

	// The steps that are on show along the bottom, and with RETRIG the wave starts again at each
	await setRate('1/2');
	await turnOnPads(page, [0, 3, 8]);
	await expect(lfo.locator('.lv-step.on')).toHaveCount(3);
	const free = await wave();
	await lfo.getByRole('switch', { name: 'LFO retrigger' }).click();
	expect(await wave()).not.toBe(free);
	await lfo.getByRole('switch', { name: 'LFO retrigger' }).click();
	expect(await wave()).toBe(free);

	// The patch bay: one cable, from LFO out to the target's socket; a click on a socket moves it
	await expect(lfo.locator('.lv-cable')).toHaveCount(1);
	const atFilter = await cableEnd();
	await lfo.getByRole('radio', { name: 'Level' }).click();
	await expect(lfo.getByRole('radio', { name: 'Level' })).toHaveAttribute('aria-checked', 'true');
	expect(await cableEnd() - atFilter).toBeGreaterThan(150); // two sockets along, 100 apart in a 600-wide box
	await expect(lfo.locator('.lv-jack.plugged')).toHaveText('Level');
	expect((await saved()).target).toBe('amp');

	// The ribbon switches the LFO off: the wave goes flat, the knobs and sockets stop
	await ribbon.click();
	await expect(ribbon).toHaveAttribute('aria-pressed', 'false');
	expect(height((await wave())!)).toBe(0);
	await expect(lfo.getByRole('radio', { name: 'Pitch' })).toBeDisabled();
	await expect(lfo.locator('.lv-read--l')).toHaveText('Off');
	expect((await saved()).enabled).toBe(false);
});

test('the LFO visualizer shows what the LFO moves, without turning the knob', async ({ page }) => {
	const lfo = page.locator('.module.mod');
	const depth = lfo.getByRole('slider', { name: 'Depth' });
	const target = (name: string) => lfo.getByRole('radio', { name, exact: true });
	const play = page.getByRole('button', { name: 'Play', exact: true });
	const stop = page.getByRole('button', { name: 'Stop', exact: true });
	// Most of the depth (a target picked the first time has a little, its default)
	async function setDepth() {
		await depth.focus();
		await page.keyboard.press('End');
		await page.keyboard.press('PageDown');
		await page.locator('body').click({ position: { x: 3, y: 3 } });
	}
	// Reads `read` every 60 ms for `ms`: how many different values it gave
	async function distinct(read: () => Promise<string | null>, ms = 1200) {
		const seen = new Set<string | null>();
		for (let t = 0; t < ms; t += 60) {
			seen.add(await read());
			await page.waitForTimeout(60);
		}
		return seen.size;
	}
	await turnOnPads(page, [0, 4, 8, 12]);

	// Filter: a range arc on the Cutoff knob as soon as the LFO moves the cutoff, and a dot
	// that moves with the LFO while it plays; the knob itself stays where it was set
	const cutoff = page.getByRole('slider', { name: 'Cutoff', exact: true });
	const dot = cutoff.locator('.dial-mod-dot');
	await expect(target('Filter')).toHaveAttribute('aria-checked', 'true'); // the default (item 67)
	await expect(cutoff.locator('.dial-mod-range')).toHaveCount(0); // at depth 0
	await setDepth();
	await expect(cutoff.locator('.dial-mod-range')).toHaveCount(1);
	await expect(dot).toHaveCount(0); // nothing plays yet
	await play.click();
	await expect(dot).toHaveCount(1);
	expect(await distinct(() => dot.getAttribute('cx'))).toBeGreaterThan(3);
	await expect(cutoff).toHaveAttribute('aria-valuenow', '5000');
	await stop.click();
	await expect(dot).toHaveCount(0, { timeout: 4000 });

	// Pitch: a track on each lit pad, and a bar sliding along it while it plays
	await target('Pitch').click();
	await setDepth();
	await expect(page.locator('.pad-row .lfo-bend-track')).toHaveCount(4);
	await expect(page.locator('.pad-row .lfo-bend-bar')).toHaveCount(0);
	await expect(cutoff.locator('.dial-mod-range')).toHaveCount(0);
	await play.click();
	const bar = page.locator('.pad-row .lfo-bend-bar');
	await expect(bar).toHaveCount(4);
	expect(await distinct(() => bar.first().evaluate((el) => String(Math.round(el.getBoundingClientRect().top))))).toBeGreaterThan(3);

	// Pulse: the Pulse tile's bar widens and narrows (here: every pad plays Pulse), with the
	// widest as a ghost behind it; the Pulse Width knob stays at 50 %
	const pulse = page.locator('.wave-row').getByRole('radio', { name: 'PULSE', exact: true });
	await pulse.click();
	await target('Pulse width').click();
	await setDepth();
	await expect(bar).toHaveCount(0);
	await expect(pulse.locator('.lfo-ghost')).toHaveCount(1);
	expect(await distinct(() => pulse.locator('svg.wave-svg path:not(.lfo-ghost)').first().getAttribute('d'))).toBeGreaterThan(3);
	await expect(page.getByRole('slider', { name: 'Pulse Width', exact: true })).toHaveAttribute('aria-valuenow', '50');
	await stop.click();

	// Level: on the Volume knob (the Step Sequencer's Vol until PR 92), an arc from full down to
	// the quietest, and a dot that moves with the LFO while it plays; Volume stays where it was set
	const vol = page.getByRole('slider', { name: 'Volume', exact: true });
	const volNow = await vol.getAttribute('aria-valuenow');
	await target('Level').click();
	await setDepth();
	await expect(pulse.locator('.lfo-ghost')).toHaveCount(0);
	await expect(vol.locator('.dial-mod-range')).toHaveCount(1);
	await play.click();
	await expect(vol.locator('.dial-mod-dot')).toHaveCount(1);
	expect(await distinct(() => vol.locator('.dial-mod-dot').getAttribute('cx'))).toBeGreaterThan(3);
	await expect(vol).toHaveAttribute('aria-valuenow', volNow!);
	await stop.click();

	// FM: on the FM card's Amount knob, only while FM is on (with FM off the LFO moves nothing)
	const fmCard = page.locator('.ds-sound .module.fm');
	const amount = fmCard.getByRole('slider', { name: 'Amount', exact: true });
	await target('FM amount').click();
	await setDepth();
	await expect(vol.locator('.dial-mod-range')).toHaveCount(0);
	await expect(amount.locator('.dial-mod-range')).toHaveCount(0);
	await fmCard.getByRole('switch', { name: 'FM' }).click();
	await expect(amount.locator('.dial-mod-range')).toHaveCount(1);
	const amountNow = await amount.getAttribute('aria-valuenow');
	await play.click();
	await expect(amount.locator('.dial-mod-dot')).toHaveCount(1);
	expect(await distinct(() => amount.locator('.dial-mod-dot').getAttribute('cx'))).toBeGreaterThan(3);
	await expect(amount).toHaveAttribute('aria-valuenow', amountNow!);
	await stop.click();

	// prefers-reduced-motion: only the ranges, nothing moves
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await target('Filter').click();
	await setDepth();
	await play.click();
	await page.waitForTimeout(500);
	await expect(cutoff.locator('.dial-mod-range')).toHaveCount(1);
	await expect(dot).toHaveCount(0);
	await stop.click();
});

test('each LFO target remembers its depth: a new one starts at a little, an old one comes back', async ({ page }) => {
	const lfo = page.locator('.module.mod');
	const depth = lfo.getByRole('slider', { name: 'Depth' });
	const target = (name: string) => lfo.getByRole('radio', { name, exact: true });
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	await expect(target('Filter')).toHaveAttribute('aria-checked', 'true'); // the default (item 67)
	await expect(depth).toHaveAttribute('aria-valuenow', '0'); // off by default
	await page.waitForTimeout(600); // past the undo history's starting point

	// The first time, each target gets its own little depth, not 0
	await target('Pitch').click();
	await expect(depth).toHaveAttribute('aria-valuetext', '25 cents');
	await target('Level').click();
	await expect(depth).toHaveAttribute('aria-valuetext', '40% level');
	await target('FM amount').click();
	await expect(depth).toHaveAttribute('aria-valuetext', '±40% FM');

	// Set Pitch's depth, go to Filter and change it, then back: each kept its own
	await target('Pitch').click();
	await expect(depth).toHaveAttribute('aria-valuetext', '25 cents');
	await depth.focus();
	for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp'); // about 1 % of the range each
	const pitchDepth = Number(await depth.getAttribute('aria-valuenow'));
	expect(pitchDepth).toBeGreaterThan(25);
	const pitchText = `${pitchDepth} cents`;
	await target('Filter').click();
	await expect(depth).toHaveAttribute('aria-valuenow', '0'); // as it was left
	await depth.focus();
	await page.keyboard.press('PageUp');
	const filterDepth = Number(await depth.getAttribute('aria-valuenow'));
	expect(filterDepth).toBeGreaterThan(0);
	await target('Pitch').click();
	await expect(depth).toHaveAttribute('aria-valuetext', pitchText);
	await page.waitForTimeout(600); // one undo step each
	await target('Filter').click();
	await expect(depth).toHaveAttribute('aria-valuenow', String(filterDepth));

	// Undo puts the target and its depth back together
	await page.waitForTimeout(600);
	await undo.click();
	await expect(target('Pitch')).toHaveAttribute('aria-checked', 'true');
	await expect(depth).toHaveAttribute('aria-valuetext', pitchText);

	// Saved with the project: exported (every target's depth) and imported with Level's changed
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(project.data.synth.lfo.depths).toEqual({ pitch: pitchDepth, filter: filterDepth, pwm: 15, amp: 40, fm: 40 });
	project.data.synth.lfo.depths.amp = 70;
	project.projectId = 'lfo-depths';
	await importFiles(page, {
		name: 'lfo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
	});
	await expect(depth).toHaveAttribute('aria-valuetext', pitchText);
	await target('Level').click();
	await expect(depth).toHaveAttribute('aria-valuetext', '70% level');
	await target('Filter').click();
	await expect(depth).toHaveAttribute('aria-valuenow', String(filterDepth));
});

test('LFO rates are locked to the bar: 4 bars to 1/64, the cycle starts on bar 1, and the export dialog fits the loop to it', async ({ page }) => {
	const lfo = page.locator('.module.mod');
	const rate = lfo.getByRole('slider', { name: 'Rate' });
	const target = (name: string) => lfo.getByRole('radio', { name, exact: true });
	// No free rate, so no ⋯ menu on the LFO card any more
	await expect(lfo.getByRole('button', { name: 'Advanced options' })).toHaveCount(0);
	await expect(rate).toHaveAttribute('aria-valuetext', '1/8');
	await rate.focus();
	await page.keyboard.press('End');
	await expect(rate).toHaveAttribute('aria-valuetext', '1/64');
	await page.keyboard.press('Home');
	await expect(rate).toHaveAttribute('aria-valuetext', '4 bars');
	await page.keyboard.press('ArrowUp');
	await expect(rate).toHaveAttribute('aria-valuetext', '2 bars');

	// Playing at 300 BPM (a bar is 0.8 s): a 2-bar LFO (0.625 Hz) starts its cycle with bar 1
	// and again every 2 bars, on the bar line
	await page.evaluate(() => {
		const w = window as any;
		w.__lfoStarts = [];
		const orig = OscillatorNode.prototype.start;
		OscillatorNode.prototype.start = function (this: OscillatorNode, when = 0, ...rest: any[]) {
			if (this.frequency.value < 20) w.__lfoStarts.push({ when, hz: this.frequency.value, now: this.context.currentTime });
			return (orig as any).call(this, when, ...rest);
		};
	});
	await setTempo(page, 300);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => page.evaluate(() => (window as any).__lfoStarts.length), { timeout: 5000 }).toBeGreaterThanOrEqual(3);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const starts = (await page.evaluate(() => (window as any).__lfoStarts)) as { when: number; hz: number; now: number }[];
	// The first is the LFO starting up as Play is pressed; then one per 2 bars, from bar 1
	const synced = starts.filter((s) => s.when > 0);
	expect(synced.length).toBeGreaterThanOrEqual(2);
	for (const s of synced) expect(s.hz).toBeCloseTo(0.625, 6);
	for (let i = 1; i < synced.length; i++) expect(synced[i].when - synced[i - 1].when).toBeCloseTo(1.6, 3);

	// The export dialog: with the LFO moving the filter over 4 bars, a loop starts at 4 bars,
	// and a shorter one says it won't repeat smoothly, with a button to fix it
	await rate.focus();
	await page.keyboard.press('Home');
	await expect(target('Filter')).toHaveAttribute('aria-checked', 'true'); // the default since item 67, at depth 0
	await lfo.getByRole('slider', { name: 'Depth' }).focus();
	await page.keyboard.press('PageUp');
	await chooseFromFileMenu(page, 'Export audio…');
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	const bars = dialog.getByRole('group', { name: 'Bars' });
	await expect(bars.getByRole('button', { name: '4', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(dialog).not.toContainText("won't repeat smoothly");
	await bars.getByRole('button', { name: '1', exact: true }).click();
	await expect(dialog).toContainText("The LFO's cycle takes 4 bars, so a 1-bar loop won't repeat smoothly.");
	await dialog.getByRole('button', { name: 'Use 4 bars' }).click();
	await expect(bars.getByRole('button', { name: '4', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(dialog).not.toContainText("won't repeat smoothly");
	// With the tail there's no loop to repeat
	await bars.getByRole('button', { name: '2', exact: true }).click();
	await dialog.getByRole('button', { name: 'With tail' }).click();
	await expect(dialog).not.toContainText("won't repeat smoothly");
	await page.keyboard.press('Escape');

	// With RETRIG each note starts its own LFO, so any loop repeats smoothly
	await page.getByRole('switch', { name: 'LFO retrigger' }).click();
	await chooseFromFileMenu(page, 'Export audio…');
	await dialog.getByRole('button', { name: 'Loop' }).click();
	await bars.getByRole('button', { name: '1', exact: true }).click();
	await expect(dialog).not.toContainText("won't repeat smoothly");
});

// Imports a project with only step 1 on, at velocity `vel`, and optional velocity amounts
// The pitch of a steady tone from `fromS` to `toS` seconds into the file: its upward zero
// crossings, each placed between two samples, counted against the time from the first to the last
function wavPitchHz(bytes: Buffer, fromS: number, toS: number) {
	const { rate, samples } = wavSamples(bytes);
	const a = Math.round(fromS * rate), b = Math.min(samples.length, Math.round(toS * rate));
	const at: number[] = [];
	for (let i = a + 1; i < b; i++) {
		if (samples[i - 1] < 0 && samples[i] >= 0) at.push(i - 1 + samples[i - 1] / (samples[i - 1] - samples[i]));
	}
	return at.length < 2 ? 0 : ((at.length - 1) * rate) / (at[at.length - 1] - at[0]);
}

test('the tape pedal: AGE dulls and squeezes the sound and adds hiss, WOBBLE sways the pitch, in the export', async ({ page }) => {
	await setTempo(page, 80); // a bar is 3 s
	await turnOnPads(page, [0]);
	// Pad 1 loud and pad 9 soft, a bright wave with the filter open
	const exportWith = async (id: string, tape: Record<string, unknown> | null, change?: (d: any) => void) => {
		await importChanged(page, id, (d) => {
			const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
			lane.steps = lane.steps.map((_: boolean, i: number) => i === 0 || i === 8);
			lane.velocities = lane.velocities.map((_: number, i: number) => (i === 8 ? 0.25 : 1));
			lane.waveforms = lane.waveforms.map(() => 'sawtooth');
			d.selectedWaveform = 'sawtooth';
			d.synth.filter.cutoff = 10000;
			d.fx.tape = { enabled: !!tape, age: 0, wobble: 0, mode: 'tape', ...tape };
			change?.(d);
		});
		return exportWav(page);
	};
	const off = await exportWith('tape-off', null);
	// The aged one with its stems: the mix, and the sound without the tape's own noise
	await exportWith('tape-old', { age: 1 });
	const aged = unzip((await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, midi: false, oneShot: false, normalize: false })).bytes);
	const part = (name: string) => aged[Object.keys(aged).find((f) => f.endsWith(`_${name}.wav`))!];
	const old = part('mix');

	// A duller top: the saw changes less from sample to sample (the dry stem: under the hiss)
	expect(wavBrightness(part('dry'), 0.005, 0.2)).toBeLessThan(wavBrightness(off, 0.005, 0.2) * 0.75);
	// Saturation: the loud hit is squeezed and the soft one comes up, so they're closer. Measured
	// on the dry stem (PR 96): the saturation is one gain for the whole mix, so the dry stem has
	// it too, without the tape's random hiss, which sits on the soft hit's peak in the mix and
	// moved the mix's ratio between 3.24 and 3.67 from export to export (3.96 off), so the test
	// passed or failed by chance. The dry stem's is 3.59 every time: 9 % closer at AGE 1.
	const ratio = (b: Buffer) => wavWindow(b, 0, 0.4).peak / wavWindow(b, 1.5, 1.9).peak;
	expect(ratio(off)).toBeGreaterThan(3.5);
	expect(ratio(part('dry'))).toBeLessThan(ratio(off) * 0.95);
	expect(wavPeak(old)).toBeLessThan(1);
	// Hiss, between the hits (they've faded by then) and only with the pedal
	expect(wavWindow(off, 0.9, 1.4).rms).toBeLessThan(1e-4);
	const hiss = wavWindow(old, 0.9, 1.4).rms;
	expect(hiss).toBeGreaterThan(0.002);
	expect(hiss).toBeLessThan(0.03);
	// With its tail, the hiss goes with the bar: it fades within 1.5 s of its end
	const { frames, rate } = wavSamples(old);
	expect(frames / rate).toBeGreaterThan(3.5);
	expect(frames / rate).toBeLessThan(4.7);

	// AGE at 0 with the pedal on: next to nothing changes (its low-pass is up at 20 kHz), and
	// there's no hiss
	const fresh = await exportWith('tape-new', { age: 0 });
	expect(wavPeak(fresh) / wavPeak(off)).toBeGreaterThan(0.93);
	expect(wavPeak(fresh) / wavPeak(off)).toBeLessThan(1.07);
	expect(wavBrightness(fresh, 0.005, 0.2) / wavBrightness(off, 0.005, 0.2)).toBeGreaterThan(0.85);
	expect(wavWindow(fresh, 0.9, 1.4).rms).toBeLessThan(1e-4);

	// WOBBLE: a long, steady A5 holds its pitch without it and sways with it (about 1 % either
	// way for the tape's slow wow), as a tape does and as a record does
	const steady = (d: any) => {
		const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
		lane.steps = lane.steps.map((_: boolean, i: number) => i === 0);
		lane.waveforms = lane.waveforms.map(() => 'sine');
		lane.pitches = lane.pitches.map(() => 880);
		d.synth.envelope.decayMs = 2000;
	};
	const sway = (b: Buffer) => {
		const hz = [0.05, 0.3, 0.55, 0.8, 1.05, 1.3].map((t) => wavPitchHz(b, t, t + 0.2));
		return { spread: (Math.max(...hz) - Math.min(...hz)) / 880, mean: hz.reduce((x, y) => x + y, 0) / hz.length };
	};
	const still = sway(await exportWith('wobble-off', { wobble: 0 }, steady));
	expect(still.mean).toBeCloseTo(880, 0);
	expect(still.spread).toBeLessThan(0.0005);
	for (const mode of ['tape', 'vinyl']) {
		const moving = sway(await exportWith(`wobble-${mode}`, { wobble: 1, mode }, steady));
		expect(moving.spread, mode).toBeGreaterThan(0.008);
		expect(moving.spread, mode).toBeLessThan(0.04);
		expect(Math.abs(moving.mean - 880), mode).toBeLessThan(8);
	}
});

test('the tape pedal: its noise is a stem of its own and the stems still add up; a one-shot ends under the hiss', async ({ page }) => {
	await setTempo(page, 80);
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.fill('Tape');
	await name.press('Enter');
	await turnOnPads(page, [0, 4, 8, 12]);
	// Reverb (Pizz; the Snare preset until PR 136), noise and the delay: every stem has sound.
	// Not the overdrive: its curve turns silence into a small steady offset, which Chrome
	// renders differently from one render to the next (on main too), so with it on the stems
	// miss the mix by that much
	await pick(soundsBox(page), 'Pizz');
	await page.getByRole('button', { name: 'Toggle noise' }).click();
	await openPart(page, 'Pedals');
	await page.locator('.fx .footswitch').nth(0).click();

	const stemsOf = async (id: string, mode: string, ending: 'Loop' | 'With tail') => {
		await importChanged(page, id, (d) => { d.fx.tape = { enabled: true, age: 0.8, wobble: 0.7, mode }; });
		const zip = await exportAudio(page, { bars: 1, ending, mix: true, stems: true, midi: false, oneShot: true, oneShotNote: 'A2 (110 Hz)', normalize: true });
		const files = unzip(zip.bytes);
		const base = `${id}_80bpm_Amin_1bar${ending === 'Loop' ? '' : '-tail'}`;
		expect(Object.keys(files).sort()).toEqual([
			...['delay', 'dry', 'mix', 'noise', 'reverb', 'tape'].map((p) => `${base}_${p}.wav`), `${id}_oneshot_A2.wav`,
		].sort());
		// The stems add up to the mix, sample for sample, in both channels: the saturation
		// follows the whole mix, so each part gets the gain the mix got
		for (const ch of [0, 1]) {
			const mix = wavSamples(files[`${base}_mix.wav`], ch).samples;
			const stems = ['dry', 'delay', 'reverb', 'noise', 'tape'].map((p) => wavSamples(files[`${base}_${p}.wav`], ch).samples);
			let worst = 0;
			for (let i = 0; i < mix.length; i++) worst = Math.max(worst, Math.abs(stems.reduce((a, st) => a + st[i], 0) - mix[i]));
			expect(worst, `${id}, channel ${ch}`).toBeLessThan(1e-3);
			for (const st of stems) expect(st.length).toBe(mix.length);
		}
		return { files, base };
	};

	// Tape: the stem is a steady hiss. A loop is exactly the bar, hiss to its very end.
	const tape = await stemsOf('Tape-loop', 'tape', 'Loop');
	const hiss = tape.files[`${tape.base}_tape.wav`];
	expect(wavSamples(hiss).frames).toBe(wavSamples(hiss).rate * 3);
	const crest = (b: Buffer, to: number) => wavWindow(b, 0, to).peak / wavWindow(b, 0, to).rms;
	expect(wavWindow(hiss, 0, 3).rms).toBeGreaterThan(0.001);
	expect(crest(hiss, 3)).toBeLessThan(6);
	expect(wavWindow(hiss, 2.9, 3).rms).toBeGreaterThan(wavWindow(hiss, 0, 3).rms * 0.7);

	// Vinyl: crackle, mostly quiet with ticks standing out; with its tail it fades after the bar
	const vinyl = await stemsOf('Tape-tail', 'vinyl', 'With tail');
	const crackle = vinyl.files[`${vinyl.base}_tape.wav`];
	expect(crest(crackle, 3)).toBeGreaterThan(8);
	expect(wavWindow(crackle, 4.6, 9).peak).toBeLessThan(1e-4);

	// The one-shot: the hit with its hiss, cut where the hit has faded under it (not 6 s of
	// hiss), ending in a short fade
	const shot = tape.files['Tape-loop_oneshot_A2.wav'];
	const { frames, rate, samples } = wavSamples(shot);
	expect(frames / rate).toBeGreaterThan(0.2);
	expect(frames / rate).toBeLessThan(5.5);
	expect(Math.abs(samples[frames - 1])).toBeLessThan(1e-3);
	expect(wavWindow(shot, frames / rate - 0.2, frames / rate - 0.06).rms).toBeGreaterThan(1e-3);
});

// The plan's item 28: PHONE is the same slide switch as TAPE | VINYL, level with it; the rail's
// titles are short, and its Level and Pedals knobs pop up their value while turned
test("item 28: PHONE matches TAPE | VINYL; the rail's short titles and Level pop-up", async ({ page }) => {
	const sameSwitch = async (scope: Locator, what: string) => {
		const tapeLever = (await scope.locator('.mode-switch:not(.phone-switch) .ms-slot').boundingBox())!;
		const phoneLever = (await scope.locator('.phone-switch .ms-slot').boundingBox())!;
		expect(Math.abs(phoneLever.width - tapeLever.width), what).toBeLessThan(1);
		expect(Math.abs(phoneLever.height - tapeLever.height), what).toBeLessThan(1);
		expect(Math.abs(phoneLever.y - tapeLever.y), what).toBeLessThan(2);
		const tape = (await scope.getByRole('radio', { name: 'Tape' }).boundingBox())!;
		const word = (await scope.locator('.phone-switch .ms-on').boundingBox())!;
		expect(Math.abs(word.y - tape.y), what).toBeLessThan(2);
	};
	await openPart(page, 'Pedals');
	await page.getByRole('button', { name: 'Lo-fi pedal' }).first().click();
	const deck = page.locator('.ds-grid .tape-pedal.is-deck');
	await sameSwitch(deck, 'deck at 1600');
	const phone = deck.getByRole('switch', { name: 'Phone line' });
	await phone.click();
	await expect(phone).toHaveAttribute('aria-checked', 'true');
	await page.setViewportSize({ width: 1024, height: 900 });
	await page.getByRole('tab', { name: 'Effects' }).click();
	await sameSwitch(deck, 'deck at 1024');
	const box = (await deck.boundingBox())!;
	const sw = (await phone.boundingBox())!;
	expect(sw.x + sw.width).toBeLessThanOrEqual(box.x + box.width);
	await page.setViewportSize({ width: 1600, height: 1000 });

	// The rail: short titles
	const rail = page.locator('.machine-rail');
	await openPart(page, 'Song');
	await expect(rail.getByRole('switch', { name: 'Bass on' })).toHaveAttribute('title', 'Mute Bass');
	await expect(rail.getByRole('switch', { name: 'Bass FX' })).toHaveAttribute('title', 'FX on');
	await expect(rail.getByRole('switch', { name: 'Solo Bass' })).toHaveAttribute('title', 'Solo');
	// The Level knob shows its value while turned, and not after
	const level = rail.getByRole('slider', { name: 'Bass level' });
	const k = (await level.boundingBox())!;
	await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
	await page.mouse.down();
	await page.mouse.move(k.x + k.width / 2, k.y - 20, { steps: 5 });
	await expect(rail.locator('.mr-pop')).toHaveText(/^\d+%$/);
	await page.mouse.up();
	await expect(rail.locator('.mr-pop')).toHaveCount(0);
});

test("the lo-fi pedal's PHONE switch: 300 Hz–3.4 kHz in mono, in the export, its stems still adding up; saved, undone", async ({ page }) => {
	// The switch: beside TAPE | VINYL on the deck, greyed out while the pedal is off
	const deck = page.locator('.ds-grid .tape-pedal.is-deck');
	const phone = deck.getByRole('switch', { name: 'Phone line' });
	await openPart(page, 'Pedals');
	await expect(phone).toHaveAttribute('aria-checked', 'false');
	await expect(phone).toBeDisabled();
	await page.getByRole('button', { name: 'Lo-fi pedal' }).first().click();
	await expect(phone).toBeEnabled();
	const vinyl = (await deck.getByRole('radio', { name: 'Vinyl' }).boundingBox())!;
	const sw = (await phone.boundingBox())!;
	const box = (await deck.boundingBox())!;
	expect(sw.x).toBeGreaterThan(vinyl.x + vinyl.width - 1);
	expect(sw.x + sw.width).toBeLessThanOrEqual(box.x + box.width);
	await page.waitForTimeout(SETTLED);
	await phone.click();
	await expect(phone).toHaveAttribute('aria-checked', 'true');
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(saved.fx.tape.phone).toBe(true);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.waitForTimeout(SETTLED);
	await page.keyboard.press('Control+z');
	await expect(phone).toHaveAttribute('aria-checked', 'false');

	// The export: one hit, three unison voices spread wide (left and right differ), at A2
	// (110 Hz, under the band) or A5 (880 Hz, in it)
	await turnOnPads(page, [0]);
	const exportWith = async (id: string, on: boolean, hz: number) => {
		await importChanged(page, id, (d) => {
			const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
			lane.steps = lane.steps.map((_: boolean, i: number) => i === 0);
			lane.pitches = lane.pitches.map(() => hz);
			lane.waveforms = lane.waveforms.map(() => 'sine');
			d.selectedWaveform = 'sine';
			d.synth.unison = { ...d.synth.unison, enabled: true, voices: 3, detuneCents: 12, stereoSpread: 100 };
			d.fx.reverb = { ...d.fx.reverb, enabled: true, mix: 0.3 };
			d.fx.tape = { enabled: true, age: 0.5, wobble: 0, mode: 'tape', phone: on };
		});
		return unzip((await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, midi: false, oneShot: false, normalize: false })).bytes);
	};
	const part = (files: Record<string, Buffer>, name: string) => files[Object.keys(files).find((f) => f.endsWith(`_${name}.wav`))!];
	const level = (b: Buffer) => wavWindow(b, 0, 0.3).rms;
	const sides = (b: Buffer) => {
		const l = wavSamples(b, 0).samples, r = wavSamples(b, 1).samples;
		let worst = 0;
		for (let i = 0; i < l.length; i++) worst = Math.max(worst, Math.abs(l[i] - r[i]));
		return worst;
	};
	const lowOff = await exportWith('phone-low-off', false, 110);
	const lowOn = await exportWith('phone-low-on', true, 110);
	const highOff = await exportWith('phone-high-off', false, 880);
	const highOn = await exportWith('phone-high-on', true, 880);
	// Under the band it's all but gone (about 35 dB down at 110 Hz); in it, about as loud
	expect(level(part(lowOn, 'dry')) / level(part(lowOff, 'dry'))).toBeLessThan(0.1);
	const kept = level(part(highOn, 'dry')) / level(part(highOff, 'dry'));
	expect(kept).toBeGreaterThan(0.6);
	expect(kept).toBeLessThan(1.3);
	// Mono: the spread voices differ left and right without it, not with it
	expect(sides(part(highOff, 'dry'))).toBeGreaterThan(0.01);
	expect(sides(part(highOn, 'dry'))).toBeLessThan(1e-4);
	expect(sides(part(highOn, 'mix'))).toBeLessThan(1e-4);
	// Linear: the stems still add up to the mix, in both channels
	for (const ch of [0, 1]) {
		const mix = wavSamples(part(highOn, 'mix'), ch).samples;
		const stems = ['dry', 'reverb', 'tape'].map((p) => wavSamples(part(highOn, p), ch).samples);
		let worst = 0;
		for (let i = 0; i < mix.length; i++) worst = Math.max(worst, Math.abs(stems.reduce((a, st) => a + st[i], 0) - mix[i]));
		expect(worst, `channel ${ch}`).toBeLessThan(1e-3);
	}
});

test("the reverb pedal: three knobs and REV in PRE's corner; a project saved with PRE plays without it, and the stems still add up", async ({ page }) => {
	const pedal = page.locator('.ds-grid .reverb-pedal');
	await openPart(page, 'Pedals');
	// DECAY, MIX and TONE, no PRE (PR 126)
	await expect(pedal.getByRole('slider')).toHaveCount(3);
	await expect(pedal.getByRole('slider', { name: 'PRE' })).toHaveCount(0);
	// REV on the face, beside TONE, where PRE was: right of it, level with it
	const tone = (await pedal.getByRole('slider', { name: 'TONE' }).boundingBox())!;
	const rev = (await pedal.getByRole('switch', { name: 'Reverse reverb' }).boundingBox())!;
	const face = (await pedal.locator('.panel-top').boundingBox())!;
	expect(rev.x).toBeGreaterThan(tone.x + tone.width);
	expect(rev.x + rev.width).toBeLessThanOrEqual(face.x + face.width + 1);
	expect(Math.abs((rev.y + rev.height / 2) - (tone.y + tone.height / 2))).toBeLessThan(tone.height);

	// The export: one hit; a project saved with PRE at 1/8 (250 ms at 120 BPM) has its reverb
	// starting with the hit, as with Off; nothing about PRE is saved again
	await turnOnPads(page, [0]);
	const exportWith = async (id: string, preDivision: string) => {
		await importChanged(page, id, (d) => {
			d.transport.tempo = 120;
			d.fx.reverb = { enabled: true, mix: 0.5, decay: 1, tone: 0.6, preDivision, preDelay: preDivision === 'Off' ? 0 : 250 };
		});
		const files = unzip((await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, midi: false, oneShot: false, normalize: false })).bytes);
		const of = (part: string) => files[Object.keys(files).find((n) => n.endsWith(`_${part}.wav`))!];
		const onsetMs = (b: Buffer) => {
			const { rate, samples } = wavSamples(b);
			let peak = 0;
			for (const v of samples) peak = Math.max(peak, Math.abs(v));
			return (samples.findIndex((v) => Math.abs(v) > peak * 0.02) / rate) * 1000;
		};
		const mix = wavSamples(of('mix')).samples;
		const stems = ['dry', 'reverb'].map((p) => wavSamples(of(p)).samples);
		let worst = 0;
		for (let i = 0; i < mix.length; i++) worst = Math.max(worst, Math.abs(stems[0][i] + stems[1][i] - mix[i]));
		expect(worst, id).toBeLessThan(1e-3);
		return { dry: onsetMs(of('dry')), reverb: onsetMs(of('reverb')) };
	};
	const none = await exportWith('Pre-off', 'Off');
	const old = await exportWith('Pre-eighth', '1/8');
	expect(Math.abs(old.dry - none.dry)).toBeLessThan(1);
	expect(Math.abs(old.reverb - none.reverb)).toBeLessThan(5);
	const reverb = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.fx.reverb;
	expect('preDivision' in reverb || 'preDelay' in reverb).toBe(false);
});

test("REV on the reverb: its switch, SWELL's lengths, saved, one undo step; each swell rises into the next hit in the export (any machine's), and the stems still add up", async ({ page }) => {
	const pedal = page.locator('.ds-grid .reverb-pedal');
	const rev = pedal.getByRole('switch', { name: 'Reverse reverb' });
	const knob = pedal.getByRole('slider', { name: /^(DECAY|SWELL)$/ });
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.fx.reverb;
	await openPart(page, 'Pedals');
	await expect(rev).toBeDisabled();
	await expect(rev).toHaveAttribute('aria-checked', 'false');
	await page.waitForTimeout(SETTLED); // the opened project becomes the starting point
	await pedal.locator('.footswitch').click();
	await page.waitForTimeout(SETTLED);
	await expect(knob).toHaveAccessibleName('DECAY');
	await rev.click();
	await expect(rev).toHaveAttribute('aria-checked', 'true');
	// DECAY reads SWELL: Next hit, 1 step, 2 steps, 1 beat, 2 beats
	await expect(knob).toHaveAccessibleName('SWELL');
	await expect(knob).toHaveAttribute('aria-valuetext', 'Next hit');
	await page.waitForTimeout(SETTLED);
	await knob.focus();
	for (let i = 0; i < 3; i++) await knob.press('ArrowRight');
	await expect(knob).toHaveAttribute('aria-valuetext', '1 beat');
	await page.locator('body').click({ position: { x: 2, y: 2 } });
	await page.waitForTimeout(SETTLED);
	let reverb = await saved();
	expect([reverb.reverse, reverb.swell, reverb.decay]).toEqual([true, '1/4', 1.4]);
	await page.getByRole('button', { name: 'Undo', exact: true }).click(); // the length
	await expect(knob).toHaveAttribute('aria-valuetext', 'Next hit');
	await page.getByRole('button', { name: 'Undo', exact: true }).click(); // REV
	await expect(rev).toHaveAttribute('aria-checked', 'false');
	await expect(knob).toHaveAccessibleName('DECAY');

	// The export: hits on steps 1 and 5 at 120 BPM, so the first hit's swell lasts 0.5 s (to step
	// 5) and the second's 1.5 s (to the next bar's step 1)
	await turnOnPads(page, [0, 4]);
	const exportWith = async (id: string, reverse: boolean) => {
		await importChanged(page, id, (d) => {
			d.transport.tempo = 120;
			d.transport.swing = 0;
			d.fx.reverb = { enabled: true, mix: 0.4, decay: 1.4, tone: 0.6, reverse, swell: 'next' };
		});
		const files = unzip((await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, midi: false, oneShot: false, normalize: false })).bytes);
		const of = (part: string) => files[Object.keys(files).find((n) => n.endsWith(`_${part}.wav`))!];
		const mix = wavSamples(of('mix')).samples;
		const stems = ['dry', 'reverb'].map((p) => wavSamples(of(p)).samples);
		let worst = 0;
		for (let i = 0; i < mix.length; i++) worst = Math.max(worst, Math.abs(stems[0][i] + stems[1][i] - mix[i]));
		expect(worst, id).toBeLessThan(1e-3);
		return of('reverb');
	};
	const plain = await exportWith('Rev-off', false);
	const back = await exportWith('Rev-next', true);
	const rms = (b: Buffer, from: number, to: number) => wavWindow(b, from, to).rms;
	// The first swell rises until the second hit (0.5 s), the second until the bar's end (2 s)
	expect(rms(back, 0.4, 0.49)).toBeGreaterThan(rms(back, 0.02, 0.12) * 4);
	expect(rms(back, 1.85, 1.99)).toBeGreaterThan(rms(back, 0.7, 0.9) * 4);
	// …where the plain reverb decays
	expect(rms(plain, 0.4, 0.49)).toBeLessThan(rms(plain, 0.02, 0.12));
	// About as loud as the plain reverb, and never clipping
	expect(wavPeak(back)).toBeLessThan(1);
	expect(rms(back, 0, 2)).toBeGreaterThan(rms(plain, 0, 2) * 0.3);
	expect(rms(back, 0, 2)).toBeLessThan(rms(plain, 0, 2) * 3);

	// Every machine's hits time the swells (PR 126; until then only Rhythm's): Rhythm empty, the
	// Drums machine's Kick on steps 1 and 5 through the pedals. The Kick's swell rises into step 5
	// (0.5 s), as Rhythm's did; the stems (the reverb's and the Drums stem) still add up.
	await importDrums(page, 'Rev-drums', [[0, 4]], (d) => {
		d.transport.tempo = 120;
		d.transport.swing = 0;
		d.instruments.find((i: any) => i.name === 'synth-voice').steps = Array(16).fill(false);
		d.fx.reverb = { enabled: true, mix: 0.4, decay: 1.4, tone: 0.6, reverse: true, swell: 'next' };
	});
	const dfiles = unzip((await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, midi: false, oneShot: false, normalize: false })).bytes);
	const dof = (part: string) => dfiles[Object.keys(dfiles).find((n) => n.endsWith(`_${part}.wav`))!];
	const drumsRev = dof('reverb');
	expect(rms(drumsRev, 0.4, 0.49)).toBeGreaterThan(rms(drumsRev, 0.02, 0.12) * 4);
	expect(rms(drumsRev, 1.85, 1.99)).toBeGreaterThan(rms(drumsRev, 0.7, 0.9) * 4);
	{
		const mix = wavSamples(dof('mix')).samples;
		const stems = ['dry', 'reverb'].map((p) => wavSamples(dof(p)).samples);
		let worst = 0;
		for (let i = 0; i < mix.length; i++) worst = Math.max(worst, Math.abs(stems[0][i] + stems[1][i] - mix[i]));
		expect(worst).toBeLessThan(1e-3);
	}

	// Live: a short hit on step 1, then Stop before step 5. Its swell rises for the 0.5 s up to
	// where step 5 would be and stops there (the plain reverb would ring on)
	await importChanged(page, 'Rev-live', (d) => {
		d.transport.tempo = 120;
		d.synth.envelope.decayMs = 60;
		d.fx.reverb = { enabled: true, mix: 1, decay: 1.4, tone: 0.6, reverse: true, swell: 'next' };
	});
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(150);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.waitForTimeout(60);
	const rising = await page.evaluate(() => (window as any).__swingOver(230) as Promise<number>);
	await page.waitForTimeout(200);
	const after = await page.evaluate(() => (window as any).__swingOver(400) as Promise<number>);
	expect(rising).toBeGreaterThan(0.01);
	expect(after).toBeLessThan(rising / 3);
});

test('the tape pedal: on the panel, saved, one undo step a change, reset by File → New and a sound preset', async ({ page }) => {
	const tape = page.locator('.ds-grid .tape-pedal');
	const footswitch = tape.locator('.footswitch');
	const age = page.getByRole('slider', { name: 'AGE' });
	const wobble = page.getByRole('slider', { name: 'WOBBLE' });
	const mode = (name: string) => page.getByRole('radiogroup', { name: 'Tape or vinyl' }).getByRole('radio', { name, exact: true });
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.fx.tape;

	// It's the last pedal, off, with its knobs and switch greyed out
	await expect(page.locator('.ds-grid .fx-pair > *').last().locator('.tape-pedal')).toHaveCount(1);
	await expect(footswitch).toHaveAttribute('aria-pressed', 'false');
	await openPart(page, 'Pedals');
	await expect(age).toHaveAttribute('aria-disabled', 'true');
	await expect(mode('Vinyl')).toBeDisabled();
	expect(await saved()).toEqual({ enabled: false, age: 0.4, wobble: 0.3, mode: 'tape', phone: false });
	await page.waitForTimeout(SETTLED);

	await footswitch.click();
	await expect(footswitch).toHaveAttribute('aria-pressed', 'true');
	await expect(mode('Tape')).toHaveAttribute('aria-checked', 'true');
	await page.waitForTimeout(SETTLED);
	await mode('Vinyl').click();
	await expect(mode('Vinyl')).toHaveAttribute('aria-checked', 'true');
	await expect(mode('Tape')).toHaveAttribute('aria-checked', 'false');
	await page.waitForTimeout(SETTLED);
	await age.focus();
	await page.keyboard.press('End');
	await expect(age).toHaveAttribute('aria-valuetext', '100%');
	await wobble.focus();
	await page.keyboard.press('Home');
	await expect(wobble).toHaveAttribute('aria-valuetext', '0%');
	await page.waitForTimeout(SETTLED);
	expect(await saved()).toEqual({ enabled: true, age: 1, wobble: 0, mode: 'vinyl', phone: false });

	// The lever between the two words flips it
	await tape.locator('.mode-switch:not(.phone-switch) .ms-slot').click();
	await expect(mode('Tape')).toHaveAttribute('aria-checked', 'true');
	await page.waitForTimeout(SETTLED);

	// Undo: the lever, the knobs, then Vinyl, then the pedal itself
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	await undo.click();
	await expect(mode('Vinyl')).toHaveAttribute('aria-checked', 'true');
	await undo.click();
	await expect(age).toHaveAttribute('aria-valuetext', '40%');
	await expect(wobble).toHaveAttribute('aria-valuetext', '30%');
	await undo.click();
	await expect(mode('Tape')).toHaveAttribute('aria-checked', 'true');
	await undo.click();
	await expect(footswitch).toHaveAttribute('aria-pressed', 'false');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(footswitch).toHaveAttribute('aria-pressed', 'true');

	// A sound preset starts from the factory sound: the pedal goes off
	await openPart(page, 'Sound');
	await pick(soundsBox(page), 'Keys');
	await expect(footswitch).toHaveAttribute('aria-pressed', 'false');
	// And File → New
	await openPart(page, 'Pedals');
	await footswitch.click();
	await mode('Vinyl').click();
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(footswitch).toHaveAttribute('aria-pressed', 'false');
	await expect(mode('Tape')).toHaveAttribute('aria-checked', 'true');
	await expect(age).toHaveAttribute('aria-valuetext', '40%');
});

test('the tape pedal is last in the live path: its hiss plays while the pattern does, and the noise layer goes through it', async ({ page }) => {
	const swing = (ms: number) => page.evaluate((t) => (window as any).__swingOver(t) as Promise<number>, ms);
	const play = page.getByRole('button', { name: 'Play', exact: true });
	const stop = page.getByRole('button', { name: 'Stop', exact: true });
	const tape = page.locator('.ds-grid .tape-pedal');

	// No step is on: with the pedal off, playing is silent
	await play.click();
	expect(await swing(400)).toBeLessThan(1e-4);
	await stop.click();
	await page.waitForTimeout(3300); // the noise stays 1 s after Stop, then fades for 2

	// The pedal on, AGE at full: hiss while it plays, and the reels turn
	await openPart(page, 'Pedals');
	await tape.locator('.footswitch').click();
	await page.getByRole('slider', { name: 'AGE' }).focus();
	await page.keyboard.press('End');
	await expect(tape).not.toHaveClass(/\bturning\b/);
	await page.waitForTimeout(300);
	expect(await swing(300), 'no hiss while stopped').toBeLessThan(1e-4);
	await play.click();
	await expect(tape).toHaveClass(/\bturning\b/);
	await page.waitForTimeout(200);
	const hiss = await swing(500);
	expect(hiss).toBeGreaterThan(0.005);
	expect(hiss).toBeLessThan(0.2);
	// Vinyl crackles instead: ticks reach further than the surface noise under them
	await page.getByRole('radio', { name: 'Vinyl', exact: true }).click();
	await page.waitForTimeout(200);
	expect(await swing(1500)).toBeGreaterThan(0.01);
	// Stopped, the noise stays a moment, then goes
	await stop.click();
	await expect(tape).not.toHaveClass(/\bturning\b/);
	await page.waitForTimeout(3500);
	expect(await swing(400)).toBeLessThan(1e-4);

	// The pedal off again: nothing of it is left, and a note still reaches the speakers
	await tape.locator('.footswitch').click();
	await turnOnPads(page, [0, 4, 8, 12]);
	await play.click();
	const plain = await swing(1200);
	await stop.click();
	expect(plain).toBeGreaterThan(0.05);
	// On, the notes come through it (AGE at full squeezes and dulls them, never silences them)
	await tape.locator('.footswitch').click();
	await page.getByRole('radio', { name: 'Tape', exact: true }).click();
	await play.click();
	const aged = await swing(1200);
	await stop.click();
	expect(aged).toBeGreaterThan(0.05);
	expect(aged).toBeLessThan(2);
});

async function importOneStep(page: Page, vel: number, velocity?: Record<string, number>, change?: (data: any) => void) {
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	const lane = project.data.instruments.find((i: any) => i.name === 'synth-voice');
	lane.steps = lane.steps.map((_: boolean, i: number) => i === 0);
	lane.velocities = lane.velocities.map(() => vel);
	if (velocity) project.data.synth.velocity = velocity;
	change?.(project.data);
	project.projectId = `vel-${vel}-${Math.random().toString(36).slice(2, 8)}`;
	await importFiles(page, {
		name: 'vel.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
	});
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
}

// How bright a sound is, from `fromS` to `toS` seconds into the file: the RMS of its
// sample-to-sample change against its own RMS (a lower cutoff gives less change)
function wavBrightness(bytes: Buffer, fromS: number, toS: number) {
	const { rate, samples } = wavSamples(bytes);
	const a = Math.round(fromS * rate), b = Math.min(samples.length, Math.round(toS * rate));
	let sq = 0, dsq = 0;
	for (let i = a + 1; i < b; i++) { sq += samples[i] ** 2; dsq += (samples[i] - samples[i - 1]) ** 2; }
	return Math.sqrt(dsq / Math.max(sq, 1e-12));
}

test('VEL switch: only Filter has one; it makes a soft step darker, and is saved', async ({ page }) => {
	// A saw through a 2 kHz filter, one soft step (25 %)
	await importOneStep(page, 0.25, undefined, (data) => {
		data.selectedWaveform = 'sawtooth';
		data.instruments.find((i: any) => i.name === 'synth-voice').waveforms = Array(16).fill('sawtooth');
		data.synth.filter = { ...data.synth.filter, enabled: true, cutoff: 2000 };
	});
	const plain = wavBrightness(await exportWav(page), 0.01, 0.15);
	// The imported project's first moments are its undo starting point (useUndoHistory's
	// SETTLE_MS after ProjectSync's SYNC_MS); the export above takes about as long, so a click
	// right after it could land in that starting point, leaving nothing to undo
	await page.waitForTimeout(600);

	// Envelope's, Pitch's and Noise's switches are gone (PR 67): only Filter's is left
	for (const name of ['Decay', 'the pitch sweep', 'the noise']) {
		await expect(page.getByRole('switch', { name: `Velocity shapes ${name}` })).toHaveCount(0);
	}
	const sw = page.getByRole('switch', { name: 'Velocity shapes Cutoff' });
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	await expect(sw).toHaveAttribute('title', 'Softer steps are darker');

	// On: +75 %, so the soft step's cutoff falls about an octave
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled(); // recorded as a step
	// A soft step is on, so no note about full velocity
	await expect(page.getByRole('status').filter({ hasText: 'full velocity' })).toHaveCount(0);

	const routed = wavBrightness(await exportWav(page), 0.01, 0.15);
	expect(routed).toBeLessThan(plain * 0.85);
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.velocity;
	expect(await saved()).toEqual({ decay: 0, cutoff: 75, pitchEnv: 0, noise: 0 });

	// Off again, and Undo brings it back
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	expect(await saved()).toEqual({ decay: 0, cutoff: 0, pitchEnv: 0, noise: 0 });
	await page.waitForTimeout(600);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(sw).toHaveAttribute('aria-checked', 'true');
});

test('VEL switch: amounts with no switch any more load as 0; at full velocity a note says so and Humanize glows', async ({ page }) => {
	// A project saved before PR 67, with Decay, pitch and noise amounts: they'd play with no
	// switch to show or undo them, so they load as 0, and the soft step sounds as without them
	await importOneStep(page, 0.25);
	const plain = wavSoundMs(await exportWav(page));
	await importOneStep(page, 0.25, { decay: 75, cutoff: 0, pitchEnv: 40, noise: 75 });
	expect(wavSoundMs(await exportWav(page))).toBeCloseTo(plain, -1);
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.velocity;
	expect(saved).toEqual({ decay: 0, cutoff: 0, pitchEnv: 0, noise: 0 });

	// A saved cutoff amount lights the switch; a click turns it off
	await importOneStep(page, 1, { decay: 0, cutoff: 40, pitchEnv: 0, noise: 0 });
	const sw = page.getByRole('switch', { name: 'Velocity shapes Cutoff' });
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'false');

	// Every step at full velocity, so nothing can change yet: say so, and point at Humanize
	await sw.click();
	await expect(page.getByRole('status').filter({ hasText: 'Every step is at full velocity: try Humanize' })).toBeVisible();
	await expect(page.locator('.pt-section.pt-nudged')).toHaveCount(1);
	await expect(page.locator('.pt-section.pt-nudged')).toHaveCount(0, { timeout: 4000 });
	await expect(page.getByRole('status').filter({ hasText: 'full velocity' })).toHaveCount(0, { timeout: 4000 });
});

test("Pattern Tools' octave arrows move every pad; no Active Pads Only toggle (PR 98)", async ({ page }) => {
	const pitches = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'))
		.data.instruments.find((i: any) => i.name === 'synth-voice').pitches as number[];
	await expect(page.locator('.pattern-tools').getByRole('button', { name: 'Active Pads Only' })).toHaveCount(0);
	await turnOnPads(page, [0]);
	const before = await pitches();

	// The pad that's on and the ones that are off alike
	await openPart(page, 'Compose');
	await page.getByRole('button', { name: 'Octave up' }).click();
	let after = await pitches();
	expect(after[0]).toBeCloseTo(before[0] * 2, 3);
	expect(after[1]).toBeCloseTo(before[1] * 2, 3);
	await page.getByRole('button', { name: 'Octave down' }).click();
	after = await pitches();
	expect(after[0]).toBeCloseTo(before[0], 3);
	expect(after[1]).toBeCloseTo(before[1], 3);
});

test("the Noise card's Accents puts noise on the pattern's loudest hits; Halftime and Breaks are patterns", async ({ page }) => {
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const marked = (mask: boolean[]) => mask.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
	const noise = page.getByRole('button', { name: 'Toggle noise' });
	await noise.click();
	const card = page.locator('.module.noise');

	// Tresillo's accents are its first and fifth hits (steps 1 and 9), where Backbeat's 5 and 13
	// had no hit at all
	await pick(patternsBox(page), 'Tresillo');
	await card.getByRole('button', { name: 'Accents' }).click();
	expect(marked((await saved()).synth.noise.mask)).toEqual([0, 8]);

	// The new patterns: Breaks' snares (an octave up) on beats 2 and 4, Halftime's on beat 3;
	// Accents follows them
	for (const [name, accents] of [['Breaks', [0, 4, 12]], ['Halftime', [0, 8]]] as const) {
		await pick(patternsBox(page), name);
		await expect(shown(patternsBox(page))).toHaveText(name);
		await card.getByRole('button', { name: 'Accents' }).click();
		expect(marked((await saved()).synth.noise.mask), name).toEqual(accents);
	}
	await patternsBox(page).getByRole('button', { name: /^Pattern: / }).click();
	await expect(patternsBox(page).getByRole('option', { name: 'Offbeat' })).toHaveCount(0);
	await expect(patternsBox(page).getByRole('option', { name: 'Broken' })).toHaveCount(0);
});

test("a Noise pad button turns the card on; Backbeat and Offbeats, with a note when their steps are off", async ({ page }) => {
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const marked = (mask: boolean[]) => mask.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
	const ribbon = page.getByRole('button', { name: 'Toggle noise' });
	const card = page.locator('.module.noise');
	const note = card.locator('.mask-note');
	const led = () => ribbon.locator('.noise-ribbon-led').evaluate((el) => getComputedStyle(el).backgroundColor);
	await page.waitForTimeout(SETTLED); // the opened project becomes the starting point

	// Every 4 and Random made way for Backbeat and Offbeats; the ribbon's LED is dark while off
	await expect(card.locator('.mask-stack').getByRole('button'))
		.toHaveText(['Every 2', 'Backbeat', 'Offbeats', 'Accents', 'Invert', 'All']);
	await expect(ribbon).toHaveAttribute('aria-pressed', 'false');
	const ledOff = await led();
	const size = await card.boundingBox();

	// A pad button while the card is off: the card comes on with it (before, nothing was heard).
	// No step is on yet, so a note says why there's still nothing to hear; the card stays its size.
	await card.getByRole('button', { name: 'Backbeat' }).click();
	await expect(ribbon).toHaveAttribute('aria-pressed', 'true');
	expect(await led()).not.toBe(ledOff);
	await expect(note).toHaveText('Those steps are off');
	expect(await card.boundingBox()).toEqual(size);
	let data = await saved();
	expect(data.synth.noise.enabled).toBe(true);
	expect(marked(data.synth.noise.mask)).toEqual([4, 12]); // beats 2 and 4: pads 5 and 13

	// One undo step: the card off again, noise back on every pad
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(ribbon).toHaveAttribute('aria-pressed', 'false');
	data = await saved();
	expect(data.synth.noise.enabled).toBe(false);
	expect(marked(data.synth.noise.mask)).toHaveLength(16);

	// With pad 5 on: Backbeat has a hit to play on, so no note; Offbeats (pads 3, 7, 11, 15) hasn't
	await turnOnPads(page, [4]);
	await card.getByRole('button', { name: 'Backbeat' }).click();
	await expect(ribbon).toHaveAttribute('aria-pressed', 'true');
	await expect(note).toHaveCount(0);
	await card.getByRole('button', { name: 'Offbeats' }).click();
	await expect(note).toHaveText('Those steps are off');
	expect(marked((await saved()).synth.noise.mask)).toEqual([2, 6, 10, 14]);

	// Invert after All leaves no pad with noise, and says so
	await card.getByRole('button', { name: 'All' }).click();
	await expect(note).toHaveCount(0);
	await card.getByRole('button', { name: 'Invert' }).click();
	await expect(note).toHaveText('No pad has noise now');
	expect(marked((await saved()).synth.noise.mask)).toEqual([]);
});

test('starting new projects does not leave old keyboard listeners behind', async ({ page }) => {
	const listeners = () => page.evaluate(() => (window as any).__keydown.length as number);
	const start = await listeners();
	for (let i = 0; i < 3; i++) {
		await chooseFromFileMenu(page, 'New');
		// The menu closes once the new project has been created
		await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
		await openPart(page, 'Compose');
		await expect(page.getByRole('button', { name: /^Generate (melody|arpeggio)$/ })).toBeVisible();
	}
	await page.waitForTimeout(500);
	expect(await listeners()).toBe(start);
});

// --- Project file check (replaced zod) -----------------------------------------------------

test('a project imported right after File → New keeps its name and counts as saved', async ({ page }) => {
	// Make New's save to IndexedDB finish late, after the import's: the order that made the
	// export test fail now and then on GitHub
	await page.evaluate(() => {
		const w = window as any;
		w.__delayNextWrite = true;
		const orig = IDBTransaction.prototype.addEventListener;
		(IDBTransaction.prototype as any).addEventListener = function (type: string, fn: any, ...rest: any[]) {
			if (type === 'complete' && this.mode === 'readwrite' && (w.__delayNextWrite || this.__delayed)) {
				w.__delayNextWrite = false;
				this.__delayed = true;
				return orig.call(this, type, (e: Event) => setTimeout(() => fn(e), 500), ...rest);
			}
			return orig.call(this, type, fn, ...rest);
		};
	});
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	await chooseFromFileMenu(page, 'New');
	await importFiles(page, {
		name: 'Imported Name.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ ...project, meta: { ...project.meta, name: 'Imported Name' } })),
	});
	await page.waitForTimeout(1000); // until New's delayed save has finished
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Imported Name');
	await expect(page.locator('.pc-dot')).not.toHaveClass(/\bunsaved\b/);
});

test('refuses a broken project file with a message, and keeps the current pattern', async ({ page }) => {
	await turnOnPads(page, [0, 4]);
	const name = page.getByRole('textbox', { name: 'Project name' });
	const nameBefore = await name.inputValue();
	const alerts: string[] = [];
	page.on('dialog', (d) => { alerts.push(d.message()); void d.accept(); });
	const consoleErrors: string[] = [];
	page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

	// Every pad on, but one field has the wrong type, so none of it may be loaded
	const lane = {
		name: 'synth-voice', label: 'Synth', type: 'synth', isCustom: false, muted: 'no',
		channelVolume: 0.5, steps: Array(16).fill(true), velocities: Array(16).fill(1),
	};
	await importFiles(page, {
		name: 'Broken.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ version: 2, data: { instruments: [lane] } })),
	});
	// (the two pads aren't saved, so it asks first; yes)
	await expect.poll(() => alerts).toEqual(['“Untitled” has changes that aren\'t saved. Open “Broken.json” anyway?', 'Import failed: invalid or unsupported file.']);
	expect(consoleErrors.join('\n')).toContain('instruments[0].muted');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(2);
	await expect(name).toHaveValue(nameBefore);
});

test('a saved project that fails the check is not opened, with a message, and Save still works', async ({ page }) => {
	const alerts: string[] = [];
	page.on('dialog', (d) => { alerts.push(d.message()); void d.dismiss(); });
	// The project with this id in IndexedDB (its name), or null
	const savedName = (id: string) => page.evaluate((id) => new Promise((resolve) => {
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const get = req.result.transaction('projects').objectStore('projects').get(id);
			get.onsuccess = () => resolve(get.result?.meta?.name ?? null);
			get.onerror = () => resolve(null);
		};
		req.onerror = () => resolve(null);
	}), id);

	// A saved project with a wrongly typed field, opened last
	await page.evaluate(() => new Promise<void>((resolve, reject) => {
		const lane = {
			name: 'synth-voice', label: 'Synth', type: 'synth', isCustom: false, muted: 'no',
			channelVolume: 0.5, steps: Array(16).fill(true), velocities: Array(16).fill(1),
		};
		const row = {
			version: 2, projectId: 'broken-1',
			meta: { name: 'Broken Song', createdAt: 1, updatedAt: Date.now() },
			data: { instruments: [lane] },
		};
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const tx = req.result.transaction('projects', 'readwrite');
			tx.objectStore('projects').put(row);
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
		};
		req.onerror = () => reject(req.error);
	}));
	await page.evaluate(() => localStorage.setItem('ewave-studio2:lastProjectId', 'broken-1'));

	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	await expect.poll(() => alerts).toEqual([
		"\"Broken Song\" couldn't be opened: it is damaged, or this version of the app can't read it. A new project was started instead.",
	]);
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(0); // none of it was loaded
	const lastId = () => page.evaluate(() => localStorage.getItem('ewave-studio2:lastProjectId'));
	expect(await lastId()).not.toBe('broken-1');

	// Save works in the new project
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.fill('Rescued');
	await name.press('Enter');
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+s');
	const newId = (await lastId())!;
	await expect.poll(() => savedName(newId)).toBe('Rescued');
	expect(await savedName('broken-1')).toBe('Broken Song'); // the broken record is left alone

	// Choosing it from File → Open gives the same message and keeps the current project
	await page.getByRole('button', { name: 'File ▾' }).click();
	await page.getByRole('button', { name: 'Open ▸' }).hover(); // the submenu opens on hover
	await page.getByRole('menuitem', { name: /Broken Song/ }).click();
	await expect.poll(() => alerts.length).toBe(2);
	expect(alerts[1]).toBe(
		"\"Broken Song\" couldn't be opened: it is damaged, or this version of the app can't read it. Your current project is unchanged.",
	);
	await expect(name).toHaveValue('Rescued');
	expect(await lastId()).toBe(newId);
});

// A change counts as one undo step once the settings have stayed the same this long
// (SETTLE_MS in src/composables/useUndoHistory.ts), plus a margin
const SETTLED = 700;

test('undo and redo step through changes; a knob drag is one step', async ({ page }) => {
	const undoBtn = page.getByRole('button', { name: 'Undo', exact: true });
	const redoBtn = page.getByRole('button', { name: 'Redo', exact: true });
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	const selected = page.locator('.pad-row .padTEST.selected');
	await page.waitForTimeout(SETTLED); // the opened project becomes the starting point
	await expect(undoBtn).toBeDisabled();
	await expect(redoBtn).toBeDisabled();

	await turnOnPads(page, [0]);
	await page.waitForTimeout(SETTLED);
	await turnOnPads(page, [4]);
	await page.waitForTimeout(SETTLED);

	// Dragging a knob changes the tempo many times, but it's one step
	const box = (await tempo.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	for (let i = 1; i <= 8; i++) {
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - i * 8);
		await page.waitForTimeout(100); // longer than the whole drag would be without the pointer rule
	}
	await page.waitForTimeout(SETTLED); // still held: nothing is recorded yet
	await page.mouse.up();
	const dragged = Number(await tempo.getAttribute('aria-valuenow'));
	expect(dragged).toBeGreaterThan(120);
	await expect(undoBtn).toBeEnabled();

	// Undo right away, before the drag has settled: it still goes back past the whole drag
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+z');
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');
	await expect(selected).toHaveCount(2);
	await undoBtn.click();
	await expect(selected).toHaveCount(1);
	await page.keyboard.press('Control+z');
	await expect(selected).toHaveCount(0);
	await expect(undoBtn).toBeDisabled();

	// Redo with the button, Ctrl+Shift+Z and Ctrl+Y
	await redoBtn.click();
	await expect(selected).toHaveCount(1);
	await page.keyboard.press('Control+Shift+z');
	await expect(selected).toHaveCount(2);
	await page.keyboard.press('Control+y');
	await expect(tempo).toHaveAttribute('aria-valuenow', String(dragged));
	await expect(redoBtn).toBeDisabled();

	await page.keyboard.press('Control+z');
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');
	await page.waitForTimeout(SETTLED);
	await expect(redoBtn).toBeEnabled();

	// A new change after undo drops what could be redone
	await turnOnPads(page, [8]);
	await page.waitForTimeout(SETTLED);
	await expect(redoBtn).toBeDisabled();
	await page.keyboard.press('Control+z');
	await expect(selected).toHaveCount(2);
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');

	// Undo changes the project, so the unsaved dot shows
	await expect(page.locator('.pc-dot')).toHaveClass(/\bunsaved\b/);
});

test('after an undo, its follow-up changes (the synced delay time) keep redo available', async ({ page }) => {
	// Undoing a tempo change also moves the synced delay time (followDelaySync). That
	// follow-up is part of the undo, so redo must stay available.
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await page.waitForTimeout(SETTLED);
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await tempo.focus();
	await page.keyboard.press('ArrowUp');
	await expect(tempo).toHaveAttribute('aria-valuenow', '121');
	await page.waitForTimeout(SETTLED);

	await page.keyboard.press('Control+z');
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');
	await page.waitForTimeout(SETTLED);
	const redoBtn = page.getByRole('button', { name: 'Redo', exact: true });
	await expect(redoBtn).toBeEnabled();
	await redoBtn.click();
	await expect(tempo).toHaveAttribute('aria-valuenow', '121');
});

test('Ctrl+Z in the project name box undoes typing, not the pattern', async ({ page }) => {
	await page.waitForTimeout(SETTLED);
	await turnOnPads(page, [0]);
	await page.waitForTimeout(SETTLED);
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.click();
	await page.keyboard.type('abc');
	await page.keyboard.press('Control+z');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
});

test('opening another project starts a fresh undo history', async ({ page }) => {
	const undoBtn = page.getByRole('button', { name: 'Undo', exact: true });
	await page.waitForTimeout(SETTLED);
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	await turnOnPads(page, [0, 1]);
	await page.waitForTimeout(SETTLED);
	await expect(undoBtn).toBeEnabled();

	project.data.instruments.find((i: any) => i.name === 'synth-voice').steps[5] = true;
	await importFiles(page, {
		name: 'Other.json',
		mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ ...project, meta: { name: 'Other' } })),
	});
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
	await page.waitForTimeout(SETTLED);
	await expect(undoBtn).toBeDisabled();
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+z');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
});

// --- Presets ---------------------------------------------------------------------------------

// Leaf values of an object by path ("synth.filter.cutoff"), and reading one back
const flatten = (o: any, path = ''): Record<string, unknown> =>
	o !== null && typeof o === 'object' && !Array.isArray(o)
		? Object.assign({}, ...Object.keys(o).map((k) => flatten(o[k], path ? `${path}.${k}` : k)))
		: { [path]: o };
const valueAt = (o: any, path: string) => path.split('.').reduce((v, k) => v?.[k], o);

test('presets set the sound but not the pattern, light up, and are one undo step each', async ({ page }) => {
	const projectData = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const lit = shown(soundsBox(page));
	// The list, opened from the stepper's name: the six, in order
	await soundsBox(page).getByRole('button', { name: /^Sound: / }).click();
	await expect(soundsBox(page).getByRole('option')).toHaveText(PRESETS.map((p) => p.label));
	await page.keyboard.press('Escape');
	await expect(soundsBox(page).getByRole('listbox')).toHaveCount(0);

	// A pattern, and a tempo of its own
	await page.waitForTimeout(SETTLED);
	await turnOnPads(page, [0, 4, 9]);
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await tempo.focus();
	await page.keyboard.press('ArrowUp');
	await expect(tempo).toHaveAttribute('aria-valuenow', '121');
	await page.waitForTimeout(SETTLED);
	await expect(lit).toHaveText('—');
	const before = await projectData();
	const pattern = (d: any) => ({
		transport: d.transport, melody: d.melody, tuning: d.synth.tuning, noiseMask: d.synth.noise.mask,
		lanes: d.instruments.map(({ waveforms, ...lane }: any) => lane),
	});

	for (const p of PRESETS) {
		await pick(soundsBox(page), p.label);
		await expect(lit).toHaveText(p.label);
		await page.waitForTimeout(SETTLED);
		// Still named once the panels have followed the new settings: none rounded one away
		await expect(lit).toHaveText(p.label);
		const data = await projectData();
		for (const [path, value] of Object.entries(flatten({ synth: p.synth ?? {}, fx: p.fx ?? {} }))) {
			expect(valueAt(data, path), `${p.id}: ${path}`).toEqual(value);
		}
		expect(data.selectedWaveform).toBe(p.wave);
		expect(new Set(data.instruments.find((i: any) => i.name === 'synth-voice').waveforms)).toEqual(new Set([p.wave]));
		expect(pattern(data), `${p.id} keeps the pattern`).toEqual(pattern(before));
		// The delay time stays the division at this tempo
		expect(data.fx.delay.time).toBeCloseTo((60 / 121) * 0.75, 6);
	}
	// What the last preset (Bell) doesn't set is back at its default, though Acid set it
	const bell = await projectData();
	expect(bell.fx.drive.enabled).toBe(false);
	expect(bell.synth.lfo).toMatchObject({ target: 'filter', depth: 0 });
	expect(bell.synth.filter).toMatchObject({ resonance: 0.5, envAmount: 0 });

	// The sound plays
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const swing = await page.evaluate(() => (window as any).__swingOver(800) as Promise<number>);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(swing).toBeGreaterThan(0.01);

	// Turning a sound knob unlights it; undo lights it again, and each preset is one step
	const cutoff = page.getByRole('slider', { name: 'Cutoff', exact: true });
	await cutoff.focus();
	await page.keyboard.press('ArrowUp');
	await expect(lit).toHaveText('—');
	await page.waitForTimeout(SETTLED);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+z');
	await expect(lit).toHaveText('Bell');
	await page.keyboard.press('Control+z');
	await expect(lit).toHaveText('Acid');
	await page.keyboard.press('Control+y');
	await expect(lit).toHaveText('Bell');

	// The arrows step through them, round the ends, from the one named
	await soundsBox(page).getByRole('button', { name: 'Next sound', exact: true }).click();
	await expect(lit).toHaveText(PRESETS[0].label);
	await soundsBox(page).getByRole('button', { name: 'Previous sound', exact: true }).click();
	await expect(lit).toHaveText('Bell');
});

test('item 50: the presets in their sections\' headers, on one line; the display where the boxes were; Roll a song between REC and Play, over the pads', async ({ page }) => {
	const machines = ['Synth', 'Bass', 'Drums', 'Drift'];
	for (const width of [1600, 1280, 1200, 1100, 900, 820, 720, 390]) {
		await page.setViewportSize({ width, height: 900 });
		const at = `${width} px`;
		await openPart(page, 'Sound');
		for (const machine of machines) {
			await showKey(page, machine).click();
			const sound = page.getByRole('group', { name: `Sound presets · ${machine}`, exact: true });
			const pattern = page.getByRole('group', { name: `Pattern presets · ${machine}`, exact: true });
			// Each in the header of the section it changes, with its dice
			await expect(page.locator('.ds-sound-head').getByRole('group', { name: `Sound presets · ${machine}` }), at).toHaveCount(1);
			await expect(page.locator('.step-sequencer-subheader').getByRole('group', { name: `Pattern presets · ${machine}` }), at).toHaveCount(1);
			await expect(sound.getByRole('button', { name: `Random ${machine} sound`, exact: true })).toBeVisible();
			await expect(pattern.getByRole('button', { name: `Random ${machine} pattern`, exact: true })).toBeVisible();
			const m = await page.evaluate(() => {
				const lines = (head: Element, sel: string) => {
					const ys = [...head.querySelectorAll(sel)].filter((e) => e.getClientRects().length)
						.map((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }).sort((x, y) => x - y);
					let n = 0, last = -99;
					for (const y of ys) { if (y - last > 6) n++; last = y; }
					return n;
				};
				const right = (head: Element) => Math.max(...[...head.querySelectorAll('*')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().right));
				const steps = document.querySelector('.step-sequencer-subheader')!, sound = document.querySelector('.ds-sound-head')!;
				return {
					stepLines: lines(steps, '.ps, .repeat-brush, .steps-reset, h2'), soundLines: lines(sound, '.ps, .keep-drum, h2'),
					stepOver: right(steps) - steps.getBoundingClientRect().right, soundOver: right(sound) - sound.getBoundingClientRect().right,
					stepsH: document.querySelector('.ds-steps')!.getBoundingClientRect().height,
					soundH: document.querySelector('.ds-sound')!.getBoundingClientRect().height,
				};
			});
			expect(m.stepOver, `${at} ${machine}: nothing past the Step Sequencer header's end`).toBeLessThanOrEqual(1);
			expect(m.soundOver, `${at} ${machine}: nothing past the Sound header's end`).toBeLessThanOrEqual(1);
			if (width >= 720) {
				// One line, as on a piece of hardware; no card grows (the steppers are no taller than the caps)
				expect(m.stepLines, `${at} ${machine}: the Step Sequencer header on one line`).toBe(1);
				expect(m.soundLines, `${at} ${machine}: the Sound header on one line`).toBe(1);
				expect(Math.round(m.stepsH), at).toBe(width >= 1200 ? 326 : 321); // room for the instruments' four keys beside them (item 83)
				if (width >= 1200) expect(Math.round(m.soundH), at).toBe(379);
			}
		}
		// The longest names fit their windows
		await showKey(page, 'Synth').click();
		await pick(patternsBox(page), 'Bassline');
		await showKey(page, 'Drums').click();
		await pick(page.getByRole('group', { name: 'Pattern presets · Drums', exact: true }), 'Backbeat');
		expect(await page.locator('.step-sequencer-subheader .ps-name').evaluate((e) => e.scrollWidth <= e.clientWidth), at).toBe(true);
		await showKey(page, 'Synth').click();
		expect(await page.locator('.step-sequencer-subheader .ps-name').evaluate((e) => e.scrollWidth <= e.clientWidth), at).toBe(true);

		const t = await page.evaluate(() => {
			const rect = (el: Element | null) => {
				if (!el) return null;
				const b = el.getBoundingClientRect();
				return { left: b.left, right: b.right, top: b.top, bottom: b.bottom, height: b.height };
			};
			const keys = (sel: string) => {
				const tk = document.querySelector(sel);
				if (!tk) return null;
				return [...tk.querySelectorAll('.tk-key')].map((k) => k.getAttribute('aria-label'));
			};
			const logo = document.querySelector('.topbar-home');
			return {
				card: rect(document.querySelector('.ds-transport')), rail: rect(document.querySelector('.ds-rail')),
				display: rect(document.querySelector('.ds-transport .sd')),
				swing: rect(document.querySelector('.transport-knobs')!.children[2]),
				railKeys: keys('.ds-rail .tk'), keys: keys('.ds-transport .tk'),
				logo: logo && getComputedStyle(logo).display !== 'none' ? rect(logo) : null,
				file: rect([...document.querySelectorAll('.pc-btn')].find((b) => b.textContent!.includes('File'))!),
				pageScrolls: document.documentElement.scrollWidth > window.innerWidth,
			};
		});
		expect(t.pageScrolls, `${at}: no sideways scroll`).toBe(false);
		expect(t.display!.left, at).toBeGreaterThanOrEqual(t.card!.left);
		expect(t.display!.right, at).toBeLessThanOrEqual(t.card!.right);
		expect(t.display!.bottom, at).toBeLessThanOrEqual(t.card!.bottom);
		// REC, Roll a song and Play in the same row (in the rail from 1200 px, items 32 to 83)
		expect(t.keys, at).toEqual(['Record a take', 'Roll a song', 'Play']);
		expect(t.railKeys, at).toBeNull();
		if (width >= 1200) {
			// After Swing; the row no taller than the knobs need
			expect(t.display!.left, at).toBeGreaterThan(t.swing!.right);
			expect(t.card!.height, at).toBeLessThan(130);
		} else {
			// A row of its own in the card, with the keys: at the card's top beside the rail
			// (720–1199 px, item 71's 9B: the empty band over Volume, Tempo and Swing closed), under
			// the knobs on a phone's width
			if (width >= 720) expect(t.display!.bottom, at).toBeLessThan(t.swing!.top);
			else expect(t.display!.top, at).toBeGreaterThan(t.swing!.bottom);
			// Beside the rail (720–1199 px), the card as tall as the rail
			if (width >= 720) expect(Math.abs(t.card!.height - t.rail!.height), at).toBeLessThanOrEqual(1);
		}
		// The logo sits at the top bar's left end, before File (hidden on phones)
		if (width >= 576) expect(t.logo!.right, at).toBeLessThanOrEqual(t.file!.left);
		else expect(t.logo, at).toBeNull();
	}
});

// Contrast between an element's text and what's behind it, from a screenshot of just the
// text (not the whole element, whose rounded corners could show something else): the
// background is the most common shade (the median), the text the shade farthest from it.
// WCAG contrast ratio, 1 (invisible) to 21 (black on white).
async function textContrast(page: Page, text: ReturnType<Page['locator']>) {
	const clip = await text.evaluate((el) => {
		const range = document.createRange();
		range.selectNodeContents(el);
		const r = range.getBoundingClientRect();
		return { x: r.left, y: r.top, width: r.width, height: r.height };
	});
	const png = (await page.screenshot({ clip })).toString('base64');
	return page.evaluate(async (b64) => {
		const img = new Image();
		img.src = `data:image/png;base64,${b64}`;
		await img.decode();
		const canvas = document.createElement('canvas');
		canvas.width = img.width;
		canvas.height = img.height;
		const ctx = canvas.getContext('2d')!;
		ctx.drawImage(img, 0, 0);
		const px = ctx.getImageData(0, 0, img.width, img.height).data;
		const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
		const lum: number[] = [];
		for (let i = 0; i < px.length; i += 4) lum.push(0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]));
		lum.sort((a, b) => a - b);
		const bg = lum[Math.floor(lum.length / 2)];
		const fg = bg - lum[0] > lum[lum.length - 1] - bg ? lum[0] : lum[lum.length - 1];
		return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
	}, png);
}

// A part's median luminance (0 black, 1 white), from a screenshot as textContrast measures
async function medianLuminance(page: Page, part: ReturnType<Page['locator']>) {
	await part.scrollIntoViewIfNeeded();
	const png = (await part.screenshot()).toString('base64');
	return page.evaluate(async (b64) => {
		const img = new Image();
		img.src = `data:image/png;base64,${b64}`;
		await img.decode();
		const canvas = document.createElement('canvas');
		canvas.width = img.width;
		canvas.height = img.height;
		const ctx = canvas.getContext('2d')!;
		ctx.drawImage(img, 0, 0);
		const px = ctx.getImageData(0, 0, img.width, img.height).data;
		const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
		const lum: number[] = [];
		for (let i = 0; i < px.length; i += 4) lum.push(0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]));
		lum.sort((a, b) => a - b);
		return lum[Math.floor(lum.length / 2)];
	}, png);
}

test('PR 93: one accent: lit keys, the chosen key and an instrument\'s LED in the LEDs\' colour, no wash, readable captions while off', async ({ page }) => {
	const style = (sel: string, prop: string, pseudo?: string) => page.locator(sel).first()
		.evaluate((el, [p, ps]) => getComputedStyle(el, ps || null).getPropertyValue(p), [prop, pseudo ?? ''] as const);
	for (const theme of ['synthwave', 'dark', 'analog']) { // the Full view's (Sunrise is the Simple view's since item 66)
		await page.evaluate((t) => localStorage.setItem('ewave-studio2:ui-theme', t), theme);
		await page.reload();
		await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${theme}`));
		const led = await page.evaluate(() => {
			const probe = document.createElement('i');
			probe.style.color = 'var(--hw-led)';
			document.body.append(probe);
			const c = getComputedStyle(probe).color;
			probe.remove();
			return c;
		});
		// FM's and Unison's chosen keys, the LFO's wave key and an instrument's LED: the LEDs'
		expect(await style('.ds-grid .fm-unit .sp-key.on', 'color'), theme).toBe(led);
		expect(await style('.ds-grid .uni-unit .sp-key.on', 'color'), theme).toBe(led);
		expect(await style('.ds-grid .lk-key.on', 'color'), theme).toBe(led);
		// (an instrument's LED by the pads since item 83; the Step Sequencer's dot until then)
		expect(await style('.ik-key[data-machine="rhythm"] .ik-led', 'background-color', '::before'), theme).toBe(led);
		// The Melody Maker's key: filled in a deep shade of the LEDs' green, a white letter (PR 125;
		// PR 93's ring hardly showed on white), not the wash
		const key = '.ds-grid .mm-kb .kb-white.is-active';
		expect(await style(key, 'background-image'), theme).toContain('linear-gradient');
		expect(await style(key, 'background-image'), theme).not.toContain('radial-gradient');
		expect(await style(`${key} .wlabel`, 'color'), theme).toBe('rgb(255, 255, 255)');
		// The Waveforms card has the other cards' background
		expect(await style('.ds-grid .generators .pt-card', 'background-image'), theme)
			.toBe(await style('.ds-grid .fm-unit', 'background-image'));
		// Generate is one hue: its cap's two colours share the accent's hue
		const caps = await page.locator('.ds-grid .mm-gen-bar').evaluate((el) => {
			const cs = getComputedStyle(el);
			return [cs.getPropertyValue('--cap-hi'), cs.getPropertyValue('--cap-lo')];
		});
		const hue = (c: string) => c.match(/hsl\(\s*([\d.]+)/)?.[1] ?? c;
		expect(hue(caps[0]), theme).toBe(hue(caps[1]));
		// Captions on parts that are off (Noise, every pedal): dimmed, but readable
		for (const [part, sel] of [['Sound', '.ds-grid .module.noise .knob-label'], ['Pedals', '.ds-grid .delay-pedal .knob-label'], ['Pedals', '.ds-grid .reverb-pedal .knob-label']] as const) {
			await openPart(page, part);
			const caption = page.locator(sel).first();
			await caption.scrollIntoViewIfNeeded();
			expect(await textContrast(page, caption), `${theme}: ${sel}`).toBeGreaterThanOrEqual(3);
		}
	}
});

test('the Pattern Tools, Sounds, Patterns and section captions are readable in every theme', async ({ page }) => {
	for (const theme of ['synthwave', 'dark', 'analog']) { // the Full view's (Sunrise is the Simple view's since item 66)
		await page.evaluate((t) => localStorage.setItem('ewave-studio2:ui-theme', t), theme);
		await page.reload();
		await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${theme}`));
		const captions = [
			...await page.locator('.pattern-tools .pt-section-title').all(),
			page.locator('.ds-sound-head .ps .ps-cap'),
			page.locator('.ds-section-title').first(),
			...await page.locator('.sd .sd-k').all(),
		];
		// Step Fills, Humanize, Move, the headers' two "Presets" (the boxes' Sounds and Patterns
		// until item 50; the Step Sequencer's hidden since item 71, its name the heading), Sound,
		// and the transport's display: Bar, Time, Key (Compose is named by its box since item 83)
		expect(captions).toHaveLength(8);
		for (const caption of captions) {
			const [name, part] = await caption.evaluate((e) => [e.textContent!.trim(), e.closest('.ds-sound') ? 'Sound' : e.closest('.ds-compose') ? 'Compose' : '']);
			if (part) await openPart(page, part as Part);
			expect(await textContrast(page, caption), `${theme}: ${name}`).toBeGreaterThanOrEqual(4.5);
		}
	}
});

test('PR 79: the pedals and the screen\'s keys follow the theme, the pedals\' names readable; Dark has a dark page', async ({ page }) => {
	const looks: Record<string, string[]> = {};
	for (const theme of ['synthwave', 'dark', 'analog']) { // the Full view's (Sunrise is the Simple view's since item 66)
		await page.evaluate((t) => localStorage.setItem('ewave-studio2:ui-theme', t), theme);
		await page.reload();
		await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${theme}`));
		// Each pedal's name, and its knobs' captions while it's on (the overdrive switched on once: the
		// next pages open with it on, item 84's safety copy)
		await openPart(page, 'Pedals');
		const overdrive = page.locator('.ds-grid .drive-pedal .footswitch');
		if (theme === 'synthwave') await overdrive.click();
		await expect(overdrive).toHaveAttribute('aria-pressed', 'true');
		for (const pedal of ['delay', 'drive', 'reverb', 'tape']) {
			const name = page.locator(`.ds-grid .${pedal}-pedal .effect-label`);
			await name.scrollIntoViewIfNeeded();
			expect(await textContrast(page, name), `${theme}: ${pedal}'s name`).toBeGreaterThanOrEqual(4.5);
		}
		const drive = page.locator('.ds-grid .drive-pedal .drive .knob-label');
		expect(await textContrast(page, drive), `${theme}: DRIVE`).toBeGreaterThanOrEqual(4.5);
		looks[theme] = await page.evaluate(() => [
			getComputedStyle(document.querySelector('.ds-grid .delay-pedal .panel-top')!).backgroundImage,
			getComputedStyle(document.querySelector('.machine-rail .mr-screen')!).backgroundColor,
			getComputedStyle(document.querySelector('.sp-key:not(.on)')!).backgroundImage,
			getComputedStyle(document.body).backgroundImage,
		]);
	}
	// The delay pedal and the rail's screens differ in every theme (the pedals were the same in all);
	// the FM and Unison keys take the caps' colours (Synthwave's and Dark's differ)
	for (const i of [0, 1, 3]) expect(new Set(Object.values(looks).map((l) => l[i])).size, `part ${i}`).toBe(3);
	expect(looks.synthwave[2]).not.toBe(looks.dark[2]);
	// Dark's page is dark (it was Synthwave's pink wash): its brightest stop is near black
	const stops = [...looks.dark[3].matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map((m) => Math.max(+m[1], +m[2], +m[3]));
	expect(Math.max(...stops)).toBeLessThan(48);
});

test('item 77: the page below the app keeps its theme\'s gradient; Analog\'s display and preset steppers are amber', async ({ page }) => {
	// A window taller than the app: <html> has no colour of its own in any theme, so the body's
	// gradient fills the page. Item 50's `:global(.theme-analog) .sd` gave <html> the display's
	// flat brown in Analog, and the display and steppers stayed navy
	await page.setViewportSize({ width: 1600, height: 1900 });
	const look = () => page.evaluate(() => ({
		html: getComputedStyle(document.documentElement).backgroundColor,
		htmlImage: getComputedStyle(document.documentElement).backgroundImage,
		body: getComputedStyle(document.body).backgroundImage,
		display: getComputedStyle(document.querySelector('.sd')!).backgroundColor,
		stepper: getComputedStyle(document.querySelector('.ps-name')!).backgroundColor,
	}));
	for (const theme of ['synthwave', 'dark', 'analog']) {
		await page.evaluate((t) => localStorage.setItem('ewave-studio2:ui-theme', t), theme);
		await page.reload();
		await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${theme}`));
		const l = await look();
		expect(l.html, theme).toBe('rgba(0, 0, 0, 0)');
		expect(l.htmlImage, theme).toBe('none');
		expect(l.body, theme).toContain('gradient');
		if (theme === 'analog') {
			expect(l.display).toBe('rgb(22, 15, 5)');
			expect(l.stepper).toBe('rgb(22, 15, 5)');
		} else {
			expect(l.display, theme).toBe('rgb(12, 17, 24)');
			expect(l.stepper, theme).toBe('rgb(12, 17, 24)');
		}
	}
	// The Simple view's Sunrise too
	await page.evaluate(() => { localStorage.setItem('ewave-studio2:view', 'simple'); localStorage.setItem('ewave-studio2:ui-theme-simple', 'sunrise'); });
	await page.reload();
	await expect(page.locator('html')).toHaveClass(/theme-sunrise/);
	expect((await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor))).toBe('rgba(0, 0, 0, 0)');
});

test('PR 89: the themes; a browser that had Sand, Slate or Light saved opens in Synthwave', async ({ page }) => {
	await openSettings(page);
	const themes = page.getByRole('group', { name: 'Theme' }).getByRole('button');
	// The dark ones lightest to darkest since PR 92 (Sunrise, item 55, is the Simple view's since
	// item 66)
	await expect(themes).toHaveText(['Synthwave', 'Analog', 'Dark']);
	for (const gone of ['sand', 'slate', 'light']) {
		await page.evaluate((t) => localStorage.setItem('ewave-studio2:ui-theme', t), gone);
		await page.reload();
		await expect(page.locator('html')).toHaveClass(/theme-synthwave/);
		await expect(page.locator('html')).not.toHaveClass(new RegExp(`theme-${gone}`));
		await openSettings(page);
		await expect(page.getByRole('button', { name: 'Synthwave', exact: true })).toHaveAttribute('aria-pressed', 'true');
	}
	// None of their rules is left in the built CSS
	const css = await page.evaluate(() => [...document.styleSheets].flatMap((sh) => {
		try { return [...sh.cssRules].map((r) => r.cssText); } catch { return []; }
	}).join('\n'));
	expect(css).not.toMatch(/theme-(sand|slate|light)\b/);
});

// Item 66: Sunrise is the Simple view's (it opens in it); the Full view offers the dark themes
// only (item 55's Sunrise there, PR 174, measured every card against Synthwave: its rules stay,
// unused). Each view keeps its own pick, so Simple | Full brings its look with it
test('item 66: the Simple view opens in Sunrise, the Full view offers the dark themes only; each view keeps its own', async ({ page }) => {
	const html = page.locator('html');
	const fontFetched = () => page.evaluate(() => performance.getEntriesByType('resource').some((e) => e.name.includes('recursive-casual')));
	const stored = () => page.evaluate(() => [localStorage.getItem('ewave-studio2:ui-theme'), localStorage.getItem('ewave-studio2:ui-theme-simple')]);
	// The Full view, a computer's first: Synthwave; the gear's three dark themes; Sunrise's font
	// not fetched
	await expect(html).toHaveClass(/theme-synthwave/);
	await openSettings(page);
	await expect(page.getByRole('group', { name: 'Theme' }).getByRole('button')).toHaveText(['Synthwave', 'Analog', 'Dark']);
	expect(await fontFetched(), 'the font in the Full view').toBe(false);
	// A Sunrise saved before item 66 opens the Full view in Synthwave
	await page.evaluate(() => localStorage.setItem('ewave-studio2:ui-theme', 'sunrise'));
	await page.reload();
	await expect(html).toHaveClass(/theme-synthwave/);

	// The Simple view opens in Sunrise, its font fetched; the ☰ menu offers all four
	await toSimpleView(page);
	await expect(page.locator('.phone-layout.pv')).toBeVisible();
	await expect(html).toHaveClass(/theme-sunrise/);
	await page.evaluate(() => document.fonts.ready);
	expect(await fontFetched()).toBe(true);
	const menu = page.getByRole('dialog', { name: 'Menu' });
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	const themes = menu.getByRole('group', { name: 'Theme' });
	await expect(themes.getByRole('button')).toHaveText(['Synthwave', 'Analog', 'Dark', 'Sunrise']);
	await expect(themes.getByRole('button', { name: 'Sunrise' })).toHaveAttribute('aria-pressed', 'true');
	// Dark picked in the Simple view is the Simple view's
	await themes.getByRole('button', { name: 'Dark' }).click();
	await expect(html).toHaveClass(/theme-dark/);
	expect(await stored()).toEqual(['sunrise', 'dark']);

	// The Full view keeps its own (Synthwave); Analog picked there leaves the Simple view's Dark
	await menu.getByRole('button', { name: 'Full view' }).click();
	await expect(page.locator('.ds-grid')).toBeVisible();
	await expect(html).toHaveClass(/theme-synthwave/);
	await openSettings(page);
	await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Analog' }).click();
	await expect(html).toHaveClass(/theme-analog/);
	expect(await stored()).toEqual(['analog', 'dark']);
	await toSimpleView(page);
	await expect(html).toHaveClass(/theme-dark/);
	// Remembered: the view and its theme
	await page.reload();
	await expect(page.locator('.phone-layout.pv')).toBeVisible();
	await expect(html).toHaveClass(/theme-dark/);
	await toFullView(page);
	await expect(html).toHaveClass(/theme-analog/);
});

test('PR 92: Theme and MIDI in the top bar\'s gear; the logo links home; one volume knob', async ({ page }) => {
	// No row above the frame, no link under it: the logo is the link back to the main site
	await expect(page.locator('.app-toolbar')).toHaveCount(0);
	await expect(page.locator('a.return')).toHaveCount(0);
	const home = page.getByRole('link', { name: 'Ephemeral Wave: return to the main site' });
	await expect(home).toBeVisible();
	await expect(home).toHaveAttribute('href', '/');
	const frame = (await page.locator('.ds-topbar').boundingBox())!;
	expect(frame.y).toBeLessThan(40);

	// The gear, at the bar's right end, opens Theme and MIDI; a click outside or Esc closes it
	const gear = page.getByRole('button', { name: 'Settings', exact: true });
	const save = (await page.locator('.pc-primary').boundingBox())!;
	expect((await gear.boundingBox())!.x).toBeGreaterThan(save.x);
	const panel = page.getByRole('dialog', { name: 'Settings' });
	await expect(panel).toBeHidden();
	await gear.click();
	await expect(panel).toBeVisible();
	await expect(gear).toHaveAttribute('aria-expanded', 'true');
	await expect(panel.getByRole('button', { name: 'Enable MIDI' })).toBeVisible();
	// The link home is only for narrow windows, where the logo is hidden
	await expect(panel.getByRole('link', { name: 'Return to Ephemeral Wave' })).toBeHidden();
	await panel.getByRole('button', { name: 'Analog', exact: true }).click();
	await expect(page.locator('html')).toHaveClass(/theme-analog/);
	await expect(panel).toBeVisible(); // picking a theme leaves it open, to try another
	await page.mouse.click(5, 600);
	await expect(panel).toBeHidden();
	await gear.click();
	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();

	// One volume knob: no Vol on the Step Sequencer, and it isn't offered to MIDI learn
	await expect(page.getByRole('slider', { name: 'Synth volume' })).toHaveCount(0);
	await expect(page.getByRole('slider', { name: 'Volume', exact: true })).toBeVisible();

	// Every control in the panel can be clicked (nothing drawn over it)
	await gear.click();
	for (const b of await panel.getByRole('button').all()) await b.click({ trial: true });

	// Narrow: the logo is hidden and the panel has the link home, inside the window
	await page.setViewportSize({ width: 390, height: 800 });
	await expect(home).toBeHidden();
	const link = panel.getByRole('link', { name: 'Return to Ephemeral Wave' });
	await expect(link).toBeVisible();
	const box = (await panel.boundingBox())!;
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(390);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('PR 92: a MIDI controller chosen lights the gear; Learn closes the panel', async ({ page }) => {
	await page.addInitScript(() => {
		const input = { id: 'ctl', name: 'Test controller', state: 'connected', onmidimessage: null };
		const access = { inputs: new Map([['ctl', input]]), outputs: new Map(), onstatechange: null };
		(navigator as any).requestMIDIAccess = async () => access;
	});
	await page.reload();
	const gear = page.getByRole('button', { name: 'Settings', exact: true });
	await expect(gear.locator('.sm-dot')).toHaveCount(0);
	await openSettings(page);
	await page.getByRole('button', { name: 'Enable MIDI' }).click();
	await page.locator('#midi-input-select').selectOption('ctl');
	await expect(gear.locator('.sm-dot')).toHaveCount(1);
	await page.getByRole('button', { name: 'Learn', exact: true }).click();
	await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
	await expect(page.getByRole('region', { name: 'MIDI learn' })).toBeVisible();
	await page.getByRole('button', { name: 'Done' }).click();
	await expect(page.getByRole('region', { name: 'MIDI learn' })).toBeHidden();
});

test('Analog: its button applies its own colours, and is remembered', async ({ page }) => {
	for (const [name, page1, screen] of [['Analog', 'rgb(107, 75, 52)', '#1a1208']]) {
		const button = page.getByRole('button', { name, exact: true });
		await openSettings(page); // the theme buttons are in the top bar's gear (PR 92)
		await button.click();
		await expect(button).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${name.toLowerCase()}`));
		expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toContain(page1);
		await openPart(page, 'Song');
		expect(await page.locator('.machine-rail').evaluate((el) => getComputedStyle(el).getPropertyValue('--mr-lcd-bg').trim()))
			.toBe(screen);
		await page.reload();
		await expect(page.locator('html')).toHaveClass(new RegExp(`theme-${name.toLowerCase()}`));
	}
});

// Hardware buttons (src/assets/styles/_hardware.scss): how far a cap sits down (its transform), its
// LED's colour (the ::before, or the tile caption's), and its size, which must never change
async function capState(cap: Locator, led = '') {
	return cap.evaluate(async (el, ledSel) => {
		// Wait for the cap's travel to end: on a busy machine a fixed wait can catch a cap that
		// was let go a hair short of home (0.0000007 px on the Checks' machine, PR 160)
		const travel = el.getAnimations().filter((a) => a instanceof CSSTransition && a.transitionProperty === 'transform');
		await Promise.all(travel.map((a) => a.finished.catch(() => null)));
		const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
		const ledEl = ledSel ? el.querySelector(ledSel)! : el;
		return {
			down: m.m42,
			led: getComputedStyle(ledEl, '::before').backgroundColor,
			size: [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight].join('x'),
		};
	}, led);
}

test('hardware buttons: a push button sinks and springs back; a chosen option and a toggle stay down, LED lit; no cap changes size', async ({ page }) => {
	const settle = () => page.waitForTimeout(200); // the caps' 50 ms travel
	const lit = await page.evaluate(() => {
		const probe = document.createElement('i');
		probe.style.color = 'var(--hw-led)';
		document.body.append(probe);
		const c = getComputedStyle(probe).color;
		probe.remove();
		return c;
	});

	// A push button: down only while the mouse holds it
	const push = page.locator('.pattern-tools').getByRole('button', { name: 'Every 2' });
	await openPart(page, 'Compose');
	await push.scrollIntoViewIfNeeded();
	const up = await capState(push);
	expect(up.down).toBe(0);
	const box = (await push.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await settle();
	const held = await capState(push);
	expect(held.down).toBe(2);
	expect(held.size).toBe(up.size);
	await page.mouse.up();
	await settle();
	expect((await capState(push)).down).toBe(0);

	// A switch: the chosen option is down with its LED lit, the other up and dark
	const melody = page.getByRole('button', { name: 'Melody', exact: true });
	const arp = page.getByRole('button', { name: 'Arpeggio', exact: true });
	const before = { melody: await capState(melody), arp: await capState(arp) };
	expect(before.melody).toMatchObject({ down: 2, led: lit });
	expect(before.arp.down).toBe(0);
	expect(before.arp.led).not.toBe(lit);
	await arp.click();
	await page.mouse.move(0, 0);
	await settle();
	expect(await capState(arp)).toMatchObject({ down: 2, led: lit, size: before.arp.size });
	expect(await capState(melody)).toMatchObject({ down: 0, led: before.arp.led, size: before.melody.size });

	// A toggle (Filter's VEL switch, a small cap): down and lit while on
	const vel = page.getByRole('switch', { name: 'Velocity shapes Cutoff' });
	await openPart(page, 'Sound');
	const velOff = await capState(vel);
	expect(velOff.down).toBe(0);
	await vel.click();
	await page.mouse.move(0, 0);
	await settle();
	expect(await capState(vel)).toMatchObject({ down: 1, led: lit, size: velOff.size });
	await vel.click();
	await page.mouse.move(0, 0);
	await settle();
	expect(await capState(vel)).toMatchObject({ down: 0, led: velOff.led });

	// FM's switch is a ribbon since PR 77 (as Noise's and the LFO's), not a cap: its LED lights
	const fm = page.getByRole('switch', { name: 'FM' });
	const ribbonLed = () => fm.locator('.sp-ribbon-led').evaluate((el) => getComputedStyle(el).backgroundColor);
	expect(await ribbonLed()).not.toBe(lit);
	await fm.click();
	await expect(fm).toHaveAttribute('aria-checked', 'true');
	expect(await ribbonLed()).toBe(lit);

	// The chosen wave is down; its tick box (a dice badge until item 50) is still there. Play stays down while playing.
	const saw = page.getByRole('radio', { name: 'Saw' }).first();
	await saw.click();
	await page.mouse.move(0, 0);
	await settle();
	expect((await capState(saw)).down).toBe(2);
	expect((await capState(page.getByRole('radio', { name: 'Sine' }).first())).down).toBe(0);
	await expect(saw.locator('.mix-tick')).toBeVisible();
	// Play (a rubber key since the plan's item 32) stays 3 px down while playing
	const play = page.getByRole('button', { name: 'Play', exact: true });
	const playTop = async () => (await play.boundingBox())!.y;
	const upTop = await playTop();
	await play.click();
	await page.mouse.move(0, 0);
	await settle();
	expect(Math.round((await page.getByRole('button', { name: 'Stop', exact: true }).boundingBox())!.y - upTop)).toBe(3);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	// The pedals' CRUSH, PING PONG and REV switches are not caps (they stay as they were; PHONE is
	// a slide switch like TAPE | VINYL since item 28)
	await expect(page.locator('.pedal-switch')).toHaveCount(3);
	await expect(page.locator('.pedal-switch.hw-cap')).toHaveCount(0);
});

test('the dice rolls a new sound, keeps the pattern, names it Rolled, and undo goes back', async ({ page }) => {
	const projectData = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const dice = page.getByRole('button', { name: 'Random Synth sound', exact: true });
	const lit = shown(soundsBox(page));
	const sound = (d: any) => JSON.stringify({ synth: { ...d.synth, tuning: 0, noise: { ...d.synth.noise, mask: 0 } }, fx: d.fx, wave: d.selectedWaveform });
	const pattern = (d: any) => ({
		transport: d.transport, melody: d.melody, tuning: d.synth.tuning, noiseMask: d.synth.noise.mask,
		lanes: d.instruments.map(({ waveforms, ...lane }: any) => lane),
	});

	await page.waitForTimeout(SETTLED);
	await turnOnPads(page, [0, 4, 9]);
	await pick(soundsBox(page), 'Keys');
	await page.waitForTimeout(SETTLED);
	await expect(lit).toHaveText('Keys');
	const kick = await projectData();

	// Three rolls: three new sounds, each on every pad (or, about one roll in four since item 59,
	// a mix of the waves ticked, which the Random tile says), the pattern untouched, "Rolled" named
	const seen = new Set([sound(kick)]);
	for (let i = 0; i < 3; i++) {
		await dice.click();
		await expect(lit).toHaveText('Rolled');
		await page.waitForTimeout(SETTLED);
		const data = await projectData();
		seen.add(sound(data));
		expect(pattern(data)).toEqual(pattern(kick));
		const waves = new Set(data.instruments.find((l: any) => l.name === 'synth-voice').waveforms);
		if (waves.size > 1) await expect(page.locator('.rw-cell .rw-tile')).toHaveClass(/is-mixed/);
		else expect(waves).toEqual(new Set([data.selectedWaveform]));
	}
	expect(seen.size).toBe(4);

	// Each roll is one undo step
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	for (let i = 0; i < 3; i++) await page.keyboard.press('Control+z');
	await expect(lit).toHaveText('Keys');
	expect(sound(await projectData())).toBe(sound(kick));
});

test('patterns set the pattern from the key and its rows, never the sound, light up, are one undo step; the dice rolls new ones', async ({ page }) => {
	const projectData = async () =>
		JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const lane = (d: any) => d.instruments.find((l: any) => l.name === 'synth-voice');
	// The sound: everything but the noise steps, which are a pattern's (item 49)
	const synthSound = (d: any) => ({ ...d.synth, noise: { ...d.synth.noise, mask: null } });
	const sound = (d: any) => JSON.stringify({ synth: synthSound(d), fx: d.fx, wave: d.selectedWaveform, waves: lane(d).waveforms, transport: d.transport, melody: d.melody });
	const lit = shown(patternsBox(page));
	const soundLit = shown(soundsBox(page));
	await patternsBox(page).getByRole('button', { name: /^Pattern: / }).click();
	await expect(patternsBox(page).getByRole('option')).toHaveText(PATTERNS.map((p) => p.label));
	await page.keyboard.press('Escape');
	await expect(lit).toHaveText('—'); // a new project's pads match no pattern

	// A sound of its own, which patterns leave alone
	await page.waitForTimeout(SETTLED);
	await pick(soundsBox(page), 'Acid');
	await page.waitForTimeout(SETTLED);
	const before = await projectData();

	for (const p of PATTERNS) {
		await pick(patternsBox(page), p.label);
		await expect(lit).toHaveText(p.label);
		await page.waitForTimeout(SETTLED);
		await expect(lit).toHaveText(p.label); // still named once saved
		const data = await projectData();
		const l = lane(data);
		expect(l.steps, p.id).toEqual(p.steps.map((s) => s !== null));
		expect(l.velocities, p.id).toEqual(p.steps.map((s) => s?.vel ?? 1));
		expect(l.ratchets, p.id).toEqual(p.steps.map((s) => s?.repeats ?? 1));
		// Notes from the key's root in the pads' octave: A3, 220 Hz
		l.pitches.forEach((hz: number, i: number) => expect(hz, `${p.id} step ${i + 1}`).toBeCloseTo(noteHz(220, p.steps[i]?.note ?? 0), 6));
		// Its rows (item 49): Accent, Slide, the noise steps; the Noise card stays off
		expect(l.accents, p.id).toEqual(p.steps.map((s) => s?.accent === true));
		expect(l.slides, p.id).toEqual(p.steps.map((s) => s?.slide === true));
		expect(data.synth.noise.mask, p.id).toEqual(p.steps.map((s) => s?.noise === true));
		expect(data.synth.noise.enabled, p.id).toBe(false);
		expect(sound(data), `${p.id} keeps the sound`).toBe(sound(before));
		await expect(soundLit).toHaveText('Acid');
	}

	// It plays
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(3);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	// Turning a pad off unlights it; undo lights it again; each pattern is one undo step
	await pads(page).nth(0).click();
	await expect(lit).toHaveText('—');
	await page.waitForTimeout(SETTLED);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+z');
	await expect(lit).toHaveText('Breaks');
	await page.keyboard.press('Control+z');
	await expect(lit).toHaveText('Bassline');

	// In another key, a pattern starts on that key's root
	await page.waitForTimeout(SETTLED);
	await openPart(page, 'Compose');
	await keyButton(page, 'C').click();
	await pick(patternsBox(page), 'Tresillo');
	await page.waitForTimeout(SETTLED);
	const inC = lane(await projectData());
	const pc = (hz: number) => ((Math.round(69 + 12 * Math.log2(hz / 440)) % 12) + 12) % 12;
	expect(inC.pitches.filter((_: number, i: number) => inC.steps[i]).map(pc), 'C, the root (and G, its fifth)').toEqual([0, 0, 0, 0, 0, 7]);

	// The dice: a new pattern each roll, the sound untouched, "Rolled" named, one undo step each
	const dice = page.getByRole('button', { name: 'Random Synth pattern', exact: true });
	const pulse = await projectData();
	const seen = new Set([JSON.stringify(lane(pulse).steps)]);
	for (let i = 0; i < 3; i++) {
		await dice.click();
		await expect(lit).toHaveText('Rolled');
		await page.waitForTimeout(SETTLED);
		const data = await projectData();
		seen.add(JSON.stringify([lane(data).steps, lane(data).velocities, lane(data).pitches, lane(data).ratchets]));
		expect(lane(data).steps[0], 'step 1 plays').toBe(true);
		expect(lane(data).accents[0], 'step 1 accented').toBe(true);
		expect(data.synth.noise.mask.some(Boolean), 'somewhere for noise').toBe(true);
		expect(JSON.stringify(synthSound(data))).toBe(JSON.stringify(synthSound(pulse)));
	}
	expect(seen.size).toBe(4);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	for (let i = 0; i < 3; i++) await page.keyboard.press('Control+z');
	await expect(lit).toHaveText('Tresillo');
});

test('dice rolls are never silent or clipping', async ({ page }) => {
	await turnOnPads(page, [0, 4, 8, 12]);
	const dice = page.getByRole('button', { name: 'Random Synth sound', exact: true });
	// The same rolls every run: the dice's Math.random is seeded (mulberry32) for each click, so
	// a rare quiet roll can't fail an unrelated PR (an unseeded run once peaked at 0.039). Unit
	// tests check the recipe over 500 rolls (presets.test.ts). Seeds 171 and 761 were the
	// quietest of 800 rolls (171 peaked at 0.042 before its sweep was limited, 0.093 since;
	// 761: 0.053), 739 the loudest (0.56); the others are the first few
	for (const seed of [171, 761, 739, 1, 2, 3, 4, 5]) {
		await page.evaluate((s) => {
			const w = window as any;
			w.__realRandom ??= Math.random;
			let a = s >>> 0;
			Math.random = () => {
				a = (a + 0x6D2B79F5) >>> 0;
				let t = a;
				t = Math.imul(t ^ (t >>> 15), t | 1);
				t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
				return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
			};
		}, seed);
		await dice.click();
		await page.evaluate(() => { Math.random = (window as any).__realRandom; });
		const peak = wavPeak(await exportWav(page));
		expect(peak, `seed ${seed}`).toBeGreaterThan(0.04);
		expect(peak, `seed ${seed}`).toBeLessThan(0.9);
	}
});

// --- Ratchets --------------------------------------------------------------------------------

test("a step's Repeats play quick hits within the step, live and in WAV exports", async ({ page }) => {
	const setRepeats = async (step: number, label: string) => {
		await page.locator('.pad-settings-dot').nth(step).click();
		await page.getByRole('group', { name: 'Repeats', exact: true }).getByRole('button', { name: label, exact: true }).click();
		await page.keyboard.press('Escape');
	};
	await setTempo(page, 80); // the timings below are at 80 BPM
	await turnOnPads(page, [0]);
	await setRepeats(0, '×3');
	await expect(pads(page).nth(0).locator('..').locator('.ratchet-badge')).toHaveText('×3');
	await expect(pads(page).nth(0)).toHaveAttribute('aria-label', /3 hits$/);

	// Live: three notes in the step's time, a third of a step apart (a 16th at 80 BPM is 187.5 ms)
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(400);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const times = await page.evaluate(() => [...new Set((window as any).__starts
		.filter((s: any) => s.osc).map((s: any) => s.when as number))].sort((a: any, b: any) => a - b));
	const first = times.find((t) => times.some((u) => Math.abs(u - t - 0.0625) < 1e-6))!;
	expect(first, `note times: ${times.join(', ')}`).toBeDefined();
	expect(times.some((t) => Math.abs(t - first - 0.125) < 1e-6)).toBe(true);
	expect(times.some((t) => Math.abs(t - first - 0.1875) < 1e-6)).toBe(false); // the next step is off

	// Export, two hits: the first ends before the second begins (93.75 ms later), instead of
	// ringing on under it; with one hit, the note just fades
	const levels = async () => {
		const wav = await exportWav(page);
		return { before: wavStats(wav, 80, 90).rms, after: wavStats(wav, 110, 130).rms };
	};
	await setRepeats(0, '×2');
	const two = await levels();
	expect(two.after).toBeGreaterThan(two.before * 5);
	await setRepeats(0, '×1');
	await expect(pads(page).nth(0).locator('..').locator('.ratchet-badge')).toHaveCount(0);
	const one = await levels();
	expect(one.after).toBeLessThan(one.before);

	// Saved with the project, and Reset Pads puts every step back to one hit
	await setRepeats(4, '×4');
	expect(JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data
		.instruments.find((l: any) => l.name === 'synth-voice').ratchets[4]).toBe(4);
	await page.getByRole('button', { name: "Reset Synth's pads" }).click();
	await expect(page.locator('.ratchet-badge')).toHaveCount(0);
});

test("the Repeats brush shows it's picked (a frame, a tag, its own cursor), and a click elsewhere puts it down", async ({ page }) => {
	const x3 = page.getByRole('button', { name: 'Repeats brush ×3' });
	const x2 = page.getByRole('button', { name: 'Repeats brush ×2' });
	const frame = page.locator('.step-card__grid');
	const stepCard = page.locator('.step-card');
	const cursor = () => pads(page).nth(0).evaluate((el) => decodeURIComponent(getComputedStyle(el).cursor));
	const frameBox = await frame.boundingBox(), cardBox = await stepCard.boundingBox();
	expect(await cursor()).toBe('pointer');

	// Picked: a dashed frame round the pads with a tag on it, and a cursor that carries the
	// count, none of which moves anything
	await x3.click();
	await expect(frame).toHaveClass(/is-brushing/);
	await expect(frame.getByRole('status')).toHaveText('Painting ×3 repeats · Esc or click elsewhere to finish');
	expect(await frame.evaluate((el) => getComputedStyle(el, '::after').borderTopStyle)).toBe('dashed');
	expect(await cursor()).toMatch(/^url\(.*×3.*\) 3 2, copy$/);
	expect(await frame.boundingBox()).toEqual(frameBox);
	expect(await stepCard.boundingBox()).toEqual(cardBox);

	// It stays picked from pad to pad (every other pad is one click each), and through what
	// goes with painting: Play / Stop to hear it, Undo / Redo to take a stroke back
	await page.waitForTimeout(SETTLED);
	for (const i of [0, 2, 4]) await pads(page).nth(i).click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(pads(page).nth(4)).toHaveAttribute('aria-pressed', 'false');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(x3).toHaveAttribute('aria-pressed', 'true');
	for (const i of [0, 2, 4]) await expect(pads(page).nth(i)).toHaveAttribute('aria-pressed', 'true');

	// Another count: the cursor follows
	await x2.click();
	expect(await cursor()).toContain('×2');
	await expect(frame.getByRole('status')).toContainText('Painting ×2 repeats');

	// A click elsewhere puts the brush down, and still does its own job (here: Noise on)
	const noise = page.getByRole('button', { name: 'Toggle noise' });
	await noise.click();
	await expect(noise).toHaveAttribute('aria-pressed', 'true');
	await expect(x2).toHaveAttribute('aria-pressed', 'false');
	await expect(frame).not.toHaveClass(/is-brushing/);
	await expect(frame.getByRole('status')).toHaveCount(0);
	expect(await cursor()).toBe('pointer');

	// So the next click on a pad turns it off, as without the brush
	await pads(page).nth(0).click();
	await expect(pads(page).nth(0)).toHaveAttribute('aria-pressed', 'false');
});

// PR 134 (the plan's item 16): the pad's wave icon and its ×3 badge are printed on the pad, inside
// it, above its lip, so they sink with a press (the icon was a pill pinned under it, over the lip)
test('PR 134: the wave icon and the repeats badge are on the pad, above its lip, and sink with a press', async ({ page }) => {
	await pads(page).nth(2).click();
	await page.getByRole('button', { name: 'Repeats brush ×3' }).click();
	await pads(page).nth(2).click();
	await page.keyboard.press('Escape');
	await expect(pads(page).locator('.wave-badge')).toHaveCount(16);
	await expect(pads(page).nth(2).locator('.ratchet-badge')).toHaveText('×3');
	const icon = pads(page).nth(2).locator('.wave-badge');
	const pad = (await pads(page).nth(2).boundingBox())!, at = (await icon.boundingBox())!;
	// Inside the pad, clear of its bottom edge (the lip is under the pad)
	expect(at.y + at.height).toBeLessThanOrEqual(pad.y + pad.height - 6);
	expect(at.y).toBeGreaterThan(pad.y + pad.height / 2);
	// Held down, the pad sinks 4 px and the icon and the badge with it
	const badge = (await pads(page).nth(2).locator('.ratchet-badge').boundingBox())!;
	await page.mouse.move(pad.x + pad.width / 2, pad.y + 20);
	await page.mouse.down();
	await page.waitForTimeout(250);
	expect((await icon.boundingBox())!.y - at.y).toBeCloseTo(4, 0);
	expect((await pads(page).nth(2).locator('.ratchet-badge').boundingBox())!.y - badge.y).toBeCloseTo(4, 0);
	await page.mouse.up();
});

// The pads (PR 127, the plan's item 9): a drag up or down for velocity, sideways to paint
test('the pads: a lit pad dragged up or down sets its velocity, a sideways drag paints, arrows too; no sliders, no ⋯ menu, Reset in the header', async ({ page }) => {
	const lane = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data
		.instruments.find((l: any) => l.name === 'synth-voice');
	const centre = async (i: number) => { const b = (await pads(page).nth(i).boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
	await expect(page.locator('.step-card .pt-info-icon')).toHaveCount(0);
	await expect(page.getByRole('menuitem', { name: 'Individual Pad Sliders' })).toHaveCount(0);

	// A click turns a pad on; a drag down on it makes it softer (a readout while dragging), and leaves it on
	await pads(page).nth(4).click();
	await expect(pads(page).nth(4)).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	const p = await centre(4);
	await page.mouse.move(p.x, p.y);
	await page.mouse.down();
	await page.mouse.move(p.x, p.y + 20, { steps: 5 });
	await expect(page.locator('.vel-readout')).toHaveText('75%');
	await page.mouse.move(p.x, p.y + 40, { steps: 5 });
	await expect(page.locator('.vel-readout')).toHaveText('50%');
	await page.mouse.up();
	await expect(page.locator('.vel-readout')).toHaveCount(0);
	await expect(pads(page).nth(4)).toHaveAttribute('aria-pressed', 'true');
	expect((await lane()).velocities[4]).toBe(0.5);
	await expect(page.locator('.hover-slider')).toHaveCount(0);
	// One undo step for the drag
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	expect((await lane()).velocities[4]).toBe(1);

	// A drag up on a pad that's off paints instead (it can't have a velocity): sideways too
	const a = await centre(0), b = await centre(3);
	await page.mouse.move(a.x, a.y);
	await page.mouse.down();
	await page.mouse.move(b.x, b.y, { steps: 12 });
	await page.mouse.up();
	expect((await lane()).steps.slice(0, 6)).toEqual([true, true, true, true, true, false]);
	// ...and off again, from a lit pad
	await page.mouse.move(b.x, b.y);
	await page.mouse.down();
	await page.mouse.move(a.x, a.y, { steps: 12 });
	await page.mouse.up();
	expect((await lane()).steps.slice(0, 6)).toEqual([false, false, false, false, true, false]);

	// Arrows on the focused lit pad: 5 % a press, Shift 25 %
	await pads(page).nth(4).focus();
	await page.keyboard.press('ArrowDown');
	await page.keyboard.press('Shift+ArrowDown');
	expect((await lane()).velocities[4]).toBe(0.7);
	await pads(page).nth(4).focus(); // the File menu took it
	await page.keyboard.press('ArrowUp');
	expect((await lane()).velocities[4]).toBe(0.75);

	// Reset in the header: the machine shown's pads, one undo step
	await page.getByRole('button', { name: "Reset Synth's pads" }).click();
	expect((await lane()).steps.every((x: boolean) => !x)).toBe(true);
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	expect((await lane()).steps[4]).toBe(true);
	await showKey(page, 'Bass').click();
	await expect(page.getByRole('button', { name: "Reset Bass's pads" })).toBeVisible();
	await showKey(page, 'Drums').click();
	await expect(page.getByRole('button', { name: "Reset Drums's pads" })).toBeVisible();

	// Drums: a sideways drag paints the row it started in
	const step = (row: string, i: number) => page.getByRole('button', { name: `${row}, step ${i}`, exact: true });
	const s1 = (await step('Snare', 2).boundingBox())!, s2 = (await step('Snare', 6).boundingBox())!;
	await page.mouse.move(s1.x + s1.width / 2, s1.y + s1.height / 2);
	await page.mouse.down();
	await page.mouse.move(s2.x + s2.width / 2, s2.y + s2.height / 2 + 30, { steps: 12 }); // drifting into the row under it
	await page.mouse.up();
	for (const i of [2, 3, 4, 5, 6]) await expect(step('Snare', i)).toHaveAttribute('aria-pressed', 'true');
	for (const i of [1, 7]) await expect(step('Snare', i)).toHaveAttribute('aria-pressed', 'false');
	for (const i of [2, 6]) await expect(step('Tom', i)).toHaveAttribute('aria-pressed', 'false');
	// Arrows set a lit step's velocity
	await step('Snare', 3).focus();
	await page.keyboard.press('Shift+ArrowDown');
	await expect(step('Snare', 3)).toHaveAttribute('title', /75%/);
	await page.getByRole('button', { name: "Reset Drums's pads" }).click();
	await expect(step('Snare', 3)).toHaveAttribute('aria-pressed', 'false');
});

test('the Repeats brush gives every pad it crosses that many hits, and takes them off again', async ({ page }) => {
	const ratchets = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data
		.instruments.find((l: any) => l.name === 'synth-voice').ratchets as number[];
	const onSteps = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data
		.instruments.find((l: any) => l.name === 'synth-voice').steps as boolean[];
	const badge = (i: number) => pads(page).nth(i).locator('..').locator('.ratchet-badge:not(.is-preview)');
	await page.waitForTimeout(SETTLED); // the opened project becomes the starting point
	await turnOnPads(page, [0]);
	await page.waitForTimeout(SETTLED);

	const x3 = page.getByRole('button', { name: 'Repeats brush ×3' });
	await x3.click();
	await expect(x3).toHaveAttribute('aria-pressed', 'true');

	// A drag from pad 1 to pad 4: each gets three hits, and the ones that were off turn on
	const box = async (i: number) => (await pads(page).nth(i).boundingBox())!;
	const a = await box(0), b = await box(3);
	await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
	await page.mouse.down();
	await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
	await page.mouse.up();
	await page.mouse.move(5, 5); // off the pads: the one under the mouse shows the brush's preview
	for (const i of [0, 1, 2, 3]) await expect(badge(i)).toHaveText('×3');
	expect((await ratchets()).slice(0, 5)).toEqual([3, 3, 3, 3, 1]);
	expect((await onSteps()).slice(0, 5)).toEqual([true, true, true, true, false]);

	// The whole drag is one undo step
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	for (const i of [0, 1, 2, 3]) await expect(badge(i)).toHaveCount(0);
	await expect(pads(page).nth(1)).toHaveAttribute('aria-pressed', 'false');
	await expect(pads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	for (const i of [0, 1, 2, 3]) await expect(badge(i)).toHaveText('×3');

	// A pad that has the brush's hits already goes back to one, and stays on (the File menu's
	// clicks above put the brush down, as any click elsewhere does since PR 74: pick it again)
	await expect(x3).toHaveAttribute('aria-pressed', 'false');
	await x3.click();
	await pads(page).nth(1).click();
	await page.mouse.move(5, 5);
	await expect(badge(1)).toHaveCount(0);
	expect((await ratchets()).slice(0, 4)).toEqual([3, 1, 3, 3]);
	expect((await onSteps())[1]).toBe(true);

	// Another count paints over; the keyboard's Enter paints the focused pad
	await page.getByRole('button', { name: 'Repeats brush ×2' }).click();
	await expect(x3).toHaveAttribute('aria-pressed', 'false');
	await pads(page).nth(5).focus();
	await page.keyboard.press('Enter');
	await expect(badge(5)).toHaveText('×2');

	// Esc puts the brush down: a click turns a pad on or off again
	await page.keyboard.press('Escape');
	await expect(page.getByRole('button', { name: 'Repeats brush ×2' })).toHaveAttribute('aria-pressed', 'false');
	await pads(page).nth(5).click();
	await expect(pads(page).nth(5)).toHaveAttribute('aria-pressed', 'false');
	await expect(badge(5)).toHaveText('×2'); // its repeats stay for when it's back on

	// The ×1 brush (Clear Repeats until PR 127): every pad it crosses back to one hit
	await page.getByRole('button', { name: 'Repeats brush ×1' }).click();
	await expect(page.locator('.step-card__grid').getByRole('status')).toContainText('Clearing repeats');
	const first = (await pads(page).nth(0).boundingBox())!, last = (await pads(page).nth(15).boundingBox())!;
	await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2);
	await page.mouse.down();
	await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, { steps: 30 });
	await page.mouse.up();
	await page.mouse.move(5, 5);
	await expect(page.locator('.ratchet-badge')).toHaveCount(0);
	expect((await ratchets()).every((n) => n === 1)).toBe(true);
});

test("a pad's settings: its ⋮ closes them, they stay on screen, and a key plays the note", async ({ page }) => {
	const dot = (i: number) => page.locator('.pad-settings-dot').nth(i);
	const popover = page.locator('.pad-popover');

	// The same ⋮ again closes it; another pad's ⋮ moves it there
	await dot(2).click();
	await expect(popover).toContainText('Step 3');
	await dot(2).click();
	await expect(popover).toHaveCount(0);
	await dot(2).click();
	await dot(5).click();
	await expect(popover).toContainText('Step 6');

	// A key plays the pad's new note (and sets it), on the pad's own wave
	await page.evaluate(() => { (window as any).__starts.length = 0; });
	await popover.getByRole('button', { name: 'D', exact: true }).click();
	await expect.poll(() => page.evaluate(() => (window as any).__starts.filter((s: any) => s.osc).length)).toBeGreaterThan(0);
	await page.keyboard.press('Escape');
	await expect(popover).toHaveCount(0);

	// The last pads' settings stay inside the window at any width
	for (const width of [1600, 1280, 1024, 820]) {
		await page.setViewportSize({ width, height: 900 });
		await dot(15).scrollIntoViewIfNeeded();
		await dot(15).click();
		const box = (await popover.boundingBox())!;
		const viewW = await page.evaluate(() => document.documentElement.clientWidth);
		expect(box.x, `left edge at ${width} px`).toBeGreaterThanOrEqual(0);
		expect(box.x + box.width, `right edge at ${width} px`).toBeLessThanOrEqual(viewW);
		await page.keyboard.press('Escape');
		await expect(popover).toHaveCount(0);
	}
});

test("item 33: a pad's settings open under it, a screen showing its note; the keys and ◂ OCT ▸ set it; no Fine, no Hz box", async ({ page }) => {
	const popover = page.locator('.pad-popover');
	const screen = popover.getByRole('button', { name: /^Hear / });
	const hz = popover.locator('.pp-hz');
	const projectData = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const synthLane = (d: any) => d.instruments.find((i: any) => i.name === 'synth-voice');
	await turnOnPads(page, [2]);
	await page.locator('.pad-settings-dot').nth(2).click();

	// Under its pad, not over the pads beside it, its nub at the pad's middle; half today's size
	const pad = (await pads(page).nth(2).boundingBox())!;
	const box = (await popover.boundingBox())!;
	expect(box.y).toBeGreaterThan(pad.y + pad.height);
	const nub = (await popover.locator('.pp-nub').boundingBox())!;
	expect(Math.abs(nub.x + nub.width / 2 - (pad.x + pad.width / 2))).toBeLessThan(2);
	expect(box.width).toBeLessThanOrEqual(340);
	expect(box.height).toBeLessThanOrEqual(270);
	await expect(popover).toContainText('Step 3');

	// No Fine knob, no Hz box: the note is picked from the keys
	await expect(popover.getByRole('slider')).toHaveCount(0);
	await expect(popover.locator('input')).toHaveCount(0);
	await expect(screen).toHaveAccessibleName('Hear A3');
	await expect(hz).toHaveText('220.00 Hz');
	await expect(popover.getByRole('button', { name: 'A', exact: true })).toHaveAttribute('aria-pressed', 'true');

	// A key: the pad's note, exactly on it; the screen and the pad follow
	await popover.getByRole('button', { name: 'E', exact: true }).click();
	await expect(screen).toHaveAccessibleName('Hear E3');
	await expect(pads(page).nth(2)).toHaveAttribute('aria-label', /^Step 3, E3/);
	await expect(popover.getByRole('button', { name: 'E', exact: true })).toHaveAttribute('aria-pressed', 'true');
	// ◂ OCT ▸: the same note an octave away, up to the pads' top (2 kHz: B6)
	const up = popover.getByRole('button', { name: 'Octave up' }), down = popover.getByRole('button', { name: 'Octave down' });
	await up.click();
	await expect(screen).toHaveAccessibleName('Hear E4');
	await up.click();
	await up.click();
	await expect(screen).toHaveAccessibleName('Hear E6');
	await expect(up).toBeDisabled();
	// Down to the bottom octave: E2 is under the pads' 100 Hz, so the nearest note there, G#2
	for (let i = 0; i < 4; i++) await down.click();
	await expect(hz).toHaveText('103.83 Hz');
	await expect(down).toBeDisabled();
	// The screen's tag: the wave, the hits, the noise
	await popover.getByRole('button', { name: 'Saw', exact: true }).click();
	await popover.getByRole('group', { name: 'Repeats' }).getByRole('button', { name: '×3' }).click();
	await popover.getByRole('button', { name: 'Up ↑' }).click();
	await expect(popover.locator('.pp-tag')).toHaveText('Saw · ×3 ↑');
	await expect(popover.locator('.pp-wave')).toHaveCount(3);
	await page.keyboard.press('Escape');
	expect(synthLane(await projectData()).pitches[2]).toBeCloseTo(220 * Math.pow(2, -13 / 12), 6);

	// A pad an older project tuned between notes keeps its pitch: opening its settings doesn't
	// move it, and the screen says how far off it is
	const base = await projectData();
	synthLane(base).pitches[0] = 223;
	await importFiles(page, {
		name: 'Detuned.json', mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ version: 2, projectId: 'detuned', meta: { name: 'Detuned' }, data: base })),
	});
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Detuned');
	await page.locator('.pad-settings-dot').nth(0).click();
	await expect(hz).toHaveText('223.00 Hz · +23¢');
	await expect(screen).toHaveAccessibleName('Hear A3');
	await page.keyboard.press('Escape');
	expect(synthLane(await projectData()).pitches[0]).toBe(223);

	// Opens above its pad when there's no room below (under 1200 px, where the pads are far enough
	// down the page for the window to end just under them)
	await page.setViewportSize({ width: 1024, height: 600 });
	await page.evaluate(() => {
		const r = document.querySelectorAll('.pad-row .padTEST')[4].getBoundingClientRect();
		window.scrollBy(0, r.bottom - (window.innerHeight - 30));
	});
	const dot = (await page.locator('.pad-settings-dot').nth(4).boundingBox())!;
	await page.locator('.pad-settings-dot').nth(4).click();
	await expect(popover).toHaveClass(/is-above/);
	const above = (await popover.boundingBox())!;
	expect(above.y + above.height).toBeLessThanOrEqual(dot.y);
	expect(above.y).toBeGreaterThanOrEqual(0);
	await page.keyboard.press('Escape');

	// A Bass pad: the screen and the keys only
	await page.setViewportSize({ width: 1600, height: 1000 });
	await showKey(page, 'Bass').click();
	await page.locator('.pad-settings-dot:visible').nth(2).click();
	await expect(popover).toContainText('Bass step 3');
	await expect(screen).toHaveAccessibleName('Hear A1');
	await expect(popover.getByRole('group', { name: 'Wave' })).toHaveCount(0);
	await expect(popover.getByRole('group', { name: 'Repeats' })).toHaveCount(0);
	await expect(popover.locator('.pp-tag')).toHaveText('Saw');
	await popover.getByRole('button', { name: 'Octave up' }).click();
	await expect(screen).toHaveAccessibleName('Hear A2');
});

test('the wave tiles light the wave every pad plays; the Random tile never stays down, and shows the mix', async ({ page }) => {
	const tile = (name: string) => page.getByRole('radio', { name, exact: true });
	const random = page.getByRole('button', { name: /^Random waves/ });
	const lit = page.locator('.wave-row [role="radio"][aria-checked="true"]');
	const bars = random.locator('.rw-mix i');
	await expect(tile('SINE')).toHaveAttribute('aria-checked', 'true');
	await expect(random).not.toHaveAttribute('aria-pressed');
	await expect(bars).toHaveCount(0);

	// The tile is a narrow ninth column, as tall as the two rows of waves (PR 83)
	const r = (await random.boundingBox())!, sine = (await tile('SINE').boundingBox())!, glass = (await tile('GLASS').boundingBox())!;
	expect(r.x).toBeGreaterThan(glass.x + glass.width);
	expect(r.width).toBeLessThan(sine.width);
	expect(r.height).toBeGreaterThan(glass.y + glass.height - sine.y - 4);

	// Saw, then Random: no tile stays lit (the pads play a mix), and the tile shows it
	await tile('SAW').click();
	await expect(tile('SAW')).toHaveAttribute('aria-checked', 'true');
	// Random from all eight waves (a seeded roll, so it is surely a mix)
	await page.evaluate(() => { let x = 7; Math.random = () => ((x = (x * 16807) % 2147483647) / 2147483647); });
	await random.click();
	await expect(lit).toHaveCount(0);
	await expect(random).toHaveAccessibleName(/roll again/);
	await expect(bars).toHaveCount(16);
	await expect(random.locator('.rw-dice')).toHaveClass(/tumble/);
	// PR 85: it hops and tumbles, its face changing, and lands on another face, the same size
	await expect(random.locator('.rw-dice')).not.toHaveClass(/tumble/);
	const pips = random.locator('.rw-dice circle');
	const landed = await pips.count();
	expect(landed).not.toBe(5);
	expect((await random.locator('.rw-dice').boundingBox())!.width).toBeCloseTo(30, 0); // 26 px until item 50
	// Each bar in its pad's wave's colour: more than one colour
	const colours = new Set(await bars.evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor)));
	expect(colours.size).toBeGreaterThan(1);

	// A tile again: every pad plays it, it lights, and the mix is gone
	await tile('SQUARE').click();
	await expect(lit).toHaveCount(1);
	await expect(tile('SQUARE')).toHaveAttribute('aria-checked', 'true');
	await expect(bars).toHaveCount(0);

	// One pad's wave changed in its ⋮ menu: a mix too
	await page.locator('.pad-settings-dot').nth(3).click();
	await page.locator('.pad-popover').getByRole('button', { name: 'Glass', exact: true }).click();
	await page.keyboard.press('Escape');
	await expect(lit).toHaveCount(0);
	await expect(bars).toHaveCount(16);
});

test('PR 85: the waves Random picks from are saved with the project; File → New and a sound preset pick all again', async ({ page }) => {
	const badge = (wave: string) => page.locator(`.ds-grid .wave-row .mix-tick[aria-label$="${wave} from Random"]`);
	const included = async () => page.locator('.ds-grid .wave-row .mix-tick[aria-checked="true"]').count();
	await expect.poll(included).toBe(8);
	await badge('GLASS').click();
	await badge('ORGAN').click();
	await expect.poll(included).toBe(6);
	await expect(page.getByRole('button', { name: /^Random waves/ })).toHaveAttribute('title', /Random from: Sine, Triangle, Saw, Square, Pulse, Hollow$/);

	// Saved with the project, and back when it's opened
	const exported = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(exported.data.synth.randomWaves).toEqual(['sine', 'triangle', 'sawtooth', 'square', 'pulse', 'hollow', 'sample']);

	// File → New: every wave again (it carried over before)
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect.poll(included).toBe(8);

	// Opening the project brings its own back
	exported.projectId = 'pool-test';
	exported.meta = { ...exported.meta, name: 'pool-test' };
	exported.data.meta = { ...exported.data.meta, name: 'pool-test' };
	await importFiles(page, {
		name: 'pool-test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exported)),
	});
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('pool-test');
	await expect.poll(included).toBe(6);

	// A sound preset sets the whole sound: every wave again
	await pick(soundsBox(page), 'Keys');
	await expect.poll(included).toBe(8);
});

test("the LFO's wave is two keys with the wave drawn on them, the chosen one lit", async ({ page }) => {
	const keys = page.getByRole('radiogroup', { name: 'LFO Waveform' }).first();
	const sine = keys.getByRole('radio', { name: 'Sine', exact: true });
	const square = keys.getByRole('radio', { name: 'Square', exact: true });
	const ribbon = page.getByRole('switch', { name: /LFO/ }).first();
	if ((await ribbon.getAttribute('aria-checked')) !== 'true') await ribbon.click();
	await expect(sine).toHaveAttribute('aria-checked', 'true');
	await expect(sine.locator('svg path')).toHaveCount(1);
	const bg = (el) => el.evaluate((e) => getComputedStyle(e).backgroundImage);
	const before = { sine: await bg(sine), square: await bg(square) };
	expect(before.sine).not.toBe(before.square);
	await square.click();
	await expect(square).toHaveAttribute('aria-checked', 'true');
	await expect(sine).toHaveAttribute('aria-checked', 'false');
	expect(await bg(square)).toBe(before.sine);
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.synth.lfo;
	expect(saved.waveform).toBe('square');
});

test("the Noise strip: which steps get noise; set while the Noise card is off it turns the card on for that step only; a drag is one undo step; the pad pop-up has no Noise switch", async ({ page }) => {
	const key = (i: number) => page.getByRole('button', { name: `Noise on step ${i}`, exact: true });
	const popover = page.locator('.pad-popover');
	const card = page.getByRole('button', { name: 'Toggle noise' });
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	await expect(card).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(600); // past the page's first moments, the undo history's start

	// The card is off: no step's key is lit; the pad pop-up has no Noise switch (item 42)
	for (const i of [1, 3, 5]) await expect(key(i)).toHaveAttribute('aria-pressed', 'false');
	await page.locator('.pad-settings-dot').nth(2).click();
	await expect(popover).toContainText('Step 3');
	await expect(popover.getByRole('button', { name: /^Noise/ })).toHaveCount(0);
	await page.keyboard.press('Escape');

	// On from step 3's key: the card goes on, with this step's noise only
	await key(3).click();
	await expect(card).toHaveAttribute('aria-pressed', 'true');
	await expect(key(3)).toHaveAttribute('aria-pressed', 'true');
	await expect(key(1)).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('[data-midi-id="noise.amount"]')).not.toHaveAttribute('aria-valuenow', '0');

	// One undo step back: the card off, every step's noise as before (all of them)
	await page.waitForTimeout(600);
	await undo.click();
	await expect(card).toHaveAttribute('aria-pressed', 'false');
	await card.click();
	for (const i of [1, 3, 5]) await expect(key(i)).toHaveAttribute('aria-pressed', 'true');

	// A drag along the strip from a lit key: steps 1 to 4 off in one stroke, one undo step
	await page.waitForTimeout(600);
	const a = (await key(1).boundingBox())!, b = (await key(4).boundingBox())!;
	await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
	await page.mouse.down();
	for (let k = 1; k <= 12; k++) await page.mouse.move(a.x + a.width / 2 + ((b.x - a.x) * k) / 12, a.y + a.height / 2);
	await page.mouse.up();
	for (const i of [1, 2, 3, 4]) await expect(key(i)).toHaveAttribute('aria-pressed', 'false');
	await expect(key(5)).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(600);
	await undo.click();
	for (const i of [1, 2, 3, 4]) await expect(key(i)).toHaveAttribute('aria-pressed', 'true');
});

// The Synth's rows (the plan's item 42) START

test("the Synth's rows: Accent and Slide strips, a drag one undo step, saved per pattern slot, moved by Shift and Reverse, set by a pattern", async ({ page }) => {
	const acc = (i: number) => page.getByRole('button', { name: `Accent on step ${i}`, exact: true });
	const slide = (i: number) => page.getByRole('button', { name: `Slide on step ${i}`, exact: true });
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	const lane = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data
		.instruments.find((i: any) => i.name === 'synth-voice');
	const lit = (row: string) => page.locator(`.synth-strips .rs-strip[data-row="${row}"] .rs-key.lit`);
	await turnOnPads(page, [0, 1, 2, 3, 4]);
	await page.waitForTimeout(600);

	// A click: one key
	await acc(5).click();
	await expect(acc(5)).toHaveAttribute('aria-pressed', 'true');
	await expect(lit('accents')).toHaveCount(1);

	// A drag along Slide from step 1 to step 4: four keys in one stroke, one undo step
	await page.waitForTimeout(600);
	const a = (await slide(1).boundingBox())!, b = (await slide(4).boundingBox())!;
	await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
	await page.mouse.down();
	for (let k = 1; k <= 12; k++) await page.mouse.move(a.x + a.width / 2 + ((b.x - a.x) * k) / 12, a.y + a.height / 2);
	await page.mouse.up();
	for (const i of [1, 2, 3, 4]) await expect(slide(i)).toHaveAttribute('aria-pressed', 'true');
	await expect(slide(5)).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(600);
	await undo.click();
	await expect(lit('slides')).toHaveCount(0);
	await expect(acc(5)).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(lit('slides')).toHaveCount(4);

	// Saved with the lane and in pattern A
	let saved = await lane();
	expect(saved.accents.slice(0, 6)).toEqual([false, false, false, false, true, false]);
	expect(saved.slides.slice(0, 6)).toEqual([true, true, true, true, false, false]);

	// Pattern B has its own (none), and keeps one set there; back to A, A's
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await expect(lit('accents')).toHaveCount(0);
	await expect(lit('slides')).toHaveCount(0);
	await acc(9).click();
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await expect(acc(5)).toHaveAttribute('aria-pressed', 'true');
	await expect(acc(9)).toHaveAttribute('aria-pressed', 'false');
	await expect(lit('slides')).toHaveCount(4);
	const file = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const trackB = file.patterns.slots[1].tracks.find((t: any) => t.machine === 'rhythm');
	expect(trackB.accents.indexOf(true)).toBe(8);
	expect(trackB.slides.some(Boolean)).toBe(false);

	// Shift later moves them with their steps; Reverse keeps a slide joining the same two notes
	await openPart(page, 'Compose');
	await page.getByRole('button', { name: 'Shift later' }).click();
	await expect(acc(6)).toHaveAttribute('aria-pressed', 'true');
	for (const i of [2, 3, 4, 5]) await expect(slide(i)).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Reverse' }).click();
	saved = await lane();
	// Steps 2–6 on become 11–15; step 6's accent step 11; the slides 2→3…5→6 join 15→14…12→11,
	// so they sit on steps 11 to 14 (each the step before, which comes after)
	expect(saved.steps.map((x: boolean, i: number) => (x ? i + 1 : 0)).filter(Boolean)).toEqual([11, 12, 13, 14, 15]);
	expect(saved.accents.indexOf(true)).toBe(10);
	expect(saved.slides.map((x: boolean, i: number) => (x ? i + 1 : 0)).filter(Boolean)).toEqual([11, 12, 13, 14]);

	// A pattern preset sets the pattern and its rows (item 49): Tresillo's accents on its two
	// downbeats, no slides
	await pick(patternsBox(page), 'Tresillo');
	await expect(lit('accents')).toHaveCount(2);
	for (const i of [1, 9]) await expect(acc(i)).toHaveAttribute('aria-pressed', 'true');
	await expect(lit('slides')).toHaveCount(0);

	// A quick flick from step 2 to step 7 in one move: the keys between are set too
	const f = (await acc(2).boundingBox())!, t = (await acc(7).boundingBox())!;
	await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2);
	await page.mouse.down();
	await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
	await page.mouse.up();
	await expect(lit('accents')).toHaveCount(8);
});

test("item 49: patterns and dice use the rows: a Synth pattern sets Accent, Slide and where noise goes (heard there once the Noise card is on, which it leaves as it is); Drums' patterns and dice roll, ghost and fill, and crash on a cymbal", async ({ page }) => {
	const data = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const lane = (d: any) => d.instruments.find((i: any) => i.name === 'synth-voice');
	const marked = (xs: boolean[]) => xs.map((x, i) => (x ? i + 1 : 0)).filter(Boolean);
	const ribbon = page.getByRole('button', { name: 'Toggle noise' });
	const noiseKey = (i: number) => page.getByRole('button', { name: `Noise on step ${i}`, exact: true });

	// Halftime with the Noise card off: accents on the kick and snare, a slide up into the last
	// ghost, noise on the snare; the card stays off, so its strip shows none
	await pick(patternsBox(page), 'Halftime');
	await expect(ribbon).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('.synth-strips .rs-strip[data-row="accents"] .rs-key.lit')).toHaveCount(2);
	await expect(page.getByRole('button', { name: 'Slide on step 15', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(noiseKey(9)).toHaveAttribute('aria-pressed', 'false');
	let d = await data();
	expect(marked(lane(d).accents)).toEqual([1, 9]);
	expect(marked(lane(d).slides)).toEqual([15]);
	expect(marked(d.synth.noise.mask)).toEqual([9]);
	expect(d.synth.noise.enabled).toBe(false);
	// The card on: the pattern's noise step lights
	await ribbon.click();
	await expect(noiseKey(9)).toHaveAttribute('aria-pressed', 'true');
	await expect(noiseKey(1)).toHaveAttribute('aria-pressed', 'false');

	// Breaks with the card on (it stays on): noise on its snares only, and that's where it's heard
	await pick(patternsBox(page), 'Breaks');
	await expect(ribbon).toHaveAttribute('aria-pressed', 'true');
	d = await data();
	expect(marked(d.synth.noise.mask)).toEqual([5, 8, 13, 16]);
	expect(marked(lane(d).accents)).toEqual([1, 5, 13]);
	const files = unzip((await exportAudio(page, { bars: 1, ending: 'With tail', mix: false, stems: true, midi: false, oneShot: false, normalize: false })).bytes);
	const noise = files[Object.keys(files).find((n) => n.endsWith('_noise.wav'))!];
	expect(noise).toBeTruthy();
	// 120 BPM, a step 0.125 s: steps 1–4 have none, step 5 has
	const before = wavWindow(noise, 0, 0.45).peak, snare = wavWindow(noise, 0.5, 0.6).peak;
	expect(snare).toBeGreaterThan(0.005);
	expect(before).toBeLessThan(snare / 20);

	// The dice: step 1 accented, noise somewhere, the card left on
	await page.getByRole('button', { name: 'Random Synth pattern', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Accent on step 1', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(ribbon).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.synth-strips .rs-strip[data-row="noise"] .rs-key.lit').first()).toBeVisible();

	// Drums: Backbeat's ghost snares and its snare roll ending every 4th bar, Halftime's hat rolls
	await showKey(page, 'Drums').click();
	const drumPatterns = page.getByRole('group', { name: 'Pattern presets · Drums' });
	const cell = (n: string, i: number) => page.getByRole('button', { name: `${n}, step ${i}`, exact: true });
	await pick(drumPatterns, 'Backbeat');
	await expect(shown(drumPatterns)).toHaveText('Backbeat');
	for (const i of [8, 12]) await expect(cell('Snare', i).locator('.dm-ghost')).toHaveCount(1);
	for (const i of [14, 15, 16]) await expect(cell('Snare', i).locator('.dm-bars i')).toHaveCount(4);
	await expect(cell('Snare', 16).locator('.dm-bars i.lit')).toHaveCount(1);
	await expect(cell('Snare', 16).locator('.dm-x')).toHaveText('×2');
	await pick(drumPatterns, 'Halftime');
	await expect(cell('Hat', 8).locator('.dm-x')).toHaveText('×2');
	await expect(cell('Hat', 16).locator('.dm-x')).toHaveText('×3');
	d = await data();
	const rows = d.drums.lane.rows;
	expect(rows[3].repeats[7]).toBe(2);
	expect(rows.every((r: any) => r.chances === undefined), 'never a Chance').toBe(true);

	// The dice: on the factory kit (a Tom in slot 3) never a crash; with Sub's Open hat there, a
	// crash on bar 1 of 4 now and then (four in ten rolls)
	const dice = page.getByRole('button', { name: 'Random Drums pattern', exact: true });
	for (let k = 0; k < 8; k++) {
		await dice.click();
		await expect(cell('Tom', 1).locator('.dm-bars')).toHaveCount(0);
	}
	await pick(page.getByRole('group', { name: 'Sound presets · Drums' }), 'Sub');
	let crashed = false;
	for (let k = 0; k < 30 && !crashed; k++) {
		await dice.click();
		crashed = (await cell('Open hat', 1).locator('.dm-bars i').count()) === 4;
	}
	expect(crashed, 'a crash on bar 1 of 4 in 30 rolls').toBe(true);
	await expect(cell('Open hat', 1)).toHaveAttribute('aria-pressed', 'true');
	await expect(cell('Open hat', 1).locator('.dm-bars i').first()).toHaveClass(/lit/);
	d = await data();
	expect(d.drums.lane.rows.every((r: any) => r.chances === undefined), 'never a Chance').toBe(true);
});

// A project whose Synth lane is A3 everywhere, every step off, no accent or slide, changed by
// `change`: the factory sound, a sine, at 120 BPM (a step 0.125 s)
async function importAccents(page: Page, id: string, change: (lane: any) => void) {
	await importChanged(page, id, (d) => {
		const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
		const n = lane.steps.length;
		lane.steps = Array(n).fill(false);
		lane.velocities = Array(n).fill(1);
		lane.pitches = Array(n).fill(220);
		lane.accents = Array(n).fill(false);
		lane.slides = Array(n).fill(false);
		change(lane);
	});
}

test("Accent: an accented hit is 3 dB louder, and plays at velocity 127 in the MIDI file", async ({ page }) => {
	await importAccents(page, 'Accents', (lane) => {
		lane.steps[0] = lane.steps[8] = true;
		lane.velocities[0] = lane.velocities[8] = 0.5;
		lane.accents[8] = true;
	});
	await expect(page.getByRole('button', { name: 'Accent on step 9', exact: true })).toHaveAttribute('aria-pressed', 'true');
	const wav = await exportWav(page);
	const plain = wavWindow(wav, 0, 0.45).peak, accented = wavWindow(wav, 1.0, 1.45).peak;
	expect(plain).toBeGreaterThan(0.02);
	expect(accented / plain).toBeGreaterThan(1.3);
	expect(accented / plain).toBeLessThan(1.55);

	// The MIDI file: half velocity is 64; the accent 127
	const midi = (await exportAudio(page, { mix: false, stems: false, midi: true, oneShot: false })).bytes;
	const ons: number[] = [];
	for (let i = 22; i < midi.length - 2; i++) if (midi[i] === 0x90 && midi[i + 1] === 57) ons.push(midi[i + 2]);
	expect(ons).toEqual([64, 127]);
});

test("Slide: the next hit's pitch starts at the note before and glides to its own, live and in the export", async ({ page }) => {
	await importAccents(page, 'Slides', (lane) => {
		lane.steps[3] = lane.steps[4] = lane.steps[11] = lane.steps[12] = true;
		lane.velocities[3] = lane.velocities[11] = 0.02; // quiet, so the next hit is what's measured
		lane.pitches[4] = lane.pitches[12] = 440;
		lane.slides[3] = true;
	});
	await expect(page.getByRole('button', { name: 'Slide on step 4', exact: true })).toHaveAttribute('aria-pressed', 'true');

	// The export: step 5 (0.5 s) starts near A3 and rises; step 13 (1.5 s), without the slide, is A4 at once
	const { rate, samples } = wavSamples(await exportWav(page));
	const crossings = (fromS: number, toS: number) => {
		let c = 0;
		for (let i = Math.round(fromS * rate) + 1; i < Math.round(toS * rate); i++) if ((samples[i - 1] < 0) !== (samples[i] < 0)) c++;
		return c / ((toS - fromS) * 1000);
	};
	const slid = crossings(0.515, 0.535), struck = crossings(1.515, 1.535);
	expect(struck).toBeGreaterThan(0.8); // 440 Hz: 0.88 crossings per ms
	expect(slid).toBeLessThan(0.65);     // about 265 Hz there
	expect(crossings(0.8, 0.9)).toBeGreaterThan(0.8); // glided to A4 by 300 ms in (the Pitch card's Decay, 300 ms)

	// Live: step 5's oscillator starts an octave down (−1200 cents) and sweeps back to 0
	await page.evaluate(() => { (window as any).__detuneCalls = []; });
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(async () => (await page.evaluate(() => (window as any).__detuneCalls as any[])).length).toBeGreaterThanOrEqual(5);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const calls = await page.evaluate(() => (window as any).__detuneCalls as any[]);
	const start = calls.find((c) => c[0] === 'set' && Math.abs(c[1] + 1200) < 1);
	expect(start).toBeTruthy();
	const sweep = calls.find((c) => c[0] === 'target' && c[2] === start[2]);
	expect(sweep[1]).toBe(0);
	expect(sweep[3]).toBeCloseTo(0.3 / 4, 6);
	// Step 13 (a second later) isn't slid into: its pitch starts at its own
	expect(calls.some((c) => c[0] === 'set' && c[1] !== 0 && Math.abs(c[2] - start[2] - 1) < 0.01)).toBe(false);
	expect(calls.some((c) => c[0] === 'set' && c[1] === 0 && Math.abs(c[2] - start[2] - 1) < 0.01)).toBe(true);
});

// The Synth's rows END

test("a pad's settings: a key previews the pad as it plays (its noise, its repeats), only while stopped; Play keeps them open", async ({ page }) => {
	const popover = page.locator('.pad-popover');
	// Sources started for notes (the LFO's oscillator starts at 0, "now": not a note). A buffer
	// source (the noise) has a start() of its own, which the init script doesn't see: noted here
	await page.evaluate(() => {
		const w = window as any;
		const orig = AudioBufferSourceNode.prototype.start;
		AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, when = 0, ...rest: any[]) {
			w.__starts.push({ osc: false, when, now: this.context.currentTime });
			return (orig as any).call(this, when, ...rest);
		};
	});
	const starts = () => page.evaluate(() => ((window as any).__starts as { osc: boolean; when: number }[]).filter((s) => s.when > 0));
	const clear = () => page.evaluate(() => { (window as any).__starts.length = 0; });
	// The noise layer on (every pad may add it, until its own switch says no)
	await page.getByRole('button', { name: 'Toggle noise' }).click();
	await expect(page.getByRole('button', { name: 'Toggle noise' })).toHaveAttribute('aria-pressed', 'true');

	await page.locator('.pad-settings-dot').nth(4).click();
	await expect(popover).toContainText('Step 5');

	// Three repeats: a key plays three hits (one oscillator each), with noise
	await popover.getByRole('button', { name: '×3', exact: true }).click();
	await clear();
	await popover.getByRole('button', { name: 'E', exact: true }).click();
	await expect.poll(async () => new Set((await starts()).filter((s) => s.osc).map((s) => s.when.toFixed(4))).size).toBe(3);
	expect((await starts()).filter((s) => !s.osc).length).toBeGreaterThan(0);

	// The pad's noise off (its key on the Noise strip, item 42): the preview has none
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Noise on step 5', exact: true }).click();
	await page.locator('.pad-settings-dot').nth(4).click();
	await expect(popover).toContainText('Step 5');
	await page.waitForTimeout(300);
	await clear();
	await popover.getByRole('button', { name: 'G', exact: true }).click();
	await expect.poll(async () => (await starts()).filter((s) => s.osc).length).toBe(3);
	expect((await starts()).filter((s) => !s.osc).length).toBe(0);

	// Play / Stop leave the settings open; while playing, a key sets the note without a preview
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(popover).toContainText('Step 5');
	await page.waitForTimeout(300);
	const before = (await starts()).length;
	const at = await page.evaluate(() => (window as any).__ctx.currentTime as number);
	await popover.getByRole('button', { name: 'A', exact: true }).click();
	await page.waitForTimeout(150);
	// Notes since the click are the pattern's own (pad 5 is off, nothing else on): none start now
	const near = (await starts()).slice(before).filter((s) => s.osc && Math.abs(s.when - at) < 0.1);
	expect(near).toEqual([]);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(popover).toContainText('Step 5');
	// Anywhere else still closes them
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await expect(popover).toHaveCount(0);
});

test("a pad's repeats can step up or down the key's chord, live, saved and in the MIDI file", async ({ page }) => {
	await turnOnPads(page, [0]);
	const popover = page.locator('.pad-popover');
	await page.locator('.pad-settings-dot').first().click();
	const notes = popover.getByRole('group', { name: 'Repeat notes' });
	// Only with two or more hits
	await expect(notes.getByRole('button', { name: 'Up ↑' })).toBeDisabled();
	await popover.getByRole('button', { name: '×4', exact: true }).click();
	await notes.getByRole('button', { name: 'Up ↑' }).click();
	await expect(notes.getByRole('button', { name: 'Up ↑' })).toHaveAttribute('aria-pressed', 'true');
	await page.keyboard.press('Escape');
	await expect(page.locator('.pad-row .ratchet-badge').first()).toHaveText('×4↑');
	await expect(pads(page).first()).toHaveAccessibleName('Step 1, A3, 4 hits up the chord');

	// Live: each hit's oscillator starts on the next note of the chord (A minor, the starting
	// key and scale: A C E), from the pad's A3
	await page.evaluate(() => {
		const w = window as any;
		w.__oscFreqs = [];
		// The engine schedules the frequency (setValueAtTime, pitchEnv.ts): note what each
		// parameter was set to, and read it when its oscillator starts
		const set = new WeakMap<AudioParam, number>();
		const origSet = AudioParam.prototype.setValueAtTime;
		AudioParam.prototype.setValueAtTime = function (this: AudioParam, v: number, t: number) {
			set.set(this, v);
			return origSet.call(this, v, t);
		};
		const orig = OscillatorNode.prototype.start;
		const ctxIds = new WeakMap<BaseAudioContext, number>();
		let nextCtx = 0;
		OscillatorNode.prototype.start = function (this: OscillatorNode, when = 0, ...rest: any[]) {
			// Notes only: the LFO's oscillator runs below 20 Hz
			const hz = set.get(this.frequency) ?? this.frequency.value;
			if (!ctxIds.has(this.context)) ctxIds.set(this.context, nextCtx++);
			if (hz >= 90) w.__oscFreqs.push({ when, hz, live: this.context instanceof AudioContext, ctx: ctxIds.get(this.context) });
			return (orig as any).call(this, when, ...rest);
		};
	});
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => page.evaluate(() => (window as any).__oscFreqs.filter((h: any) => h.live).length)).toBeGreaterThanOrEqual(4);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// (live notes only: the hit behind the Envelope card renders offline, PR 108)
	const hits = await page.evaluate(() => ((window as any).__oscFreqs as { when: number; hz: number; live: boolean }[])
		.filter((h) => h.live).sort((a, b) => a.when - b.when).slice(0, 4).map((h) => Math.round(69 + 12 * Math.log2(h.hz / 440))));
	expect(hits).toEqual([57, 60, 64, 69]);

	// The WAV export's engine plays them too (its oscillators start in an offline context)
	await page.evaluate(() => { (window as any).__oscFreqs = []; });
	await exportWav(page);
	// (the export's own render only: the hit behind the Envelope card renders offline too, PR 108,
	// and can render while the export does: the render with the most notes is the export's)
	const exported = await page.evaluate(() => {
		const all = ((window as any).__oscFreqs as { when: number; hz: number; ctx: number }[]);
		const counts = new Map<number, number>();
		for (const h of all) counts.set(h.ctx, (counts.get(h.ctx) ?? 0) + 1);
		const ctx = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
		return all.filter((h) => h.ctx === ctx).sort((a, b) => a.when - b.when).slice(0, 4).map((h) => Math.round(69 + 12 * Math.log2(h.hz / 440)));
	});
	expect(exported).toEqual([57, 60, 64, 69]);

	// Saved with the project
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(project.instruments.find((i: any) => i.name === 'synth-voice').repeatNotes[0]).toBe('up');

	// The MIDI file has the four notes
	const midi = (await exportAudio(page, { mix: false, stems: false, midi: true, oneShot: false })).bytes;
	const ons: number[] = [];
	let at = 22;
	const vlq = () => { let n = 0, b; do { b = midi[at++]; n = (n << 7) | (b & 0x7f); } while (b & 0x80); return n; };
	while (at < midi.length) {
		vlq();
		const status = midi[at++];
		if (status === 0xff) { at++; const len = vlq(); at += len; }
		else { if ((status & 0xf0) === 0x90) ons.push(midi[at]); at += 2; }
	}
	expect(ons).toEqual([57, 60, 64, 69]);

	// A pattern sets its own repeats, playing the pad's note
	await pick(patternsBox(page), 'Rolls');
	await expect(page.locator('.ratchet-badge', { hasText: /[↑↓]/ })).toHaveCount(0);
});

// --- Export audio ----------------------------------------------------------------------------

test('Export audio: a loop is exactly N bars, with the echoes from its end folded onto its start', async ({ page }) => {
	await setTempo(page, 80); // the timings below are at 80 BPM
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.fill('Loop Test');
	await name.press('Enter');
	// One note, late in the bar (step 13, 2.25 s in at 80 BPM): its second echo, 1.125 s later,
	// crosses the loop's end
	await turnOnPads(page, [12]);
	const delaySwitch = page.locator('.fx .footswitch').first();
	await openPart(page, 'Pedals');
	await delaySwitch.click();
	await expect(delaySwitch).toHaveAttribute('aria-pressed', 'true');

	// Escape and Cancel leave without exporting
	await chooseFromFileMenu(page, 'Export audio…');
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	await expect(dialog).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();

	// A loop, normalized (the defaults): exactly 2 bars, the last echoes heard at its start
	const loop = await exportAudio(page, { bars: 2, ending: 'Loop', mix: true, stems: false, midi: false, oneShot: false, normalize: true });
	expect(loop.name).toBe('Loop Test_80bpm_Amin_2bars_mix.wav');
	const l = wavSamples(loop.bytes);
	expect(l.frames).toBe(Math.round(2 * 4 * (60 / 80) * l.rate));
	expect(wavWindow(loop.bytes, 0, 2).peak).toBeGreaterThan(0.02);
	expect(wavWindow(loop.bytes, 0, 6).peak).toBeCloseTo(0.891, 2); // −1 dBFS

	// With the tail: a clean start, and the echoes ring on past the 2 bars
	const tail = await exportAudio(page, { ending: 'With tail' });
	expect(tail.name).toBe('Loop Test_80bpm_Amin_2bars-tail_mix.wav');
	const t = wavSamples(tail.bytes);
	expect(t.frames).toBeGreaterThan(l.frames);
	expect(wavWindow(tail.bytes, 0, 2).peak).toBe(0);
	expect(wavWindow(tail.bytes, 6, 6.5).rms).toBeGreaterThan(0.001);
});

// The output limiter (PR 114, src/audio/limiter.ts): brown noise at full Amount peaks at about
// 2.5 times full scale, straight to the output; live and exported it stays under −1 dBFS, and
// the stems still add up to the mix
test('the output limiter keeps a loud sound under −1 dBFS, live and exported, and the stems still add up', async ({ page }) => {
	await turnOnPads(page, [0, 4, 8, 12]);
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	const d = project.data;
	d.transport.volume = 1;
	// White noise: every hit starts its noise buffer at the beginning, and each export (and the
	// live engine) draws a new buffer, so brown noise's opening, which wanders slowly, was loud
	// enough to reach the ceiling only now and then (the mix's peak 0.52–0.89 over 15 runs, on
	// main too); white is near full scale within its first samples, so it reaches it every time
	Object.assign(d.synth.noise, { enabled: true, amount: 1, color: 0.5 });
	d.instruments.find((l: any) => l.type === 'synth').channelVolume = 1;
	await importFiles(page, {
		name: 'loud.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(project)),
	});
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(4);

	const zip = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, midi: false, oneShot: true, normalize: false });
	const files = unzip(zip.bytes);
	const file = (part: string) => files[Object.keys(files).find((n) => n.endsWith(`_${part}.wav`))!];
	expect(Object.keys(files).some((n) => n.endsWith('_noise.wav'))).toBe(true);
	for (const ch of [0, 1]) {
		const mix = wavSamples(file('mix'), ch).samples;
		const stems = ['dry', 'noise'].map((p) => wavSamples(file(p), ch).samples);
		let worst = 0, loudest = 0;
		for (let i = 0; i < mix.length; i++) {
			worst = Math.max(worst, Math.abs(stems[0][i] + stems[1][i] - mix[i]));
			loudest = Math.max(loudest, Math.abs(mix[i]));
		}
		expect(worst, `channel ${ch}`).toBeLessThan(1e-4);
		expect(loudest, `channel ${ch}`).toBeLessThanOrEqual(0.8915);
		expect(loudest, `channel ${ch}: limited, not just quiet`).toBeGreaterThan(0.85);
	}
	const shot = Object.keys(files).find((n) => n.includes('_oneshot_'))!;
	expect(wavPeak(files[shot])).toBeLessThanOrEqual(0.8915);

	// Live: what reaches the speakers stays under the ceiling too
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const live = await page.evaluate(() => (window as any).__peakOver(1500) as Promise<number>);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(live).toBeGreaterThan(0.8);
	expect(live).toBeLessThanOrEqual(0.8915);
});

test('Export audio: effects stems add up to the mix; a MIDI file and a one-shot come in the same zip', async ({ page }) => {
	await setTempo(page, 80); // the names and the MIDI file's timing below are at 80 BPM
	const name = page.getByRole('textbox', { name: 'Project name' });
	await name.fill('Stems');
	await name.press('Enter');
	await turnOnPads(page, [0, 4, 8, 12]);
	// Reverb (Pizz; the Snare preset until PR 136), noise, the delay, and random pitch sweeps:
	// every stem has sound, and each is rendered with the same random numbers as the mix
	await pick(soundsBox(page), 'Pizz');
	await page.getByRole('button', { name: 'Toggle noise' }).click();
	await openPart(page, 'Pedals');
	await page.locator('.fx .footswitch').first().click();
	await openPart(page, 'Sound');
	await page.getByRole('button', { name: 'Scatter', exact: true }).click();

	const zip = await exportAudio(page, {
		bars: 1, ending: 'Loop', mix: true, stems: true, midi: true, oneShot: true, oneShotNote: 'A2 (110 Hz)', normalize: true,
	});
	expect(zip.name).toBe('Stems_80bpm_Amin_1bar.zip');
	const files = unzip(zip.bytes);
	expect(Object.keys(files).sort()).toEqual([
		'Stems_80bpm_Amin_1bar.mid',
		'Stems_80bpm_Amin_1bar_delay.wav', 'Stems_80bpm_Amin_1bar_dry.wav', 'Stems_80bpm_Amin_1bar_mix.wav',
		'Stems_80bpm_Amin_1bar_noise.wav', 'Stems_80bpm_Amin_1bar_reverb.wav',
		'Stems_oneshot_A2.wav',
	]);

	// The stems add up to the mix, sample for sample, in both channels
	for (const ch of [0, 1]) {
		const mix = wavSamples(files['Stems_80bpm_Amin_1bar_mix.wav'], ch).samples;
		const stems = ['dry', 'delay', 'reverb', 'noise'].map((p) => wavSamples(files[`Stems_80bpm_Amin_1bar_${p}.wav`], ch).samples);
		let worst = 0, loudest = 0;
		for (let i = 0; i < mix.length; i++) {
			const sum = stems.reduce((a, s) => a + s[i], 0);
			worst = Math.max(worst, Math.abs(sum - mix[i]));
			loudest = Math.max(loudest, Math.abs(mix[i]));
		}
		expect(worst, `channel ${ch}`).toBeLessThan(1e-3);
		if (ch === 0) expect(loudest).toBeLessThanOrEqual(0.892);
		for (const s of stems) expect(s.length).toBe(mix.length);
	}

	// The MIDI file: 4 notes at A3 (MIDI 57) in a bar at 80 BPM
	const midi = files['Stems_80bpm_Amin_1bar.mid'];
	expect(midi.subarray(0, 4).toString('latin1')).toBe('MThd');
	const noteOns = [...midi.subarray(22)].flatMap((b, i, a) => (b === 0x90 ? [a[i + 1]] : []));
	expect(noteOns).toEqual([57, 57, 57, 57]);

	// The one-shot: one hit, trimmed where it fades, normalized on its own
	const shot = wavSamples(files['Stems_oneshot_A2.wav']);
	expect(shot.frames / shot.rate).toBeLessThan(6);
	expect(shot.frames / shot.rate).toBeGreaterThan(0.1);
	expect(wavWindow(files['Stems_oneshot_A2.wav'], 0, 6).peak).toBeGreaterThan(0.8);
});

test("Export audio: the dialog keeps the last export's choices, until File → New puts back the defaults", async ({ page }) => {
	await turnOnPads(page, [0]);
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	const choices = async () => {
		await chooseFromFileMenu(page, 'Export audio…');
		await expect(dialog).toBeVisible();
		const pressed = async (group: string) =>
			(await dialog.getByRole('group', { name: group }).locator('[aria-pressed="true"]').textContent())!.trim();
		const checked = (name: RegExp) => dialog.getByRole('checkbox', { name }).isChecked();
		const now = {
			bars: await pressed('Bars'), ending: await pressed('Ending'),
			mix: await checked(/^Mix/), stems: await checked(/^Effects stems/), midi: await checked(/^MIDI file/),
			oneShot: await checked(/^One-shot at/), normalize: await checked(/^Normalize/),
		};
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		return now;
	};
	const defaults = { bars: '1', ending: 'Loop', mix: true, stems: false, midi: false, oneShot: false, normalize: true };
	expect(await choices()).toEqual(defaults);

	await exportAudio(page, { bars: 4, ending: 'With tail', mix: true, stems: true, midi: true, oneShot: false, normalize: false });
	const used = { bars: '4', ending: 'With tail', mix: true, stems: true, midi: true, oneShot: false, normalize: false };
	expect(await choices()).toEqual(used);

	// Opening another project keeps them
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	await importFiles(page, {
		name: 'Other.json', mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ ...project, projectId: 'other', meta: { name: 'Other' } })),
	});
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Other');
	expect(await choices()).toEqual(used);

	// A new project starts from the defaults, like everything else
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(0);
	expect(await choices()).toEqual(defaults);
});

// --- MIDI learn ------------------------------------------------------------------------------

// A fake MIDI controller, chosen in the MIDI list; returns how to turn one of its knobs
async function connectController(page: Page) {
	await page.addInitScript(() => {
		const w = window as any;
		w.__midiInput = { id: 'test-controller', name: 'Test Controller', onmidimessage: null };
		const access = { inputs: new Map([['test-controller', w.__midiInput]]), outputs: new Map(), onstatechange: null };
		(navigator as any).requestMIDIAccess = async () => access;
	});
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	await openSettings(page);
	await page.getByRole('button', { name: 'Enable MIDI' }).click();
	const learn = page.getByRole('button', { name: 'Learn', exact: true });
	await expect(learn).toBeDisabled(); // no controller chosen yet
	await page.locator('#midi-input-select').selectOption('test-controller');
	await expect(learn).toBeEnabled();
	// Control change `controller` to `value` (0–127), on MIDI channel `channel` (1–16)
	return (controller: number, value: number, channel = 1) => page.evaluate(([c, v, ch]) =>
		(window as any).__midiInput.onmidimessage({ data: new Uint8Array([0xb0 + ch - 1, c, v]) }), [controller, value, channel]);
}

test("MIDI learn: a controller knob turns the knob it's linked to, along its range, as one undo step, and the link is kept", async ({ page }) => {
	const turn = await connectController(page);
	const learn = page.getByRole('button', { name: 'Learn', exact: true });
	const bar = page.getByRole('region', { name: 'MIDI learn' });
	const cutoff = page.getByRole('slider', { name: 'Cutoff' });
	const pitchDecay = page.locator('[data-midi-id="pitchEnv.decay"]');

	// Before learning, a controller knob turns nothing
	await turn(21, 127);
	await expect(cutoff).toHaveAttribute('aria-valuenow', '5000');

	await learn.click();
	// Learn closes the gear's panel (PR 92), so the knobs under it can be clicked
	await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
	await openSettings(page);
	await expect(learn).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.knob-wrapper.midi-learnable')).toHaveCount(72); // the ambient sounds' Level since item 82, Bass's eight since PR 115, the rail's Pedals since PR 116, Drums' 14 since PR 119, Drift's 9 since PR 122, less the reverb's PRE since PR 126, Drift's Motion depth since PR 137, its Pulse depth since PR 138, its Particle since item 36, Chop's Depth since item 65
	await cutoff.click();
	await expect(cutoff).toHaveClass(/\bmidi-armed\b/);
	await expect(bar).toContainText('Cutoff: turn a knob on your controller.');
	await turn(21, 127);
	// Linked, and the knob jumps to where the controller's knob is
	await expect(bar).toContainText('Cutoff follows CC 21.');
	await expect(cutoff.locator('.knob-midi-badge')).toHaveText('CC 21');
	await expect(cutoff).toHaveAttribute('aria-description', 'Follows CC 21');
	await expect(cutoff).toHaveAttribute('aria-valuenow', '10000');

	// A knob with a logarithmic taper follows its own curve: halfway is about 100 ms, not 1000
	await pitchDecay.click();
	await turn(22, 64, 3);
	await expect(pitchDecay.locator('.knob-midi-badge')).toHaveText('CC 22 ch 3');
	await expect(pitchDecay).toHaveAttribute('aria-valuenow', '102');

	await bar.getByRole('button', { name: 'Done' }).click();
	await expect(bar).toBeHidden();
	await expect(page.locator('.knob-wrapper.midi-learnable')).toHaveCount(0);
	await expect(page.locator('.knob-midi-badge')).toHaveCount(0);

	// After learning: the ends of the controller's turn are the knob's ends. The knob shows
	// its value as a drag would, and lets go once the controller knob rests.
	await turn(21, 0);
	await expect(cutoff).toHaveAttribute('aria-valuenow', '100');
	// The card's screen reads the value (PR 77; a tooltip over the knob before)
	await expect(page.locator('.module.filter .sp-title small')).toContainText('100 Hz');
	await expect(page.locator('.custom-tooltip')).toHaveCount(0, { timeout: 2000 });
	await turn(22, 127); // channel 1: not the knob linked on channel 3
	await expect(pitchDecay).toHaveAttribute('aria-valuenow', '102');
	await turn(22, 0, 3);
	await expect(pitchDecay).toHaveAttribute('aria-valuenow', '5');

	// A sweep of the controller knob is one undo step, like a drag
	await page.waitForTimeout(700);
	for (let v = 10; v <= 120; v += 10) await turn(21, v);
	await expect.poll(async () => Number(await cutoff.getAttribute('aria-valuenow'))).toBeGreaterThan(9000);
	await page.waitForTimeout(700);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(cutoff).toHaveAttribute('aria-valuenow', '100');

	// The links belong to this browser, not to the project: kept after a reload
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	takeTheName(page);
	await page.keyboard.press('Control+s');
	await expect(page.locator('.pc-dot')).toHaveClass(/\bsaved\b/);
	expect(JSON.parse((await page.evaluate(() => localStorage.getItem('ewave-studio2:midi-map')))!))
		.toEqual({ '1:21': 'filter.cutoff', '3:22': 'pitchEnv.decay' });
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	await openSettings(page);
	await page.getByRole('button', { name: 'Enable MIDI' }).click();
	await page.locator('#midi-input-select').selectOption('test-controller');
	await turn(21, 127);
	await expect(cutoff).toHaveAttribute('aria-valuenow', '10000');

	// In a part that's closed (item 83) it still follows, out of sight
	await openPart(page, 'Song');
	await expect(cutoff).toBeHidden();
	await turn(21, 0);
	await openPart(page, 'Sound');
	await expect(cutoff).toHaveAttribute('aria-valuenow', '100');
});

test('MIDI learn: one controller knob per knob; Delete, Clear all and Escape; greyed-out knobs wait', async ({ page }) => {
	const turn = await connectController(page);
	const learn = page.getByRole('button', { name: 'Learn', exact: true });
	const bar = page.getByRole('region', { name: 'MIDI learn' });
	const cutoff = page.getByRole('slider', { name: 'Cutoff' });
	const resonance = page.getByRole('slider', { name: 'Resonance' });
	const attack = page.getByRole('slider', { name: 'Attack' });
	const badge = (knob: typeof cutoff) => knob.locator('.knob-midi-badge');
	await learn.click();

	// A controller knob linked to another knob leaves the first
	await cutoff.click();
	await turn(21, 64);
	await resonance.click();
	await turn(21, 64);
	await expect(badge(resonance)).toHaveText('CC 21');
	await expect(badge(cutoff)).toHaveCount(0);
	// ... and a knob linked to another controller knob leaves the first
	await resonance.click();
	await turn(30, 64);
	await expect(badge(resonance)).toHaveText('CC 30');
	expect(JSON.parse((await page.evaluate(() => localStorage.getItem('ewave-studio2:midi-map')))!))
		.toEqual({ '1:30': 'filter.resonance' });

	// From the keyboard: Enter arms the focused knob, Delete unlinks it
	await attack.focus();
	await page.keyboard.press('Enter');
	await turn(22, 0);
	await expect(badge(attack)).toHaveText('CC 22');
	await page.keyboard.press('Delete');
	await expect(badge(attack)).toHaveCount(0);
	await expect(bar).toContainText('Attack no longer follows the controller.');

	// A greyed-out knob (the delay is off) can be linked; it moves once its module is on
	const delayMix = page.locator('[data-midi-id="delay.mix"]');
	await expect(delayMix).toHaveAttribute('aria-disabled', 'true');
	await openPart(page, 'Pedals');
	await delayMix.focus();
	await page.keyboard.press('Enter');
	await turn(23, 127);
	await expect(bar).toContainText('Delay mix follows CC 23 once its module is on.');
	await expect(delayMix).toHaveAttribute('aria-valuenow', '0.3');

	await bar.getByRole('button', { name: 'Clear all' }).click();
	await expect(page.locator('.knob-midi-badge')).toHaveCount(0);
	await expect(bar.getByRole('button', { name: 'Clear all' })).toHaveCount(0);
	await openPart(page, 'Sound');
	const q = (await resonance.getAttribute('aria-valuenow'))!;
	await turn(30, 0);
	await page.waitForTimeout(100);
	await expect(resonance).toHaveAttribute('aria-valuenow', q);

	// Escape ends learn mode
	await page.keyboard.press('Escape');
	await expect(bar).toBeHidden();
	await openSettings(page);
	await expect(learn).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('.knob-wrapper.midi-learnable')).toHaveCount(0);
});

// --- Install as an app (PWA) -------------------------------------------------------------------

test.describe('Install as an app (PWA)', () => {
	test.use({ serviceWorkers: 'allow' });

	// The service worker has saved the app's files and serves this page
	const workerReady = (page: Page) => page.waitForFunction(() => !!navigator.serviceWorker.controller);

	test('Chrome can install it: manifest, icons and a service worker for /studio2/ only', async ({ page, context }) => {
		await workerReady(page);
		const cdp = await context.newCDPSession(page);
		expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
		const manifest = await cdp.send('Page.getAppManifest');
		expect(manifest.errors).toEqual([]);
		expect(manifest.url).toMatch(/\/studio2\/manifest\.json$/);
		const m = JSON.parse(manifest.data!);
		expect(m).toMatchObject({ name: 'Ephemeral Wave Synth 2', start_url: './', scope: './', display: 'standalone' });
		// Each icon is the size it says
		for (const icon of m.icons) {
			expect(await page.evaluate(async (src) => {
				const img = new Image();
				img.src = src;
				await img.decode();
				return `${img.naturalWidth}x${img.naturalHeight}`;
			}, icon.src)).toBe(icon.sizes);
		}
		// Never the main site or /studio/
		expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.scope))
			.toBe(new URL('/studio2/', page.url()).href);
	});

	test("File → Install app… appears while the browser offers to install, and shows the browser's dialog", async ({ page }) => {
		const fileMenu = page.getByRole('button', { name: 'File ▾' });
		const install = page.getByRole('menuitem', { name: 'Install app…' });
		await fileMenu.click();
		await expect(page.getByRole('menuitem', { name: 'Export audio…' })).toBeVisible();
		await expect(install).toHaveCount(0); // not offered (yet)
		await fileMenu.click(); // closes it
		await expect(page.getByRole('menuitem', { name: 'Export audio…' })).toBeHidden();

		// Chrome offers it (headless Chrome doesn't by itself)
		await page.evaluate(() => {
			const w = window as any;
			w.__installPrompts = 0;
			const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
				prompt: async () => { w.__installPrompts++; },
				userChoice: Promise.resolve({ outcome: 'accepted' }),
			});
			window.dispatchEvent(offer);
			w.__offerPrevented = offer.defaultPrevented; // no mini-infobar: the menu item instead
		});
		expect(await page.evaluate(() => (window as any).__offerPrevented)).toBe(true);
		await fileMenu.click();
		await install.click();
		expect(await page.evaluate(() => (window as any).__installPrompts)).toBe(1);
		await expect(install).toHaveCount(0); // the menu closed
		await fileMenu.click();
		await expect(page.getByRole('menuitem', { name: 'Export audio…' })).toBeVisible();
		await expect(install).toHaveCount(0); // a browser's offer can be used once
	});

	test('works offline once it has been opened, sound included', async ({ page, context }) => {
		await workerReady(page);
		await context.setOffline(true);
		await page.reload();
		await expect(pads(page)).toHaveCount(16);
		await turnOnPads(page, [0]);
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		await context.setOffline(false);
	});

	test('a new version installs in the background and waits for Reload; a half-uploaded deploy is never used', async ({ page }) => {
		await workerReady(page);
		// A deploy, staged in the build the test server serves (put back afterwards): a new
		// index.html, and the sw.js that lists it
		const swFile = 'dist/sw.js', htmlFile = 'dist/index.html';
		const sw = readFileSync(swFile, 'utf8'), html = readFileSync(htmlFile, 'utf8');
		const nextHtml = html.replace('</body>', '<!-- next version --></body>');
		const sha = (s: string) => createHash('sha256').update(s).digest('hex');
		const nextSw = sw.replace(/"version": "\w{12}"/, '"version": "000000000002"').replace(sha(html), sha(nextHtml));
		expect(nextSw).toContain(sha(nextHtml));

		const checkForUpdate = () => page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
		const installing = () => page.evaluate(async () => {
			const r = (await navigator.serviceWorker.getRegistration())!;
			return { installing: !!r.installing, waiting: !!r.waiting };
		});
		const versions = () => page.evaluate(() => caches.keys());
		const notice = page.getByRole('region', { name: 'New version' });
		const before = await versions();
		try {
			// The new sw.js is up, but index.html is still the old one: that install fails, and
			// the app keeps its files
			writeFileSync(swFile, nextSw);
			await checkForUpdate();
			await expect.poll(installing).toEqual({ installing: false, waiting: false });
			expect(await versions()).toEqual(before);
			await expect(notice).toHaveCount(0);

			// The upload has finished: the new version installs, then waits to be asked
			writeFileSync(htmlFile, nextHtml);
			await checkForUpdate();
			await expect(notice).toBeVisible();
			await expect(notice).toContainText('A new version of the app is ready.');
			expect(await page.content()).not.toContain('next version');

			const reloaded = page.waitForEvent('load');
			await notice.getByRole('button', { name: 'Reload' }).click();
			await reloaded;
			expect(await page.content()).toContain('<!-- next version -->');
			await expect(pads(page)).toHaveCount(16);
			await expect(notice).toHaveCount(0);
			expect(await versions()).toEqual(['ewave-studio2-app-000000000002']); // the old files are gone
		} finally {
			writeFileSync(swFile, sw);
			writeFileSync(htmlFile, html);
		}
	});
});

// --- Knob notches --------------------------------------------------------------------------------

// Drag a knob up (or down) one pixel at a time; the value after each pixel
async function dragKnob(page: Page, knob: Locator, pixels: number) {
	await knob.scrollIntoViewIfNeeded();
	const box = (await knob.boundingBox())!;
	const x = box.x + box.width / 2, y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	const values: number[] = [];
	for (let i = 1; i <= Math.abs(pixels); i++) {
		await page.mouse.move(x, y - Math.sign(pixels) * i);
		values.push(Number(await knob.getAttribute('aria-valuenow')));
	}
	await page.mouse.up();
	return values;
}

// How many pixels in a row the drag stayed on `value`
const heldFor = (values: number[], value: number) =>
	Math.max(0, ...values.map((_, i) => values.slice(i).findIndex((v) => v !== value)).map((n, i) => (values[i] === value ? (n < 0 ? values.length - i : n) : 0)));

test('knob notches: Tempo and Swing hold at common values while dragged, and light up on one', async ({ page }) => {
	const tempo = page.getByRole('slider', { name: 'Tempo' });
	const swing = page.getByRole('slider', { name: 'Swing' });
	const tempoBox = page.locator('.tempo-stepper .stepper-value');
	await expect(tempo.locator('.dial-detent')).toHaveCount(7);
	await expect(swing.locator('.dial-detent')).toHaveCount(5);
	await expect(page.getByRole('slider', { name: 'Volume' }).locator('.dial-detent')).toHaveCount(0);

	// The page starts at 120 BPM, a notch: its tick, the pointer and the readout light up
	await expect(tempo).toHaveAttribute('aria-valuenow', '120');
	await expect(tempo).toHaveClass(/\bat-detent\b/);
	await expect(tempo.locator('.dial-detent.is-on')).toHaveCount(1);
	await expect(tempoBox).toHaveClass(/\bon-stop\b/);

	// Down from 120: about 1.4 BPM a pixel, but each notch holds for 14 px
	const bpm = await dragKnob(page, tempo, -150);
	for (const notch of [100, 90, 60]) expect(heldFor(bpm, notch)).toBeGreaterThanOrEqual(14);
	expect(heldFor(bpm, 110)).toBeLessThanOrEqual(2); // not a notch
	// It never jumps: each pixel moves it by at most two steps
	bpm.reduce((a, b) => { expect(a - b).toBeLessThanOrEqual(2); expect(b).toBeLessThanOrEqual(a); return b; }, 120);
	// Off a notch, nothing is lit
	await dragKnob(page, tempo, 10);
	await expect(tempo).not.toHaveClass(/\bat-detent\b/);
	await expect(tempo.locator('.dial-detent.is-on')).toHaveCount(0);
	await expect(tempoBox).not.toHaveClass(/\bon-stop\b/);

	// Swing (4 px a 1 % step): each notch holds for its step and 14 px more
	const amounts = await dragKnob(page, swing, 260);
	for (const notch of SWING_DETENTS) expect(heldFor(amounts, notch)).toBeGreaterThanOrEqual(16);
	expect(heldFor(amounts, 0.3)).toBeLessThanOrEqual(5);
	// The triplet notch says so, and lights up: from 0, the middle of its hold
	await dragKnob(page, swing, -300);
	await expect(swing).toHaveAttribute('aria-valuenow', '0');
	const triplet = SWING_DETENTS.indexOf(0.33);
	await dragKnob(page, swing, Math.round((0.33 / 0.5 + (triplet + 0.5) * DETENT_HOLD) * 200));
	await expect(swing).toHaveAttribute('aria-valuenow', '0.33');
	await expect(swing).toHaveAttribute('aria-valuetext', '33% (triplet)');
	await expect(swing).toHaveClass(/\bat-detent\b/);
	await expect(page.locator('.stepper-value.on-stop', { hasText: '33%' })).toBeVisible();
});

test('knob notches: a two-way knob holds at its middle; a MIDI controller can reach 120 BPM', async ({ page }) => {
	// Filter Env Amt starts at 0: a drag first holds there, then moves
	const envAmt = page.getByRole('slider', { name: 'Env Amt' });
	await expect(envAmt).toHaveAttribute('aria-valuenow', '0');
	await expect(envAmt).toHaveClass(/\bat-detent\b/); // its zero tick is a notch, lit
	await expect(envAmt.locator('.dial-zero.dial-detent.is-on')).toHaveCount(1);
	const up = await dragKnob(page, envAmt, 20);
	expect(heldFor(up, 0)).toBeGreaterThanOrEqual(3);
	expect(up.at(-1)).toBeGreaterThan(0);
	// Dragged through from below, it holds again at 0
	await dragKnob(page, envAmt, -60);
	expect(heldFor(await dragKnob(page, envAmt, 60), 0)).toBeGreaterThanOrEqual(6);

	// Noise Color: a notch at each named color
	await expect(page.getByRole('slider', { name: 'Noise color' }).locator('.dial-detent')).toHaveCount(3);

	// A controller knob linked to Tempo, swept from one end to the other, lands on every notch
	// (without notches its 128 steps go 119, 121)
	const turn = await connectController(page);
	await page.getByRole('button', { name: 'Learn', exact: true }).click();
	const tempo = page.getByRole('slider', { name: 'Tempo' });
	await tempo.click();
	await turn(20, 0);
	await page.keyboard.press('Escape');
	await expect(tempo).toHaveAttribute('aria-valuenow', '20');
	const reached = await page.evaluate(async () => {
		const seen: number[] = [];
		const knob = document.querySelector('[data-midi-id="transport.tempo"]')!;
		for (let cc = 0; cc < 128; cc++) {
			(window as any).__midiInput.onmidimessage({ data: new Uint8Array([0xb0, 20, cc]) });
			await new Promise((r) => setTimeout(r));
			seen.push(Number(knob.getAttribute('aria-valuenow')));
		}
		return seen;
	});
	for (const notch of TEMPO_DETENTS) expect(reached).toContain(notch);
	expect(reached.at(-1)).toBe(300);
});

// --- Melody Maker --------------------------------------------------------------------------------

// The note on each of these pads (they must be on): "C4", "D#4", ...
const padNotes = (page: Page, indexes: number[]) => Promise.all(indexes.map(async (i) =>
	((await pads(page).nth(i).getAttribute('aria-label')) ?? '').replace(/^Step \d+, /, '').split(',')[0]));
const NOTE_INDEX: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const noteMidi = (name: string) => {
	const m = /^([A-G][#b]?)(-?\d+)$/.exec(name)!;
	return (Number(m[2]) + 1) * 12 + NOTE_INDEX[m[1]];
};
const keyButton = (page: Page, key: string) => page.locator('.mm-kb').getByRole('radio', { name: key, exact: true });

// The Melody Maker's choices (PR 76: no dropdowns). Scale, Arp pattern and Arp tones are
// steppers whose name opens a list (chooseOption, below, as it did for the dropdowns); the
// arpeggio's Rate is a switch
const arpRate = (page: Page, rate: string) => page.getByRole('radiogroup', { name: 'Arp rate' }).getByRole('radio', { name: rate, exact: true });
async function chooseRate(page: Page, rate: string) {
	await arpRate(page, rate).click();
}

async function chooseOption(page: Page, select: string, option: string) {
	await page.getByRole('button', { name: new RegExp(`^${select}:`) }).click(); // "Scale: Minor"
	// The chosen one reads "● Minor"
	await page.getByRole('option', { name: new RegExp(`^(● )?${option}$`) }).click();
}

test("Melody Maker: no ⋯ menu and no Active Pads Only; Skip (Arpeggio) is a toggle on the card, saved", async ({ page }) => {
	const card = page.locator('.module.melody');
	await expect(card.getByRole('button', { name: 'Advanced options' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Active Pads Only' })).toHaveCount(0); // PR 98
	const skip = card.getByRole('button', { name: 'Skip', exact: true });
	await openPart(page, 'Compose');
	const height = (await card.boundingBox())!.height;

	// Arpeggio shows its toggle; the card keeps its height in both modes
	await expect(skip).toBeHidden();
	await card.getByRole('button', { name: 'Arpeggio', exact: true }).click();
	await expect(skip).toBeVisible();
	await expect(skip).toHaveAttribute('aria-pressed', 'false');
	expect((await card.boundingBox())!.height).toBe(height);

	// Saved with the project, and File → New puts it back
	await skip.click();
	await card.getByRole('button', { name: 'Melody', exact: true }).click();
	expect((await card.boundingBox())!.height).toBe(height);
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.melody;
	expect(await saved()).toMatchObject({ arpSkip: true });
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	expect(await saved()).toMatchObject({ arpSkip: false });
	expect(await saved()).not.toHaveProperty('activeOnly');
});

test('Melody Maker: Generate gives new notes to the pads that are on; with none on, all 16, turned on (PR 98)', async ({ page }) => {
	const card = page.locator('.module.melody');
	const generate = card.getByRole('button', { name: 'Generate melody' });
	const lane = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'))
		.data.instruments.find((i: any) => i.name === 'synth-voice') as { steps: boolean[]; pitches: number[] };

	// None on: every pad gets a note and is turned on, one undo step
	const empty = await lane();
	expect(empty.steps.some(Boolean)).toBe(false);
	await page.waitForTimeout(600); // let the undo history note the starting pattern
	await openPart(page, 'Compose');
	await generate.click();
	let after = await lane();
	expect(after.steps).toEqual(Array(16).fill(true));
	await page.waitForTimeout(600);
	await page.keyboard.press('Control+z');
	await expect.poll(async () => (await lane()).steps.some(Boolean)).toBe(false);

	// Some on: only those get new notes; the pads that are off stay off, on their notes
	await turnOnPads(page, [0, 5]);
	const before = await lane();
	// Generate until pad 6 has another note: a melody's note is random, and pad 6 can land back
	// on its own (A, about 1 in 15). Seeding Math.random didn't help: the page draws random
	// numbers of its own between the seed and the click, more or fewer on a busier machine.
	const pad6 = page.locator('.pad-row').getByRole('button', { name: /^Step 6, / });
	const startName = await pad6.getAttribute('aria-label');
	for (let k = 0; k < 20 && (await pad6.getAttribute('aria-label')) === startName; k++) await generate.click();
	after = await lane();
	expect(after.steps).toEqual(before.steps);
	after.pitches.forEach((hz, i) => {
		if (i !== 0 && i !== 5) expect(hz, `pad ${i + 1}`).toBeCloseTo(before.pitches[i], 3);
	});
	expect(after.pitches[5]).not.toBeCloseTo(before.pitches[5], 3);
});

test('Melody Maker: clicking a key moves the pattern there, the shorter way, plays it, and is one undo step', async ({ page }) => {
	const on = [0, 4, 8, 12];
	await turnOnPads(page, on);
	expect(await padNotes(page, on)).toEqual(['A3', 'A3', 'A3', 'A3']);
	await page.waitForTimeout(600); // let the undo history note the starting pattern

	const before = await notesPlayed(page);
	await openPart(page, 'Compose');
	await keyButton(page, 'C').click();
	await expect(keyButton(page, 'C')).toHaveAttribute('aria-checked', 'true');
	expect(await padNotes(page, on)).toEqual(['C4', 'C4', 'C4', 'C4']); // A → C: up 3, not down 9
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(before); // and the key sounded

	await page.waitForTimeout(600);
	await keyButton(page, 'G').click();
	expect(await padNotes(page, on)).toEqual(['G3', 'G3', 'G3', 'G3']); // C → G: down 5, not up 7
	// Pads that are off moved with the rest (G3 is 196 Hz)
	const pitches = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'))
		.data.instruments.find((i: any) => i.name === 'synth-voice').pitches as number[];
	for (const hz of pitches) expect(hz).toBeCloseTo(196, 1);

	// Undo goes back to C, pads and key together
	await page.waitForTimeout(600);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(keyButton(page, 'C')).toHaveAttribute('aria-checked', 'true');
	expect(await padNotes(page, on)).toEqual(['C4', 'C4', 'C4', 'C4']);
});

test('while playing, a key waits for the next bar (a ghost and a caption), a pattern does not; Shift+click is at once, Stop applies it, Undo drops it', async ({ page }) => {
	// Pad 1 only: a note at each bar's start (120 BPM: a step is 0.125 s, a bar 2 s)
	await turnOnPads(page, [0]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	// The first bar's step 1 (an oscillator started "now", at 0, isn't a note)
	await expect.poll(() => page.evaluate(() => (window as any).__starts.some((s: any) => s.osc && s.when > 0))).toBe(true);
	const t0 = await page.evaluate(() => (window as any).__starts.find((s: any) => s.osc && s.when > 0).when as number);
	const BAR = 2, STEP = 0.125;
	const ctxTime = () => page.evaluate(() => (window as any).__ctx.currentTime as number);
	// Waits (in the page, every few ms) until pad 1's label or the lit pattern changes; the time then
	const changeTime = () => page.evaluate(() => new Promise<number>((resolve) => {
		const read = () => document.querySelector('.pad-row .padTEST')!.getAttribute('aria-label') + '|' +
			[...document.querySelectorAll('.ps .ps-val')].map((b) => b.textContent).join();
		const was = read();
		const id = setInterval(() => {
			if (read() !== was) { clearInterval(id); resolve((window as any).__ctx.currentTime); }
		}, 3);
	}));
	// The next bar's start after the context time t
	const nextBar = (t: number) => t0 + Math.ceil((t - t0) / BAR + 1e-6) * BAR;
	// Wait until a quarter of the way into a bar
	const intoBar = async () => {
		const t = await ctxTime();
		const target = nextBar(t) + BAR / 4;
		await page.waitForTimeout((target - t) * 1000);
	};

	// A key: it blinks, nothing moves and nothing sounds until the next bar's step 1
	await intoBar();
	const clickedAt = await ctxTime();
	const notesBefore = await notesPlayed(page);
	const changed = changeTime();
	await openPart(page, 'Compose');
	await keyButton(page, 'C').click();
	await expect(keyButton(page, 'C')).toHaveClass(/is-queued/);
	await expect(keyButton(page, 'A')).toHaveAttribute('aria-checked', 'true');
	expect(await padNotes(page, [0])).toEqual(['A3']);
	const at = await changed;
	const bar = nextBar(clickedAt);
	// Built just before the bar (the scheduler looks 100 ms ahead), not before the bar started
	expect(at).toBeGreaterThan(bar - 0.25);
	expect(at).toBeLessThan(bar + 0.05);
	expect(await padNotes(page, [0])).toEqual(['C4']);
	await expect(keyButton(page, 'C')).toHaveAttribute('aria-checked', 'true');
	await expect(keyButton(page, 'C')).not.toHaveClass(/is-queued/);
	// No audition note: the only notes since the click are the new bar's
	const since = await page.evaluate((n) => (window as any).__starts.filter((s: any) => s.osc).slice(n).map((s: any) => s.when) as number[], notesBefore);
	for (const when of since) expect(when).toBeGreaterThan(bar - 0.01);

	// While it waits, the key shows a ghost of the chosen colour, and the caption says so
	await intoBar();
	await keyButton(page, 'D').click();
	await expect(keyButton(page, 'D')).toHaveClass(/is-queued/);
	const ghost = await keyButton(page, 'D').evaluate((el) => {
		const a = getComputedStyle(el, '::after');
		return { content: a.content, opacity: Number(a.opacity), bg: a.backgroundColor };
	});
	expect(ghost.content).not.toBe('none');
	expect(ghost.opacity).toBeGreaterThan(0.2);
	// a tint of the LEDs' colour since PR 93 (the wash's gradient before)
	expect(ghost.bg).not.toBe('rgba(0, 0, 0, 0)');
	await expect(page.locator('.mm-queued-note')).toHaveText('· D at the next bar (Shift+click: now)');
	await expect(keyButton(page, 'D')).toHaveAttribute('aria-checked', 'true', { timeout: 3000 });
	await expect(page.locator('.mm-queued-note')).toHaveCount(0);

	// A pattern changes at once, playing or not (the maintainer's call after PR 55)
	await pick(patternsBox(page), 'Tresillo');
	await expect(shown(patternsBox(page))).toHaveText('Tresillo');

	// Shift+click doesn't wait
	await intoBar();
	await keyButton(page, 'E').click({ modifiers: ['Shift'] });
	await expect(keyButton(page, 'E')).toHaveAttribute('aria-checked', 'true'); // at once
	await expect(keyButton(page, 'E')).not.toHaveClass(/is-queued/);

	// Undo throws away what was waiting: the bar comes and nothing changes
	await intoBar();
	await keyButton(page, 'F').click();
	await expect(keyButton(page, 'F')).toHaveClass(/is-queued/);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+z');
	await expect(keyButton(page, 'F')).not.toHaveClass(/is-queued/);
	await page.waitForTimeout(BAR * 1000);
	await expect(keyButton(page, 'F')).toHaveAttribute('aria-checked', 'false');

	// Stop: what was waiting happens at once
	await keyButton(page, 'F').click();
	await expect(keyButton(page, 'F')).toHaveClass(/is-queued/);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(keyButton(page, 'F')).toHaveAttribute('aria-checked', 'true');
	await expect(keyButton(page, 'F')).not.toHaveClass(/is-queued/);

	// Stopped, a key moves at once and plays, as before
	const quiet = await notesPlayed(page);
	await keyButton(page, 'G').click();
	await expect(keyButton(page, 'G')).toHaveAttribute('aria-checked', 'true');
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(quiet);
});

const slotButton = (page: Page, name: string) => page.locator('.mr-slots').getByRole('button', { name: `Pattern ${name}`, exact: true });
const onPads = async (page: Page) => (await pads(page).evaluateAll((els) => els.map((el, i) => (el.classList.contains('selected') ? i : -1)))).filter((i) => i >= 0);

test('Patterns A–F: each slot keeps its own pattern; Copy; a key moves every slot; saved, imported, one undo step', async ({ page }) => {
	await turnOnPads(page, [0, 4]);
	await openPart(page, 'Song');
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await expect(slotButton(page, 'B')).toHaveClass(/empty/);

	// B: an empty pattern; stopped, at once
	await slotButton(page, 'B').click();
	await expect(slotButton(page, 'B')).toHaveAttribute('aria-pressed', 'true');
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'false');
	expect(await onPads(page)).toEqual([]);
	await turnOnPads(page, [2]);
	await expect(slotButton(page, 'B')).not.toHaveClass(/empty/);
	await slotButton(page, 'A').click();
	expect(await onPads(page)).toEqual([0, 4]);
	await slotButton(page, 'B').click();
	expect(await onPads(page)).toEqual([2]);
	expect(await padNotes(page, [2])).toEqual(['A3']);

	// A key picked moves every slot, not only the one playing
	await openPart(page, 'Compose');
	await keyButton(page, 'C').click();
	expect(await padNotes(page, [2])).toEqual(['C4']);
	await openPart(page, 'Song');
	await slotButton(page, 'A').click();
	expect(await padNotes(page, [0, 4])).toEqual(['C4', 'C4']);

	// Copy, then C: C gets A's pattern and plays; Esc puts Copy back up
	await page.waitForTimeout(500); // each change its own undo step (useUndoHistory's SETTLE_MS)
	const copy = page.locator('.mr-copy');
	await copy.click();
	await expect(copy).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.mr-cap')).toHaveText('Copy A to');
	await page.keyboard.press('Escape');
	await expect(copy).toHaveAttribute('aria-pressed', 'false');
	await copy.click();
	await slotButton(page, 'C').click();
	await expect(copy).toHaveAttribute('aria-pressed', 'false');
	await expect(slotButton(page, 'C')).toHaveAttribute('aria-pressed', 'true');
	expect(await onPads(page)).toEqual([0, 4]);
	await page.waitForTimeout(500);
	await pads(page).nth(4).click(); // C changes; A doesn't
	expect(await onPads(page)).toEqual([0]);

	// Saved in the project file: the current slot is the lane, the others their own
	const file = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	const slots = file.data.patterns.slots;
	expect(file.data.patterns.current).toBe(2);
	expect(slots.map((s: any) => s?.tracks[0].steps.flatMap((on: boolean, i: number) => (on ? [i] : [])) ?? null))
		.toEqual([[0, 4], [2], [0], null, null, null]);
	expect(slots[0].tracks[0].machine).toBe('rhythm');

	// Undo: back to before the pad (one step), then to A before the copy (one step)
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.waitForTimeout(500);
	await page.keyboard.press('Control+z');
	await expect.poll(() => onPads(page)).toEqual([0, 4]);
	await page.keyboard.press('Control+z');
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await expect(slotButton(page, 'C')).toHaveClass(/empty/);

	// An imported project opens on its own slot; one saved before PR 109 has its pattern in A
	await importChanged(page, 'Slots', (d) => { d.patterns = file.data.patterns; d.instruments.find((i: any) => i.name === 'synth-voice').steps = file.data.patterns.slots[2].tracks[0].steps; });
	await expect(slotButton(page, 'C')).toHaveAttribute('aria-pressed', 'true');
	await slotButton(page, 'B').click();
	expect(await onPads(page)).toEqual([2]);
	await importChanged(page, 'Old', (d) => { delete d.patterns; });
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	expect(await onPads(page)).toEqual([2]);
	await expect(slotButton(page, 'B')).toHaveClass(/empty/);

	// File → New: six empty slots, A (E and F since item 70)
	await slotButton(page, 'F').click();
	await chooseFromFileMenu(page, 'New');
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	for (const n of ['A', 'B', 'C', 'D', 'E', 'F']) await expect(slotButton(page, n)).toHaveClass(/empty/);
});

test('Copy pressed twice: Evolve, the slot clicked a variation of the pattern showing, played at once; a third press puts Copy up; one undo step', async ({ page }) => {
	const copy = page.locator('.mr-copy');
	const caption = page.locator('.mr-cap');
	const notes = (t: any) => t.steps.flatMap((on: boolean, i: number) => (on ? [`${i}:${Math.round(t.pitches[i])}:${t.ratchets[i]}`] : []));
	await turnOnPads(page, [0, 4, 8, 12]);
	await page.waitForTimeout(SETTLED);
	await openPart(page, 'Song');
	const width = (await copy.boundingBox())!.width;

	// Down: Copy A to; again: Evolve A to, the cap as wide; again: up
	await copy.click();
	await expect(caption).toHaveText('Copy A to');
	await copy.click();
	await expect(copy).toHaveText('Evolve');
	await expect(copy).toHaveAttribute('aria-pressed', 'true');
	await expect(caption).toHaveText('Evolve A to');
	await expect(slotButton(page, 'B')).toHaveAttribute('title', 'Evolve to B');
	expect((await copy.boundingBox())!.width).toBe(width);
	await copy.click();
	await expect(copy).toHaveAttribute('aria-pressed', 'false');
	await expect(copy).toHaveText('Copy');
	await expect(caption).toHaveText('Pattern');
	// Esc from Evolve: up, and the next press is Copy again
	await copy.click();
	await copy.click();
	await page.keyboard.press('Escape');
	await expect(copy).toHaveAttribute('aria-pressed', 'false');
	await copy.click();
	await expect(caption).toHaveText('Copy A to');
	await page.keyboard.press('Escape');

	// Evolve into C: C gets A with a few changes and is the one showing; A as it was
	await page.evaluate(() => {
		const w = window as any;
		w.__realRandom ??= Math.random;
		let a = 7;
		Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
	});
	await copy.click();
	await copy.click();
	await slotButton(page, 'C').click();
	await page.evaluate(() => { const w = window as any; if (w.__realRandom) Math.random = w.__realRandom; });
	await expect(copy).toHaveAttribute('aria-pressed', 'false');
	await expect(copy).toHaveText('Copy');
	await expect(slotButton(page, 'C')).toHaveAttribute('aria-pressed', 'true');
	await expect(slotButton(page, 'C')).not.toHaveClass(/empty/);
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const a = data.patterns.slots[0].tracks[0], c = data.patterns.slots[2].tracks[0];
	expect(data.patterns.current).toBe(2);
	expect(a.steps.flatMap((on: boolean, i: number) => (on ? [i] : []))).toEqual([0, 4, 8, 12]);
	expect(notes(c)).not.toEqual(notes(a));
	expect(await onPads(page)).toEqual(c.steps.flatMap((on: boolean, i: number) => (on ? [i] : [])));

	// One undo step: back to A, C empty
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+z');
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await expect(slotButton(page, 'C')).toHaveClass(/empty/);
	expect(await onPads(page)).toEqual([0, 4, 8, 12]);
});

test("item 13: each pattern slot keeps its pads' waves and noise; a sound preset sets every slot's waves; the chain exports each bar's noise", async ({ page }) => {
	const tile = (name: string) => page.getByRole('radio', { name, exact: true });
	const lit = page.locator('.ds-grid .wave-row [role="radio"][aria-checked="true"]');
	const noiseCard = page.locator('.module.noise');
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const offbeats = Array.from({ length: 16 }, (_, i) => i % 4 === 2);

	// A: pad 1 on Square, noise on the offbeats only (pad 1 has none)
	await turnOnPads(page, [0]);
	await tile('SQUARE').click();
	await noiseCard.getByRole('button', { name: 'Offbeats' }).click();
	await expect(page.getByRole('button', { name: 'Toggle noise' })).toHaveAttribute('aria-pressed', 'true');

	// B, never used: every pad on the main wave (Square), noise on every pad; then Saw
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await expect(lit).toHaveCount(1);
	await openPart(page, 'Sound');
	await expect(tile('SQUARE')).toHaveAttribute('aria-checked', 'true');
	await turnOnPads(page, [0]);
	await tile('SAW').click();
	let data = await saved();
	expect(data.synth.noise.mask).toEqual(Array(16).fill(true));

	// Back to A: its own waves and noise
	await openPart(page, 'Song');
	await slotButton(page, 'A').click();
	await openPart(page, 'Sound');
	await expect(tile('SQUARE')).toHaveAttribute('aria-checked', 'true');
	data = await saved();
	expect(data.synth.noise.mask).toEqual(offbeats);
	const [a, b] = data.patterns.slots.map((s: any) => s?.tracks[0]);
	expect(a.waveforms).toEqual(Array(16).fill('square'));
	expect(a.noise).toEqual(offbeats);
	expect(b.waveforms).toEqual(Array(16).fill('sawtooth'));
	expect(b.noise).toEqual(Array(16).fill(true));

	// The chain A B: bar 1's hit has no noise, bar 2's has (each bar its own slot's mask)
	await openPart(page, 'Song');
	await chainCell(page, 1).click();
	await chainCell(page, 2).click();
	await chainCell(page, 2).click();
	await page.locator('.mr-chain').getByRole('switch', { name: 'Chain' }).click();
	const files = unzip((await exportAudio(page, { ending: 'With tail', mix: true, stems: true, midi: false, oneShot: false, normalize: false })).bytes);
	const noise = files[Object.keys(files).find((n) => n.endsWith('_noise.wav'))!];
	expect(noise).toBeTruthy();
	const bar1 = wavWindow(noise, 0, 0.2).peak, bar2 = wavWindow(noise, 2, 2.2).peak; // 120 BPM: a bar is 2 s
	expect(bar2).toBeGreaterThan(0.005);
	expect(bar1).toBeLessThan(bar2 / 20);

	// A sound preset sets every slot's waves, and leaves their noise
	await openPart(page, 'Sound');
	await pick(soundsBox(page), 'Bell');
	await expect(tile('GLASS')).toHaveAttribute('aria-checked', 'true');
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await openPart(page, 'Sound');
	await expect(tile('GLASS')).toHaveAttribute('aria-checked', 'true');
	data = await saved();
	expect(data.synth.noise.mask).toEqual(Array(16).fill(true));
	expect(data.patterns.slots[0].tracks[0].waveforms).toEqual(Array(16).fill('glass'));
	expect(data.patterns.slots[0].tracks[0].noise).toEqual(offbeats);

	// A project saved before item 13: every slot gets the project's waves and noise
	await importChanged(page, 'Before 13', (d) => {
		d.instruments.find((i: any) => i.name === 'synth-voice').waveforms = Array(16).fill('organ');
		d.synth.noise.mask = offbeats;
		for (const s of d.patterns.slots) if (s) for (const t of s.tracks) { delete t.waveforms; delete t.noise; }
	});
	await openPart(page, 'Song');
	await slotButton(page, 'A').click();
	await openPart(page, 'Sound');
	await expect(tile('ORGAN')).toHaveAttribute('aria-checked', 'true');
	data = await saved();
	expect(data.synth.noise.mask).toEqual(offbeats);
});

test('Patterns A–F: while playing, a slot waits for the next bar (a ghost); Shift+click is at once; Stop applies it', async ({ page }) => {
	// A: pad 1; B: pad 9. 120 BPM: a bar is 2 s
	await turnOnPads(page, [0]);
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await turnOnPads(page, [8]);
	await slotButton(page, 'A').click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => page.evaluate(() => (window as any).__starts.some((s: any) => s.osc && s.when > 0))).toBe(true);
	const t0 = await page.evaluate(() => (window as any).__starts.find((s: any) => s.osc && s.when > 0).when as number);
	const BAR = 2;
	const ctxTime = () => page.evaluate(() => (window as any).__ctx.currentTime as number);
	const nextBar = (t: number) => t0 + Math.ceil((t - t0) / BAR + 1e-6) * BAR;
	// A quarter into a bar
	const t = await ctxTime();
	await page.waitForTimeout((nextBar(t) + BAR / 4 - t) * 1000);

	const clickedAt = await ctxTime();
	const changed = page.evaluate(() => new Promise<number>((resolve) => {
		const id = setInterval(() => {
			if (document.querySelectorAll('.pad-row .padTEST')[8].classList.contains('selected')) { clearInterval(id); resolve((window as any).__ctx.currentTime); }
		}, 3);
	}));
	await slotButton(page, 'B').click();
	await expect(slotButton(page, 'B')).toHaveClass(/is-queued/);
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	expect(await onPads(page)).toEqual([0]);
	const at = await changed;
	const bar = nextBar(clickedAt);
	expect(at).toBeGreaterThan(bar - 0.25);
	expect(at).toBeLessThan(bar + 0.05);
	await expect(slotButton(page, 'B')).toHaveAttribute('aria-pressed', 'true');
	await expect(slotButton(page, 'B')).not.toHaveClass(/is-queued/);

	// Shift+click: at once
	await slotButton(page, 'A').click({ modifiers: ['Shift'] });
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	expect(await onPads(page)).toEqual([0]);

	// Stop applies what's waiting
	const t2 = await ctxTime();
	await page.waitForTimeout((nextBar(t2) + BAR / 4 - t2) * 1000);
	await slotButton(page, 'B').click();
	await expect(slotButton(page, 'B')).toHaveClass(/is-queued/);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(slotButton(page, 'B')).toHaveAttribute('aria-pressed', 'true');
	expect(await onPads(page)).toEqual([8]);
});

const chainCell = (page: Page, n: number) => page.locator('.mr-chain').getByRole('button', { name: new RegExp(`^Chain cell ${n}:`) });
// A cell's ×N tab (item 53), and the cell around its two buttons (lit while it plays)
const chainRep = (page: Page, n: number) => page.locator('.mr-chain').getByRole('button', { name: new RegExp(`^Cell ${n} plays ×`) });
const chainLink = (page: Page, n: number) => chainCell(page, n).locator('xpath=..');

test('the chain: cells step through the slots; playing follows them a bar each, without undo steps or the unsaved dot; a slot picked by hand stops it', async ({ page }) => {
	// A: pad 1; B: pad 9
	await turnOnPads(page, [0]);
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await turnOnPads(page, [8]);
	await slotButton(page, 'A').click();

	// Chain needs a filled cell
	const chainSwitch = page.locator('.mr-chain').getByRole('switch', { name: 'Chain' });
	await expect(chainSwitch).toBeDisabled();
	// Cell 1: A (one click); cell 2: B (two); cell 3: D then back to C (Shift+click)
	await chainCell(page, 1).click();
	await chainCell(page, 2).click();
	await chainCell(page, 2).click();
	for (let i = 0; i < 4; i++) await chainCell(page, 3).click();
	await chainCell(page, 3).click({ modifiers: ['Shift'] });
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern A');
	await expect(chainCell(page, 2)).toHaveAccessibleName('Chain cell 2: pattern B');
	await expect(chainCell(page, 3)).toHaveAccessibleName('Chain cell 3: pattern C');
	// C is empty: take it out again (C → D → E → F → empty, item 70)
	for (let i = 0; i < 4; i++) await chainCell(page, 3).click();
	await expect(chainCell(page, 3)).toHaveAccessibleName('Chain cell 3: empty');
	await chainSwitch.click();
	await expect(chainSwitch).toHaveAttribute('aria-checked', 'true');

	// Saved, with the chain: the dot says saved, and nothing waits to be undone past this point
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.waitForTimeout(600);
	takeTheName(page);
	await page.keyboard.press('Control+s');
	await expect(page.locator('.pc-dot')).toHaveClass(/saved/);
	await expect(page.locator('.pc-dot')).not.toHaveClass(/unsaved/);
	const file = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(file.data.patterns.chain).toEqual([0, 1, ...Array(14).fill(null)]);
	expect(file.data.patterns.chainRepeats).toEqual(Array(16).fill(1));
	expect(file.data.patterns.chainOn).toBe(true);

	// Play: bar 1 is cell 1 (A), bar 2 cell 2 (B), bar 3 cell 1 again
	await slotButton(page, 'B').click(); // stopped: Play still starts from the first cell
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await expect(chainLink(page, 1)).toHaveClass(/now/);
	await expect(slotButton(page, 'B')).toHaveAttribute('aria-pressed', 'true', { timeout: 4000 });
	await expect(chainLink(page, 2)).toHaveClass(/now/);
	expect(await onPads(page)).toEqual([8]);
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true', { timeout: 4000 });
	await expect(chainLink(page, 1)).toHaveClass(/now/);
	expect(await onPads(page)).toEqual([0]);
	// The chain playing is no edit
	await page.waitForTimeout(700);
	await expect(page.locator('.pc-dot')).not.toHaveClass(/unsaved/);

	// A slot picked by hand while it plays: Chain goes off, the slot waits for the bar as usual
	await slotButton(page, 'B').click();
	await expect(chainSwitch).toHaveAttribute('aria-checked', 'false');
	await expect(slotButton(page, 'B')).toHaveAttribute('aria-pressed', 'true', { timeout: 4000 });
	await expect(page.locator('.mr-link.now')).toHaveCount(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	// A chain cell is an undo step
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.waitForTimeout(600);
	await chainCell(page, 5).click();
	await expect(chainCell(page, 5)).toHaveAccessibleName('Chain cell 5: pattern A');
	await page.waitForTimeout(600);
	await page.keyboard.press('Control+z');
	await expect(chainCell(page, 5)).toHaveAccessibleName('Chain cell 5: empty');

	// File → New: an empty chain, off
	await chooseFromFileMenu(page, 'New');
	for (let n = 1; n <= 16; n++) await expect(chainCell(page, n)).toHaveAccessibleName(`Chain cell ${n}: empty`);
	await expect(chainSwitch).toHaveAttribute('aria-checked', 'false');
	await expect(chainSwitch).toBeDisabled();
});

test('Export audio plays the chain: a bar per cell, in the WAV and the MIDI file; Pattern exports the slot showing', async ({ page }) => {
	// A: pad 1; B: pad 9 (a pattern of its own)
	await turnOnPads(page, [0]);
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await turnOnPads(page, [8]);
	await slotButton(page, 'A').click();
	// Chain A B A, on
	await chainCell(page, 1).click();
	await chainCell(page, 2).click();
	await chainCell(page, 2).click();
	await chainCell(page, 3).click();
	await page.locator('.mr-chain').getByRole('switch', { name: 'Chain' }).click();

	// The dialog opens on Chain (it plays in the app), three bars long
	await chooseFromFileMenu(page, 'Export audio…');
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	const play = dialog.getByRole('group', { name: 'Play' });
	await expect(play.getByRole('button', { name: 'Chain', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(play.getByRole('button', { name: 'Pattern A', exact: true })).toBeVisible();
	await expect(dialog.getByText('A B A', { exact: true })).toBeVisible();
	await expect(dialog.getByRole('group', { name: 'Bars' })).toHaveCount(0);
	await dialog.getByRole('button', { name: 'Close' }).click();

	const zip = await exportAudio(page, { ending: 'Loop', mix: true, stems: false, midi: true, oneShot: false, normalize: false });
	expect(zip.name).toMatch(/_120bpm_Amin_chain-3bars\.zip$/);
	const files = unzip(zip.bytes);
	const wavName = Object.keys(files).find((n) => n.endsWith('_mix.wav'))!;
	expect(wavName).toMatch(/_chain-3bars_mix\.wav$/);
	const mix = files[wavName];
	// 120 BPM: a bar is 2 s, a step 0.125 s. A hits at 0 s and 4 s, B at 3 s (bar 2, step 9)
	const { frames, rate } = wavSamples(mix);
	expect(frames / rate).toBeCloseTo(6, 2);
	const level = (t: number) => wavWindow(mix, t, t + 0.12).peak;
	expect(level(0)).toBeGreaterThan(0.05);
	expect(level(1)).toBeLessThan(0.01);   // bar 1 has no step 9
	expect(level(2)).toBeLessThan(0.01);   // bar 2 has no step 1
	expect(level(3)).toBeGreaterThan(0.05);
	expect(level(4)).toBeGreaterThan(0.05);
	expect(level(5)).toBeLessThan(0.01);
	// The MIDI file: the same three hits
	const midi = Object.entries(files).find(([n]) => n.endsWith('.mid'))![1];
	const noteOns = [...midi.subarray(22)].flatMap((b, i, a) => (b === 0x90 ? [a[i + 1]] : []));
	expect(noteOns.length).toBe(3);

	// Pattern: the slot showing (A), its bars as before
	const single = await (async () => {
		await chooseFromFileMenu(page, 'Export audio…');
		await dialog.getByRole('group', { name: 'Play' }).getByRole('button', { name: 'Pattern A', exact: true }).click();
		await dialog.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '2', exact: true }).click();
		await dialog.getByRole('checkbox', { name: /^MIDI file/ }).setChecked(false);
		const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Export', exact: true }).click()]);
		return { name: download.suggestedFilename(), bytes: readFileSync((await download.path())!) };
	})();
	expect(single.name).toMatch(/_120bpm_Amin_2bars_mix\.wav$/);
	expect(wavWindow(single.bytes, 2, 2.12).peak).toBeGreaterThan(0.05); // A again in bar 2
	expect(wavWindow(single.bytes, 1, 1.12).peak).toBeLessThan(0.01);

	// With no filled cell, no Play row
	await page.locator('.mr-chain').getByRole('switch', { name: 'Chain' }).click();
	for (const n of [1, 2, 3]) while (!(await chainCell(page, n).getAttribute('aria-label'))!.endsWith('empty')) await chainCell(page, n).click();
	await chooseFromFileMenu(page, 'Export audio…');
	await expect(dialog.getByRole('group', { name: 'Play' })).toHaveCount(0);
});

// A MIDI file's note-ons on one status byte (0x90 the Synth's, 0x92 Drift's): [note, tick]
function midiNoteOns(midi: Uint8Array, on: number): [number, number][] {
	const notes: [number, number][] = [];
	let i = 14 + 8, tick = 0, status = 0;
	const vlq = () => { let v = 0, b = 0; do { b = midi[i++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
	while (i < midi.length) {
		tick += vlq();
		if (midi[i] & 0x80) status = midi[i++];
		if (status === 0xff) { i++; const len = vlq(); i += len; continue; }
		const a = midi[i++], b = (status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 0 : midi[i++];
		if (status === on && b > 0) notes.push([a, tick]);
	}
	return notes;
}

test('item 53: sixteen cells, each ×1, ×2, ×4 or ×8 (its tab; Shift+click back): played, counted, exported and saved; a project of eight cells loads as the first eight, ×1', async ({ page }) => {
	// A: pad 1; B: pad 9. 120 BPM: a bar is 2 s
	await turnOnPads(page, [0]);
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await turnOnPads(page, [8]);
	await slotButton(page, 'A').click();
	const chainSwitch = page.locator('.mr-chain').getByRole('switch', { name: 'Chain' });
	const display = page.getByRole('group', { name: 'Where the song is' });
	await expect(page.locator('.mr-chain').getByRole('button', { name: /^Chain cell \d+:/ })).toHaveCount(16);
	// An empty cell's tab is hidden
	await expect(chainRep(page, 1)).toBeHidden();
	// A×2 B: cell 1 A, its tab ×2 → ×4, Shift+click back to ×2; cell 2 B, ×1
	await chainCell(page, 1).click();
	await chainCell(page, 2).click();
	await chainCell(page, 2).click();
	await expect(chainRep(page, 1)).toHaveAccessibleName('Cell 1 plays ×1');
	await chainRep(page, 1).click();
	await chainRep(page, 1).click();
	await expect(chainRep(page, 1)).toHaveAccessibleName('Cell 1 plays ×4');
	await chainRep(page, 1).click({ modifiers: ['Shift'] });
	await expect(chainRep(page, 1)).toHaveAccessibleName('Cell 1 plays ×2');
	await expect(chainRep(page, 2)).toHaveAccessibleName('Cell 2 plays ×1');
	// The song's length under Chain, and (once it's on) in the display
	await expect(chainSwitch).toContainText('3 bars');
	await expect(display.locator('.sd-of')).toBeHidden();
	await chainSwitch.click();
	await expect(display.locator('.sd-of')).toHaveText('of 3');
	await expect(display.locator('.sd-total')).toHaveText('of 0:06');

	// Saved
	await page.waitForTimeout(SETTLED);
	const file = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	expect(file.data.patterns.chain).toEqual([0, 1, ...Array(14).fill(null)]);
	expect(file.data.patterns.chainRepeats).toEqual([2, ...Array(15).fill(1)]);

	// Playing: A for two bars (the display counting the song's bars), then B
	const barNum = display.locator('.sd-bar-num');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(chainLink(page, 1)).toHaveClass(/now/);
	await expect(barNum).toHaveText(/^1\.\d$/);
	await expect(barNum).toHaveText(/^2\.\d$/, { timeout: 4000 });
	await expect(chainLink(page, 1)).toHaveClass(/now/);
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await expect(chainLink(page, 2)).toHaveClass(/now/, { timeout: 4000 });
	await expect(barNum).toHaveText(/^3\.\d$/);
	expect(await onPads(page)).toEqual([8]);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	// The export: A×2 B, three bars; A at 0 s and 2 s, B at 5 s (bar 3, step 9)
	await chooseFromFileMenu(page, 'Export audio…');
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	await expect(dialog.getByText('A×2 B', { exact: true })).toBeVisible();
	await dialog.getByRole('button', { name: 'Close' }).click();
	const zip = await exportAudio(page, { ending: 'Loop', mix: true, stems: false, midi: true, oneShot: false, normalize: false });
	expect(zip.name).toMatch(/_chain-3bars\.zip$/);
	const files = unzip(zip.bytes);
	const mix = files[Object.keys(files).find((n) => n.endsWith('_mix.wav'))!];
	const { frames, rate } = wavSamples(mix);
	expect(frames / rate).toBeCloseTo(6, 2);
	const level = (t: number) => wavWindow(mix, t, t + 0.12).peak;
	expect(level(0)).toBeGreaterThan(0.05);
	expect(level(1)).toBeLessThan(0.01);
	expect(level(2)).toBeGreaterThan(0.05);
	expect(level(4)).toBeLessThan(0.01);
	expect(level(5)).toBeGreaterThan(0.05);
	const midi = files[Object.keys(files).find((n) => n.endsWith('.mid'))!];
	expect(midiNoteOns(midi, 0x90).map(([, t]) => t / 120)).toEqual([0, 16, 40]); // in steps

	// A project from before item 53: its eight cells are the first eight, each ×1
	await importChanged(page, 'Eight cells', (d) => {
		d.patterns.chain = [0, null, 1, null, null, null, null, 0];
		delete d.patterns.chainRepeats;
	});
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern A');
	await expect(chainCell(page, 3)).toHaveAccessibleName('Chain cell 3: pattern B');
	await expect(chainCell(page, 8)).toHaveAccessibleName('Chain cell 8: pattern A');
	for (const n of [9, 16]) await expect(chainCell(page, n)).toHaveAccessibleName(`Chain cell ${n}: empty`);
	for (const n of [1, 3, 8]) await expect(chainRep(page, n)).toHaveAccessibleName(`Cell ${n} plays ×1`);
	await expect(chainSwitch).toContainText('3 bars');
});

test('item 53: Drift\'s A–F follows the patterns, a bar each: the slot playing picks its chord, live and in the export, however long its cell', async ({ page }) => {
	// Drift: bar 1 Am (A C E), bar 2 G (G B D), bar 3 Am again; the chain A×2 B, on
	await importDrift(page, 'Follow', [[0, 1, 2], [3, 4, 5], [0, 1, 2]], (d) => {
		d.drift.length = 4;
		d.patterns.chain = [0, 1, ...Array(14).fill(null)];
		d.patterns.chainRepeats = [2, ...Array(15).fill(1)];
		d.patterns.chainOn = true;
	});
	await showKey(page, 'Drift').click();
	const follow = page.getByRole('radio', { name: 'A–F: a bar for each pattern' });
	const bars = page.getByRole('radiogroup', { name: 'Bar the plates edit' }).getByRole('radio');
	await expect(follow).toHaveAttribute('aria-checked', 'false');
	await expect(page.getByRole('radio', { name: '4 bars' })).toHaveAttribute('aria-checked', 'true');
	await expect(bars.nth(0)).toHaveAccessibleName('Bar 1: Am');

	// Without it, the export plays bars 1, 2, 3: Am, G, Am (nine notes)
	const driftNotes = async () => {
		const midi = (await exportAudio(page, { ending: 'Loop', mix: false, stems: false, machineStems: false, midi: true, oneShot: false })).bytes;
		return midiNoteOns(midi, 0x92).map(([n, t]) => [n, t / 1920]);
	};
	expect((await driftNotes()).length).toBe(9);

	// A–F: the bars are A to F; six of them (item 70); saved
	await follow.click();
	await expect(follow).toHaveAttribute('aria-checked', 'true');
	await expect(page.getByRole('radio', { name: '4 bars' })).toHaveAttribute('aria-checked', 'false');
	await expect(bars).toHaveCount(6);
	await expect(bars.nth(0)).toHaveAccessibleName('Bar A: Am');
	await expect(bars.nth(1)).toHaveAccessibleName('Bar B: G');
	await expect(bars.locator('.dr-bar-n')).toHaveText(['A', 'B', 'C', 'D', 'E', 'F']);
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.follow).toBe(true);
	expect(data.drift.length).toBe(6);

	// The export: Am held through A's two bars, then G in B's (six notes)
	const notes = await driftNotes();
	expect(notes.length).toBe(6);
	expect(notes.slice(0, 3).every(([, bar]) => bar === 0)).toBe(true);
	expect(notes.slice(3).every(([, bar]) => bar === 2)).toBe(true);

	// Live: bar A's chord through A's two bars, then B's
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const now = railRow(page, 'Drift').locator('.mr-bar.now');
	await openPart(page, 'Song');
	await expect(now).toHaveText('Am');
	await expect(page.locator('.sd-bar-num')).toHaveText(/^2\.\d$/, { timeout: 4000 });
	await expect(now).toHaveText('Am');
	await expect(chainLink(page, 2)).toHaveClass(/now/, { timeout: 4000 });
	await expect(now).toHaveText('G');
	await page.getByRole('button', { name: 'Stop', exact: true }).click();

	// 4 bars again: a chord a bar, numbered
	await page.getByRole('radio', { name: '4 bars' }).click();
	await expect(follow).toHaveAttribute('aria-checked', 'false');
	await expect(bars.nth(0)).toHaveAccessibleName('Bar 1: Am');
});

test('PR 187: Drift following the patterns plays past bar 8 in an exported song', async ({ page }) => {
	// A without a chord, B's G; the chain A×8 B×2. Folded to 8 bars, B's bars were A's again: no
	// Drift at all in the export (a rolled song that opened with 8 bars without it had none)
	await importDrift(page, 'Past8', [[], [3, 4, 5]], (d) => {
		d.drift.length = 4;
		d.drift.follow = true;
		d.patterns.chain = [0, 1, ...Array(14).fill(null)];
		d.patterns.chainRepeats = [8, 2, ...Array(14).fill(1)];
		d.patterns.chainOn = true;
	});
	const midi = (await exportAudio(page, { ending: 'Loop', mix: false, stems: false, machineStems: false, midi: true, oneShot: false })).bytes;
	const notes = midiNoteOns(midi, 0x92).map(([n, t]) => [n, t / 1920]);
	// G B D (MIDI 67 71 74) from bar 9, held through B's two bars
	expect(notes.map(([n]) => n).sort()).toEqual([67, 71, 74]);
	expect(notes.every(([, bar]) => bar === 8)).toBe(true);
});

test("the Song dice: B, C, D and the chain from the pattern showing (rolled first when empty), one undo step; the caption names it; Drift follows the chain", async ({ page }) => {
	const dice = page.locator('.mr-slots').getByRole('button', { name: 'Song dice' });
	const chainSwitch = page.locator('.mr-chain').getByRole('switch', { name: 'Chain' });
	const caption = page.locator('.mr-cap');
	const status = page.locator('.machine-rail [role="status"]').filter({ hasText: 'Song:' });
	const seed = (s: number) => page.evaluate((x) => {
		const w = window as any;
		w.__realRandom ??= Math.random;
		let a = x >>> 0;
		Math.random = () => {
			a = (a + 0x6D2B79F5) >>> 0;
			let t = a;
			t = Math.imul(t ^ (t >>> 15), t | 1);
			t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}, s);
	const unseed = () => page.evaluate(() => { const w = window as any; if (w.__realRandom) Math.random = w.__realRandom; });
	await openPart(page, 'Song');
	await expect(dice).toBeVisible();
	await expect(caption).toHaveText('Pattern');

	// Empty pads: A is rolled first (the Synth's, Bass's and the Drums' dice), then B, C, D and the chain
	await page.waitForTimeout(SETTLED);
	await seed(3);
	await dice.click();
	await unseed();
	for (const s of 'ABCD') await expect(slotButton(page, s)).not.toHaveClass(/empty/);
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	expect((await onPads(page)).length).toBeGreaterThan(0);
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern A');
	await expect(chainSwitch).toHaveAttribute('aria-checked', 'true');
	await expect(caption).toHaveText(/^Song: \S.+$/);
	// Some songs open with an intro in E (and F), four bars each (item 70); the song after it 40–56 bars
	await expect(status).toHaveText(/^Song: .+; \d+ bars: (E×4 (F×4 )?)?A(×\d)?( [ABCD](×\d)?){3,15}$/);
	const said = (await status.textContent())!;
	const intro = (said.match(/[EF]×4/g) ?? []).length * 4;
	const rolledBars = Number(said.match(/; (\d+) bars/)![1]) - intro;
	expect(rolledBars).toBeGreaterThanOrEqual(40);
	expect(rolledBars).toBeLessThanOrEqual(56);
	// One undo step takes all of it back
	await page.waitForTimeout(SETTLED);
	await page.keyboard.press('Control+z');
	for (const s of 'ABCDEF') await expect(slotButton(page, s)).toHaveClass(/empty/);
	expect(await onPads(page)).toEqual([]);
	for (let n = 1; n <= 16; n++) await expect(chainCell(page, n)).toHaveAccessibleName(`Chain cell ${n}: empty`);
	await expect(chainSwitch).toBeDisabled();
	// The caption is back after a few seconds
	await expect(caption).toHaveText('Pattern', { timeout: 6000 });

	// A pattern of its own: the Synth on every beat (A3), Bass on 1 and 3 (A1), a kick, a snare
	// and eighth-note hats; Drift holding Am
	const steps = (...k: number[]) => Array.from({ length: 16 }, (_, i) => k.includes(i));
	await importDrift(page, 'Song', [[0, 1, 2]], (d) => {
		const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
		lane.steps = steps(0, 4, 8, 12);
		d.bass.lane.steps = steps(0, 8);
		d.drums.lane.rows = [steps(0, 8), steps(4, 12), steps(), steps(0, 2, 4, 6, 8, 10, 12, 14)]
			.map((st) => ({ steps: st, velocities: Array(16).fill(1) }));
	});
	await expect(page.locator('.mr-cap')).toHaveText('Pattern');
	await page.waitForTimeout(SETTLED);
	// Math.random 0: the first form, Four chords (A minor: Am F C G), every slot as A, D a snare fill
	await page.evaluate(() => { const w = window as any; w.__realRandom ??= Math.random; Math.random = () => 0; });
	await dice.click();
	await unseed();
	await expect(caption).toHaveText('Song: Four chords');
	// The whole song (item 53): the loop at ×4 twice, at ×2, then a bar each, 44 bars
	await expect(status).toHaveText('Song: Four chords, Am F C G; 44 bars: A×4 B×4 C×4 D×4 A×4 B×4 C×4 D×4 A×2 B×2 C×2 D×2 A B C D');
	expect(await onPads(page)).toEqual([0, 4, 8, 12]);
	for (let n = 1; n <= 16; n++) await expect(chainCell(page, n)).toHaveAccessibleName(`Chain cell ${n}: pattern ${'ABCD'[(n - 1) % 4]}`);
	await expect(chainSwitch).toContainText('44 bars');
	await expect(railRow(page, 'Drift').locator('.mr-bar')).toHaveText(['Am', 'A·C', 'C', 'G', '·', '·']);
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const track = (slot: number, machine: string) => data.patterns.slots[slot].tracks.find((t: any) => t.machine === machine);
	const midi = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));
	// The Synth and Bass moved by steps of A minor: F (two down), C (two up), G (one down)
	expect([0, 1, 2, 3].map((s) => midi(track(s, 'rhythm').pitches[0]))).toEqual([57, 53, 60, 55]);
	expect([0, 1, 2, 3].map((s) => midi(track(s, 'bass').pitches[0]))).toEqual([33, 29, 36, 31]);
	expect(track(1, 'rhythm').steps).toEqual(steps(0, 4, 8, 12));
	// Parts that differ (item 63): B a new line on A's rhythm, its bass in octaves; C call and
	// response, its drums half time (the snare on beat 3 alone); D a new rhythm
	const lit = (t: any) => t.steps.flatMap((on: boolean, i: number) => (on ? [i] : []));
	expect(new Set(lit(track(1, 'rhythm')).map((i: number) => midi(track(1, 'rhythm').pitches[i]))).size).toBeGreaterThan(1);
	expect(track(1, 'bass').steps).toEqual(steps(0, 2, 4, 6, 8, 10, 12, 14));
	expect(track(2, 'drums').rows[1].steps).toEqual(steps(8));
	expect(lit(track(3, 'rhythm'))).not.toEqual([0, 4, 8, 12]);
	// D's fill: the snare in sixteenths on the last beat, on D's last bar alone (item 76: each of
	// D's cells ends on a 4th bar, so Every 4/4), the hats and the beat's own snare kept
	expect(track(3, 'drums').rows[1].steps).toEqual(steps(4, 12, 13, 14, 15));
	expect(track(3, 'drums').rows[1].every.slice(12)).toEqual(['all', '4/4', '4/4', '4/4']);
	expect(track(3, 'drums').rows[3].steps).toEqual(steps(0, 2, 4, 6, 8, 10, 12, 14));
	expect(data.patterns.chain).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3]);
	expect(data.patterns.chainRepeats).toEqual([4, 4, 4, 4, 4, 4, 4, 4, 2, 2, 2, 2, 1, 1, 1, 1]);
	expect(data.patterns.chainOn).toBe(true);
	// Drift follows the patterns (item 53): bars A–F, A's chord while A plays, however long; no
	// intro this time, so E and F are empty, and so are their bars (item 70)
	expect(data.drift.length).toBe(6);
	expect(data.drift.follow).toBe(true);
	expect(data.drift.chords.slice(0, 6)).toEqual([
		[true, true, true, false, false, false],  // Am: A C E
		[true, true, false, false, false, false], // F, as the notes it shares with the plates: A C
		[false, true, true, true, false, false],  // C: C E G
		[false, false, false, true, true, true],  // G: G B D
		Array(6).fill(false),
		Array(6).fill(false),
	]);
	expect(data.patterns.slots.slice(4)).toEqual([null, null]);

	// Playing: cell 1 shortened to ×1 (×4 → ×8 → ×1), so B comes in bar 2; Drift's chord with
	// each pattern (F as the notes it shares with the plates, A·C)
	await chainRep(page, 1).click();
	await chainRep(page, 1).click();
	await expect(chainRep(page, 1)).toHaveAccessibleName('Cell 1 plays ×1');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(chainLink(page, 1)).toHaveClass(/now/);
	await expect(railRow(page, 'Drift').locator('.mr-bar.now')).toHaveText('Am');
	await expect(chainLink(page, 2)).toHaveClass(/now/, { timeout: 4000 });
	await expect(railRow(page, 'Drift').locator('.mr-bar.now')).toHaveText('A·C');
	// Rolled while playing (from A, the chain's first cell, not B, the pattern showing): the song
	// from A at the next bar, Drift's bar A with it; A's four bars again
	await page.evaluate(() => { Math.random = () => 0; });
	await dice.click();
	await unseed();
	await expect(chainLink(page, 1)).toHaveClass(/now/, { timeout: 4000 });
	await expect(railRow(page, 'Drift').locator('.mr-bar.now')).toHaveText('Am');
	await expect(railRow(page, 'Drift').locator('.mr-bar')).toHaveText(['Am', 'A·C', 'C', 'G', '·', '·']);
	await expect(chainRep(page, 1)).toHaveAccessibleName('Cell 1 plays ×4');
	expect(await onPads(page)).toEqual([0, 4, 8, 12]);
	await expect(page.locator('.sd-bar-num')).toHaveText(/^2\.\d$/, { timeout: 4000 });
	await expect(chainLink(page, 1)).toHaveClass(/now/);
	await expect(railRow(page, 'Drift').locator('.mr-bar.now')).toHaveText('Am');
	// Play again: both from bar 1
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(chainLink(page, 1)).toHaveClass(/now/);
	await expect(railRow(page, 'Drift').locator('.mr-bar.now')).toHaveText('Am');
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// The same song again, made from A: B is still F's
	await page.waitForTimeout(SETTLED);
	const again = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect([0, 1, 2, 3].map((s) => midi(again.patterns.slots[s].tracks.find((t: any) => t.machine === 'rhythm').pitches[0]))).toEqual([57, 53, 60, 55]);
});


test('the Song dice gives each pattern its own Pulse while Drift holds a chord (item 40): a drop Duck, a breakdown none, a build a 1/16 gate; one undo step', async ({ page }) => {
	const steps = (...k: number[]) => Array.from({ length: 16 }, (_, i) => k.includes(i));
	await importDrift(page, 'Song pulse', [[0, 1, 2]], (d) => {
		const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
		lane.steps = steps(0, 4, 8, 12);
		d.drums.lane.rows = [steps(0, 8), steps(4, 12), steps(), steps(0, 2, 4, 6, 8, 10, 12, 14)]
			.map((st) => ({ steps: st, velocities: Array(16).fill(1) }));
	});
	await showKey(page, 'Drift').click();
	const pulse = page.getByRole('group', { name: /^Drift pulse/ });
	await expect(pulse.getByRole('radio', { name: /^Pulse off/ })).toHaveAttribute('aria-checked', 'true');
	await page.waitForTimeout(SETTLED);
	// Math.random 0.25: the fourth of A minor's 15 forms, Build & drop (A B A B C C C D: C a
	// breakdown, D a build), not lush (that takes 0.6 or more); 40 bars since item 53
	await page.evaluate(() => { const w = window as any; w.__realRandom ??= Math.random; Math.random = () => 0.25; });
	await openPart(page, 'Song');
	await page.locator('.mr-slots').getByRole('button', { name: 'Song dice' }).click();
	await page.evaluate(() => { const w = window as any; Math.random = w.__realRandom; });
	await expect(page.locator('.mr-cap')).toHaveText('Song: Build & drop');
	// A, the drop, showing: Duck, at the Depth the knob had
	await openPart(page, 'Sound');
	await expect(pulse.getByRole('radio', { name: /^Pulse: Duck/ })).toHaveAttribute('aria-checked', 'true');
	await expect(page.getByRole('slider', { name: 'Pulse depth' })).toHaveAttribute('aria-valuetext', '70%');
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	// F, the drop (item 79): A's, so Duck too
	expect(data.patterns.slots.map((slot: any) => slot?.tracks.find((t: any) => t.machine === 'drift').pulseMode ?? null)).toEqual(['duck', 'duck', 'off', '1/16', null, 'duck']);
	// The build once, just before A comes round (it was C C D D, building up twice): the song
	// A×4 B×4 A×4 B×4 C×4 C×2 C D A×2 B×2 A×2 B×2 C×4 C×2 C D (C held for 7 bars, no longer 15:
	// item 82), each D a bar; since item 79 the A after the build is F, the drop
	expect(data.patterns.chain).toEqual([0, 1, 0, 1, 2, 2, 2, 3, 5, 1, 0, 1, 2, 2, 2, 3]);
	expect(data.patterns.chainRepeats).toEqual([4, 4, 4, 4, 4, 2, 1, 1, 2, 2, 2, 2, 4, 2, 1, 1]);
	for (const [slot, mode] of [['C', /^Pulse off/], ['D', /a gate every step/]] as const) {
		await openPart(page, 'Song');
		await slotButton(page, slot).click();
		await openPart(page, 'Sound');
		await expect(pulse.getByRole('radio', { name: mode })).toHaveAttribute('aria-checked', 'true');
	}
	// One undo step takes it all back: A showing, no Pulse
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await openPart(page, 'Song');
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await openPart(page, 'Sound');
	await expect(pulse.getByRole('radio', { name: /^Pulse off/ })).toHaveAttribute('aria-checked', 'true');
});

// Item 50: Roll a song, between REC and Play. Every machine's sound and pattern dice, then the
// Song dice's song from them: one press, one undo step. The steppers read "Rolled" while what's
// there is still what the dice made; the transport's display shows where the song is.
test('item 69: the Song dice builds around the pattern showing, its slot kept; the pattern die on its key rolls it again for its place; saved, one undo step', async ({ page }) => {
	const dice = page.locator('.mr-slots').getByRole('button', { name: 'Song dice' });
	const die = (s: string) => page.locator('.mr-slots').getByRole('button', { name: `Roll ${s} again`, exact: true });
	const caption = page.locator('.mr-cap');
	const status = page.locator('.machine-rail [role="status"]');
	const zero = () => page.evaluate(() => { const w = window as any; w.__realRandom ??= Math.random; Math.random = () => 0; });
	const unseed = () => page.evaluate(() => { const w = window as any; if (w.__realRandom) Math.random = w.__realRandom; });
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const midi = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));
	const first = (d: any, s: number) => midi(d.patterns.slots[s].tracks.find((t: any) => t.machine === 'rhythm').pitches[0]);
	const steps = (...k: number[]) => Array.from({ length: 16 }, (_, i) => k.includes(i));
	// The Synth on every beat (A3), Bass on 1 and 3, a kick, a snare and hats; Drift holding Am
	await importDrift(page, 'Around', [[0, 1, 2]], (d) => {
		d.instruments.find((i: any) => i.name === 'synth-voice').steps = steps(0, 4, 8, 12);
		d.bass.lane.steps = steps(0, 8);
		d.drums.lane.rows = [steps(0, 8), steps(4, 12), steps(), steps(0, 2, 4, 6, 8, 10, 12, 14)]
			.map((st) => ({ steps: st, velocities: Array(16).fill(1) }));
	});
	// The die is on the slot showing's key only
	await expect(page.locator('.mr-slot-die')).toHaveCount(1);
	await openPart(page, 'Song');
	await expect(die('A')).toBeVisible();
	await die('A').hover();
	await expect(caption).toHaveText('Roll A · main');
	await page.mouse.move(0, 0);
	await expect(caption).toHaveText('Pattern');

	// Copied into C, then the Song dice from C: C keeps its slot, the others are made from it
	await page.locator('.mr-copy').click();
	await slotButton(page, 'C').click();
	await expect(slotButton(page, 'C')).toHaveAttribute('aria-pressed', 'true');
	await expect(die('C')).toBeVisible();
	await expect(die('A')).toHaveCount(0);
	await page.waitForTimeout(SETTLED);
	await zero();
	await dice.click();
	await unseed();
	await expect(slotButton(page, 'C')).toHaveAttribute('aria-pressed', 'true');
	// Four chords (Am F C G) from C: its letters follow, C playing where A did
	await expect(status.filter({ hasText: 'Song:' })).toHaveText('Song: Four chords, C G Am F; 44 bars: C×4 D×4 A×4 B×4 C×4 D×4 A×4 B×4 C×2 D×2 A×2 B×2 C D A B');
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern C');
	await expect(railRow(page, 'Drift').locator('.mr-bar')).toHaveText(['C', 'G', 'Am', 'A·C', '·', '·']);
	expect(await onPads(page)).toEqual([0, 4, 8, 12]);
	await page.waitForTimeout(SETTLED);
	const song = await saved();
	expect([0, 1, 2, 3].map((s) => first(song, s))).toEqual([60, 55, 57, 53]);
	// Each slot's place is saved, C the main one
	expect(song.patterns.songParts.slice(0, 4).map((p: any) => [p.degree, p.energy, !!p.main])).toEqual([[2, 'main', false], [6, 'main', false], [0, 'main', true], [5, 'main', false]]);
	expect(song.patterns.songParts.slice(4)).toEqual([null, null]);
	await die('C').hover();
	await expect(caption).toHaveText('Roll C · main');

	// D picked (stopped: at once; the chain stays on), its die rolled: D's patterns again as the
	// song would make them, its chord kept; the other slots, Drift and the sounds untouched
	await slotButton(page, 'D').click();
	await expect(die('D')).toBeVisible();
	await die('D').hover();
	await expect(caption).toHaveText('Roll D · variation');
	await page.evaluate(() => {
		const w = window as any;
		w.__realRandom ??= Math.random;
		let a = 5;
		Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
	});
	await die('D').click();
	await unseed();
	// (with the pointer on it, what it rolls; off it, what it rolled, for a few seconds)
	await page.mouse.move(0, 0);
	await expect(caption).toHaveText('D again · variation');
	await expect(status.filter({ hasText: 'rolled again' })).toHaveText('Pattern D rolled again (variation)');
	await page.waitForTimeout(SETTLED);
	const rolled = await saved();
	expect(rolled.patterns.slots.slice(0, 3)).toEqual(song.patterns.slots.slice(0, 3));
	expect(rolled.patterns.slots[3]).not.toEqual(song.patterns.slots[3]);
	expect(rolled.patterns.songParts.slice(0, 3)).toEqual(song.patterns.songParts.slice(0, 3));
	expect(rolled.patterns.songParts[3].degree).toBe(5);
	expect(rolled.patterns.songParts[3].vary).not.toBe(song.patterns.songParts[3].vary);
	expect(rolled.drift).toEqual(song.drift);
	expect(rolled.synth).toEqual(song.synth);
	expect(rolled.bass.sound ?? null).toEqual(song.bass.sound ?? null);
	expect(rolled.drums.slots).toEqual(song.drums.slots);
	expect(rolled.patterns.chain).toEqual(song.patterns.chain);
	expect(await page.evaluate(() => (window as any).__counted)).toContain('dice/pattern');
	// One undo step
	await page.keyboard.press('Control+z');
	await page.waitForTimeout(SETTLED);
	const undone = await saved();
	expect(undone.patterns.slots).toEqual(song.patterns.slots);
	expect(undone.patterns.songParts).toEqual(song.patterns.songParts);

	// The Song dice from D, picked by hand: the song is built around D
	await slotButton(page, 'D').click();
	await expect(slotButton(page, 'D')).toHaveAttribute('aria-pressed', 'true');
	await zero();
	await dice.click();
	await unseed();
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern D');
	await expect(slotButton(page, 'D')).toHaveAttribute('aria-pressed', 'true');
	// Where the chain moved the slot showing (played, then stopped on A), the song's main one: D
	await chainRep(page, 1).click();
	await chainRep(page, 1).click();
	await expect(chainRep(page, 1)).toHaveAccessibleName('Cell 1 plays ×1');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(chainLink(page, 2)).toHaveClass(/now/, { timeout: 4000 });
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await zero();
	await dice.click();
	await unseed();
	await expect(slotButton(page, 'D')).toHaveAttribute('aria-pressed', 'true');
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern D');
});

// Item 82: songs that keep changing. Two of Roll a song's songs in three have small changes on some
// of each pattern's bars (steps with an Every: an extra kick on bar 2, a fill on bar 4, a drum that
// joins for bars 3 and 4), the main pattern's too; the pattern die gives new ones; one undo step.
test('item 82: Roll a song changes a pattern as it repeats, on the pads as Every; the pattern die keeps a changing song changing; the Song dice adds none; undo', async ({ page }) => {
	await page.addInitScript(() => { let s = 22; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
	await page.goto('./');
	const saved = async () => { await page.waitForTimeout(SETTLED); return JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data; };
	const roll = page.getByRole('button', { name: 'Roll a song', exact: true });
	const changing = (d: any): boolean => (d.patterns.songParts ?? []).some((p: any) => p?.changes?.length);
	// each lit step's Every, but every bar's
	const everies = (tracks: any[]): string[] => tracks.flatMap((t) => (t.machine === 'drums' ? t.rows : t.machine === 'drift' ? [] : [t]))
		.flatMap((l: any) => (l.every ?? []).filter((e: string, i: number) => l.steps[i] && e !== 'all'));
	const lane = (d: any) => [d.instruments.find((i: any) => i.name === 'synth-voice'), d.bass.lane, ...d.drums.lane.rows];
	let song: any = null, still = 0;
	for (let i = 0; i < 12 && !(song && still); i++) {
		await roll.click();
		const d = await saved();
		if (!changing(d)) still++;
		else song ??= d;
	}
	expect(still).toBeGreaterThan(0); // some songs are as they were
	expect(song).not.toBeNull();

	// The song again, from its file: the changes and which kinds each pattern has are saved
	await importChanged(page, 'Changing', (d) => { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, song); });
	const kinds = (d: any) => d.patterns.songParts.map((p: any) => p?.changes ?? null);
	expect(kinds(await saved())).toEqual(kinds(song));
	const slots: any[] = song.patterns.slots;
	const full = song.patterns.songParts.flatMap((p: any, s: number) => (p && ['main', 'answer', 'lift'].includes(p.energy) ? [s] : []));
	expect(full.length).toBeGreaterThan(1);
	for (const s of full) {
		expect(song.patterns.songParts[s].changes.length).toBeGreaterThanOrEqual(1);
		expect(everies(slots[s].tracks).length, `pattern ${'ABCDEF'[s]}`).toBeGreaterThan(0);
	}
	// The pattern showing (A, the main one) has its own on the pads or the drums' steps
	expect(everies(lane(song)).length).toBeGreaterThan(0);

	// The die on B: B again, with changes of its own; the others as they were
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	const die = (s: string) => page.locator('.mr-slots').getByRole('button', { name: `Roll ${s} again`, exact: true });
	await die('B').click();
	const b = await saved();
	expect(b.patterns.songParts[1].changes?.length ?? 0).toBeGreaterThan(['main', 'answer', 'lift'].includes(song.patterns.songParts[1].energy) ? 0 : -1);
	expect(b.patterns.slots[2]).toEqual(slots[2]);
	expect(changing(b)).toBe(true);
	// and on A: a new main pattern, changing too
	await slotButton(page, 'A').click();
	await die('A').click();
	const a = await saved();
	expect(a.patterns.songParts[0]).toMatchObject({ main: true, energy: 'main' });
	expect(a.patterns.songParts[0].changes.length).toBeGreaterThan(0);
	expect(everies(lane(a)).length).toBeGreaterThan(0);
	await page.keyboard.press('Control+z');
	expect((await saved()).patterns.songParts).toEqual(b.patterns.songParts);

	// The Song dice alone: around the pattern showing as it is, with none of its own
	await page.locator('.mr-slots').getByRole('button', { name: 'Song dice' }).click();
	expect(changing(await saved())).toBe(false);
});

// Item 70: patterns E and F, each key in a colour of its own (on its chain cells and the
// display's strip too); E the intro slot of a rolled song; an older project's E and F empty.
test('item 70: six patterns, a colour each; a rolled song can open with an intro in E and F; an older project opens with E and F empty', async ({ page }) => {
	const dice = page.locator('.mr-slots').getByRole('button', { name: 'Song dice' });
	const status = page.locator('.machine-rail [role="status"]').filter({ hasText: 'Song:' });
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const slotVar = (key: Locator) => key.evaluate((el) => getComputedStyle(el.parentElement!).getPropertyValue('--slot').trim());
	// Six keys, A to F, E and F empty; each its own colour, the same in every theme
	const names = ['A', 'B', 'C', 'D', 'E', 'F'];
	await expect(page.locator('.mr-slots .mr-slot')).toHaveCount(6);
	await openPart(page, 'Song');
	for (const n of ['E', 'F']) await expect(slotButton(page, n)).toHaveClass(/empty/);
	const colours = await Promise.all(names.map((n) => slotVar(slotButton(page, n))));
	expect(new Set(colours).size).toBe(6);
	expect(colours.every((c) => c.length > 0)).toBe(true);
	// The key showing lit in its colour; one empty and not showing, only a wash of it
	const fill = (n: string) => slotButton(page, n).evaluate((el) => getComputedStyle(el).backgroundImage);
	expect(await fill('A')).not.toEqual(await fill('E'));

	// The Synth on every beat, Bass on 1 and 3, a kick, a snare and hats; Drift holding Am
	const steps = (...k: number[]) => Array.from({ length: 16 }, (_, i) => k.includes(i));
	await importDrift(page, 'Intro', [[0, 1, 2]], (d) => {
		d.instruments.find((i: any) => i.name === 'synth-voice').steps = steps(0, 4, 8, 12);
		d.bass.lane.steps = steps(0, 8);
		d.drums.lane.rows = [steps(0, 8), steps(4, 12), steps(), steps(0, 2, 4, 6, 8, 10, 12, 14)]
			.map((st) => ({ steps: st, velocities: Array(16).fill(1) }));
	});
	await page.waitForTimeout(SETTLED);
	// Math.random 0.7: Climax, opening with a building intro: E the drums and Bass, F the Synth
	// joining them, four bars each, then the song from A (40–56 bars, as one without)
	await page.evaluate(() => { const w = window as any; w.__realRandom ??= Math.random; Math.random = () => 0.7; });
	await dice.click();
	await page.evaluate(() => { const w = window as any; Math.random = w.__realRandom; });
	await expect(status).toHaveText(/^Song: .+; \d+ bars: E×4 F×4 A×4 B×4 /);
	const bars = Number((await status.textContent())!.match(/; (\d+) bars/)![1]);
	expect(bars - 8).toBeGreaterThanOrEqual(40);
	expect(bars - 8).toBeLessThanOrEqual(56);
	for (const n of names) await expect(slotButton(page, n)).not.toHaveClass(/empty/);
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern E');
	await expect(chainCell(page, 2)).toHaveAccessibleName('Chain cell 2: pattern F');
	await expect(chainCell(page, 3)).toHaveAccessibleName('Chain cell 3: pattern A');
	// A chain cell in its pattern's colour
	expect(await chainCell(page, 1).evaluate((el) => getComputedStyle(el.parentElement!).getPropertyValue('--slot').trim())).toBe(colours[4]);
	await page.waitForTimeout(SETTLED);
	const data = await saved();
	const machines = (s: number) => data.patterns.slots[s].tracks
		.filter((t: any) => (t.steps ?? t.rows?.flatMap((r: any) => r.steps) ?? []).some(Boolean)).map((t: any) => t.machine).sort();
	expect(machines(4)).toEqual(['bass', 'drums']);
	expect(machines(5)).toEqual(['bass', 'drums', 'rhythm']);
	expect(data.patterns.songParts.slice(4).map((p: any) => [p.energy, [...p.keep].sort()])).toEqual([['intro', ['bass', 'drums']], ['intro', ['bass', 'drums', 'rhythm']]]);
	// Drift sits the intro out: bars E and F hold nothing
	expect(data.drift.length).toBe(6);
	expect(data.drift.chords.slice(4, 6)).toEqual([Array(6).fill(false), Array(6).fill(false)]);
	await expect(railRow(page, 'Drift').locator('.mr-bar').nth(4)).toHaveText('·');
	// E showing: the Synth's pads empty; its die rolls an intro
	await slotButton(page, 'E').click();
	expect(await onPads(page)).toEqual([]);
	await page.locator('.mr-slots').getByRole('button', { name: 'Roll E again', exact: true }).hover();
	await expect(page.locator('.mr-cap')).toHaveText('Roll E · intro');
	await page.mouse.move(0, 0);

	// The display: the song as a strip of its cells, each in its pattern's colour, the one playing lit
	const strip = page.locator('.sd-strip .sd-part');
	await expect(strip).toHaveCount(data.patterns.chain.filter((c: number | null) => c != null).length);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(strip.first()).toHaveClass(/now/);
	await expect(page.locator('.sd-strip .sd-part.now')).toHaveCount(1);
	await expect(page.locator('.sd-head')).toBeVisible();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// In the export (the MIDI file): Bass and the drums from bar 1; the Synth from bar 5, with F;
	// Drift from bar 9, with A
	const midi = (await exportAudio(page, { ending: 'Loop', mix: false, stems: false, machineStems: false, midi: true, oneShot: false })).bytes;
	const firstBar = (on: number) => Math.min(...midiNoteOns(midi, on).map(([, t]) => Math.floor(t / 1920)));
	expect([firstBar(0x91), firstBar(0x99), firstBar(0x90), firstBar(0x92)]).toEqual([0, 0, 4, 8]);
	// The intro shown and played is no edit (its Synth track, empty once played, is as none): one
	// undo step still takes the whole song back
	await page.waitForTimeout(SETTLED);
	await page.keyboard.press('Control+z');
	for (const n of ['B', 'C', 'D', 'E', 'F']) await expect(slotButton(page, n)).toHaveClass(/empty/);
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: empty');
	// and Redo brings it back
	await page.keyboard.press('Control+Shift+z');
	await expect(slotButton(page, 'E')).not.toHaveClass(/empty/);
	await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern E');

	// A project saved with four patterns (before item 70): six keys, E and F empty; saved as six
	await importChanged(page, 'Four', (d) => {
		d.patterns.slots = d.patterns.slots.slice(0, 4);
		d.patterns.songParts = d.patterns.songParts.slice(0, 4);
		d.patterns.chain = d.patterns.chain.map((c: number | null) => (c != null && c > 3 ? null : c));
		d.patterns.current = 1;
		d.drift.length = 4;
	});
	await expect(page.locator('.mr-slots .mr-slot')).toHaveCount(6);
	await expect(slotButton(page, 'B')).toHaveAttribute('aria-pressed', 'true');
	for (const n of ['A', 'C', 'D']) await expect(slotButton(page, n)).not.toHaveClass(/empty/);
	for (const n of ['E', 'F']) await expect(slotButton(page, n)).toHaveClass(/empty/);
	await page.waitForTimeout(SETTLED);
	const four = await saved();
	expect(four.patterns.slots).toHaveLength(6);
	expect(four.patterns.slots.slice(4)).toEqual([null, null]);
	expect(four.patterns.songParts.slice(4)).toEqual([null, null]);
	// Drift following the patterns: a bar for each of the six
	expect(four.drift.follow).toBe(true);
	expect(four.drift.length).toBe(6);
});

test('item 50: Roll a song rolls every machine\'s sound and pattern, then a song from them; "Rolled" in the steppers; one undo step; the display counts the bars', async ({ page }) => {
	const roll = page.getByRole('button', { name: 'Roll a song', exact: true });
	const chainSwitch = page.locator('.mr-chain').getByRole('switch', { name: 'Chain' });
	const display = page.getByRole('group', { name: 'Where the song is' });
	const bar = display.locator('.sd-bar-num');
	// The steps on in a machine's rail row (the Drums' a stack of coloured marks per step)
	const on = (m: string) => railRow(page, m).locator('.mr-cells i.on, .mr-cells .mr-stack b[style*="background"]').count();
	// Between REC and Play, over the pads
	const keys = await page.locator('.ds-transport .tk-key').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
	expect(keys).toEqual(['Record a take', 'Roll a song', 'Play']);
	await expect(roll.locator('.dice')).toBeVisible();
	await expect(bar).toHaveText('–.–');
	await expect(display).toContainText('A min');
	expect(await on('Synth') + await on('Bass') + await on('Drums')).toBe(0);
	await page.waitForTimeout(SETTLED);
	const before = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;

	await openPart(page, 'Song'); // (what it makes is there: item 83)
	await roll.click();
	await expect(roll.locator('.dice')).toHaveClass(/tumble/);
	// Item 59: every die it rolls tumbles with it: the Synth's two steppers' and the Song dice
	await expect(page.locator('.head-presets .ps-dice .dice.tumble')).toHaveCount(2);
	await expect(page.getByRole('button', { name: 'Song dice' }).locator('.dice')).toHaveClass(/tumble/);
	// Every machine plays something: the three step machines' cells, Drift's bars
	await expect.poll(() => on('Synth')).toBeGreaterThan(0);
	expect(await on('Bass')).toBeGreaterThan(0);
	expect(await on('Drums')).toBeGreaterThan(0);
	await expect(railRow(page, 'Drift').locator('.mr-bar').first()).toBeVisible();
	// A song from them: B, C, D and the chain, on
	for (const s of 'ABCD') await expect(slotButton(page, s)).not.toHaveClass(/empty/);
	await expect(chainSwitch).toHaveAttribute('aria-checked', 'true');
	// (A, or E when the song opens with an intro: item 70)
	await expect(chainCell(page, 1)).toHaveAccessibleName(/^Chain cell 1: pattern [AE]$/);
	await expect(page.locator('.mr-cap')).toHaveText(/^Song: /);
	// The display: the song's length beside the clock (40–60 bars at 120 BPM with its intro, or a
	// shorter song's 28–40, item 82: 0:56 to 2:00; the chain's cells until item 59)
	await expect(display.locator('.sd-total')).toHaveText(/^of (0:5[6-9]|1:[0-5]\d|2:0\d)$/);
	// Each machine's sound and pattern: "Rolled" in its steppers
	await openPart(page, 'Sound');
	await expect(shown(soundsBox(page))).toHaveText('Rolled');
	await expect(shown(patternsBox(page))).toHaveText('Rolled');
	for (const m of ['Bass', 'Drums', 'Drift']) {
		await showKey(page, m).click();
		await expect(shown(page.getByRole('group', { name: `Sound presets · ${m}`, exact: true }))).toHaveText('Rolled');
		await expect(shown(page.getByRole('group', { name: `Pattern presets · ${m}`, exact: true }))).toHaveText('Rolled');
	}
	await showKey(page, 'Synth').click();
	// Saved: every machine's sound and pattern changed; the key, tempo and mixer didn't
	await page.waitForTimeout(SETTLED);
	const after = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(after.synth).not.toEqual(before.synth);
	expect(after.bass).not.toEqual(before.bass);
	expect(after.drums).not.toEqual(before.drums);
	expect(after.drift).not.toEqual(before.drift);
	expect(after.patterns.chainOn).toBe(true);
	expect(after.melody).toEqual(before.melody);
	expect(after.transport).toEqual(before.transport);
	expect(after.mixer).toEqual(before.mixer);

	// Playing: the display counts bar.beat; stopped, –.–
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(bar).toHaveText(/^\d+\.[1-4]$/);
	await expect(display.locator('.sd-now')).toHaveText('0:01', { timeout: 4000 });
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(bar).toHaveText('–.–');

	// A knob turned: the Synth's sound is no longer what was rolled; Undo makes it so again
	await page.waitForTimeout(SETTLED);
	const cutoff = page.getByRole('slider', { name: 'Cutoff', exact: true }).first();
	await cutoff.focus();
	await page.keyboard.press('ArrowUp');
	await cutoff.blur();
	await expect(shown(soundsBox(page))).toHaveText('—');
	await page.waitForTimeout(SETTLED);
	await page.keyboard.press('Control+z');
	await expect(shown(soundsBox(page))).toHaveText('Rolled');

	// One more undo step takes the whole song back: nothing rolled, the slots empty
	await page.waitForTimeout(SETTLED);
	await page.keyboard.press('Control+z');
	await expect(shown(soundsBox(page))).not.toHaveText('Rolled');
	await openPart(page, 'Song');
	for (const s of 'ABCDEF') await expect(slotButton(page, s)).toHaveClass(/empty/);
	await expect.poll(() => on('Synth')).toBe(0);
	expect(await on('Bass')).toBe(0);
	expect(await on('Drums')).toBe(0);
	await expect(shown(patternsBox(page))).not.toHaveText('Rolled');
	await page.waitForTimeout(SETTLED);
	const undone = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	for (const k of ['synth', 'bass', 'drums', 'drift', 'patterns']) expect(undone[k]).toEqual(before[k]);
});

// Item 64: styles (src/lib/styles/; docs/patterns.md, "Styles"). The ▾ joined to Roll a song opens
// the list: Any and eleven styles. In a style, Roll a song rolls one of its flavours, with the
// flavour's tempo, swing and scale (the key's root stays); every machine's dice keep to that
// flavour; the style and the flavour are saved. The recipes are a chunk of their own, fetched
// once a style is picked.
test('item 64: a style from the ▾ joined to Roll a song: the song in one of its flavours, with its tempo, swing and scale; the dice keep to the flavour; saved, one undo step', async ({ page }) => {
	const recipes: string[] = [];
	page.on('request', (r) => { if (/\/recipes-[\w-]+\.js$/.test(r.url())) recipes.push(r.url()); });
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	const saved = async () => { await page.waitForTimeout(SETTLED); return JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data; };
	const keys = page.locator('.ds-transport');
	const roll = keys.getByRole('button', { name: 'Roll a song', exact: true });
	const style = keys.getByRole('button', { name: /^Style: / });
	const list = page.getByRole('listbox', { name: 'Style' });
	const songs = keys.locator('.tk-songs');
	const play = keys.getByRole('button', { name: 'Play', exact: true });
	await expect(style).toHaveAccessibleName('Style: Any style');
	await expect(songs.locator('.tk-song-style:not(.tk-song-sizer)')).toHaveCount(0);
	// The ▾ is in the key's rubber, past a groove: one piece, between REC and Play
	const key = (await roll.boundingBox())!, tab = (await style.boundingBox())!, both = (await songs.boundingBox())!;
	expect(Math.abs(key.x + key.width - tab.x)).toBeLessThanOrEqual(1);
	expect(Math.abs(both.x + both.width - (tab.x + tab.width))).toBeLessThanOrEqual(1);
	const before = { songs: both, play: (await play.boundingBox())! };
	expect(recipes).toEqual([]); // nothing fetched until a style is picked

	// The list: Any and the eleven, Any chosen
	await style.click();
	// (round 3, item 76: Club, Glitch and the four new ones)
	await expect(list.getByRole('option')).toHaveText(['Any style', 'Ambient', 'Synthwave & synth-pop', 'Club', 'Drum and bass',
		'Glitch', 'Trap & witch house', 'Lo-fi hip-hop & trip hop', 'Horror', 'Beach', 'Boss battle', 'Underwater level']);
	await expect(list.getByRole('option', { name: 'Any style' })).toHaveAttribute('aria-selected', 'true');
	await expect(list.getByRole('option', { name: 'Any style' })).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(list.getByRole('option', { name: 'Underwater level' })).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(list.getByRole('option', { name: 'Boss battle' })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(list).toBeHidden();
	await expect(style).toHaveAccessibleName('Style: Boss battle');
	await expect(style).toBeFocused();
	// Its short name under the key's words; the longest moves nothing
	await expect(songs.locator('.tk-song-style:not(.tk-song-sizer)')).toHaveText('Boss battle');
	expect(await songs.boundingBox()).toEqual(before.songs);
	expect(await play.boundingBox()).toEqual(before.play);
	await expect.poll(() => recipes.length).toBe(1);
	await expect.poll(counted).toContain('style/game'); // Video game's id, kept
	// Esc, or a click elsewhere, closes the list
	await style.click();
	await expect(list).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(list).toBeHidden();
	await style.click();
	await page.locator('.ds-transport').click({ position: { x: 5, y: 5 } });
	await expect(list).toBeHidden();

	// Club (item 76: House, Techno and Trance as one): Roll a song in one of its seven flavours
	await style.click();
	await list.getByRole('option', { name: 'Club', exact: true }).click();
	await expect(songs.locator('.tk-song-style:not(.tk-song-sizer)')).toHaveText('Club');
	const start = await saved();
	expect(start.patterns.style).toBe('club');
	expect(start.patterns.styleFlavor).toBe('');
	await roll.click();
	// The caption over the patterns names the flavour, for a few seconds
	const club = STYLES.find((st) => st.id === 'club')!.flavors;
	await expect(page.locator('.mr-cap')).toHaveText(new RegExp(`^(${club.map((f) => f.name).join('|')}): \\S`));
	const caption = await page.locator('.mr-cap').textContent();
	const a = await saved();
	expect(a.patterns.style).toBe('club');
	const flavour = club.find((f) => f.id === a.patterns.styleFlavor)!;
	expect(flavour).toBeTruthy();
	expect(caption!.startsWith(flavour.name + ': ')).toBe(true);
	const rc = RECIPES[flavour.id]!.recipe;
	expect(a.transport.tempo).toBeGreaterThanOrEqual(rc.tempo[0]);
	expect(a.transport.tempo).toBeLessThanOrEqual(rc.tempo[1]);
	expect(a.transport.swing).toBeGreaterThanOrEqual(rc.swing[0] - 1e-9);
	expect(a.transport.swing).toBeLessThanOrEqual(rc.swing[1] + 1e-9);
	expect(a.transport.volume).toBe(start.transport.volume);
	// The flavour's scale; the key's root stays
	expect(a.melody.keyScale).toBe(rc.scale);
	expect(a.melody.keyRoot).toBe(start.melody.keyRoot);
	await expect(page.getByRole('group', { name: 'Where the song is' })).toContainText(rc.scale === 'dorian' ? 'A dorian' : 'A min');
	// The club's kick: four on the floor; a song from it, the chain on
	const kick = (d: any) => d.drums.lane.rows[0].steps.slice(0, 16).map((on: boolean, i: number) => (on ? i : -1)).filter((i: number) => i >= 0);
	const floor = (d: any) => [0, 4, 8, 12].every((i) => kick(d).includes(i));
	expect(floor(a)).toBe(true);
	expect(a.patterns.chainOn).toBe(true);
	expect(a.mixer).toEqual(start.mixer);
	// A Repetitive song (item 69): one chord; A the main, B the groove, C a breakdown, D a build;
	// 44 bars in cells of 8 and 4, opening with the groove or with A
	// (its own intro, the groove, so none in E: item 70)
	expect(a.patterns.songParts.slice(0, 4).map((p: any) => [p.energy, p.degree])).toEqual([['main', 0], ['groove', 0], ['breakdown', 0], ['build', 0]]);
	// and since item 79 F, the drop: A×8 after the build is F, then A×4, ×2 and ×1
	expect(a.patterns.songParts[4]).toBeNull();
	expect([a.patterns.songParts[5].energy, a.patterns.songParts[5].degree]).toEqual(['drop', 0]);
	const layout = REPEAT_CELLS[a.patterns.chain[0] === 1 ? 'intro' : 'full'];
	const after = layout.findIndex(([s]) => s === 3) + 1;
	expect(layout[after]).toEqual([0, 8]);
	const cells = [...layout.slice(0, after), [5, 1], [0, 4], [0, 2], [0, 1], ...layout.slice(after + 1)];
	expect(a.patterns.chain).toEqual([...cells.map(([s]) => s), ...Array(16 - cells.length).fill(null)]);
	expect(a.patterns.chainRepeats.slice(0, cells.length)).toEqual(cells.map(([, n]) => n));
	// and Drift's Level, the flavour's: under the others
	expect(a.drift.level).toBe(DRIFT_LEVEL[a.patterns.styleFlavor] ?? 0.6);

	// A machine's dice keeps to the flavour: the Drums' pattern dice, four on the floor again. Each
	// press changes the rows, though a flavour has two or three grooves (it rolls again)
	await showKey(page, 'Drums').click();
	const rows = (d: any) => JSON.stringify(d.drums.lane.rows);
	let b = a;
	for (let i = 0; i < 4; i++) {
		await page.getByRole('button', { name: 'Random Drums pattern' }).click();
		const next = await saved();
		expect(rows(next), `press ${i + 1}`).not.toBe(rows(b));
		expect(next.patterns.styleFlavor).toBe(a.patterns.styleFlavor);
		expect(floor(next)).toBe(true);
		expect(next.transport).toEqual(a.transport); // only Roll a song sets the tempo and swing
		b = next;
	}
	// Undo: each dice, then the whole song (tempo, swing, scale and all) in one step
	for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect.poll(async () => rows(await saved())).toBe(rows(a));
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	const c = await saved();
	expect(c.transport).toEqual(start.transport);
	expect(c.melody).toEqual(start.melody);
	expect(c.patterns.styleFlavor).toBe('');
	expect(c.patterns.chainOn).toBe(false);
	expect(c.drift.level).toBe(start.drift.level);
	await showKey(page, 'Synth').click();

	// Any again: Roll a song as before, the tempo, swing and key as they are
	await style.click();
	await list.getByRole('option', { name: 'Any style', exact: true }).click();
	await expect(songs.locator('.tk-song-style:not(.tk-song-sizer)')).toHaveCount(0);
	await roll.click();
	await expect(page.locator('.mr-cap')).toHaveText(/^Song: \S/);
	const d = await saved();
	expect(d.patterns.style).toBe('any');
	expect(d.patterns.styleFlavor).toBe('');
	expect(d.transport).toEqual(start.transport);
	expect(d.melody).toEqual(start.melody);
	expect(recipes).toHaveLength(1); // fetched once
});

// Item 76: Roll a song in a style uses what items 68–75 made, in some songs: Chop as an emphasis
// (a fill at two turning points at most, its At change marking those cells; or a Cut in the build
// alone), Drift's Strike on the song's bars (Final boss), and is off in the others.
test('item 76: Roll a song in a style: Chop at a turning point or two, or a Cut in the build; Strike on the song\'s bars', async ({ page }) => {
	await page.addInitScript(() => { let s = 7676; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
	await page.goto('./');
	const saved = async () => { await page.waitForTimeout(SETTLED); return JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data; };
	const keys = page.locator('.ds-transport');
	const roll = keys.getByRole('button', { name: 'Roll a song', exact: true });
	const pickStyle = async (name: string) => {
		await keys.getByRole('button', { name: /^Style: / }).click();
		await page.getByRole('listbox', { name: 'Style' }).getByRole('option', { name, exact: true }).click();
	};
	const cells = (d: any): number[] => d.patterns.chain.flatMap((s: number | null, i: number) => (s == null ? [] : [i]));
	const marked = (d: any): number[] => (d.patterns.chainChop ?? []).flatMap((m: boolean, i: number) => (m ? [i] : []));

	await pickStyle('Club');
	let off = 0, fills = 0, cuts = 0;
	for (let i = 0; i < 12 && !(off && (fills || cuts)); i++) {
		await roll.click();
		const d = await saved();
		if (!d.chop.enabled) {
			off++;
			expect(marked(d)).toEqual([]);
			continue;
		}
		const at = cells(d);
		if (d.chop.cut === 'off') {
			// a fill at change, at one or two cells, each one the next cell's pattern differs from
			fills++;
			expect(d.chop.every).toBe('change');
			expect(marked(d).length).toBeGreaterThanOrEqual(1);
			expect(marked(d).length).toBeLessThanOrEqual(2);
			for (const i of marked(d)) {
				const next = at[at.indexOf(i) + 1];
				if (next != null) expect(d.patterns.chain[next]).not.toBe(d.patterns.chain[i]);
			}
		} else {
			// a Cut in the build's cells alone
			cuts++;
			expect(marked(d)).toEqual(at.filter((i) => d.patterns.songParts[d.patterns.chain[i]]?.energy === 'build'));
		}
	}
	expect(off).toBeGreaterThan(0);
	expect(fills + cuts).toBeGreaterThan(0);

	// Boss battle: Final boss strikes Drift's chord on the song's bars (its four parts, A–D)
	await pickStyle('Boss battle');
	let struck: any = null;
	for (let i = 0; i < 20 && !struck; i++) {
		await roll.click();
		const d = await saved();
		if (d.drift.strikes.some(Boolean)) struck = d;
	}
	expect(struck, 'a Final boss song with Strike').toBeTruthy();
	expect(struck.patterns.styleFlavor).toBe('game-final');
	expect(struck.drift.strikes.slice(0, 4)).toEqual([0, 1, 2, 3].map((s) => !!struck.patterns.songParts[s]));
	expect(struck.drift.strikes.slice(4).some(Boolean)).toBe(false);
});

// Item 67 (the maintainer's 19): the style's list covers what's under it from its first frame.
// A key pressed sinks with a translate, which makes it a layer of its own until it's back up (60
// ms in the rail), and the list inside it was drawn under Pattern Tools meanwhile; the key is
// lifted over the cards while its list is open. The press is held here as the key's own style.
test('item 67: the style list covers Pattern Tools while its key sinks and comes back up, over the pads and in the Simple view', async ({ page }) => {
	const covered = () => page.evaluate(() => {
		const l = document.querySelector('.sp-list')!;
		const r = l.getBoundingClientRect();
		const out: string[] = [];
		for (let fx = 0.1; fx < 1; fx += 0.2) for (let fy = 0.1; fy < 1; fy += 0.2) {
			const el = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
			if (!el || !l.contains(el)) out.push(String(el?.closest('[class]')?.className ?? el?.tagName));
		}
		return out;
	});
	const list = page.getByRole('listbox', { name: 'Style' });
	for (const width of [1600, 1280]) {
		await page.setViewportSize({ width, height: 900 });
		await page.locator('.ds-transport').getByRole('button', { name: /^Style: / }).click();
		await expect(list).toBeVisible();
		expect(await covered(), `${width}: at rest`).toEqual([]);
		await page.locator('.tk-songs:has(.sp-list)').evaluate((el) => { (el as HTMLElement).style.translate = '0 3px'; });
		expect(await covered(), `${width}: the key sunk`).toEqual([]);
		await page.locator('.tk-songs').first().evaluate((el) => { (el as HTMLElement).style.translate = ''; });
		await page.keyboard.press('Escape');
		await expect(list).toHaveCount(0);
	}
	// The Simple view's key, pressed
	await page.setViewportSize({ width: 1180, height: 820 });
	await toSimpleView(page);
	await page.locator('.pv-songs').getByRole('button', { name: /^Style: / }).click();
	await expect(list).toBeVisible();
	await page.locator('.pv-songs').evaluate((el) => { (el as HTMLElement).style.transform = 'translateY(2px)'; });
	expect(await covered(), 'the Simple view: the key pressed').toEqual([]);
});

// Item 50: only dice roll. The other "Random"s are named for what they do (the Pitch card's
// Scatter, the arpeggio's Shuffle) or are dice themselves (Pattern Tools'); the waves' and the
// Sample strip's dice badges are tick boxes. Every dice is the one die (DiceFace.vue).
test('item 50: one die for every dice; Pattern Tools\' Random steps and velocities are dice; the waves Random picks from are ticked', async ({ page }) => {
	const dice = page.locator('.ds-grid .dice:visible');
	// Roll a song and the pads' stepper's, whatever is open; with Song, its Song dice and the
	// pattern's; with Sound, its stepper's and the Random wave tile's; with Compose, Pattern
	// Tools' two and Generate's: one look (an ivory face, the accent's ring)
	const looks = new Set<string>(), randomButtons: (string | null)[] = [];
	for (const [part, least] of [['Song', 4], ['Sound', 4], ['Compose', 5]] as const) {
		await openPart(page, part);
		expect(await dice.count(), part).toBeGreaterThanOrEqual(least);
		for (const look of await dice.evaluateAll((els) => els.map((e) => {
			const cs = getComputedStyle(e);
			return `${cs.backgroundColor}|${cs.borderRadius}|${e.querySelector('svg rect')!.getAttribute('fill')?.startsWith('url(')}`;
		}))) looks.add(look);
		randomButtons.push(...await page.locator('.ds-grid button:visible').evaluateAll((els) => els
			.filter((e) => /^\s*Random\s*$/i.test(e.textContent ?? '')).map((e) => e.getAttribute('aria-label') ?? e.textContent)));
	}
	expect(looks.size).toBe(1);
	// Nothing else says Random on a button but the dice (by their names) and the ticks
	expect(randomButtons).toEqual(['Random waves']); // the wave tile: "Random" under its die

	// Pattern Tools: Random steps rolls steps on, one undo step; Random velocities rolls each step's
	await turnOnPads(page, [0, 4, 8, 12]);
	await page.waitForTimeout(SETTLED);
	const steps = page.getByRole('button', { name: 'Random steps', exact: true });
	await expect(steps.locator('.dice')).toBeVisible();
	await page.evaluate(() => { let x = 11; Math.random = () => ((x = (x * 16807) % 2147483647) / 2147483647); });
	await steps.click();
	await expect(steps.locator('.dice')).toHaveClass(/tumble/);
	await expect.poll(async () => (await onPads(page)).join()).not.toBe('0,4,8,12');
	await page.waitForTimeout(SETTLED);
	await page.keyboard.press('Control+z');
	await expect.poll(async () => (await onPads(page)).join()).toBe('0,4,8,12');
	await expect(page.getByRole('button', { name: 'Random velocities', exact: true }).locator('.dice')).toBeVisible();

	// The waves: a tick box each (the dice badge until item 50), mint while ticked
	await openPart(page, 'Sound');
	const tick = page.locator('.ds-grid .wave-row .mix-tick').first();
	await expect(tick).toHaveAttribute('role', 'switch');
	await expect(tick).toHaveAttribute('aria-checked', 'true');
	await expect(tick.locator('polyline')).toHaveCount(1);
	await expect(tick.locator('.dice')).toHaveCount(0);
	const box = (await tick.boundingBox())!;
	expect(Math.round(box.width)).toBe(16);
	const ticked = await tick.locator('polyline').evaluate((e) => getComputedStyle(e).opacity);
	await tick.click();
	await expect(tick).toHaveAttribute('aria-checked', 'false');
	expect(await tick.locator('polyline').evaluate((e) => getComputedStyle(e).opacity)).not.toBe(ticked);
});
test('Melody Maker: a new scale keeps each note on its degree; a project opening keeps its notes', async ({ page }) => {
	const on = [0, 1, 2, 3, 4, 5, 6, 7];
	await turnOnPads(page, on);
	await openPart(page, 'Compose');
	await keyButton(page, 'C').click();
	await chooseOption(page, 'Scale', 'Minor');
	// An arpeggio up the C minor scale: C D Eb F G Ab Bb C
	await page.getByRole('button', { name: 'Arpeggio', exact: true }).click();
	await chooseOption(page, 'Arp tones', 'Whole scale');
	await page.getByRole('button', { name: /^Generate (melody|arpeggio)$/ }).click();
	const minor = (await padNotes(page, on)).map(noteMidi);
	expect(minor.map((m) => (m - minor[0] + 120) % 12)).toEqual([0, 2, 3, 5, 7, 8, 10, 0]);

	// Major: the third, sixth and seventh go up a semitone, nothing else moves
	await chooseOption(page, 'Scale', 'Major');
	const major = (await padNotes(page, on)).map(noteMidi);
	expect(major.map((m, i) => m - minor[i])).toEqual([0, 0, 1, 0, 0, 1, 1, 0]);
	// Back to minor: as it was
	await chooseOption(page, 'Scale', 'Minor');
	expect((await padNotes(page, on)).map(noteMidi)).toEqual(minor);
	// "None" moves nothing
	await chooseOption(page, 'Scale', 'None');
	expect((await padNotes(page, on)).map(noteMidi)).toEqual(minor);

	// A project opening brings its own notes and key: they aren't moved again
	await chooseOption(page, 'Scale', 'Minor');
	const project = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8'));
	await keyButton(page, 'E').click();
	await importFiles(page, {
		name: 'Minor.json', mimeType: 'application/json',
		buffer: Buffer.from(JSON.stringify({ ...project, projectId: 'minor', meta: { name: 'Minor' } })),
	});
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Minor');
	await expect(keyButton(page, 'C')).toHaveAttribute('aria-checked', 'true');
	expect((await padNotes(page, on)).map(noteMidi)).toEqual(minor);
});

test('Melody Maker: no dropdowns; steppers with lists, Narrow | Wide, and a screen that previews what Generate would do', async ({ page }) => {
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.melody;
	const card = page.locator('.module.melody');
	const scale = card.getByRole('group', { name: 'Scale' });
	const scaleName = scale.getByRole('button', { name: /^Scale:/ });
	const generate = card.getByRole('button', { name: /^Generate (melody|arpeggio)$/ });
	const size = async () => { const b = (await card.boundingBox())!; return [b.width, b.height]; };
	await openPart(page, 'Compose');
	const cardSize = await size();

	// Not one dropdown; the captions left are Key, Scale and (an arpeggio's) Octaves
	await expect(card.locator('select, .pt-select, .pt-selectbtn')).toHaveCount(0);
	await expect(card.locator('.mm-cap')).toHaveText(['Scale']);

	// The Scale stepper: its arrows step (round the ends), and the scale's notes light on the keys.
	// It starts on Minor (PR 87)
	await expect(scaleName).toHaveText(/Minor/);
	await expect(card.locator('.mm-kb .in-scale')).toHaveCount(7);
	await chooseOption(page, 'Scale', 'None');
	await expect(scaleName).toHaveText(/None/);
	await expect(card.locator('.mm-kb .in-scale')).toHaveCount(0);
	await scale.getByRole('button', { name: 'Next' }).click();
	await expect(scaleName).toHaveText(/Major/);
	await expect(card.locator('.mm-kb .in-scale')).toHaveCount(7);
	await scale.getByRole('button', { name: 'Previous' }).click();
	await scale.getByRole('button', { name: 'Previous' }).click();
	await expect(scaleName).toHaveText(/Mixolyd/);
	expect((await saved()).keyScale).toBe('mixolydian');

	// A click on the name opens the whole list, with full names; Esc and a click elsewhere close it
	await scaleName.click();
	await expect(card.getByRole('listbox', { name: 'Scale' }).getByRole('option'))
		.toHaveText(['None', 'Major', 'Minor', 'Pentatonic Major', 'Pentatonic Minor', 'Lydian', 'Dorian', 'Mixolydian']);
	await page.keyboard.press('Escape');
	await expect(card.getByRole('listbox')).toHaveCount(0);
	await scaleName.click();
	await card.locator('.pt-title').click();
	await expect(card.getByRole('listbox')).toHaveCount(0);
	await chooseOption(page, 'Scale', 'Pentatonic Minor');
	await expect(scaleName).toHaveText(/Pent Min/);
	await expect(card.locator('.mm-kb .in-scale')).toHaveCount(5);

	// Range is Narrow or Wide (Low, Mid and High went). Melody: the screen's band is the notes
	// a melody can use, so Narrow's covers fewer octaves (since item 61 the screen fits the band,
	// so both fill it; the octaves' lines say how much)
	const range = card.getByRole('radiogroup', { name: 'Range' });
	await expect(range.getByRole('radio')).toHaveText(['Narrow', 'Wide']);
	// Narrow by default (PR 97; it was Wide)
	await expect(range.getByRole('radio', { name: 'Narrow' })).toHaveAttribute('aria-checked', 'true');
	const octaves = () => card.locator('.mm-rowline').count();
	const narrow = await octaves();
	await range.getByRole('radio', { name: 'Wide' }).click();
	expect(narrow).toBeLessThan(await octaves());
	expect((await saved()).rangePreset).toBe('wide');
	await range.getByRole('radio', { name: 'Narrow' }).click();
	expect((await saved()).rangePreset).toBe('mid');

	// A project saved with Low opens as Narrow
	await range.getByRole('radio', { name: 'Wide' }).click();
	await importChanged(page, 'low-range', (data) => { data.melody.rangePreset = 'low'; });
	await expect(range.getByRole('radio', { name: 'Narrow' })).toHaveAttribute('aria-checked', 'true');
	expect((await saved()).rangePreset).toBe('mid');

	// Arpeggio: the screen draws the pattern (solid) and, as outlines, the arpeggio Generate
	// would write; after Generate they're the pattern, and no outline is left
	await turnOnPads(page, [0, 5]);
	await card.getByRole('button', { name: 'Arpeggio', exact: true }).click();
	await expect(card.locator('.mm-band')).toHaveCount(0);
	await expect(card.locator('.mm-note')).toHaveCount(2);
	// Range is the melody's: an arpeggio's span is its Octaves, in Range's place (PR 97)
	await expect(range).toHaveCount(0);
	await expect(card.locator('.mm-cap')).toHaveText(['Scale', 'Octaves']);
	await expect(card.locator('.mm-scale-row').getByRole('radiogroup', { name: 'Arp octaves' })).toBeVisible();
	const ghosts = card.locator('.mm-ghost');
	expect(await ghosts.count()).toBeGreaterThanOrEqual(14); // 16 notes at 1/16, less any the pads already play
	await chooseRate(page, '1/8');
	expect(await ghosts.count()).toBeLessThanOrEqual(8);
	await chooseOption(page, 'Arp pattern', 'Shuffle'); // shuffled on every Generate (Random until item 50): nothing to preview
	await expect(ghosts).toHaveCount(0);
	await expect(card.locator('.mm-read--r')).toContainText('shuffled on Generate');
	// Generate's picture (item 50): rising notes for an arpeggio (an arpeggio isn't rolled), the die for a melody
	await expect(generate.locator('.dice')).toHaveCount(0);
	await expect(generate.locator('.mm-gen-arp')).toBeVisible();
	await card.getByRole('group', { name: 'Arp pattern' }).getByRole('button', { name: 'Next' }).click(); // round to Up
	await expect(card.getByRole('button', { name: /^Arp pattern:/ })).toHaveText(/Up/);
	await generate.click();
	await expect(ghosts).toHaveCount(0);
	await expect(card.locator('.mm-note')).toHaveCount(8);

	// The card is the size it was before all that, in both modes
	expect(await size()).toEqual(cardSize);
	await card.getByRole('button', { name: 'Melody', exact: true }).click();
	await expect(card.getByRole('button', { name: 'Generate melody' }).locator('.dice')).toBeVisible();
	expect(await size()).toEqual(cardSize);
});

// Item 61: the screen's range fitted to what it shows (the notes, the band, the ghosts), a tone
// spare above and below; it was the pads' whole range, and a Narrow melody sat low, the top empty.
// The key's octaves are named at the left edge, and the pool's readout names its lowest and
// highest notes (it named its first and last: A minor's Narrow read "A3–G4")
test("Melody Maker: the screen fits the notes, its octaves named; the pool's readout is its lowest to highest", async ({ page }) => {
	const card = page.locator('.module.melody');
	const range = card.getByRole('radiogroup', { name: 'Range' });
	// SVG units: the notes are drawn between 16 (the top, under the readouts) and 110
	const band = () => card.locator('.mm-band').evaluate((el) => ({ y: Number(el.getAttribute('y')), h: Number(el.getAttribute('height')) }));
	const notes = () => card.locator('.mm-note').evaluateAll((els) => els.map((el) => Number(el.getAttribute('y'))));

	// A minor, Narrow: the pool is C3–B4, and the band fills the screen (it took about half)
	await expect(card.locator('.mm-read--r')).toHaveText('C3–B4 • 14 notes');
	let b = await band();
	expect(b.h).toBeGreaterThan(0.8 * (110 - 16));
	expect(b.y).toBeGreaterThan(0);
	expect(b.y + b.h).toBeLessThan(120);
	await expect(card.locator('.mm-oct')).toHaveText(['A3', 'A4']);

	// Generate: every note inside the band, so the screen doesn't move
	await openPart(page, 'Compose');
	await card.getByRole('button', { name: 'Generate melody' }).click();
	const ys = await notes();
	expect(ys.length).toBeGreaterThan(0);
	for (const y of ys) {
		expect(y).toBeGreaterThanOrEqual(b.y);
		expect(y).toBeLessThanOrEqual(b.y + b.h);
	}
	expect(await band()).toEqual(b);

	// Wide: the pads' range nearly, five octaves named
	await range.getByRole('radio', { name: 'Wide' }).click();
	await expect(card.locator('.mm-read--r')).toHaveText('A2–B6 • 30 notes');
	await expect(card.locator('.mm-oct')).toHaveText(['A2', 'A3', 'A4', 'A5', 'A6']);
	b = await band();
	expect(b.h).toBeGreaterThan(0.8 * (110 - 16));
	await range.getByRole('radio', { name: 'Narrow' }).click();

	// A note set by hand out of the band: the screen grows to hold it
	await importChanged(page, 'high-note', (data) => {
		const lane = data.instruments.find((i: any) => i.name === 'synth-voice');
		lane.steps = lane.steps.map((_: boolean, i: number) => i === 0 || i === 8);
		lane.pitches = lane.pitches.map((_: number, i: number) => (i === 8 ? 1760 : 220));
	});
	await expect(card.locator('.mm-oct')).toHaveText(['A3', 'A4', 'A5', 'A6']);
	const high = await notes();
	expect(Math.min(...high)).toBeGreaterThan(16);
	expect(Math.max(...high)).toBeLessThan(110);

	// The octave names are the key's, and follow it
	await card.locator('.mm-kb').getByRole('radio', { name: 'C', exact: true }).click();
	await expect(card.locator('.mm-oct').first()).toHaveText(/^C\d$/);
});

// PR 80: the screen while playing. Each hit is drawn as long as it sounds, repeats as their
// hits; a line shows where the bar is and the hit it's in glows; with reduced motion only the glow.
test('Melody Maker: while playing, a playhead crosses the screen and the sounding note glows; notes are as long as they sound', async ({ page }) => {
	const card = page.locator('.module.melody');
	await importChanged(page, 'playhead', (data) => {
		const lane = data.instruments.find((i: any) => i.name === 'synth-voice');
		lane.steps = lane.steps.map((_: boolean, i: number) => [0, 4, 8].includes(i));
		lane.ratchets = lane.steps.map((_: boolean, i: number) => (i === 4 ? 3 : 1));
		lane.repeatNotes = lane.steps.map((_: boolean, i: number) => (i === 4 ? 'up' : 'same'));
		data.transport.tempo = 60; // a step is 250 ms; a note (20 + 400 ms) lasts 1.68 steps
		data.melody.keyScale = 'naturalMinor';
	});
	const notes = card.locator('.mm-note');
	const box = (n: Locator) => n.evaluate((el) => ({ x: +el.getAttribute('x')!, y: +el.getAttribute('y')!, w: +el.getAttribute('width')!, step: el.getAttribute('data-step') }));

	// Stopped: step 1's note, step 5's three hits climbing the chord, step 9's note; no line, no glow
	await expect(notes).toHaveCount(5);
	const drawn = await Promise.all([0, 1, 2, 3, 4].map((i) => box(notes.nth(i))));
	expect(drawn.map((d) => d.step)).toEqual(['0', '4', '4', '4', '8']);
	expect(drawn[0].w).toBeCloseTo(1.68 * 22 - 2, 0); // Attack + Decay at the tempo
	expect(drawn[1].w).toBeLessThan(8); // a third of a step, cut by the next hit
	expect(drawn[2].x - drawn[1].x).toBeCloseTo(22 / 3, 1);
	expect(drawn[2].y).toBeLessThan(drawn[1].y); // Up: each hit higher
	expect(drawn[3].y).toBeLessThan(drawn[2].y);
	expect(drawn[3].w).toBeCloseTo(1.68 * 22 - 2, 0); // the last hit rings out
	await expect(card.locator('.mm-playhead')).toHaveCount(0);
	await expect(card.locator('.is-playing')).toHaveCount(0);

	// The scale's notes on the white keys: a bigger dot than the black keys' LED
	const dot = (key: string) => card.getByRole('radio', { name: key, exact: true }).evaluate((el) => getComputedStyle(el, '::before').width);
	await openPart(page, 'Compose');
	expect(await dot('C')).toBe('9px');
	expect(await dot('C#')).not.toBe('9px'); // not in A minor: no dot

	// Playing: the line moves, and the note it's in glows (each of the three steps in turn)
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const line = card.locator('.mm-playhead');
	await expect(line).toHaveCount(1);
	// The line and the glowing note are read in one go (two reads can be many frames apart on a
	// slow machine, which failed the deploy's checks after PR 80)
	const look = () => card.evaluate((el) => {
		const line = el.querySelector('.mm-playhead');
		const g = el.querySelector('.mm-note.is-playing');
		return {
			lx: line ? Number(line.getAttribute('x1')) : null,
			glow: g ? { x: Number(g.getAttribute('x')), w: Number(g.getAttribute('width')), step: g.getAttribute('data-step')! } : null,
		};
	});
	const xs = new Set<number>();
	const glowed = new Set<string>();
	for (let i = 0; i < 200 && glowed.size < 3; i++) {
		const { lx, glow } = await look();
		if (lx != null) xs.add(lx);
		if (lx != null && glow) {
			glowed.add(glow.step);
			// the line is inside the glowing note
			expect(Math.abs(lx - (glow.x + glow.w / 2))).toBeLessThanOrEqual(glow.w / 2 + 2);
		}
		await page.waitForTimeout(40);
	}
	expect([...glowed].sort()).toEqual(['0', '4', '8']);
	expect(xs.size).toBeGreaterThan(3); // it moves (few reads on a slow machine)
	expect(await card.locator('.is-playing').count()).toBeLessThanOrEqual(1);

	// Stop: both gone
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(line).toHaveCount(0);
	await expect(card.locator('.is-playing')).toHaveCount(0);

	// prefers-reduced-motion: no moving line, the note still glows
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(card.locator('.mm-note.is-playing')).toHaveCount(1);
	await expect(line).toHaveCount(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('Melody Maker: Generate is the card\'s last line, and the screen says to press it until it has been pressed once', async ({ page }) => {
	const card = page.locator('.module.melody');
	const generate = card.getByRole('button', { name: /^Generate (melody|arpeggio)$/ });
	const hint = card.locator('.mm-hint-lcd');
	const screen = card.locator('.mm-screen');
	await openPart(page, 'Compose');
	await expect(hint).toBeVisible();
	await expect(hint).toContainText('Press Generate');
	await expect(hint).toContainText('for a melody in A Minor'); // the starting scale (PR 87)
	await chooseOption(page, 'Scale', 'None');
	await expect(hint).toContainText('every pad gets A'); // no scale
	await expect(generate).toHaveClass(/is-fresh/);

	// Its glow and the hint's arrow animate only what the compositor moves alone, opacity and
	// transform (item 48: a pulsing drop-shadow filter painted the cap again every frame, which
	// kept the main thread about 8 % busy at rest)
	const animated = await page.evaluate(() => document.getAnimations()
		.filter((a) => a.playState === 'running')
		.flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k)))
		.filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p)));
	expect(animated).toContain('opacity');
	for (const p of animated) expect(['opacity', 'transform']).toContain(p);
	// Out of sight they wait (item 54: running, they had the page draw 60 times a second while
	// the card was scrolled away), and go on once it's back
	const states = () => page.evaluate(() => document.getAnimations()
		.filter((a) => /mm-gen-glow|mm-hint-bob/.test((a as CSSAnimation).animationName ?? ''))
		.map((a) => a.playState));
	expect(await states()).toEqual(['running', 'running']);
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.setViewportSize({ width: 1600, height: 300 });
	await expect(card.locator('.melody-maker')).toHaveClass(/is-away/);
	expect(await states()).toEqual(['paused', 'paused']);
	await generate.scrollIntoViewIfNeeded();
	await expect.poll(states).toEqual(['running', 'running']);
	await page.setViewportSize({ width: 1600, height: 1200 });

	// It's the last control under the key, the scale and the makers' settings, as wide as they are,
	// beside the screen (item 83); in a narrower window under the screen too, the card's width
	const at = async () => ({ g: (await generate.boundingBox())!, s: (await screen.boundingBox())!, c: (await card.boundingBox())!, k: (await card.locator('.mm-kb').boundingBox())!, r: (await card.locator('.mm-scale-row').boundingBox())! });
	const wide = await at();
	expect(wide.g.y).toBeGreaterThan(wide.r.y + wide.r.height);
	expect(wide.g.width).toBeGreaterThanOrEqual(wide.k.width);
	expect(wide.s.x).toBeGreaterThan(wide.g.x + wide.g.width);
	expect(wide.s.height).toBeGreaterThan(wide.c.height * 0.75);
	await page.setViewportSize({ width: 390, height: 1200 });
	await openPart(page, 'Compose');
	const narrow = await at();
	expect(narrow.g.y).toBeGreaterThan(narrow.s.y + narrow.s.height);
	expect(narrow.g.width).toBeGreaterThan(narrow.c.width * 0.85);
	await page.setViewportSize({ width: 1600, height: 1200 });

	// Melody | Arpeggio is in the header, and Generate names what it makes
	await card.getByRole('group', { name: 'Generate makes' }).getByRole('button', { name: 'Arpeggio', exact: true }).click();
	await expect(generate).toHaveText('Generate arpeggio');
	await expect(hint).toContainText('for an arpeggio: Up · 1/16');

	// The hint goes once Generate is pressed, and stays gone after a reload
	await generate.click();
	await expect(hint).toHaveCount(0);
	await expect(generate).not.toHaveClass(/is-fresh/);
	await page.reload();
	await openPart(page, 'Compose');
	await expect(card.getByRole('button', { name: /^Generate (melody|arpeggio)$/ })).toBeVisible();
	await expect(card.locator('.mm-hint-lcd')).toHaveCount(0);
});

test('Melody Maker: one Generate button, Melody or Arpeggio, the card keeps its height, the choice is saved', async ({ page }) => {
	const generate = page.getByRole('button', { name: /^Generate/ });
	await openPart(page, 'Compose');
	await expect(generate).toHaveCount(1);
	await expect(generate).toHaveText('Generate melody'); // it names what it makes (PR 82)
	const mode = page.getByRole('group', { name: 'Generate makes' });
	const random = mode.getByRole('button', { name: 'Melody', exact: true }); // "Random" until PR 57
	const arp = mode.getByRole('button', { name: 'Arpeggio', exact: true });
	await expect(random).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: 'Arp pattern' })).toBeHidden();
	await chooseOption(page, 'Scale', 'None');
	await expect(page.locator('.mm-mode-note')).toContainText('No scale chosen: the pads that are on get A');
	const card = page.locator('.module.melody');
	const height = (await card.boundingBox())!.height;

	await arp.click();
	await expect(generate).toHaveText('Generate arpeggio');
	await expect(page.getByRole('button', { name: 'Arp pattern' })).toBeVisible();
	await expect(page.locator('.mm-mode-note')).toBeHidden();
	expect((await card.boundingBox())!.height).toBe(height);

	// Generate makes an arpeggio now: up the A major chord (no scale: major) from A
	const on = [0, 1, 2, 3];
	await turnOnPads(page, on);
	await generate.click();
	const notes = (await padNotes(page, on)).map(noteMidi);
	expect(notes.map((m) => (m - notes[0] + 120) % 12)).toEqual([0, 4, 7, 0]);
	expect(notes[3] - notes[0]).toBe(12); // fitted to the bar: 1-3-5-8, the octave on top

	// Rate places the notes: every step at 1/16 (and the cycle of four repeats), every other
	// step at 1/8; the steps between go off. 1/4 is gone (it sounded like a slow bassline)
	const lit = () => pads(page).evaluateAll((els) => els.map((e, i) => (e.getAttribute('aria-pressed') === 'true' ? i : -1)).filter((i) => i >= 0));
	expect(await lit()).toEqual([...Array(16).keys()]);
	const all = (await padNotes(page, [...Array(16).keys()])).map(noteMidi);
	for (let i = 0; i < 16; i++) expect(all[i]).toBe(all[i % 4]);
	await chooseRate(page, '1/8');
	await generate.click();
	expect(await lit()).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
	expect((await padNotes(page, [0, 2, 4, 6])).map(noteMidi).map((m) => m - notes[0])).toEqual([0, 4, 7, 12]);
	await expect(page.getByRole('radiogroup', { name: 'Arp rate' }).getByRole('radio')).toHaveText(['1/8', '1/16']);
	await page.waitForTimeout(600); // its own undo step (changes 400 ms apart are one)
	await chooseRate(page, '1/16');
	await generate.click();
	expect(await lit()).toEqual([...Array(16).keys()]);
	// One undo step: the 1/8 arpeggio's steps and notes come back together
	await page.waitForTimeout(600);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+z');
	await expect.poll(lit).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);

	// Tones → 7th: the 7th chord, 1-3-5-7 (in place of the ⋯ menu's "7th on downbeats", PR 68),
	// four notes, so the cycle of four repeats across the bar
	await chooseRate(page, '1/16');
	await chooseOption(page, 'Arp tones', '7th chord: 1-3-5-7');
	await generate.click();
	const seventh = (await padNotes(page, [...Array(16).keys()])).map(noteMidi);
	expect(seventh.slice(0, 4).map((m) => m - seventh[0])).toEqual([0, 4, 7, 11]);
	for (let i = 0; i < 16; i++) expect(seventh[i]).toBe(seventh[i % 4]);
	// Skip: every other tone, 1-5-3-7
	await page.locator('.module.melody').getByRole('button', { name: 'Skip', exact: true }).click();
	await generate.click();
	const skipped = (await padNotes(page, [0, 1, 2, 3])).map(noteMidi);
	expect(skipped.map((m) => m - skipped[0])).toEqual([0, 7, 4, 11]);

	// Saved with the project; File → New goes back to Random
	expect(JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.melody.mode).toBe('arp');
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(random).toHaveAttribute('aria-pressed', 'true');
});

// --- Phone mode ------------------------------------------------------------------------------

test.describe('Phone mode', () => {
	// An iPhone held sideways: a touch screen 390 px tall (usePhoneMode.ts)
	test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

	const phonePads = (page: Page) => page.locator('.pl-pad');
	// The Pads page's Edit sheet (the plan's item 23): Oct, Shift, Reverse, Humanize (Drift: Bars, Copy)
	const edit = async (page: Page) => {
		await page.getByRole('button', { name: 'Edit', exact: true }).click();
		return page.getByRole('dialog', { name: /^Edit the / });
	};
	const closeEdit = (page: Page) => page.getByRole('dialog', { name: /^Edit the / }).getByRole('button', { name: 'Close' }).click();
	async function holdPad(page: Page, i: number) {
		const box = (await phonePads(page).nth(i).boundingBox())!;
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.mouse.down();
		await page.waitForTimeout(600);
		await page.mouse.up();
	}

	test('a phone held sideways gets the phone layout: pads, Play, steppers and four knobs', async ({ page }) => {
		await expect(page.locator('.phone-layout')).toBeVisible();
		// Phone mode, not the Play view (item 51), even with Simple remembered
		await expect(page.locator('.pv')).toHaveCount(0);
		await page.evaluate(() => localStorage.setItem('ewave-studio2:view', 'simple'));
		await page.reload();
		await expect(page.locator('.phone-layout')).toBeVisible();
		await expect(page.locator('.pv')).toHaveCount(0);
		await expect(page.locator('.ds-grid')).toBeHidden();
		await expect(page.locator('.app-toolbar')).toBeHidden();
		await expect(phonePads(page)).toHaveCount(16);
		// One screen, no scrolling
		expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
		for (const name of ['Decay', 'Tone', 'Sweep', 'Space']) await expect(page.getByRole('slider', { name, exact: true })).toBeVisible();
		// Every pad a comfortable size for a finger
		const box = (await phonePads(page).first().boundingBox())!;
		expect(box.width).toBeGreaterThanOrEqual(44);
		expect(box.height).toBeGreaterThanOrEqual(100);

		// A tap turns a step on and off
		await phonePads(page).nth(0).click();
		await expect(phonePads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
		await phonePads(page).nth(0).click();
		await expect(phonePads(page).nth(0)).toHaveAttribute('aria-pressed', 'false');

		// No Clear since PR 72 (☰ → Reset… clears): the row under Sound (A–F and Song since item 62)
		// is laid out as the Sound row
		await expect(page.getByRole('button', { name: 'Clear', exact: true })).toHaveCount(0);
		const soundRow = (await page.getByRole('group', { name: 'Sound', exact: true }).locator('xpath=..').boundingBox())!;
		const patternRow = (await page.locator('.pl-songrow').boundingBox())!;
		expect(patternRow.x).toBe(soundRow.x);
		expect(patternRow.width).toBe(soundRow.width);

		// Undo brings a change back, and Redo (beside it in the top bar since PR 72) redoes it
		await page.waitForTimeout(700); // the page's first settled state is the history's start
		await phonePads(page).nth(8).click();
		await page.waitForTimeout(700); // the undo history records a step once things are still
		await page.getByRole('button', { name: 'Undo', exact: true }).click();
		await expect(phonePads(page).nth(8)).toHaveAttribute('aria-pressed', 'false');
		await page.getByRole('button', { name: 'Redo', exact: true }).click();
		await expect(phonePads(page).nth(8)).toHaveAttribute('aria-pressed', 'true');
		await page.waitForTimeout(700);

		// Play starts the sequencer, and Play / Stop is in the top bar on every page
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
		for (const tab of ['Sound', 'FX', 'Key']) {
			await page.getByRole('tab', { name: tab }).click();
			await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
		}
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	});

	test('PR 72: pedals near their desktop shape, the menu laid out, no Shift+click on a touch screen', async ({ page }) => {
		// FX: four pedals at most 150 px wide (they were stretched to 262), centred
		await page.getByRole('tab', { name: 'FX' }).click();
		const pedals = await page.locator('.pl-fx > *').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
		expect(pedals).toHaveLength(4);
		for (const p of pedals) {
			expect(p.width).toBeLessThanOrEqual(150);
			expect(p.height).toBeGreaterThan(p.width * 1.4);
		}
		const frame = (await page.locator('.pl-fx').boundingBox())!;
		const left = pedals[0].x - frame.x, right = frame.x + frame.width - (pedals[3].x + pedals[3].width);
		expect(Math.abs(left - right)).toBeLessThan(2);

		// The menu (the plan's item 22, option C): the whole screen; the name, Save and ✕ on top, no
		// File menu, Undo or Redo (in the top bar); the actions as tiles, Reset… asking first
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		await expect(menu.getByRole('button', { name: 'Close', exact: true })).toHaveCount(0);
		await expect(menu.getByRole('button', { name: 'File ▾' })).toHaveCount(0);
		await expect(menu.getByRole('button', { name: 'Undo' })).toHaveCount(0);
		const [box, name, save, close] = await Promise.all([
			menu.boundingBox(),
			menu.getByRole('textbox', { name: 'Project name' }).boundingBox(),
			menu.locator('.pc-primary').boundingBox(),
			menu.getByRole('button', { name: 'Close menu' }).boundingBox(),
		]);
		expect(box!.width).toBe(844);
		expect(name!.x + name!.width).toBeLessThanOrEqual(save!.x);
		expect(save!.x + save!.width).toBeLessThanOrEqual(close!.x);
		for (const t of ['New', 'Save as…', 'Share link…', 'Export audio…', 'Export file', 'Import file', 'Desktop View', 'Reset…']) {
			const b = (await menu.getByRole('button', { name: t, exact: true }).boundingBox())!;
			expect(b.height, t).toBeGreaterThanOrEqual(44);
		}
		expect(await menu.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
		// A question left open is gone when the menu opens again
		await menu.getByRole('button', { name: 'Reset…' }).click();
		await expect(menu.getByRole('button', { name: 'Reset pads' })).toBeVisible();
		await menu.getByRole('button', { name: 'Close menu' }).click();
		await expect(menu).toBeHidden();
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await expect(menu.getByRole('button', { name: 'Reset…' })).toBeVisible();
		await menu.getByRole('button', { name: 'Close menu' }).click();

		// While playing, a key waits for the bar; the caption says so without Shift+click
		await page.getByRole('tab', { name: 'Pads' }).click();
		await phonePads(page).nth(0).click();
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.getByRole('tab', { name: 'Key' }).click();
		await page.locator('.pl-melody .mm-kb').getByRole('radio', { name: 'D', exact: true }).click();
		const note = page.locator('.pl-melody .mm-queued-note');
		await expect(note).toBeVisible();
		expect(await note.evaluate((el) => (el as HTMLElement).innerText.trim())).toBe('· D at the next bar');
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
	});

	test('item 78: the ☰ menu\'s saves have their ☆, a Starred filter and a search box, on the screen', async ({ page }) => {
		await seedSaves(page, 12, Date.now(), [9]);
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		await expect(menu.locator('.pc-pm-proj').first()).toContainText('Song 09');
		const find = menu.getByRole('searchbox', { name: 'Find a save' });
		// On the screen, beside "Open"; 16 px type, or an iPhone zooms the page in on a tap
		for (const el of [find, menu.getByRole('button', { name: '★ Starred' }), menu.getByRole('button', { name: 'Star Song 09', exact: true })]) {
			const box = (await el.boundingBox())!;
			expect(box.y).toBeGreaterThanOrEqual(0);
			expect(box.y + box.height).toBeLessThanOrEqual(390);
			expect(box.x + box.width).toBeLessThanOrEqual(844);
		}
		expect(await find.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(16);
		expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
		await menu.getByRole('button', { name: 'Star Song 02', exact: true }).click();
		await menu.getByRole('button', { name: '★ Starred' }).click();
		await expect(menu.locator('.pc-pm-proj')).toHaveCount(2);
	});

	test('item 81: the ☰ menu says where its saves are, with Back up, and holds the reminder, on the smallest phone', async ({ page }) => {
		await seedSaves(page, 12, Date.now());
		await page.setViewportSize({ width: 568, height: 320 });
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		const keep = menu.locator('.pc-pm-keep');
		const fits = async () => {
			const box = (await keep.boundingBox())!;
			expect(box.y + box.height).toBeLessThanOrEqual(320);
			expect(box.x + box.width).toBeLessThanOrEqual(568);
			expect((await menu.locator('.pc-pm-list').boundingBox())!.height).toBeGreaterThanOrEqual(88); // two saves
			expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
		};
		await expect(keep).toHaveText(/Saved in this browser only\s*Back up/);
		await fits();
		await menu.getByRole('textbox', { name: 'Project name' }).fill('Mine');
		await menu.getByRole('textbox', { name: 'Project name' }).press('Enter');
		await menu.locator('.pc-pm-save').click();
		await expect(keep.getByRole('status')).toContainText('Your 13 saves are in this browser only');
		await fits();
		await keep.getByRole('button', { name: 'No thanks' }).click();
		await expect(keep).toContainText('Saved in this browser only');
		expect(await page.evaluate(() => localStorage.getItem('ewave-studio2:backup-reminder'))).toBe('no');
	});

	test('item 84: the phone\'s ☰ has a dot while a song isn\'t saved, and its menu the three albums, on the smallest phone', async ({ page }) => {
		page.on('dialog', (d) => d.accept(d.defaultValue()));
		await seedSaves(page, 12, Date.now());
		await page.setViewportSize({ width: 568, height: 320 });
		const dot = page.locator('.pl-unsaved');
		const menu = page.getByRole('dialog', { name: 'Menu' });
		await expect(dot).toHaveCount(0);
		await phonePads(page).nth(0).click();
		await expect(dot).toBeVisible();
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await expect(menu.getByText('Clear all saves')).toHaveCount(0);
		const bar = menu.getByRole('group', { name: 'Albums' });
		const inside = async (box: { x: number; width: number } | null) => {
			expect(box!.x + box!.width).toBeLessThanOrEqual(568);
			expect(box!.width).toBeGreaterThanOrEqual(36);
		};
		for (const b of await bar.getByRole('button').all()) await inside(await b.boundingBox());
		await menu.getByRole('button', { name: 'Album of Song 01: none' }).click();
		const choices = menu.getByRole('group', { name: 'Album for Song 01' });
		for (const b of await choices.getByRole('button').all()) await inside(await b.boundingBox());
		await choices.getByRole('button', { name: 'Album 1' }).click();
		await bar.getByRole('button', { name: 'Album 1, 1 song' }).click();
		await expect(menu.locator('.pc-pm-proj')).toHaveCount(1);
		// The album's name, to change (16 px type, or an iPhone zooms the page in on a tap)
		const title = menu.getByRole('textbox', { name: 'Album name' });
		expect(await title.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(16);
		await title.fill('Bus songs');
		await title.press('Enter');
		await expect(bar.getByRole('button', { name: 'Bus songs, 1 song' })).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
		// Saved from here, under the name it offers: the dot goes
		await menu.locator('.pc-pm-save').click();
		await expect(menu.getByRole('textbox', { name: 'Project name' })).toHaveValue('My song 1');
		await menu.getByRole('button', { name: 'Close menu' }).click();
		await expect(dot).toHaveCount(0);
	});

	test('item 77: the Key page\'s Scale list shows its eight scales with no scroll bars', async ({ page }) => {
		// It was 96 px tall with a scroll, a pixel short of them
		await page.getByRole('tab', { name: 'Key' }).click();
		await page.getByRole('button', { name: /^Scale:/ }).click();
		const list = page.getByRole('listbox', { name: 'Scale' });
		await expect(list.getByRole('option')).toHaveCount(8);
		expect(await list.evaluate((el) => el.scrollHeight <= el.clientHeight && getComputedStyle(el).overflowY === 'visible')).toBe(true);
		const box = (await list.boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.y + box.height).toBeLessThanOrEqual(390);
	});

	test('PR 73: tiny pads in the top bar, Swing and Humanize on Pads, the LFO and Noise cards on Mod', async ({ page }) => {
		const saved = async () => {
			await page.getByRole('button', { name: 'Menu', exact: true }).click();
			const menu = page.getByRole('dialog', { name: 'Menu' });
			const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
			if (await menu.isVisible()) await menu.getByRole('button', { name: 'Close menu' }).click();
			return JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
		};

		// The tiny pads: 16, lit where the pads are, in their colours; the playing one outlined
		for (const i of [0, 4, 8, 13]) await phonePads(page).nth(i).click();
		const mini = page.locator('.pl-minipads .pl-mp');
		await expect(mini).toHaveCount(16);
		expect(await mini.evaluateAll((els) => els.map((e, i) => (e.classList.contains('on') ? i : -1)).filter((i) => i >= 0))).toEqual([0, 4, 8, 13]);
		const [padColour, miniColour] = await Promise.all([
			phonePads(page).nth(0).evaluate((el) => getComputedStyle(el).getPropertyValue('--h').trim()),
			mini.nth(0).evaluate((el) => getComputedStyle(el).getPropertyValue('--h').trim()),
		]);
		expect(miniColour).toBe(padColour);
		await page.getByRole('tab', { name: 'Key' }).click();
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect(page.locator('.pl-minipads .pl-mp.now')).toHaveCount(1);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		await expect(page.locator('.pl-minipads .pl-mp.now')).toHaveCount(0);
		await page.getByRole('tab', { name: 'Pads' }).click();

		// Swing: − / + by the knob's notches, the desktop's own setting
		const swing = page.getByRole('group', { name: 'Swing' });
		await expect(swing).toContainText('0% Swing');
		for (let k = 0; k < 4; k++) await swing.getByRole('button', { name: 'More swing' }).click();
		await expect(swing).toContainText('20% Swing'); // 5 % steps since item 72
		for (let k = 0; k < 3; k++) await swing.getByRole('button', { name: 'More swing' }).click();
		await expect(swing).toContainText('33% Swing'); // the triplet, between 30 and 35
		await swing.getByRole('button', { name: 'Less swing' }).click();
		await expect(swing).toContainText('30% Swing');
		// Tempo (item 72): held, it runs; the number drags; tapped, the dial
		const tempo = page.getByRole('group', { name: 'Tempo' });
		const num = tempo.locator('.pl-tempo-num');
		const plus = (await tempo.getByRole('button', { name: 'Tempo +1' }).boundingBox())!;
		await page.mouse.move(plus.x + plus.width / 2, plus.y + plus.height / 2);
		await page.mouse.down();
		await page.waitForTimeout(1200);
		await page.mouse.up();
		const held = Number((await num.locator('b').textContent())!.trim());
		expect(held).toBeGreaterThan(125);
		const nb = (await num.boundingBox())!;
		await page.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2);
		await page.mouse.down();
		await page.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2 + 25, { steps: 4 });
		await page.mouse.up();
		await expect(num.locator('b')).toHaveText(String(held - 5));
		await num.click();
		const dial = page.getByRole('dialog', { name: 'Tempo' });
		await dial.getByRole('button', { name: '90 BPM, Hip-hop' }).click();
		await expect(num.locator('b')).toHaveText('90');
		const fits = (await dial.boundingBox())!;
		expect(fits.y).toBeGreaterThanOrEqual(0);
		expect(fits.y + fits.height).toBeLessThanOrEqual(page.viewportSize()!.height);
		await dial.getByRole('button', { name: 'Close' }).click();
		await expect(dial).toHaveCount(0);

		// Humanize: the velocity shapes in the Edit sheet (item 23); Peaks makes the 2nd step of
		// each beat softer
		const shapes = (await edit(page)).getByRole('group', { name: 'Humanize' });
		await expect(shapes.getByRole('button')).toHaveText(['Peaks', 'Stairs', 'Ramp', 'dNb', 'Random', 'Reset']);
		await shapes.getByRole('button', { name: 'Peaks' }).click();
		await closeEdit(page);
		await expect(shapes).toBeHidden();

		// Mod: the LFO card (Rate, Depth, the five targets, RETRIG) and the Noise card (its pad
		// buttons, Accents among them), the desktop's own settings; Noise left the Sound page
		await page.getByRole('tab', { name: 'Sound' }).click();
		await expect(page.locator('.pl-gens').getByRole('button', { name: 'Noise' })).toHaveCount(0);
		await page.getByRole('tab', { name: 'Mod' }).click();
		const mod = page.locator('section[aria-label="Mod"]');
		expect(await mod.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1)).toBe(true);
		await expect(mod.getByRole('radio')).toHaveCount(5 + 2); // the targets, the waves
		await mod.getByRole('button', { name: 'Toggle noise' }).click(); // the ribbon (PR 106)
		await mod.getByRole('button', { name: 'Accents' }).click();
		await page.waitForTimeout(700);
		const data = await saved();
		expect(data.transport.swing).toBe(0.3);
		expect(data.instruments.find((l: any) => l.name === 'synth-voice').velocities.slice(0, 4)).toEqual([1, 0.55, 0.25, 0.55]);
		expect(data.synth.noise.enabled).toBe(true);
		const marked = (data.synth.noise.mask as boolean[]).map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
		expect(marked).toEqual([0, 4, 8]); // the loudest hits: 0, 4 and 8 at full velocity, 13 at 0.55

		// The top bar fits on the first iPhone SE (568 × 320), five tabs, the scope and the pads
		await page.setViewportSize({ width: 568, height: 320 });
		const bar = page.locator('.pl-top');
		expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
		const last = (await bar.getByRole('button', { name: 'Redo' }).boundingBox())!;
		expect(last.x + last.width).toBeLessThanOrEqual(568);
		// Every page fits without scrolling (the Key page too since PR 106)
		for (const tab of ['Pads', 'Sound', 'Mod', 'FX', 'Key']) {
			await page.getByRole('tab', { name: tab }).click();
			const page_ = page.locator(`section[aria-label="${tab === 'Pads' ? 'Play' : tab}"]`);
			expect(await page_.evaluate((el) => el.scrollHeight <= el.clientHeight + 1), tab).toBe(true);
		}
	});

	// PR 134 (the plan's item 16): the top bar ran off the screen from 720 to 834 px wide (a Pixel
	// XL held sideways is 731 with gesture navigation), hiding Undo, Redo and ☰. The tabs take the
	// room that's left and show their first letters when it's too narrow for their names
	test('PR 134: the top bar fits at every width from 568 to 915 px, ☰ on the screen', async ({ page }) => {
		for (const width of [568, 600, 620, 640, 667, 683, 700, 720, 731, 760, 800, 834, 844, 915]) {
			await page.setViewportSize({ width, height: width < 700 ? 320 : 390 });
			for (const m of ['Synth', 'Drift']) {
				await page.locator('.pl-machines').getByRole('radio', { name: m }).click();
				const bar = page.locator('.pl-top'), tabs = page.locator('.pl-tabs');
				expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), `top bar at ${width}`).toBe(true);
				expect(await tabs.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), `tabs at ${width}`).toBe(true);
				const redo = (await bar.getByRole('button', { name: 'Redo' }).boundingBox())!;
				expect(redo.x + redo.width, `Redo at ${width}`).toBeLessThanOrEqual(width);
				const menu = (await bar.getByRole('button', { name: 'Menu', exact: true }).boundingBox())!;
				expect(menu.x, `☰ at the left end at ${width}`).toBeLessThan(20);
				// Item 24: icons alone (FX its letters), every tab at least 32 × 32 px
				for (const name of ['Pads', 'Sound', 'Mod', 'FX', 'Key']) {
					const t = page.getByRole('tab', { name, exact: true });
					const b = (await t.boundingBox())!;
					expect(b.width, `${name} at ${width}`).toBeGreaterThanOrEqual(32);
					expect(b.height, `${name} at ${width}`).toBeGreaterThanOrEqual(32);
					await expect(t.locator(name === 'FX' ? '.pl-tfx' : '.pl-ti')).toBeVisible();
				}
			}
		}
	});

	// The plan's item 23 (option B of three mockups): the Pads page's controls 44 px tall (40 on a
	// phone 320 px tall), a channel strip for the machine shown, Oct, Shift, Reverse and Humanize
	// in the Edit sheet; and the top bar doesn't move when the page changes
	test('item 23: bigger controls, a channel strip per machine, the Edit sheet; the top bar stays put', async ({ page }) => {
		// (the pattern presets in Edit since item 62, A–F and Song in their row: its own test)
		const side = ['Previous sound', 'Next sound', 'Random sound', 'Tempo −1', 'Tempo +1', 'Less swing', 'More swing', 'Edit'];
		// (the steppers' arrows are inside a 1 px border: 2 px less)
		for (const [w, h, min] of [[568, 320, 38], [683, 331, 42], [844, 390, 42]]) {
			await page.setViewportSize({ width: w, height: h });
			for (const name of side) {
				const b = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
				expect(b.height, `${name} at ${w}`).toBeGreaterThanOrEqual(min);
				expect(b.width, `${name} at ${w}`).toBeGreaterThanOrEqual(34);
			}
			// Nothing on the page scrolls
			const play = page.locator('section[aria-label="Play"]');
			expect(await play.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
			// The top bar: Roll a song on Pads (the scope until item 62), the tiny pads elsewhere, as
			// wide as each other
			const at = () => page.locator('.pl-top > *').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width).map((e) => Math.round(e.getBoundingClientRect().x)));
			const onPads = await at();
			await expect(page.locator('.pl-songs')).toBeVisible();
			await page.getByRole('tab', { name: 'Sound' }).click();
			await expect(page.locator('.pl-minipads')).toBeVisible();
			expect(await at(), `top bar at ${w}`).toEqual(onPads);
			await page.getByRole('tab', { name: 'Pads' }).click();
		}

		// The strip follows the machine shown: its LED is the rail's mute, its fader the rail's Level
		const saved = async () => {
			await page.getByRole('button', { name: 'Menu', exact: true }).click();
			const menu = page.getByRole('dialog', { name: 'Menu' });
			const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
			return JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
		};
		const strip = (n: string) => page.getByRole('group', { name: `${n} channel` });
		await expect(strip('Synth')).toBeVisible();
		// Its fader stays put from machine to machine (the plan's item 27: BASS, a letter shorter, moved it)
		const faderAt = async (n: string) => {
			await page.locator('.pl-machines').getByRole('radio', { name: n }).click();
			const b = (await strip(n).getByRole('slider').boundingBox())!;
			return [Math.round(b.x), Math.round(b.width)];
		};
		const synthFader = await faderAt('Synth');
		for (const n of ['Bass', 'Drums', 'Drift']) expect(await faderAt(n), n).toEqual(synthFader);
		await page.locator('.pl-machines').getByRole('radio', { name: 'Synth' }).click();
		// Each pad's wave printed on it, as on the desktop's pads (item 27)
		await expect(page.locator('.pl-pad .pl-wave[data-wave="sine"]')).toHaveCount(16);
		await strip('Synth').getByRole('switch', { name: 'Synth on' }).click();
		await expect(strip('Synth').getByRole('switch', { name: 'Synth on' })).toHaveAttribute('aria-checked', 'false');
		await page.locator('.pl-machines').getByRole('radio', { name: 'Bass' }).click();
		await expect(strip('Bass')).toBeVisible();
		await strip('Bass').getByRole('slider', { name: 'Bass level' }).fill('0.3');
		await page.locator('.pl-machines').getByRole('radio', { name: 'Drift' }).click();
		await strip('Drift').getByRole('switch', { name: 'Drift on' }).click();
		await page.waitForTimeout(600);
		const data = await saved();
		expect(data.instruments.find((l: any) => l.name === 'synth-voice').muted).toBe(true);
		expect(data.bass.level).toBeCloseTo(0.3, 5);
		expect(data.drift.muted).toBe(true);
		// One undo step each
		await page.getByRole('button', { name: 'Undo', exact: true }).click();
		await expect(strip('Drift').getByRole('switch', { name: 'Drift on' })).toHaveAttribute('aria-checked', 'true');

		// Drift's Edit: Bars and Copy; the others': Oct, Move and Humanize, 44 px buttons
		const driftEdit = await edit(page);
		await expect(driftEdit.getByRole('radiogroup', { name: 'Drift bars' })).toBeVisible();
		await closeEdit(page);
		await page.locator('.pl-machines').getByRole('radio', { name: 'Synth' }).click();
		const sheet = await edit(page);
		for (const b of await sheet.getByRole('button').all()) {
			if ((await b.getAttribute('aria-label')) === 'Close') continue;
			expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
		}
		await closeEdit(page);
	});

	// The plan's item 24: pages that follow the machine shown (Mod: the Synth's LFO and Noise or
	// Drift's Motion and Pulse; Key: not Drums), greyed out rather than hidden (hidden since item
	// 59, keeping their places, Key and Mod last), skipped by a swipe; and the Key page's keyboard
	// taller
	test('item 24: greyed-out pages, Drift\'s Mod page, swipes skip, taller keys', async ({ page }) => {
		const tab = (name: string) => page.getByRole('tab', { name, exact: true });
		// A hidden tab is out of the accessibility tree, so found by its label
		const offTab = (name: string) => page.locator(`.pl-tab[aria-label="${name}"]`);
		const pick = (m: string) => page.locator('.pl-machines').getByRole('radio', { name: m }).click();
		// Synth: every page
		for (const t of ['Pads', 'Sound', 'Mod', 'FX', 'Key']) await expect(tab(t)).toBeEnabled();
		// The Key page's white keys: about 120 px at 844 × 390 (they were 84; as tall as an arpeggio's
		// since item 27)
		await tab('Key').click();
		const white = (await page.locator('section[aria-label="Key"] .kb-white').first().boundingBox())!;
		expect(white.height).toBeGreaterThan(110);
		// On Mod, picking Bass (nothing on Mod) goes to Sound
		await tab('Mod').click();
		await pick('Bass');
		await expect(offTab('Mod')).toBeHidden();
		await expect(offTab('Mod')).toBeDisabled();
		await expect(tab('Sound')).toHaveAttribute('aria-selected', 'true');
		// A swipe from Sound to the left: FX (Mod, which it skipped, is last since item 59)
		const frame = (await page.locator('section[aria-label="Sound"]').boundingBox())!;
		const swipeLeft = async () => {
			await page.mouse.move(frame.x + frame.width * 0.8, frame.y + 10);
			await page.mouse.down();
			await page.mouse.move(frame.x + frame.width * 0.2, frame.y + 12, { steps: 4 });
			await page.mouse.up();
		};
		await swipeLeft();
		await expect(tab('FX')).toHaveAttribute('aria-selected', 'true');
		// Drift's Mod page: Motion and Pulse beside the X/Y pad, saved (picked from Sound: the FX
		// page has SONG | JUST A where the instruments are, item 73)
		await tab('Sound').click();
		await pick('Drift');
		await tab('Mod').click();
		const mod = page.locator('section[aria-label="Mod"]');
		await expect(mod.locator('.df-xy')).toBeVisible();
		await expect(mod.locator('.lv-screen')).toHaveCount(0);
		await mod.getByRole('radiogroup', { name: 'Motion shape' }).getByRole('radio', { name: 'Sweep' }).click();
		await mod.getByRole('radiogroup', { name: 'Pulse' }).getByRole('radio', { name: '1/8' }).click();
		const depth = mod.getByRole('slider', { name: 'Motion depth' });
		await depth.focus();
		await page.keyboard.press('End');
		for (const k of await mod.locator('.dm-key').all()) expect((await k.boundingBox())!.height).toBeGreaterThanOrEqual(36);
		await page.waitForTimeout(600);
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
		const d = JSON.parse(readFileSync((await download.path())!).toString('utf8')).data.drift.sound;
		expect([d.motionShape, d.motionDepth, d.pulseMode]).toEqual(['sweep', 1, '1/8']);
		// Nothing scrolls on Drift's Mod page, nor on Key, at the first iPhone SE's size
		await page.setViewportSize({ width: 568, height: 320 });
		expect(await mod.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
		await tab('Key').click();
		const key = page.locator('section[aria-label="Key"]');
		expect(await key.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
		// Drums: Mod and Key hidden
		await pick('Drums');
		await expect(offTab('Key')).toBeHidden();
		await expect(offTab('Key')).toBeDisabled();
		await expect(tab('Sound')).toHaveAttribute('aria-selected', 'true');
	});

	// The plan's item 25 (option A of three mockups): the Synth's Sound page has the desktop's
	// Envelope, Pitch and Filter screens (a grip dragged), their mini knobs larger; the waves, the
	// Sample strip, FM and Unison at a finger's size; nothing scrolls at the four sizes
	test('item 25: the Sound page\'s screens and bigger controls', async ({ page }) => {
		await page.getByRole('tab', { name: 'Sound', exact: true }).click();
		const sound = page.locator('section[aria-label="Sound"]');
		await expect(sound.locator('.sp-pad')).toHaveCount(3); // Envelope, Pitch, Filter; FM and Unison compact
		const h = async (loc: import('@playwright/test').Locator) => {
			const hs: number[] = [];
			for (const el of await loc.all()) hs.push((await el.boundingBox())!.height);
			return Math.min(...hs);
		};
		for (const [w, ht] of [[568, 320], [683, 331], [731, 331], [844, 390]]) {
			await page.setViewportSize({ width: w, height: ht });
			await page.waitForTimeout(150);
			expect(await sound.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1), `fits at ${w}`).toBe(true);
			expect(await h(sound.locator('.pl-wave-grid > button')), `wave keys at ${w}`).toBeGreaterThanOrEqual(35);
			expect(await h(sound.locator('.pl-sample')), `sample strip at ${w}`).toBeGreaterThanOrEqual(43);
			// FM's keys two by two on the first iPhone SE (26 px tall, twice as wide), else 36 px
			expect(await h(sound.locator('.fm-unit .sp-key')), `FM keys at ${w}`).toBeGreaterThanOrEqual(w < 600 ? 25 : 35);
			expect((await sound.locator('.fm-unit .sp-key').first().boundingBox())!.width, `FM key width at ${w}`).toBeGreaterThanOrEqual(34);
			expect(await h(sound.locator('.uni-unit .sp-key')), `Unison keys at ${w}`).toBeGreaterThanOrEqual(35);
			// The mini knobs: 34 px beside the screens, 38 under FM and Unison (26 on the desktop)
			expect((await sound.getByRole('slider', { name: 'Attack' }).boundingBox())!.width, `Attack at ${w}`).toBeGreaterThanOrEqual(32);
			expect((await sound.getByRole('slider', { name: 'Detune' }).boundingBox())!.width, `Detune at ${w}`).toBeGreaterThanOrEqual(36);
		}
		// The Filter screen's grip dragged left lowers the cutoff (a mouse; a finger takes it at the grip)
		const cutoff = sound.getByRole('slider', { name: 'Cutoff' });
		const before = Number(await cutoff.getAttribute('aria-valuenow'));
		const pad = (await sound.locator('.module.filter .sp-pad').boundingBox())!;
		const grip = (await sound.locator('.module.filter .sp-handle').first().boundingBox())!;
		const [gx, gy] = [grip.x + grip.width / 2, grip.y + grip.height / 2];
		await page.mouse.move(gx, gy);
		await page.mouse.down();
		await page.mouse.move(pad.x + pad.width * 0.2, gy, { steps: 5 });
		await page.mouse.up();
		// A sideways drag on a screen is the screen's, not a swipe to the next page
		await expect(page.getByRole('tab', { name: 'Sound', exact: true })).toHaveAttribute('aria-selected', 'true');
		expect(Number(await cutoff.getAttribute('aria-valuenow'))).toBeLessThan(before);
	});

	test('PR 88: the Pads page rotates and reverses the pattern', async ({ page }) => {
		await phonePads(page).nth(0).click();
		await expect(phonePads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
		// In the Edit sheet since item 23, which stays open for a few presses
		const sheet = await edit(page);
		await sheet.getByRole('button', { name: 'Shift later' }).click();
		await expect(phonePads(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
		await expect(phonePads(page).nth(0)).toHaveAttribute('aria-pressed', 'false');
		await sheet.getByRole('button', { name: 'Reverse', exact: true }).click();
		await expect(phonePads(page).nth(14)).toHaveAttribute('aria-pressed', 'true');
		await sheet.getByRole('button', { name: 'Shift earlier' }).click();
		await expect(phonePads(page).nth(13)).toHaveAttribute('aria-pressed', 'true');
		await closeEdit(page);
		await expect(sheet).toBeHidden();
	});

	test('item 55: in Sunrise no page scrolls, at 568 × 320, 683 × 331, 731 × 331 or 844 × 390, on any machine', async ({ page }) => {
		await page.evaluate(() => localStorage.setItem('ewave-studio2:ui-theme', 'sunrise'));
		await page.reload();
		await expect(page.locator('html')).toHaveClass(/theme-sunrise/);
		for (const [width, height] of [[568, 320], [683, 331], [731, 331], [844, 390]]) {
			await page.setViewportSize({ width, height });
			for (const m of ['Synth', 'Bass', 'Drums', 'Drift']) {
				// (from Pads: the FX page has SONG | JUST A where the instruments are, item 73)
				await page.locator('.pl-tab[aria-label="Pads"]').click();
				await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: m, exact: true }).click();
				for (const [tab, label] of [['Pads', 'Play'], ['Sound', 'Sound'], ['Mod', 'Mod'], ['FX', 'FX'], ['Key', 'Key']]) {
					// By its label: a page with nothing for the machine is hidden (item 59), out of the
					// accessibility tree
					const key = page.locator(`.pl-tab[aria-label="${tab}"]`);
					if (await key.isDisabled()) continue;
					await key.click();
					const section = page.locator(`section[aria-label="${label}"]`);
					await expect(section).toBeVisible();
					const where = `${m}'s ${tab} at ${width} × ${height}`;
					expect(await section.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1), where).toBe(true);
					expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1), where).toBe(true);
				}
			}
		}
	});

	test('PR 106: every page fits at 568 × 320 and 844 × 390; the pedals, Sound and Mod in the desktop\'s looks; Sample on Sound', async ({ page }) => {
		await page.evaluate(fakeMicrophone);
		const saved = async () => {
			await page.getByRole('button', { name: 'Menu', exact: true }).click();
			const menu = page.getByRole('dialog', { name: 'Menu' });
			const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
			if (await menu.isVisible()) await menu.getByRole('button', { name: 'Close menu' }).click();
			return JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
		};
		const fits = async (label: string, what: string) => {
			const section = page.locator(`section[aria-label="${label}"]`);
			await expect(section).toBeVisible();
			expect(await section.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1), what).toBe(true);
		};

		// Nothing scrolls, on the first iPhone SE (568 × 320) or an iPhone (844 × 390): the Key
		// page in both modes, with the Scale list open too
		for (const size of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) {
			await page.setViewportSize(size);
			for (const [tab, label] of [['Pads', 'Play'], ['Sound', 'Sound'], ['Mod', 'Mod'], ['FX', 'FX'], ['Key', 'Key']]) {
				await page.getByRole('tab', { name: tab }).click();
				await fits(label, `${tab} at ${size.width}`);
			}
			const key = page.locator('section[aria-label="Key"]');
			// The keyboard and the screen the same size for a melody and an arpeggio (the plan's item
			// 27: the keys were taller for a melody, the screen shorter for an arpeggio), Melody's note shown
			const shape = async () => ({ kb: (await key.locator('.mm-kb').boundingBox())!, screen: (await key.locator('.mm-screen').boundingBox())! });
			const melodyShape = await shape();
			await expect(key.locator('.mm-mode-note')).toBeVisible();
			await key.getByRole('button', { name: 'Arpeggio', exact: true }).click();
			await fits('Key', `Arpeggio at ${size.width}`);
			const arpShape = await shape();
			expect(Math.abs(arpShape.kb.height - melodyShape.kb.height), `keys at ${size.width}`).toBeLessThan(1);
			expect(Math.abs(arpShape.screen.height - melodyShape.screen.height), `screen at ${size.width}`).toBeLessThan(1);
			// Octaves' three keys inside the card
			const card = (await key.locator('.mm-card').boundingBox())!;
			const three = (await key.getByRole('radio', { name: '3', exact: true }).boundingBox())!;
			expect(three.x + three.width).toBeLessThanOrEqual(card.x + card.width);
			await key.getByRole('button', { name: /^Scale:/ }).click();
			await expect(key.getByRole('listbox', { name: 'Scale' })).toBeVisible();
			await fits('Key', `the Scale list at ${size.width}`);
			await key.getByRole('option', { name: size.width === 568 ? 'Dorian' : 'Lydian', exact: true }).click();
			await key.getByRole('button', { name: 'Melody', exact: true }).click();
			// The keyboard beside the screen, Generate under the screen
			const kb = (await key.locator('.mm-kb').boundingBox())!;
			const screen = (await key.locator('.mm-screen').boundingBox())!;
			const gen = (await key.getByRole('button', { name: 'Generate melody' }).boundingBox())!;
			expect(kb.x + kb.width).toBeLessThan(screen.x);
			expect(gen.y).toBeGreaterThan(screen.y + screen.height - 1);
			expect(Math.abs(gen.x - screen.x)).toBeLessThan(2);
		}

		// FX: each pedal's name on a ribbon down its left edge, as tall as its face, the REV switch on
		// the reverb's face (PR 126; on its ribbon until then); the lo-fi pedal's reels in a window
		await page.getByRole('tab', { name: 'FX' }).click();
		for (const [cls, name] of [['delay-pedal', 'delay'], ['drive-pedal', 'overdrive'], ['reverb-pedal', 'reverb'], ['tape-pedal', 'lo-fi']]) {
			const ribbon = page.locator(`.pl-fx .${cls} .panel-bottom`);
			await expect(ribbon).toContainText(name);
			const r = (await ribbon.boundingBox())!;
			const face = (await page.locator(`.pl-fx .${cls} .panel-top`).boundingBox())!;
			expect(r.width, name).toBeLessThan(30);
			expect(r.x + r.width, name).toBeLessThanOrEqual(face.x + 1);
			expect(Math.abs(r.height - face.height), name).toBeLessThan(2);
			expect(face.height, name).toBeGreaterThan(220); // the phone's pedals stay tall
		}
		const rev = (await page.locator('.pl-fx').getByRole('switch', { name: 'Reverse reverb' }).boundingBox())!;
		expect(rev.x).toBeGreaterThan((await page.locator('.pl-fx .reverb-pedal .panel-top').boundingBox())!.x);
		await expect(page.locator('.pl-fx .tape-window')).toBeVisible();
		await expect(page.locator('.pl-fx .tape-window .reel')).toHaveCount(2);

		// Sound: FM's and Unison's ribbons, keys and mini knobs (no screens)
		await page.getByRole('tab', { name: 'Sound' }).click();
		const sound = page.locator('section[aria-label="Sound"]');
		// No screen on FM and Unison (compact); Envelope, Pitch and Filter have theirs since item 25
		await expect(sound.locator('.sp-unit .sp-pad')).toHaveCount(0);
		await expect(sound.locator('.sp-pad')).toHaveCount(3);
		await sound.getByRole('switch', { name: 'FM' }).click();
		await sound.getByRole('button', { name: 'Metal', exact: true }).click();
		await expect(sound.getByRole('button', { name: 'Metal', exact: true })).toHaveAttribute('aria-pressed', 'true');
		await sound.getByRole('switch', { name: 'Unison' }).click();
		await sound.getByRole('radio', { name: '2 voices' }).click();
		await expect(sound.getByRole('slider', { name: 'Detune' })).toBeVisible();
		await expect(sound.getByRole('slider', { name: 'Spread' })).toBeVisible();

		// Sample: REC records onto every pad, then Length and the dice; Random picks the waves again
		const length = sound.getByRole('slider', { name: 'Sample length' });
		await expect(length).toBeVisible();
		await sound.getByRole('button', { name: 'Record a sample' }).click();
		const strip = sound.locator('.st-pick');
		await expect(strip).toHaveAttribute('aria-pressed', 'true', { timeout: 6000 });
		await expect(sound.getByRole('switch', { name: 'Exclude Sample from Random' })).toHaveAttribute('aria-checked', 'true');
		await length.focus();
		await page.keyboard.press('Home');
		await expect(length).toHaveAttribute('aria-valuetext', /^\d+% · \d+ ms$/);
		await sound.getByRole('button', { name: 'SAW', exact: true }).click();
		await expect(sound.getByRole('button', { name: 'SAW', exact: true })).toHaveAttribute('aria-pressed', 'true');
		await expect(strip).toHaveAttribute('aria-pressed', 'false');
		await sound.getByRole('button', { name: /^Random waves/ }).click();
		await page.waitForTimeout(700);
		const data = await saved();
		expect(data.synth.fm.enabled).toBe(true);
		expect(data.synth.fm.ratio).toBe(1.5);
		expect(data.synth.unison.enabled).toBe(true);
		expect(data.synth.unison.voices).toBe(2);
		expect(data.synth.sampleLength).toBeCloseTo(0.05);
		expect(data.synth.sample).toBeTruthy();

		// Mod: the LFO's ribbon, screen and patch bay; Noise's ribbon
		await page.getByRole('tab', { name: 'Mod' }).click();
		const mod = page.locator('section[aria-label="Mod"]');
		await expect(mod.locator('.lv-screen')).toBeVisible();
		await expect(mod.getByRole('switch', { name: 'LFO retrigger' })).toBeVisible();
		await expect(mod.getByRole('button', { name: 'Toggle noise' })).toBeVisible();
	});

	test('Reset in the menu asks first, then resets the pads (and the sound, if asked); Undo brings them back', async ({ page }) => {
		await page.getByRole('button', { name: 'Next sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText(PRESETS[0].label);
		for (const i of [0, 4, 8]) await phonePads(page).nth(i).click();
		await (await edit(page)).getByRole('button', { name: 'Octave up' }).click();
		await closeEdit(page);
		await page.waitForTimeout(700);
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		await menu.getByRole('button', { name: 'Reset…' }).click();
		// Nothing changed yet
		await expect(phonePads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
		await menu.getByRole('button', { name: 'Reset pads' }).click();
		await expect(menu).toBeHidden();
		expect(await phonePads(page).evaluateAll((els) => els.some((e) => e.getAttribute('aria-pressed') === 'true'))).toBe(false);
		await phonePads(page).nth(0).click();
		await expect(phonePads(page).nth(0)).toHaveAccessibleName('Step 1, A3');
		// The sound stayed
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText(PRESETS[0].label);
		// Pads and sound: the sound goes back to the factory one too
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await menu.getByRole('button', { name: 'Reset…' }).click();
		await menu.getByRole('button', { name: 'Pads and sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).not.toContainText(PRESETS[0].label);
		expect(await page.getByRole('slider', { name: 'Decay', exact: true }).getAttribute('aria-valuenow')).toBe('400');
	});

	test("item 42: the Synth's rows on the phone: ACC | SLIDE | NOISE beside the pads, one row's strip under each row of pads, marks on the pads; fits at 568 × 320", async ({ page }) => {
		const rows = page.getByRole('radiogroup', { name: 'Synth rows' });
		await expect(rows.getByRole('radio')).toHaveText(['ACC', 'SLIDE', 'NOISE']);
		await expect(rows.getByRole('radio', { name: 'Accent', exact: true })).toHaveAttribute('aria-checked', 'true');
		// One row at a time: a strip under each row of 8 pads
		await expect(page.locator('.pl-strips .rs-strip')).toHaveCount(2);
		await expect(page.getByRole('button', { name: 'Slide on step 1', exact: true })).toHaveCount(0);

		await phonePads(page).nth(0).click();
		await phonePads(page).nth(1).click();
		await page.getByRole('button', { name: 'Accent on step 1', exact: true }).click();
		await expect(phonePads(page).nth(0).locator('.pl-acc')).toBeVisible();
		await expect(phonePads(page).nth(1).locator('.pl-acc')).toHaveCount(0);

		await rows.getByRole('radio', { name: 'Slide', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Accent on step 1', exact: true })).toHaveCount(0);
		await page.getByRole('button', { name: 'Slide on step 1', exact: true }).click();
		await expect(phonePads(page).nth(0).locator('.pl-link')).toHaveText('⤳');

		// Noise: set while the Noise card is off, that step alone gets noise (specks on its pad)
		await rows.getByRole('radio', { name: 'Noise', exact: true }).click();
		await page.getByRole('button', { name: 'Noise on step 2', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Noise on step 2', exact: true })).toHaveAttribute('aria-pressed', 'true');
		await expect(phonePads(page).nth(1).locator('.pl-noise')).toBeVisible();
		await expect(phonePads(page).nth(0).locator('.pl-noise')).toHaveCount(0);

		// Bass has its own switch; back on the Synth, its rows as they were
		const machine = page.getByRole('radiogroup', { name: 'Instrument' });
		await machine.getByRole('radio', { name: 'Bass' }).click();
		await expect(page.getByRole('radiogroup', { name: 'Bass rows' }).getByRole('radio')).toHaveText(['ACC', 'SLIDE', 'TIE']);
		await machine.getByRole('radio', { name: 'Synth' }).click();
		await expect(phonePads(page).nth(0).locator('.pl-acc')).toBeVisible();

		// The pads, the switch and the strips fit on the first iPhone SE, nothing scrolling
		await page.setViewportSize({ width: 568, height: 320 });
		await page.waitForTimeout(300);
		const section = page.locator('section[aria-label="Play"]');
		expect(await section.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1)).toBe(true);
		for (const el of [rows, ...(await page.locator('.pl-strips').all()), phonePads(page).nth(15)]) {
			const box = (await el.boundingBox())!;
			expect(box.y + box.height).toBeLessThanOrEqual(320);
			expect(box.height).toBeGreaterThan(15);
		}
	});

	test('PR 118: Bass on the phone: RHY | BASS, its pads and marks, the hold sheet, four macros, Sound with Mix', async ({ page }) => {
		const saved = async () => {
			await page.getByRole('button', { name: 'Menu', exact: true }).click();
			const menu = page.getByRole('dialog', { name: 'Menu' });
			const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
			if (await menu.isVisible()) await menu.getByRole('button', { name: 'Close menu' }).click();
			return JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
		};
		const machine = page.getByRole('radiogroup', { name: 'Instrument' });
		await expect(machine.getByRole('radio', { name: 'Synth' })).toHaveAttribute('aria-checked', 'true');
		// A Rhythm step, so the Bass pads are seen to be Bass's own
		await phonePads(page).nth(0).click();
		await machine.getByRole('radio', { name: 'Bass' }).click();
		await expect(machine.getByRole('radio', { name: 'Bass' })).toHaveAttribute('aria-checked', 'true');
		await expect(phonePads(page).nth(0)).toHaveAttribute('aria-pressed', 'false');
		// Bass's four macros instead of Rhythm's
		for (const name of ['Cutoff', 'Reso', 'Env', 'Decay']) await expect(page.locator('.pl-play').getByRole('slider', { name, exact: true })).toBeVisible();
		await expect(page.locator('.pl-play').getByRole('slider', { name: 'Sweep', exact: true })).toHaveCount(0);

		// A tap turns a Bass step on, on A1
		await phonePads(page).nth(4).click();
		await expect(phonePads(page).nth(4)).toHaveAccessibleName('Step 5, A1');
		await phonePads(page).nth(5).click();
		// Holding a pad: notes in Bass's range, no Repeats, and no Accent, Slide or Tie (the rows'
		// switch beside the pads has them, item 42)
		await holdPad(page, 4);
		const sheet = page.getByRole('dialog', { name: 'Step 5' });
		await expect(sheet).toBeVisible();
		await expect(sheet.getByRole('button', { name: '×3' })).toHaveCount(0);
		for (const name of ['Accent', 'Slide', 'Tie']) await expect(sheet.getByRole('button', { name, exact: true })).toHaveCount(0);
		for (const n of await sheet.locator('.pl-n').allTextContents()) expect(Number(n.replace(/\D/g, ''))).toBeLessThanOrEqual(3);
		await sheet.getByRole('button', { name: 'Done' }).click();
		// The rows: Bass's switch is Accent, Slide and Tie; its strips under the pads set them
		await expect(page.getByRole('radiogroup', { name: 'Bass rows' }).getByRole('radio')).toHaveText(['ACC', 'SLIDE', 'TIE']);
		await page.getByRole('button', { name: 'Accent on step 5', exact: true }).click();
		await page.getByRole('radio', { name: 'Slide', exact: true }).click();
		await page.getByRole('button', { name: 'Slide on step 5', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Slide on step 5', exact: true })).toHaveAttribute('aria-pressed', 'true');
		await expect(phonePads(page).nth(4).locator('.pl-acc')).toBeVisible();
		await expect(phonePads(page).nth(4).locator('.pl-link')).toHaveText('⤳');
		// Tie takes Slide's place
		await page.getByRole('radio', { name: 'Tie', exact: true }).click();
		await page.getByRole('button', { name: 'Tie on step 5', exact: true }).click();
		await page.getByRole('radio', { name: 'Slide', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Slide on step 5', exact: true })).toHaveAttribute('aria-pressed', 'false');
		await expect(phonePads(page).nth(4).locator('.pl-link')).toHaveText('═');

		// A macro turns Bass's cutoff
		const cutoff = page.locator('.pl-play').getByRole('slider', { name: 'Cutoff', exact: true });
		await cutoff.focus();
		await page.keyboard.press('End');
		await expect(cutoff).toHaveAttribute('aria-valuenow', '4000');

		// The steppers are Bass's presets
		await page.getByRole('button', { name: 'Next sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText('Sub');
		// (the pattern presets in Edit since item 62)
		const ed = await edit(page);
		await ed.getByRole('button', { name: 'Next pattern' }).click();
		await expect(ed.getByRole('button', { name: 'All patterns' })).toContainText('Root');
		await closeEdit(page);
		await expect(phonePads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');

		// Sound: Bass's sound, and a Mix group with Level, Pedals and the meter
		await page.getByRole('tab', { name: 'Sound' }).click();
		const sound = page.locator('section[aria-label="Sound"]');
		await expect(sound.getByRole('radio', { name: 'Saw' })).toBeVisible();
		const mix = sound.getByRole('group', { name: 'Bass mix' });
		await expect(mix.getByRole('meter', { name: 'Bass level meter' })).toBeVisible();
		const pedals = mix.getByRole('slider', { name: 'Pedals', exact: true });
		await pedals.focus();
		await page.keyboard.press('Home');
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect.poll(async () => Number(await mix.getByRole('meter').getAttribute('aria-valuenow')), { timeout: 5000 }).toBeGreaterThan(0);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();

		// Nothing scrolls on Bass's pages, at either size
		for (const size of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) {
			await page.setViewportSize(size);
			for (const [tab, label] of [['Pads', 'Play'], ['Sound', 'Sound']]) {
				await page.getByRole('tab', { name: tab }).click();
				const s = page.locator(`section[aria-label="${label}"]`);
				expect(await s.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1), `${tab} at ${size.width}`).toBe(true);
			}
			const bar = page.locator('.pl-top');
			expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
		}

		// Saved: the Sub sound, Bass all round the pedals, Root's pattern in Bass's lane
		const data = await saved();
		expect(data.bass.sound.cutoff).toBe(140);
		expect(data.bass.pedals).toBe(0);
		expect(data.bass.lane.steps.filter(Boolean)).toHaveLength(4);
	});

	test("item 34: a held drum step's sheet sets its repeats, chance, bars and ghost; its marks show; the sheet fits at 568 × 320", async ({ page }) => {
		await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: 'Drums' }).click();
		const cell = (n: string, i: number) => page.locator('.pl-play').getByRole('button', { name: `${n}, step ${i}`, exact: true });
		const hold = async (n: string, i: number) => {
			const b = (await cell(n, i).boundingBox())!;
			await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
			await page.mouse.down();
			await page.waitForTimeout(600);
			await page.mouse.up();
		};
		await hold('Hat', 3);
		const sheet = page.getByRole('dialog', { name: 'Hat, step 3' });
		await expect(sheet).toBeVisible();
		await sheet.getByRole('group', { name: 'Repeats' }).getByRole('button', { name: '×2' }).click();
		await sheet.getByRole('group', { name: 'Chance' }).getByRole('button', { name: '50%' }).click();
		await sheet.getByRole('button', { name: 'The 2nd bar of every 2' }).click();
		await expect(sheet.getByRole('button', { name: 'The 2nd bar of every 2' })).toHaveAttribute('aria-pressed', 'true');
		// Ghost greys Chance out
		await sheet.getByRole('button', { name: 'Ghost' }).click();
		await expect(sheet.getByRole('group', { name: 'Chance' }).getByRole('button', { name: '75%' })).toBeDisabled();
		await sheet.getByRole('button', { name: 'Ghost' }).click();
		await sheet.getByRole('button', { name: 'Done' }).click();
		await expect(cell('Hat', 3)).toHaveAttribute('aria-pressed', 'true');
		await expect(cell('Hat', 3).locator('.dm-x')).toHaveText('×2');
		await expect(cell('Hat', 3).locator('.dm-specks')).toHaveCount(1);
		await expect(cell('Hat', 3).locator('.dm-bars i')).toHaveCount(2);
		// The first iPhone SE: the sheet fits, nothing scrolls. Under 700 px the rows show eight
		// steps at a time, a moment after the resize: hold only once they do (the 1–8 | 9–16 switch
		// comes with them), or the hold lands where the cell was in sixteen and opens step 2's sheet
		await page.setViewportSize({ width: 568, height: 320 });
		await expect(page.getByRole('radiogroup', { name: 'Steps shown' })).toBeVisible();
		await hold('Hat', 3);
		await expect(sheet).toBeVisible();
		const box = (await sheet.boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.y + box.height).toBeLessThanOrEqual(320);
		expect(await sheet.evaluate((e) => e.scrollHeight <= e.clientHeight + 1)).toBe(true);
	});

	test('PR 121: Drums on the phone: DRUM, its rows (tap, paint, hold), the picked row\'s knobs and Humanize, kits and patterns, Sound with Mix, halves on a small phone', async ({ page }) => {
		const saved = async () => {
			await page.getByRole('button', { name: 'Menu', exact: true }).click();
			const menu = page.getByRole('dialog', { name: 'Menu' });
			const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
			if (await menu.isVisible()) await menu.getByRole('button', { name: 'Close menu' }).click();
			return JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
		};
		const machine = page.getByRole('radiogroup', { name: 'Instrument' });
		await machine.getByRole('radio', { name: 'Drums' }).click();
		await expect(machine.getByRole('radio', { name: 'Drums' })).toHaveAttribute('aria-checked', 'true');
		const play = page.locator('.pl-play');
		const row = (n: string) => play.getByRole('group', { name: `${n} steps` });
		const cell = (n: string, i: number) => play.getByRole('button', { name: `${n}, step ${i}`, exact: true });
		for (const n of ['Kick', 'Snare', 'Tom', 'Hat']) await expect(row(n).locator('.pl-dcell')).toHaveCount(16);
		await expect(page.locator('.pl-pad')).toHaveCount(0);
		// A drum has no note: the octave arrows are greyed out
		await expect((await edit(page)).getByRole('button', { name: 'Octave up' })).toBeDisabled();
		await closeEdit(page);

		// The steppers are Drums' kits and patterns
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText('Kit');
		// Sub (PR 135), then Deep, whose rows keep the factory sounds' names
		await page.getByRole('button', { name: 'Next sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText('Sub');
		await expect(row('Sub').locator('.pl-dcell')).toHaveCount(16);
		await page.getByRole('button', { name: 'Next sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText('Deep');
		const ed = await edit(page);
		await ed.getByRole('button', { name: 'Next pattern' }).click();
		await expect(ed.getByRole('button', { name: 'All patterns' })).toContainText('Four');
		await closeEdit(page);
		await expect(row('Kick').locator('.pl-dcell[aria-pressed="true"]')).toHaveCount(4);
		await page.waitForTimeout(SETTLED);

		// A tap turns a step on; a finger drawn along a row paints it
		await cell('Kick', 2).click();
		await expect(cell('Kick', 2)).toHaveAttribute('aria-pressed', 'true');
		const box = async (i: number) => (await cell('Kick', i).boundingBox())!;
		const [b6, b7, b8] = [await box(6), await box(7), await box(8)];
		await page.mouse.move(b6.x + b6.width / 2, b6.y + b6.height / 2);
		await page.mouse.down();
		await page.mouse.move(b7.x + b7.width / 2, b7.y + b7.height / 2, { steps: 3 });
		await page.mouse.move(b8.x + b8.width / 2, b8.y + b8.height / 2, { steps: 3 });
		await page.mouse.up();
		for (const i of [6, 7, 8]) await expect(cell('Kick', i)).toHaveAttribute('aria-pressed', 'true');
		await expect(cell('Snare', 8)).toHaveAttribute('aria-pressed', 'false'); // the paint stays in its row
		// Holding a step: its velocity (and it's on)
		const s3 = (await cell('Snare', 3).boundingBox())!;
		await page.mouse.move(s3.x + s3.width / 2, s3.y + s3.height / 2);
		await page.mouse.down();
		await page.waitForTimeout(600);
		await page.mouse.up();
		const sheet = page.getByRole('dialog', { name: 'Snare, step 3' });
		await expect(sheet).toBeVisible();
		await sheet.getByLabel('Velocity').fill('0.4');
		await sheet.getByRole('button', { name: 'Done' }).click();
		await expect(cell('Snare', 3)).toHaveAttribute('aria-pressed', 'true');
		await expect(cell('Snare', 3)).toHaveAttribute('style', /--v: 40%/);

		// A tap on a row's name picks it: the knobs are its slot's, Humanize shapes its velocities
		await play.getByRole('button', { name: 'Pick Snare' }).click();
		await expect(play.getByRole('button', { name: 'Pick Snare' })).toHaveAttribute('aria-pressed', 'true');
		await expect(play.locator('.pl-dpicked')).toContainText('Snare');
		const tune = play.getByRole('slider', { name: 'Tune', exact: true });
		await tune.focus();
		await page.keyboard.press('End');
		await expect(tune).toHaveAttribute('aria-valuenow', '12');
		await (await edit(page)).getByRole('group', { name: 'Humanize' }).getByRole('button', { name: 'Ramp' }).click();
		await closeEdit(page);
		// The row's LED mutes its slot
		await play.getByRole('switch', { name: 'Tom on' }).click();
		await expect(play.getByRole('switch', { name: 'Tom on' })).toHaveAttribute('aria-checked', 'false');

		// Sound: the four slot cards, and a Mix group with Level, Pedals and the meter
		await page.getByRole('tab', { name: 'Sound' }).click();
		const sound = page.locator('section[aria-label="Sound"]');
		await expect(sound.getByRole('group', { name: 'Drum slot 4' })).toBeVisible();
		await expect(sound.getByRole('group', { name: 'Drum sounds' })).toHaveCount(0);
		const mix = sound.getByRole('group', { name: 'Drums mix' });
		const level = mix.getByRole('slider', { name: 'Level', exact: true });
		await level.focus();
		await page.keyboard.press('End');
		await expect(level).toHaveAttribute('aria-valuenow', '1');
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect.poll(async () => Number(await mix.getByRole('meter', { name: 'Drums level meter' }).getAttribute('aria-valuenow')), { timeout: 5000 }).toBeGreaterThan(0);
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		// Key and Mod: nothing for Drums, so hidden at the row's end (item 59; greyed out since item
		// 24, the Melody Maker dimmed with a note on its Key page before)
		await expect(page.locator('.pl-tab[aria-label="Key"]')).toBeHidden();
		await expect(page.locator('.pl-tab[aria-label="Mod"]')).toBeHidden();
		await expect(page.locator('.pl-tab[aria-label="Key"]')).toBeDisabled();

		// A small phone: eight steps at a time, 1–8 | 9–16; the machine keys without LEDs; nothing scrolls
		await page.setViewportSize({ width: 568, height: 320 });
		await page.getByRole('tab', { name: 'Pads' }).click();
		await expect(row('Kick').locator('.pl-dcell')).toHaveCount(8);
		await expect(cell('Kick', 9)).toHaveCount(0);
		await page.getByRole('radio', { name: '9–16' }).click();
		await expect(cell('Kick', 9)).toHaveAttribute('aria-pressed', 'true');
		await expect(cell('Kick', 1)).toHaveCount(0);
		await expect(machine.locator('.pl-mled').first()).toBeHidden();
		for (const size of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) {
			await page.setViewportSize(size);
			for (const [tab, label] of [['Pads', 'Play'], ['Sound', 'Sound']]) {
				await page.getByRole('tab', { name: tab }).click();
				const s = page.locator(`section[aria-label="${label}"]`);
				expect(await s.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1), `${tab} at ${size.width}`).toBe(true);
			}
			const bar = page.locator('.pl-top');
			expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), `top bar at ${size.width}`).toBe(true);
		}

		// Saved: the Deep kit with Snare tuned up, Tom muted; Four with the taps and the paint;
		// Snare's velocities Ramp's, Kick's untouched
		const data = await saved();
		expect(data.drums.slots[1].tune).toBe(12);
		expect(data.drums.slots[2].muted).toBe(true);
		expect(data.drums.slots[0].tune).toBe(-5); // Deep's kick
		const on = (k: number) => data.drums.lane.rows[k].steps.map((x: boolean, i: number) => (x ? i : -1)).filter((i: number) => i >= 0);
		expect(on(0)).toEqual([0, 1, 4, 5, 6, 7, 8, 12]);
		expect(on(1)).toEqual([2, 4, 12]);
		expect(data.drums.lane.rows[1].velocities[7]).toBeLessThan(0.3);
		expect(data.drums.lane.rows[0].velocities[7]).toBe(1);
		expect(data.drums.level).toBe(1);
	});

	test('Drift on the phone (option C): the plates 3 × 2 over its bars, Copy, Bars, the X/Y pad, its sounds and progressions, Sound with Mix', async ({ page }) => {
		const saved = async () => {
			await page.getByRole('button', { name: 'Menu', exact: true }).click();
			const menu = page.getByRole('dialog', { name: 'Menu' });
			const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
			if (await menu.isVisible()) await menu.getByRole('button', { name: 'Close menu' }).click();
			return JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
		};
		const machine = page.getByRole('radiogroup', { name: 'Instrument' });
		await machine.getByRole('radio', { name: 'Drift' }).click();
		await expect(machine.getByRole('radio', { name: 'Drift' })).toHaveAttribute('aria-checked', 'true');
		const play = page.locator('.pl-play');
		const plate = (name: string) => play.getByRole('button', { name: new RegExp(`^${name} \\(\\d+\\) in bar`) });
		const bar = (n: number) => play.getByRole('radio', { name: new RegExp(`^Bar ${n}:`) });
		// The plates 3 × 2, big enough to play; no step pads, no knobs: the X/Y pad in their place
		await expect(play.locator('.pdr-plate')).toHaveCount(6);
		await expect(page.locator('.pl-pad')).toHaveCount(0);
		const box = (await play.locator('.pdr-plate').first().boundingBox())!;
		expect(box.width).toBeGreaterThanOrEqual(120);
		expect(box.height).toBeGreaterThanOrEqual(100);
		await expect(play.locator('.df-xy')).toBeVisible();
		await expect(play.locator('.pl-macros').getByRole('slider')).toHaveCount(0);
		await expect((await edit(page)).getByRole('button', { name: 'All patterns' })).toContainText('None');
		await closeEdit(page);
		await expect(bar(1)).toContainText('tap a plate');

		// Bar 1: A, C, E is Am; Copy puts it into bar 2 and picks it; one undo step
		for (const n of ['A', 'C', 'E']) await plate(n).click();
		await expect(bar(1)).toHaveAccessibleName('Bar 1: Am');
		await expect((await edit(page)).getByRole('button', { name: 'All patterns' })).toContainText('Own');
		await closeEdit(page);
		await page.waitForTimeout(600);
		const copy = (await edit(page)).getByRole('button', { name: 'Copy → 2' });
		await copy.click();
		await closeEdit(page);
		await expect(bar(2)).toHaveAccessibleName('Bar 2: Am');
		await expect(bar(2)).toHaveAttribute('aria-checked', 'true');
		await expect(plate('C')).toHaveAttribute('aria-pressed', 'true');
		// Bar 1's notes carry on into bar 2: three dashes run off its edge
		await expect(bar(1).locator('.pdr-dots i.carry')).toHaveCount(3);
		await page.waitForTimeout(600);
		await page.getByRole('button', { name: 'Undo', exact: true }).click();
		await expect(bar(2)).toHaveAccessibleName('Bar 2: nothing held');
		await expect(bar(1)).toHaveAccessibleName('Bar 1: Am');
		await page.getByRole('button', { name: 'Redo' }).click();
		await expect(bar(2)).toHaveAccessibleName('Bar 2: Am');
		// Then one note changed: A to G, C E G is C
		await plate('A').click();
		await plate('G').click();
		await expect(bar(2)).toHaveAccessibleName('Bar 2: C');
		await expect(bar(1).locator('.pdr-dots i.carry')).toHaveCount(2);
		// Nothing after the last bar to copy into
		await bar(4).click();
		const sheet = await edit(page);
		await expect(sheet.getByRole('button', { name: /^Copy/ })).toBeDisabled();

		// Bars 4 | 8 (in the Edit sheet since item 23)
		await sheet.getByRole('radio', { name: '8 bars' }).click();
		await expect(play.locator('.pdr-bar')).toHaveCount(8);
		await expect(sheet.getByRole('button', { name: 'Copy → 5' })).toBeEnabled();
		await closeEdit(page);
		await page.waitForTimeout(600);

		// The X/Y pad: the filter across, the spread up; a drag is one undo step
		const xy = (await play.locator('.df-xy').boundingBox())!;
		await page.mouse.move(xy.x + xy.width * 0.5, xy.y + xy.height * 0.5);
		await page.mouse.down();
		await page.mouse.move(xy.x + xy.width * 0.8, xy.y + xy.height * 0.3, { steps: 5 });
		await page.mouse.move(xy.x + xy.width - 1, xy.y + 1, { steps: 5 });
		await page.mouse.up();
		await page.waitForTimeout(600);
		let data = await saved();
		expect(data.drift.sound.cutoff).toBeGreaterThan(7500);
		expect(data.drift.sound.spread).toBeGreaterThan(0.95);
		expect(data.drift.length).toBe(8);
		expect(data.drift.chords[0]).toEqual([true, true, true, false, false, false]);
		await page.getByRole('button', { name: 'Undo', exact: true }).click();
		data = await saved();
		expect(data.drift.sound.cutoff).toBe(1800);
		expect(data.drift.sound.spread).toBe(0.6);
		expect(data.drift.length).toBe(8);

		// The steppers are Drift's sounds and progressions; a progression picks bar 1
		const ed = await edit(page);
		await ed.getByRole('button', { name: 'Next pattern' }).click();
		await expect(ed.getByRole('button', { name: 'All patterns' })).toContainText('Hold');
		await closeEdit(page);
		await expect(bar(1)).toHaveAttribute('aria-checked', 'true');
		await page.getByRole('button', { name: 'Next sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText('Strings');
		// It plays, and the tiny pads outline the bar playing (on the other pages: the Pads page
		// shows Roll a song in their place since item 62, the scope before it since item 22)
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		expect(await page.evaluate(() => (window as any).__peakOver(2500) as Promise<number>)).toBeGreaterThan(0.02);
		await expect(page.locator('.pl-minipads')).toBeHidden();
		await expect(page.locator('.pl-songs')).toBeVisible();
		await page.getByRole('tab', { name: 'Sound' }).click();
		await expect(page.locator('.pl-mp.now').first()).toBeVisible();
		await expect(page.locator('.pl-songs')).toBeHidden();
		await page.getByRole('tab', { name: 'Pads' }).click();
		await page.getByRole('button', { name: 'Stop', exact: true }).click();

		// Sound: the swarm and its knobs with Filter and Spread (no second X/Y pad), and Mix
		await page.getByRole('tab', { name: 'Sound' }).click();
		const sound = page.locator('section[aria-label="Sound"]');
		for (const name of ['Voices', 'Drift', 'Wave', 'Filter', 'Spread', 'Attack', 'Release', 'Level', 'Reverb'])
			await expect(sound.getByRole('slider', { name, exact: true })).toBeVisible();
		await expect(sound.getByRole('meter', { name: 'Drift level meter' })).toBeVisible();
		await expect(sound.locator('.df-xy')).toHaveCount(0);
		// Key: the Melody Maker live (its key moves the plates), Generate dimmed
		await page.getByRole('tab', { name: 'Key' }).click();
		await expect(page.locator('section[aria-label="Key"] .module.melody')).toHaveClass(/drift-key/);

		// The first iPhone SE: 8 bars four at a time (1–4 | 5–8), the half following the picked bar;
		// the plates still a good size; nothing scrolls, the top bar's four machines fit
		await page.setViewportSize({ width: 568, height: 320 });
		await page.getByRole('tab', { name: 'Pads' }).click();
		await (await edit(page)).getByRole('radio', { name: '8 bars' }).click();
		await closeEdit(page);
		await expect(play.locator('.pdr-bar')).toHaveCount(4);
		await play.getByRole('radio', { name: '5–8' }).click();
		await expect(bar(5)).toBeVisible();
		await expect(bar(1)).toHaveCount(0);
		const small = (await play.locator('.pdr-plate').first().boundingBox())!;
		expect(small.width).toBeGreaterThanOrEqual(80);
		expect(small.height).toBeGreaterThanOrEqual(80);
		for (const size of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) {
			await page.setViewportSize(size);
			for (const [tab, label] of [['Pads', 'Play'], ['Sound', 'Sound'], ['Key', 'Key']]) {
				await page.getByRole('tab', { name: tab }).click();
				const sec = page.locator(`section[aria-label="${label}"]`);
				expect(await sec.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1), `${tab} at ${size.width}`).toBe(true);
			}
			const top = page.locator('.pl-top');
			expect(await top.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), `top bar at ${size.width}`).toBe(true);
		}
	});

	test('item 43: Drift\'s rows on the phone: STRIKE | OCT ↑ beside the bars, that row\'s strip under them; a tap, a drag as one undo step; fits at 568 × 320', async ({ page }) => {
		const machine = page.getByRole('radiogroup', { name: 'Instrument' });
		await machine.getByRole('radio', { name: 'Drift' }).click();
		const play = page.locator('.pl-play');
		// Rise: Am C Em G, neighbouring chords sharing two notes
		const ed = await edit(page);
		await ed.getByRole('button', { name: 'Next pattern' }).click();
		await ed.getByRole('button', { name: 'Next pattern' }).click();
		await expect(ed.getByRole('button', { name: 'All patterns' })).toContainText('Rise');
		await closeEdit(page);
		await page.waitForTimeout(600);
		const rows = page.getByRole('radiogroup', { name: 'Drift rows' });
		await expect(rows.getByRole('radio')).toHaveText(['STRIKE', 'OCT ↑']);
		await expect(rows.getByRole('radio', { name: 'Strike', exact: true })).toHaveAttribute('aria-checked', 'true');
		const bar = (n: number) => play.getByRole('radio', { name: new RegExp(`^Bar ${n}:`) });
		const strike = (n: number) => play.getByRole('button', { name: `Strike bar ${n}`, exact: true });
		const lift = (n: number) => play.getByRole('button', { name: `Lift bar ${n} an octave`, exact: true });
		await expect(play.locator('.pdr-key')).toHaveCount(4);
		await expect(lift(1)).toHaveCount(0);

		// A tap strikes bar 2: its notes start again, so bar 1's no longer run off its edge
		await expect(bar(1).locator('.pdr-dots i.carry')).toHaveCount(2);
		await strike(2).click();
		await expect(strike(2)).toHaveAttribute('aria-pressed', 'true');
		await expect(bar(2)).toHaveAccessibleName('Bar 2: C, struck');
		await expect(bar(1).locator('.pdr-dots i.carry')).toHaveCount(0);
		await expect((await edit(page)).getByRole('button', { name: 'All patterns' })).toContainText('Own');
		await closeEdit(page);
		await page.waitForTimeout(600);

		// OCT ↑: a finger drawn along the strip lifts bars 2 to 4, one undo step
		await rows.getByRole('radio', { name: 'Lift an octave' }).click();
		await expect(strike(2)).toHaveCount(0);
		const mid = async (n: number) => { const b = (await lift(n).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
		const [x2, y2] = await mid(2), [x4, y4] = await mid(4);
		await page.mouse.move(x2, y2);
		await page.mouse.down();
		await page.mouse.move((x2 + x4) / 2, y2, { steps: 4 });
		await page.mouse.move(x4, y4, { steps: 4 });
		await page.mouse.up();
		for (const n of [2, 3, 4]) await expect(lift(n)).toHaveAttribute('aria-pressed', 'true');
		await expect(lift(1)).toHaveAttribute('aria-pressed', 'false');
		await expect(bar(3)).toHaveAccessibleName('Bar 3: Em, an octave up');
		await expect(bar(3).locator('.pdr-oct')).toHaveText('Oct ↑');
		await page.waitForTimeout(600);
		await page.getByRole('button', { name: 'Undo', exact: true }).click();
		for (const n of [2, 3, 4]) await expect(lift(n)).toHaveAttribute('aria-pressed', 'false');
		await page.getByRole('button', { name: 'Redo' }).click();
		await expect(lift(4)).toHaveAttribute('aria-pressed', 'true');

		// The plates, the switch, the bars and the strip fit on the first iPhone SE, nothing scrolling
		for (const size of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) {
			await page.setViewportSize(size);
			await page.waitForTimeout(300);
			const section = page.locator('section[aria-label="Play"]');
			expect(await section.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1), `at ${size.width}`).toBe(true);
			for (const el of [rows, play.locator('.pdr-keys'), play.locator('.pdr-plate').last()]) {
				const box = (await el.boundingBox())!;
				expect(box.y + box.height).toBeLessThanOrEqual(size.height);
				expect(box.height).toBeGreaterThan(15);
			}
		}
	});

	test('Export audio on a phone: bars and ending only, one normalized mix', async ({ page }) => {
		await phonePads(page).nth(0).click();
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Export audio…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Export audio' });
		await expect(dialog.getByRole('group', { name: 'Bars' })).toBeVisible();
		await expect(dialog.getByRole('group', { name: 'Ending' })).toBeVisible();
		for (const name of ['Mix', 'Effects stems', 'MIDI file', 'Normalize']) await expect(dialog.getByText(name, { exact: true })).toHaveCount(0);
		const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Export', exact: true }).click()]);
		expect(download.suggestedFilename()).toMatch(/_mix\.wav$/);
	});

	test('holding a pad picks its note from the key, its velocity and repeats', async ({ page }) => {
		// A minor (the starting key and scale): the picker offers only its notes
		await page.getByRole('tab', { name: 'Key' }).click();
		await expect(page.getByRole('button', { name: 'Scale: Minor' })).toBeVisible();
		await page.getByRole('tab', { name: 'Pads' }).click();

		await holdPad(page, 2);
		const picker = page.getByRole('dialog', { name: 'Step 3' });
		await expect(picker).toBeVisible();
		const notes = await picker.locator('.pl-n').allTextContents();
		expect(notes).toHaveLength(16);
		for (const n of notes) expect(['A', 'B', 'C', 'D', 'E', 'F', 'G']).toContain(n.replace(/\d/g, ''));
		await picker.getByRole('button', { name: 'C4', exact: true }).click();
		const notesButton = picker.getByRole('button', { name: /^Repeat notes/ });
		await expect(notesButton).toBeDisabled(); // one hit: nothing to step through
		await picker.getByRole('button', { name: '×3' }).click();
		// What the repeats play: a tap goes Same → Up → Down
		await expect(notesButton).toHaveText('Same');
		await notesButton.click();
		await expect(notesButton).toHaveText('Up ↑');
		await picker.getByRole('button', { name: 'Done' }).click();
		// Picking a note turns the step on
		await expect(phonePads(page).nth(2)).toHaveAttribute('aria-pressed', 'true');
		await expect(phonePads(page).nth(2)).toHaveAccessibleName('Step 3, C4');
		await expect(phonePads(page).nth(2).locator('.pl-rat')).toHaveText('×3↑');
	});

	test('the steppers choose sounds and patterns; the dice roll them', async ({ page }) => {
		await page.getByRole('button', { name: 'Next sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText(PRESETS[0].label);
		await page.getByRole('button', { name: 'Next sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText(PRESETS[1].label);
		// Rolled, as the desktop's (item 62; Random until then)
		await page.getByRole('button', { name: 'Random sound' }).click();
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText('Rolled');

		// The pattern presets are in Edit (item 62)
		let ed = await edit(page);
		await ed.getByRole('button', { name: 'Next pattern' }).click();
		await expect(ed.getByRole('button', { name: 'All patterns' })).toContainText(PATTERNS[0].label);
		expect(await phonePads(page).evaluateAll((els) => els.filter((e) => e.getAttribute('aria-pressed') === 'true').length)).toBeGreaterThan(0);
		await ed.getByRole('button', { name: 'Random pattern' }).click();
		await expect(ed.getByRole('button', { name: 'All patterns' })).toContainText('Rolled');
		// A tap on the name: all six
		await ed.getByRole('button', { name: 'All patterns' }).click();
		await page.getByRole('dialog', { name: 'Patterns' }).getByRole('button', { name: PATTERNS[3].label }).click();
		await expect((await edit(page)).getByRole('button', { name: 'All patterns' })).toContainText(PATTERNS[3].label);
		await closeEdit(page);

		// While playing, a pattern changes at once too
		const before = await phonePads(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-pressed')).join());
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		ed = await edit(page);
		await ed.getByRole('button', { name: 'Next pattern' }).click();
		await expect(ed.getByRole('button', { name: 'All patterns' })).toContainText(PATTERNS[4].label);
		await closeEdit(page);
		expect(await phonePads(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-pressed')).join())).not.toBe(before);
	});

	test('the four knobs turn the desktop settings: Tone is Cutoff, Space turns the reverb on', async ({ page }) => {
		const tone = page.getByRole('slider', { name: 'Tone', exact: true });
		await tone.focus();
		await page.keyboard.press('End');
		const space = page.getByRole('slider', { name: 'Space', exact: true });
		await space.focus();
		await page.keyboard.press('End');
		await page.getByRole('tab', { name: 'Sound' }).click();
		await expect(page.getByRole('slider', { name: 'Cutoff' })).toHaveAttribute('aria-valuenow', '10000');
		await page.getByRole('tab', { name: 'FX' }).click();
		await expect(page.getByRole('slider', { name: 'MIX' }).last()).toHaveAttribute('aria-valuenow', '1');
		await expect(page.locator('.phone-layout .pl-fx')).toBeVisible();
	});

	test('a swipe moves between pages', async ({ page }) => {
		// Along the top bar (a swipe across the pads paints them instead, below)
		const y = 20;
		const swipeAt = async (from: number, to: number) => {
			await page.mouse.move(from, y);
			await page.mouse.down();
			await page.mouse.move((from + to) / 2, y + 3, { steps: 4 });
			await page.mouse.move(to, y + 3, { steps: 4 });
			await page.mouse.up();
		};
		await swipeAt(560, 260);
		await expect(page.getByRole('tab', { name: 'Sound' })).toHaveAttribute('aria-selected', 'true');
		await swipeAt(260, 560);
		await expect(page.getByRole('tab', { name: 'Pads' })).toHaveAttribute('aria-selected', 'true');
		expect(await phonePads(page).evaluateAll((els) => els.some((e) => e.getAttribute('aria-pressed') === 'true'))).toBe(false);
	});

	test('a finger drawn across the pads paints them on, or off from a lit one', async ({ page }) => {
		// A real touch (a touch keeps sending its moves to the pad it began on)
		const cdp = await page.context().newCDPSession(page);
		const centre = async (i: number) => {
			const b = (await phonePads(page).nth(i).boundingBox())!;
			return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
		};
		const draw = async (from: number, to: number) => {
			const a = await centre(from), z = await centre(to);
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
			for (let k = 1; k <= 12; k++) {
				await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (z.x - a.x) * k / 12, y: a.y + (z.y - a.y) * k / 12 }] });
			}
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		};
		const lit = () => phonePads(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-pressed') === 'true'));
		await draw(0, 3);
		expect((await lit()).slice(0, 5)).toEqual([true, true, true, true, false]);
		// Drawn from a lit pad: off
		await draw(1, 2);
		expect((await lit()).slice(0, 5)).toEqual([true, false, false, true, false]);
		// A tap still turns one on or off, and the page stayed on Play
		const t = await centre(7);
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [t] });
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
		await expect(phonePads(page).nth(7)).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByRole('tab', { name: 'Pads' })).toHaveAttribute('aria-selected', 'true');
	});

	test('octave buttons move every pad; the playing pad stands out (the tiny scope: the Play view\'s since item 62)', async ({ page }) => {
		await phonePads(page).nth(0).click();
		await expect(phonePads(page).nth(0)).toHaveAccessibleName('Step 1, A3');
		const sheet = await edit(page);
		await sheet.getByRole('button', { name: 'Octave up' }).click();
		await expect(phonePads(page).nth(0)).toHaveAccessibleName('Step 1, A4');
		await sheet.getByRole('button', { name: 'Octave down' }).click();
		await sheet.getByRole('button', { name: 'Octave down' }).click();
		await expect(phonePads(page).nth(0)).toHaveAccessibleName('Step 1, A2');
		await closeEdit(page);

		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.waitForTimeout(600);
		// No scope on a phone since item 62 (Roll a song has its place); the Play view's draws
		await expect(page.locator('.pl-scope')).toBeHidden();
		// The playing pad: a bar along its top and a thick outline. Found and measured in one
		// call: the playing step moves on every 125 ms, so a second round trip could read a pad
		// it has just left (it failed that way once on GitHub, reading "auto")
		await expect(page.locator('.pl-pad.now')).toHaveCount(1);
		const look = await page.evaluate(() => {
			const el = document.querySelector('.pl-pad.now')!;
			return { bar: getComputedStyle(el, '::before').height, outline: getComputedStyle(el).outlineWidth };
		});
		expect(look).toEqual({ bar: '6px', outline: '3px' });
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
	});

	// The plan's item 22 (option C of three mockups): the menu is the whole screen, the File menu's
	// items as tiles and the saved projects always shown beside them
	test('the menu: projects beside the tiles, Save, Save as, Open, delete, Export audio; Desktop View is remembered, and Phone view comes back', async ({ page }) => {
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		await expect(menu.getByRole('button', { name: 'Analog', exact: true })).toBeVisible();
		const open = menu.getByRole('group', { name: 'Open' });
		await expect(open).toContainText('No saved projects yet');
		// Named and saved: it's listed, marked as the open one
		await menu.getByRole('textbox', { name: 'Project name' }).fill('First');
		await menu.getByRole('textbox', { name: 'Project name' }).press('Enter');
		await menu.locator('.pc-primary').click();
		await expect(menu.locator('.pc-primary')).toHaveText(/Saved/);
		await expect(open.getByRole('button', { name: /^Open First, saved Today/ })).toHaveAttribute('aria-current', 'true');
		// Save as… a copy, which becomes the open one; the menu stays open
		page.once('dialog', (d) => d.accept('Second'));
		await menu.getByRole('button', { name: 'Save as…' }).click();
		await expect(open.getByRole('button', { name: /^Open Second/ })).toHaveAttribute('aria-current', 'true');
		await expect(open.getByRole('button', { name: /^Open / })).toHaveCount(2);
		// A tap opens another, and closes the menu
		await open.getByRole('button', { name: /^Open First/ }).click();
		await expect(menu).toBeHidden();
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await expect(menu.getByRole('textbox', { name: 'Project name' })).toHaveValue('First');
		// 🗑 deletes, after asking
		page.once('dialog', (d) => d.accept());
		await open.getByRole('button', { name: 'Delete Second' }).click();
		await expect(open.getByRole('button', { name: /^Open / })).toHaveCount(1);
		// Nothing scrolls, and Export audio… opens its dialog over the phone layout
		expect(await menu.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
		await menu.getByRole('button', { name: 'Export audio…' }).click();
		const dialog = page.getByRole('dialog', { name: 'Export audio' });
		await expect(dialog).toBeVisible();
		await expect(menu).toBeHidden();
		await dialog.getByRole('button', { name: 'Close' }).click();
		await expect(dialog).toBeHidden();
		if (!(await menu.isVisible())) await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await expect(menu.getByText('The whole synth')).toHaveCount(0);
		await menu.getByRole('button', { name: 'Desktop View' }).click();
		await expect(page.locator('.phone-layout')).toHaveCount(0);
		await expect(page.locator('.ds-grid')).toBeVisible();
		await expect(page.locator('.ds-topbar')).toBeVisible();
		// A phone has no Simple view key (item 51): phone mode is its Simple
		await expect(page.getByRole('button', { name: 'Simple view', exact: true })).toHaveCount(0);
		await page.reload();
		await expect(page.locator('.ds-grid')).toBeVisible();
		await expect(page.locator('.phone-layout')).toHaveCount(0);
		// The way back: File → Phone view, and a button always in view
		await page.getByRole('button', { name: 'File ▾' }).click();
		await expect(page.getByRole('menuitem', { name: 'Phone view' })).toBeVisible();
		await page.keyboard.press('Escape');
		const back = page.getByRole('button', { name: 'Phone view', exact: true });
		await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
		await expect(back).toBeInViewport();
		// Nothing on the page draws over it (the pad numbers sit at z-index 1000)
		for (const y of [0, 400, 800]) {
			await page.evaluate((top) => window.scrollTo(0, top), y);
			expect(await back.evaluate((el) => {
				const r = el.getBoundingClientRect();
				return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
			})).toBe(true);
		}
		await back.click();
		await expect(page.locator('.phone-layout')).toBeVisible();
		await expect(back).toHaveCount(0);
	});

	// Item 74, notes 1 and 1b: on a phone showing the desktop view, the update notice and the
	// Phone view button both sat in the bottom-right corner, and the button covered the page's end
	test('item 74: in the desktop view the update notice is clear of the Phone view button, and the page ends above it', async ({ page }) => {
		// A deploy waiting (usePwa.ts): a service worker in control, and a new one installed
		await page.addInitScript(() => {
			const fake = {
				controller: {}, addEventListener() { },
				register: async () => ({ waiting: { postMessage() { } }, addEventListener() { }, update: async () => { } }),
			};
			Object.defineProperty(Navigator.prototype, 'serviceWorker', { configurable: true, get: () => fake });
		});
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Desktop View' }).click();
		await page.reload();
		const back = page.getByRole('button', { name: 'Phone view', exact: true });
		const notice = page.getByRole('region', { name: 'New version' });
		await expect(back).toBeVisible();
		await expect(notice).toBeVisible();
		const b = (await back.boundingBox())!, n = (await notice.boundingBox())!;
		const apart = n.y + n.height <= b.y || b.y + b.height <= n.y || n.x + n.width <= b.x || b.x + b.width <= n.x;
		expect(apart).toBe(true);
		expect(n.x).toBeGreaterThanOrEqual(0);
		expect(n.x + n.width).toBeLessThanOrEqual(844);
		// At the bottom of the page, the frame's last card ends above the button
		await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
		const grid = (await page.locator('.ds-grid').boundingBox())!;
		expect(grid.y + grid.height).toBeLessThanOrEqual((await back.boundingBox())!.y);
	});

	// Item 56: the ☰ menu's About & help; the panel fills the screen; no Keys page and no Roll a
	// song key here (the dice beside a sound or a pattern instead); nothing scrolls but its page
	test('the About panel from the ☰ menu fills the screen, its steps for the phone, nothing scrolling at 568 × 320', async ({ page }) => {
		const about = page.getByRole('dialog', { name: 'Ephemeral Wave Studio' });
		for (const [w, h] of [[844, 390], [731, 331], [683, 331], [568, 320]]) {
			await page.setViewportSize({ width: w, height: h });
			await page.getByRole('button', { name: 'Menu', exact: true }).click();
			await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'About & help' }).click();
			await expect(about).toBeVisible();
			expect(await about.boundingBox(), `${w} × ${h}`).toEqual({ x: 0, y: 0, width: w, height: h });
			await expect(about.getByRole('tab')).toHaveText(['About', 'Start here', 'Privacy']);
			await about.getByRole('tab', { name: 'Start here' }).click();
			await expect(about.getByRole('tabpanel')).toContainText('Roll the dice');
			// Its foot in view; the page beside the index scrolls, nothing else
			const foot = await about.locator('.ab-foot').boundingBox();
			expect(foot!.y + foot!.height, `${w} × ${h}`).toBeLessThanOrEqual(h);
			expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
			await about.getByRole('tab', { name: 'Privacy' }).click();
			await expect(about.getByRole('tabpanel')).toContainText('GoatCounter');
			await about.getByRole('button', { name: 'Close' }).click();
			await expect(about).toBeHidden();
		}
	});

	// Item 62 (B of three mockups, the maintainer: "simple, musical, fun"): Roll a song in the
	// scope's place, the patterns A–F and Song on the Pads page, the pattern presets in Edit; the
	// steppers say Rolled, as the desktop's
	test('item 62: Roll a song, A–F and Song on a phone; the pattern presets in Edit', async ({ page }) => {
		const song = page.getByRole('switch', { name: 'Song', exact: true });
		const slot = (n: string) => page.getByRole('radiogroup', { name: 'Pattern' }).getByRole('radio', { name: `Pattern ${n}`, exact: true });
		// No song yet: Song is greyed out; the six patterns, A showing
		await expect(song).toBeDisabled();
		await expect(page.getByRole('radiogroup', { name: 'Pattern' }).getByRole('radio')).toHaveText(['A', 'B', 'C', 'D', 'E', 'F']);
		await expect(slot('A')).toHaveAttribute('aria-checked', 'true');
		// Roll a song where the scope was: a song, playing as the whole song
		await expect(page.locator('.pl-scope')).toBeHidden();
		await page.getByRole('button', { name: 'Roll a song', exact: true }).click();
		await expect(song).toBeEnabled();
		await expect(song).toHaveAttribute('aria-checked', 'true');
		await expect(song).toContainText(/\d+ bars/);
		await expect(page.getByRole('button', { name: 'All sounds' })).toContainText('Rolled');
		// The pattern presets are in Edit, and say Rolled too
		await expect(page.getByRole('button', { name: 'All patterns' })).toHaveCount(0);
		let sheet = await edit(page);
		await expect(sheet.getByRole('button', { name: 'All patterns' })).toContainText('Rolled');
		await closeEdit(page);
		// Playing: where the song is; a pattern tapped loops it, Song goes back to the song
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect(song).toContainText(/\d+\/\d+/);
		await slot('B').click();
		await expect(song).toHaveAttribute('aria-checked', 'false');
		await expect(slot('B')).toHaveAttribute('aria-checked', 'true', { timeout: 6000 });
		await song.click();
		await expect(song).toHaveAttribute('aria-checked', 'true');
		expect(await page.evaluate(() => (window as any).__counted)).toContain('song/chain');
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		// A preset from Edit's Pattern stepper
		sheet = await edit(page);
		await sheet.getByRole('button', { name: 'Next pattern' }).click();
		await expect(sheet.getByRole('button', { name: 'All patterns' })).toContainText(PATTERNS[0].label);
		await closeEdit(page);
		// No building on a phone: no Song sheet
		await expect(page.locator('.pv-cells')).toHaveCount(0);
		// Each phone size: the row's keys a finger's size, the Edit sheet and the style's list on the
		// screen, nothing scrolling
		for (const [w, h] of [[568, 320], [683, 331], [731, 331], [844, 390]]) {
			await page.setViewportSize({ width: w, height: h });
			const a = (await slot('A').boundingBox())!;
			expect(a.height, `${w}`).toBeGreaterThanOrEqual(34);
			expect(a.width, `${w}`).toBeGreaterThanOrEqual(26);
			expect((await song.boundingBox())!.height, `${w}`).toBeGreaterThanOrEqual(38);
			const roll = (await page.locator('.pl-songs').boundingBox())!;
			expect(roll.width).toBe(70);
			const s2 = await edit(page);
			const box = (await s2.boundingBox())!;
			expect(await s2.evaluate((el) => el.scrollHeight <= el.clientHeight + 1), `Edit at ${w}`).toBe(true);
			expect(box.y + box.height, `Edit at ${w}`).toBeLessThanOrEqual(h);
			await closeEdit(page);
			await page.getByRole('button', { name: /^Style: / }).click();
			const list = (await page.getByRole('listbox', { name: 'Style' }).boundingBox())!;
			expect(list.y + list.height, `style list at ${w}`).toBeLessThanOrEqual(h);
			await page.keyboard.press('Escape');
			expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1), `${w}`).toBe(true);
		}
	});

	test("item 73: on the FX page, SONG | JUST A in the instrument switch's place: A's own pedals and mix, the bar steady", async ({ page }) => {
		const bar = async () => (await page.locator('.pl-mwrap').boundingBox())!;
		const before = await bar();
		await expect(page.getByRole('radiogroup', { name: 'Instrument' })).toBeVisible();
		await page.getByRole('tab', { name: 'FX' }).click();
		const own = page.getByRole('radiogroup', { name: 'These pedals play in' });
		await expect(own.getByRole('radio')).toHaveText(['SONG', 'JUST A']);
		await expect(own.getByRole('radio', { name: 'SONG' })).toHaveAttribute('aria-checked', 'true');
		// The instrument switch under it, unseen and out of reach, so nothing moves
		await expect(page.getByRole('radiogroup', { name: 'Instrument' })).toBeHidden();
		expect(await bar()).toEqual(before);
		await own.getByRole('radio', { name: 'JUST A' }).click();
		await expect(own.getByRole('radio', { name: 'JUST A' })).toHaveAttribute('aria-checked', 'true');
		expect(await page.evaluate(() => (window as any).__counted)).toContain('song/own');
		// A's own reverb; the song's off
		await page.locator('.pl-fx .reverb-pedal .footswitch').click();
		await page.waitForTimeout(SETTLED);
		const data = await exportFromMenu(page);
		expect(data.patterns.own[0].pedals.reverb.enabled).toBe(true);
		expect(data.fx.reverb.enabled).toBe(false);
		// SONG: the song's again
		await own.getByRole('radio', { name: 'SONG' }).click();
		await expect(page.locator('.pl-fx .reverb-pedal .footswitch')).toHaveAttribute('aria-pressed', 'false');
		// The other pages show the instruments again
		await page.getByRole('tab', { name: 'Sound' }).click();
		await expect(page.getByRole('radiogroup', { name: 'Instrument' })).toBeVisible();
		await expect(own).toHaveCount(0);
	});
});

test.describe('Phone mode, upright', () => {
	test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

	test('a phone held upright asks to be turned, or shows the full layout', async ({ page }) => {
		const hint = page.getByRole('dialog', { name: 'Turn your phone' });
		await expect(hint).toBeVisible();
		await expect(hint).toContainText('The synth is laid out sideways. Turn your phone to landscape to play.');
		// Nothing of the app shows through or scrolls under it
		await expect(page.locator('.app-frame')).toBeHidden();
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
		const top = await page.evaluate(() => {
			const b = document.querySelector('.phone-hint')!.getBoundingClientRect();
			return document.elementFromPoint(b.width / 2, b.height - 5)?.closest('.phone-hint') !== null;
		});
		expect(top).toBe(true);
		await hint.getByRole('button', { name: 'Use the desktop view instead' }).click();
		await expect(hint).toHaveCount(0);
		await expect(page.locator('.ds-grid')).toBeVisible();
	});

	// PR 107: the desktop view upright: the pads in two rows of 8, caps a finger can hit, and the
	// shape screens let a finger scroll the page unless it lands on a grip
	test('the desktop view upright: two rows of pads, finger-sized caps, screens that scroll', async ({ page, context }) => {
		await page.getByRole('dialog', { name: 'Turn your phone' }).getByRole('button', { name: 'Use the desktop view instead' }).click();
		await expect(page.locator('.ds-grid')).toBeVisible();
		const pads = await page.locator('.step-card .padTEST').evaluateAll((els) => els.map((e) => {
			const r = e.getBoundingClientRect();
			return { x: Math.round(r.x), y: Math.round(r.y), w: r.width };
		}));
		expect(pads).toHaveLength(16);
		for (let i = 0; i < 8; i++) {
			expect(pads[i].y).toBe(pads[0].y);
			expect(pads[i + 8].y).toBe(pads[8].y);
			expect(pads[i + 8].x).toBe(pads[i].x);
		}
		expect(pads[8].y).toBeGreaterThan(pads[0].y);
		expect(pads[0].w).toBeGreaterThan(30);
		// The rows are centred in the card (no empty strip on the right)
		const card = (await page.locator('.step-card').boundingBox())!;
		const left = pads[0].x - card.x, right = card.x + card.width - (pads[7].x + pads[7].w);
		expect(Math.abs(left - right)).toBeLessThan(3);
		// Caps at least 32 px tall: the presets' steppers and their dice (item 50; the preset boxes
		// until then), Pattern Tools, the ⋮ on each pad
		for (const sel of ['.ps-name', '.ps-arr', '.ps-dice', '.pad-settings-dot']) {
			const hs = await page.locator(`.ds-grid ${sel}`).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
			expect(hs.length).toBeGreaterThan(0);
			for (const h of hs) expect(h).toBeGreaterThanOrEqual(sel === '.pad-settings-dot' ? 28 : 32);
		}
		await page.getByRole('tab', { name: 'Compose' }).click();
		for (const h of await page.locator('.ds-grid .module .pt-btn:visible').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height)))
			expect(h).toBeGreaterThanOrEqual(32);

		// The screens: a finger dragged across one away from its grips scrolls the page and
		// changes nothing; one that starts on a grip moves it, and the page stays put
		await page.getByRole('tab', { name: 'Sound' }).click();
		const cdp = await context.newCDPSession(page);
		const swipe = async (x: number, y: number, dx: number, dy: number) => {
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
			for (let i = 1; i <= 10; i++) {
				await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] });
				await page.waitForTimeout(16);
			}
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
			await page.waitForTimeout(300);
		};
		const scrollY = () => page.evaluate(() => window.scrollY);
		const env = page.locator('.ds-sound .sp-pad').filter({ hasText: 'Envelope' });
		const envReadout = env.locator('.sp-title small');
		await env.scrollIntoViewIfNeeded();
		let box = (await env.boundingBox())!;
		let y0 = await scrollY();
		await swipe(box.x + box.width * 0.6, box.y + box.height * 0.4, 0, -120);
		expect(await scrollY()).toBeGreaterThan(y0 + 40);
		await expect(envReadout).toHaveText('20 ms · 400 ms');
		const decayGrip = (await env.locator('.sp-handle').nth(1).boundingBox())!;
		y0 = await scrollY();
		await swipe(decayGrip.x + decayGrip.width / 2, decayGrip.y + decayGrip.height / 2, 40, -60);
		expect(Math.abs((await scrollY()) - y0)).toBeLessThan(2);
		await expect(envReadout).not.toHaveText('20 ms · 400 ms');
		await expect(envReadout).toContainText('20 ms');
		// FM has no grip with a mouse; a finger gets one where Amount is (only while FM is on)
		const fm = page.getByRole('switch', { name: 'FM', exact: true }).locator('xpath=..');
		const fmGrip = fm.locator('.sp-touch-grip');
		await expect(fmGrip).toBeHidden();
		await page.getByRole('switch', { name: 'FM', exact: true }).tap();
		await expect(fmGrip).toBeVisible();
		const fmReadout = fm.locator('.sp-title small');
		const before = await fmReadout.textContent();
		// Instantly (Bootstrap's reboot makes scrolling smooth), and once the page is still, so the
		// grip's box is where the finger lands
		await fm.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
		await expect.poll(async () => {
			const a = await scrollY();
			await page.waitForTimeout(100);
			return a === (await scrollY());
		}).toBe(true);
		const g = (await fmGrip.boundingBox())!;
		y0 = await scrollY();
		await swipe(g.x + g.width / 2, g.y + g.height / 2, 0, -25);
		expect(Math.abs((await scrollY()) - y0)).toBeLessThan(2);
		await expect(fmReadout).not.toHaveText(before!);
	});
});

// The Play view (the plan's item 51, option C of three mockups; usePlayView.ts, PhoneLayout.vue
// with `play`): a tablet opens in it, a computer in the Full view; Simple | Full switches,
// remembered. Its machines down the side, the pads four by four, the transport along the bottom.
test.describe('The Play view', () => {
	// An iPad held sideways: a touch screen, not a phone (more than 500 px each way)
	test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true });

	const pvPads = (page: Page) => page.locator('.pv .pl-pad');
	const noScroll = (page: Page) => page.evaluate(() =>
		document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1);
	// Text under 10 px in the top bar, the machines, the Pads page and the transport
	const smallText = (page: Page) => page.evaluate(() => {
		const out: string[] = [];
		for (const root of document.querySelectorAll('.pv .pl-top, .pv-rack, .pv .pl-play, .pv-transport')) {
			const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
			let n: Node | null;
			while ((n = walk.nextNode())) {
				const el = n.parentElement!;
				if (!n.textContent!.trim() || !el.getClientRects().length) continue;
				const fs = parseFloat(getComputedStyle(el).fontSize);
				if (fs < 10) out.push(`${fs}px "${n.textContent!.trim()}"`);
			}
		}
		return out;
	});

	test('item 55: in Sunrise every page fits, the type a step larger, each machine\'s card in its colour', async ({ page }) => {
		// The Simple view opens in Sunrise (item 66)
		await expect(page.locator('html')).toHaveClass(/theme-sunrise/);
		expect(await page.locator('.pv').evaluate((el) => getComputedStyle(el).getPropertyValue('--fs-1').trim())).toBe('11px');
		expect(new Set(await page.locator('.pv-mcard').evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor))).size).toBe(4);
		expect(await smallText(page)).toEqual([]);
		for (const m of ['Synth', 'Bass', 'Drums', 'Drift']) {
			await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: m, exact: true }).click();
			for (const tab of ['Pads', 'Sound', 'Mod', 'FX', 'Key']) {
				// By its label: a page with nothing for the machine is hidden (item 59), out of the
				// accessibility tree
				const key = page.locator(`.pv .pl-tab[aria-label="${tab}"]`);
				if (await key.isDisabled()) continue;
				await key.click();
				expect(await noScroll(page), `${m}'s ${tab}`).toBe(true);
			}
		}
		// A lit pad's number readable (its fill rises with the velocity, so a soft step's top is white)
		await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: 'Synth', exact: true }).click();
		await page.getByRole('tab', { name: 'Pads', exact: true }).click();
		await pvPads(page).nth(2).click();
		await expect(pvPads(page).nth(2)).toHaveAttribute('aria-pressed', 'true');
		expect(await pvPads(page).nth(2).locator('.pl-num').evaluate((el) => getComputedStyle(el).color)).toBe('rgba(43, 37, 65, 0.7)');
	});

	// Item 66 (option B of three, the tinted cap): in Sunrise a pad looks like a key at any level.
	// A lit pad was white with its level rising inside, so a soft step was white on the light page,
	// hardly told from one that's off
	test('item 66: in Sunrise a soft pad is still a key: framed and tinted in its colour, told from one that\'s off', async ({ page }) => {
		await expect(page.locator('html')).toHaveClass(/theme-sunrise/);
		const pad = (i: number) => pvPads(page).nth(i);
		for (const [i, want] of [[2, 'true'], [3, 'false']] as const) {
			if ((await pad(i).getAttribute('aria-pressed')) !== want) await pad(i).click();
			await expect(pad(i)).toHaveAttribute('aria-pressed', want);
		}
		// Step 3 as soft as it goes (its sheet: held)
		const box = (await pad(2).boundingBox())!;
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
		await page.mouse.down();
		await page.waitForTimeout(600);
		await page.mouse.up();
		const sheet = page.getByRole('dialog', { name: 'Step 3' });
		await sheet.getByLabel('Velocity').fill('0.05');
		await sheet.getByRole('button', { name: 'Done' }).click();
		await expect(pad(2)).toHaveAttribute('style', /--v: 5%/);
		await page.mouse.move(0, 0);
		const look = (i: number) => pad(i).evaluate((el) => {
			const s = getComputedStyle(el);
			const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
			const [r, g, b] = rgb(s.borderTopColor);
			return { width: s.borderTopWidth, edge: s.borderTopColor, colourful: Math.max(r, g, b) - Math.min(r, g, b), face: s.backgroundImage, lip: s.boxShadow.split(') 0px 4px 0px')[0] };
		});
		const off = await look(3), soft = await look(2);
		// Every pad framed, on a lip
		expect(off.width).toBe('2px');
		expect(soft.width).toBe('2px');
		expect(off.lip).toContain('161, 148, 185');
		// The soft one framed, faced and on a lip in its colour, not white as the one off
		expect(soft.edge).not.toBe(off.edge);
		expect(soft.colourful).toBeGreaterThan(80);
		expect(soft.face).not.toBe(off.face);
		expect(soft.lip).not.toBe(off.lip);
		// The Drums pads the same
		await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: 'Drums', exact: true }).click();
		const cell = page.locator('.pv .pl-dcell');
		const edges = await cell.evaluateAll((els) => els.map((e) => [e.classList.contains('on'), getComputedStyle(e).borderTopColor, getComputedStyle(e).borderTopWidth, e.classList.contains('beat')]));
		for (const [, , w] of edges) expect(w).toBe('2px');
		expect(new Set(edges.filter(([on, , , beat]) => !on && !beat).map(([, c]) => c))).toEqual(new Set(['rgba(43, 37, 65, 0.24)']));
		// The beats' edge darker (item 72, note 19)
		expect(new Set(edges.filter(([on, , , beat]) => !on && beat).map(([, c]) => c))).toEqual(new Set(['rgba(43, 37, 65, 0.62)']));
		if (!edges.some(([on]) => on)) await cell.first().click();
		const lit = await page.locator('.pv .pl-dcell.on').first().evaluate((e) => getComputedStyle(e).borderTopColor);
		expect(lit).not.toBe('rgba(43, 37, 65, 0.24)');
	});

	// Item 59, 4d: the pages' tabs with Mod and Key last; a page with nothing for the machine shown
	// is hidden (greyed out since item 24), and as they're last no other tab moves
	test('item 59: the tabs are Pads, Sound, FX, Key, Mod; one with nothing for the machine is hidden, no tab moving', async ({ page }) => {
		const tabs = page.locator('.pv .pl-tab');
		const ALL = ['Pads', 'Sound', 'FX', 'Key', 'Mod'];
		expect(await tabs.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).toEqual(ALL);
		const where = () => tabs.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().x)));
		const at = await where();
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		for (const [m, hidden] of [['Bass', ['Mod']], ['Drums', ['Key', 'Mod']], ['Drift', []], ['Synth', []]] as const) {
			await machines.getByRole('radio', { name: m, exact: true }).click();
			await expect(page.getByRole('tablist', { name: 'Pages' }).getByRole('tab')).toHaveCount(5 - hidden.length);
			const seen = await tabs.evaluateAll((els) => els.filter((e) => getComputedStyle(e).visibility !== 'hidden').map((e) => e.getAttribute('aria-label')));
			expect(seen, m).toEqual(ALL.filter((t) => !(hidden as readonly string[]).includes(t)));
			expect(await where(), m).toEqual(at);
		}
		// A machine picked while its page is hidden goes to Sound
		await page.getByRole('tab', { name: 'Mod', exact: true }).click();
		await machines.getByRole('radio', { name: 'Bass', exact: true }).click();
		await expect(page.getByRole('tab', { name: 'Sound', exact: true })).toHaveAttribute('aria-selected', 'true');
	});

	// Item 59, 2d: after a roll the Random tile showed the mix's bars under its die, pushing the die
	// out of the tile's top (92 px tall sideways, 44 px upright)
	test('item 59: the Random tile keeps its die inside after a roll, sideways and upright', async ({ page }) => {
		const tile = page.locator('.pv-rtile .rw-tile');
		for (const [width, height] of [[1180, 820], [820, 1180], [768, 1024]]) {
			await page.setViewportSize({ width, height });
			await tile.click();
			await expect(tile).toHaveClass(/is-mixed/);
			await expect(tile.locator('.dice')).not.toHaveClass(/tumble/);
			const inside = await tile.evaluate((t) => {
				const a = t.getBoundingClientRect(), d = t.querySelector('.dice')!.getBoundingClientRect();
				return d.top >= a.top - 0.5 && d.bottom <= a.bottom + 0.5 && d.left >= a.left - 0.5 && d.right <= a.right + 0.5;
			});
			expect(inside, `${width} × ${height}`).toBe(true);
		}
	});

	test('a tablet opens in it: the machines, the pads four by four, the transport; Full and back, remembered', async ({ page }) => {
		await expect(page.locator('.phone-layout.pv')).toBeVisible();
		await expect(page.locator('.ds-grid')).toBeHidden();
		await expect(page.locator('.app-toolbar')).toBeHidden();
		expect(await noScroll(page)).toBe(true);
		// Not phone mode's top bar: no machine keys or Play there (the machines are down the side,
		// Play along the bottom)
		await expect(page.locator('.pl-machines')).toHaveCount(0);
		await expect(page.locator('.pl-go')).toHaveCount(0);
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		for (const m of ['Synth', 'Bass', 'Drums', 'Drift']) await expect(machines.getByRole('radio', { name: m, exact: true })).toBeVisible();
		await expect(machines.getByRole('radio', { name: 'Synth', exact: true })).toHaveAttribute('aria-checked', 'true');
		// Sixteen pads, four by four, each a finger's size
		await expect(pvPads(page)).toHaveCount(16);
		const boxes = await pvPads(page).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
		for (let i = 0; i < 16; i++) {
			expect(Math.abs(boxes[i].y - boxes[(i >> 2) << 2].y), `pad ${i + 1}'s row`).toBeLessThan(1);
			expect(Math.abs(boxes[i].x - boxes[i % 4].x), `pad ${i + 1}'s column`).toBeLessThan(1);
			expect(boxes[i].width).toBeGreaterThanOrEqual(44);
			expect(boxes[i].height).toBeGreaterThanOrEqual(44);
		}
		expect(boxes[4].y).toBeGreaterThan(boxes[0].y + boxes[0].height);
		// The transport along the bottom
		const foot = page.locator('.pv-transport');
		for (const name of ['Play', 'Roll a song']) await expect(foot.getByRole('button', { name, exact: true })).toBeVisible();
		for (const name of ['Tempo', 'Swing']) await expect(foot.getByRole('group', { name, exact: true })).toBeVisible();
		await expect(foot.getByRole('radiogroup', { name: 'Pattern' }).getByRole('radio')).toHaveCount(6);
		await expect(foot.getByRole('button', { name: 'Song off. Build the song' })).toBeVisible();
		// Undo and Redo always in view, on every page
		for (const tab of ['Sound', 'FX', 'Key', 'Pads']) {
			await page.getByRole('tab', { name: tab }).click();
			await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeVisible();
			await expect(foot.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
		}

		// Full: the whole synth, reached only through the ☰ menu since item 71 (no stray tap leaves
		// the Simple view); its top bar's Simple view key comes back; remembered on this device
		await expect(page.getByRole('radiogroup', { name: 'View', exact: true })).toHaveCount(0);
		await expect(page.getByRole('radio', { name: 'Full' })).toHaveCount(0);
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		await expect(menu.getByRole('button', { name: 'Desktop View' })).toHaveCount(0);
		await menu.getByRole('button', { name: 'Full view' }).click();
		await expect(page.locator('.phone-layout')).toHaveCount(0);
		await expect(page.locator('.ds-grid')).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.classList.contains('phone-mode'))).toBe(false);
		expect(await page.evaluate(() => localStorage.getItem('ewave-studio2:view'))).toBe('full');
		await page.reload();
		await expect(page.locator('.ds-grid')).toBeVisible();
		await expect(page.locator('.phone-layout')).toHaveCount(0);
		await toSimpleView(page);
		await expect(page.locator('.phone-layout.pv')).toBeVisible();
		expect(await page.evaluate(() => localStorage.getItem('ewave-studio2:view'))).toBe('simple');
		await page.reload();
		await expect(page.locator('.phone-layout.pv')).toBeVisible();
	});

	test('the machines down the side: a tap shows one, its LED mutes it, Level sets its level', async ({ page }) => {
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		// Item 60: each card a picture over its name (a keyboard, a bass guitar, a drum kit, a
		// violin), no steps; the picture only to look at, the card's name what a screen reader says
		await expect(page.locator('.pv-mcard svg.mp')).toHaveCount(4);
		expect(await page.locator('.pv-mcard svg.mp').evaluateAll((els) => els.map((e) => e.getAttribute('data-machine')))).toEqual(['rhythm', 'bass', 'drums', 'drift']);
		await expect(page.locator('.pv-mcard svg.mp').first()).toHaveAttribute('aria-hidden', 'true');
		await expect(page.locator('.pv-mpick b')).toHaveText(['Synth', 'Bass', 'Drums', 'Drift'], { ignoreCase: true });
		await expect(page.locator('.pv-msteps')).toHaveCount(0);
		await machines.getByRole('radio', { name: 'Bass', exact: true }).click();
		await expect(machines.getByRole('radio', { name: 'Bass', exact: true })).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('.pv .pl-pages')).toHaveAttribute('data-machine', 'bass'); // its ring (no strip since item 72)
		await machines.getByRole('radio', { name: 'Drums', exact: true }).click();
		await expect(page.locator('.pv .pl-drow')).toHaveCount(4);
		await machines.getByRole('radio', { name: 'Drift', exact: true }).click();
		await expect(page.locator('.pv .pdr-plate')).toHaveCount(6);
		// A muted machine's picture fades
		await machines.getByRole('radio', { name: 'Synth', exact: true }).click();
		// The LED mutes and unmutes, as the rail's
		const led = machines.getByRole('switch', { name: 'Bass on', exact: true });
		await expect(led).toHaveAttribute('aria-checked', 'true');
		await led.click();
		await expect(led).toHaveAttribute('aria-checked', 'false');
		expect(Number(await page.locator('.pv-mcard[data-machine="bass"] .mp').evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.6);
		// Level: the rail's Level in the Full view says the same
		await machines.getByRole('slider', { name: 'Bass level', exact: true }).fill('0.3');
		await toFullView(page);
		await expect(rail(page).getByRole('slider', { name: 'Bass level', exact: true })).toHaveAttribute('aria-valuenow', '0.3');
		await expect(rail(page).getByRole('switch', { name: 'Bass on', exact: true })).toHaveAttribute('aria-checked', 'false');
	});

	test('a pad tapped on while stopped plays its sound (Synth, Bass, Drums; Drift\'s plates did already), not while muted', async ({ page }) => {
		const clear = () => page.evaluate(() => { (window as any).__starts.length = 0; });
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		// Synth: a tap that turns a pad on plays its note; one that turns it off doesn't
		await clear();
		await pvPads(page).nth(2).click();
		await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
		await clear();
		await pvPads(page).nth(2).click();
		await page.waitForTimeout(300);
		expect(await scheduledCount(page)).toBe(0);
		// Muted: silent
		await machines.getByRole('switch', { name: 'Synth on', exact: true }).click();
		await pvPads(page).nth(3).click();
		await page.waitForTimeout(300);
		expect(await scheduledCount(page)).toBe(0);
		// Bass
		await machines.getByRole('radio', { name: 'Bass', exact: true }).click();
		await clear();
		await pvPads(page).nth(4).click();
		await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
		// Drums: a cell turned on plays its slot's hit (a recording: AudioBufferSourceNode has a
		// start of its own)
		await page.evaluate(() => {
			const w = window as any;
			w.__drumHits = 0;
			const orig = AudioBufferSourceNode.prototype.start;
			AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: any[]) {
				if (this.context instanceof AudioContext && this.buffer) w.__drumHits++;
				return (orig as any).apply(this, args);
			};
		});
		await machines.getByRole('radio', { name: 'Drums', exact: true }).click();
		await page.locator('.pv .pl-dcell[data-r="1"]').nth(4).click();
		await expect.poll(() => page.evaluate(() => (window as any).__drumHits)).toBe(1);
	});

	// Item 60 (option A of three, the maintainer's 4b: "it would seem that you'd click one of those
	// and then touch a pad, but instead you have to touch under the pad"): the switch beside the
	// pads is a brush, Notes or a row, and a tap on a pad sets what's picked; no strips
	test('item 60: the brush: Notes or a row beside the pads, then the pads tapped (or a finger drawn across them); no strips', async ({ page }) => {
		const brush = page.getByRole('radiogroup', { name: 'Brush', exact: true });
		await expect(brush.getByRole('radio')).toHaveText(['NOTES', 'ACC', 'SLIDE', 'NOISE']);
		await expect(brush.getByRole('radio', { name: 'Notes', exact: true })).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('.pv .rs-strip')).toHaveCount(0);
		await expect(page.locator('.pv .pl-bmark')).toHaveCount(0);
		// Notes: a tap turns a pad on
		await pvPads(page).nth(0).click();
		await pvPads(page).nth(1).click();
		await expect(pvPads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');

		// ACC: every pad shows the mark, faint; a tap sets the accent (the pad's note stays as it
		// was), and plays nothing
		await brush.getByRole('radio', { name: 'Accent', exact: true }).click();
		await expect(page.locator('.pv .pl-bmark')).toHaveCount(16);
		await expect(page.locator('.pv .pl-bmark.set')).toHaveCount(0);
		await expect(pvPads(page).nth(0)).toHaveAccessibleName('Accent on step 1');
		await expect(pvPads(page).nth(0)).toHaveAttribute('aria-pressed', 'false');
		await page.evaluate(() => { (window as any).__starts.length = 0; });
		await pvPads(page).nth(0).click();
		await expect(pvPads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
		await expect(pvPads(page).nth(0).locator('.pl-bmark')).toHaveClass(/set/);
		await page.waitForTimeout(300);
		expect(await scheduledCount(page)).toBe(0);
		// Enter on a focused pad does the same
		await pvPads(page).nth(3).focus();
		await page.keyboard.press('Enter');
		await expect(pvPads(page).nth(3)).toHaveAttribute('aria-pressed', 'true');

		// SLIDE: a finger drawn across pads 5 to 8 sets all four
		await brush.getByRole('radio', { name: 'Slide', exact: true }).click();
		const box = async (i: number) => (await pvPads(page).nth(i).boundingBox())!;
		const [a, b] = [await box(4), await box(7)];
		await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
		await page.mouse.down();
		await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
		await page.mouse.up();
		for (const i of [4, 5, 6, 7]) await expect(pvPads(page).nth(i), `slide on step ${i + 1}`).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('.pv .pl-bmark.set')).toHaveCount(4);

		// NOISE: set on step 2 (the Noise card was off: that step alone gets noise)
		await brush.getByRole('radio', { name: 'Noise', exact: true }).click();
		await pvPads(page).nth(1).click();
		await expect(pvPads(page).nth(1)).toHaveAttribute('aria-pressed', 'true');

		// Back to Notes: the marks gone, the pads as they were, and each row's small mark on them
		await brush.getByRole('radio', { name: 'Notes', exact: true }).click();
		await expect(page.locator('.pv .pl-bmark')).toHaveCount(0);
		await expect(pvPads(page).nth(0)).toHaveAccessibleName(/^Step 1, /);
		await expect(pvPads(page).nth(3)).toHaveAttribute('aria-pressed', 'false');
		await expect(pvPads(page).nth(0).locator('.pl-acc')).toBeVisible();
		await expect(pvPads(page).nth(1).locator('.pl-noise')).toBeVisible();

		// Bass: its brush is Notes, ACC, SLIDE, TIE; the Synth's Noise picked, Bass starts on Notes
		await brush.getByRole('radio', { name: 'Noise', exact: true }).click();
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		await machines.getByRole('radio', { name: 'Bass', exact: true }).click();
		await expect(brush.getByRole('radio')).toHaveText(['NOTES', 'ACC', 'SLIDE', 'TIE']);
		await expect(brush.getByRole('radio', { name: 'Notes', exact: true })).toHaveAttribute('aria-checked', 'true');
		await pvPads(page).nth(0).click();
		await brush.getByRole('radio', { name: 'Tie', exact: true }).click();
		await pvPads(page).nth(0).click();
		await expect(pvPads(page).nth(0)).toHaveAttribute('aria-pressed', 'true');

		// Saved, as the strips set them
		await page.waitForTimeout(700);
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		const menu = page.getByRole('dialog', { name: 'Menu' });
		const [download] = await Promise.all([page.waitForEvent('download'), menu.getByRole('button', { name: 'Export file' }).click()]);
		const data = JSON.parse(readFileSync((await download.path())!).toString('utf8')).data;
		const synth = data.instruments.find((l: any) => l.name === 'synth-voice');
		expect(synth.steps.slice(0, 4)).toEqual([true, true, false, false]);
		expect(synth.accents.slice(0, 4)).toEqual([true, false, false, true]);
		expect(synth.slides.slice(4, 8)).toEqual([true, true, true, true]);
		expect(data.synth.noise.mask.slice(0, 3)).toEqual([false, true, false]);
		expect(data.bass.lane.ties[0]).toBe(true);
	});

	test('the transport: tempo, swing, the patterns; Roll a song fills the song and is one undo', async ({ page }) => {
		const foot = page.locator('.pv-transport');
		await foot.getByRole('button', { name: 'Tempo +1' }).click();
		await expect(foot.getByRole('group', { name: 'Tempo' })).toContainText('121');
		await foot.getByRole('button', { name: 'More swing' }).click();
		await expect(foot.getByRole('group', { name: 'Swing' })).not.toContainText('0%');
		const slots = foot.getByRole('radiogroup', { name: 'Pattern' });
		await slots.getByRole('radio', { name: 'Pattern B' }).click();
		await expect(slots.getByRole('radio', { name: 'Pattern B' })).toHaveAttribute('aria-checked', 'true');
		await slots.getByRole('radio', { name: 'Pattern A' }).click();
		await page.waitForTimeout(700); // the undo history records a step once things are still
		await foot.getByRole('button', { name: 'Roll a song' }).click();
		// (an intro in E and F since item 70)
		await expect(foot.getByRole('button', { name: /^Song: [A-F](×\d)?( [A-F](×\d)?)+, \d+ bars. Build the song$/ })).toBeVisible();
		await expect(page.getByRole('group', { name: 'Sound', exact: true })).toContainText('Rolled');
		await expect(page.locator('.pv .pl-pad[aria-pressed="true"]').first()).toBeVisible();
		await page.waitForTimeout(700);
		await page.getByRole('button', { name: 'Undo', exact: true }).click();
		await expect(foot.getByRole('button', { name: 'Song off. Build the song' })).toBeVisible();
		await expect(page.locator('.pv .pl-pad[aria-pressed="true"]')).toHaveCount(0);
		await expect(foot.getByRole('group', { name: 'Tempo' })).toContainText('121');
	});

	test('item 64: the style\'s ▾ joined to Roll a song, its list opening upwards; the song rolled in it', async ({ page }) => {
		const foot = page.locator('.pv-transport');
		const style = foot.getByRole('button', { name: /^Style: / });
		const list = page.getByRole('listbox', { name: 'Style' });
		await expect(style).toHaveAccessibleName('Style: Any style');
		const key = (await foot.getByRole('button', { name: 'Roll a song' }).boundingBox())!, tab = (await style.boundingBox())!;
		expect(Math.abs(key.x + key.width - tab.x)).toBeLessThanOrEqual(1);
		await style.click();
		// Up from the foot, inside the window
		const box = (await list.boundingBox())!;
		expect(box.y + box.height).toBeLessThanOrEqual(tab.y);
		expect(box.y).toBeGreaterThanOrEqual(0);
		await list.getByRole('option', { name: 'Synthwave & synth-pop' }).click();
		await expect(style).toHaveAccessibleName('Style: Synthwave & synth-pop');
		await expect(foot.locator('.pv-style')).toHaveText('Synthwave');
		expect(await noScroll(page)).toBe(true);
		expect(await smallText(page)).toEqual([]);
		await foot.getByRole('button', { name: 'Roll a song' }).click();
		await expect(foot.getByRole('button', { name: /^Song: / })).toBeVisible();
		// a tempo of the style's (its flavours' ranges)
		const tempos = STYLES.find((st) => st.id === 'synthwave')!.flavors.map((f) => RECIPES[f.id]!.recipe.tempo);
		const bpm = Number(await foot.getByRole('group', { name: 'Tempo' }).locator('b').textContent());
		expect(tempos.some(([lo, hi]) => bpm >= lo && bpm <= hi), `${bpm} BPM`).toBe(true);
		// The Full view shows the same style
		await toFullView(page);
		await expect(page.locator('.ds-grid').getByRole('button', { name: /^Style: / }).first()).toHaveAccessibleName('Style: Synthwave & synth-pop');
	});

	test('a tablet in the Full view exports the song as the mix alone (item 53); a pattern with its stems as before', async ({ page }) => {
		await toFullView(page);
		await expect(page.locator('.ds-grid')).toBeVisible();
		await turnOnPads(page, [0]);
		await chainCell(page, 1).click();
		await chainRep(page, 1).click();
		await page.locator('.mr-chain').getByRole('switch', { name: 'Chain' }).click();
		await chooseFromFileMenu(page, 'Export audio…');
		const dialog = page.getByRole('dialog', { name: 'Export audio' });
		const play = dialog.getByRole('group', { name: 'Play' });
		await expect(play.getByRole('button', { name: 'Chain', exact: true })).toHaveAttribute('aria-pressed', 'true');
		await expect(dialog.locator('.export-song-note')).toBeVisible();
		await expect(dialog.getByRole('checkbox', { name: /^Effects stems/ })).toHaveCount(0);
		await expect(dialog.getByRole('checkbox', { name: /^MIDI file/ })).toHaveCount(0);
		await play.getByRole('button', { name: 'Pattern A', exact: true }).click();
		await expect(dialog.locator('.export-song-note')).toHaveCount(0);
		await expect(dialog.getByRole('checkbox', { name: /^Effects stems/ })).toBeVisible();
		await play.getByRole('button', { name: 'Chain', exact: true }).click();
		const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Export', exact: true }).click()]);
		expect(download.suggestedFilename()).toMatch(/_chain-2bars(-tail)?_mix\.wav$/);
	});

	test('it fits tablets either way without scrolling, its text 10 px or more', async ({ page }) => {
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		for (const [width, height] of [[1180, 820], [1133, 744], [820, 1180], [1366, 1024], [1024, 768], [768, 1024], [960, 600], [600, 960]]) {
			await page.setViewportSize({ width, height });
			for (const m of ['Synth', 'Bass', 'Drums', 'Drift']) {
				await machines.getByRole('radio', { name: m, exact: true }).click();
				expect(await noScroll(page), `${width} × ${height} ${m}`).toBe(true);
				expect(await page.locator('.pv .pl-top').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), `${width} × ${height} top bar`).toBe(true);
				expect(await smallText(page), `${width} × ${height} ${m}`).toEqual([]);
				if (m === 'Synth') {
					const pad = (await pvPads(page).first().boundingBox())!;
					expect(pad.height, `${width} × ${height} pad`).toBeGreaterThanOrEqual(44);
					// The machines' pictures (item 60) not a sliver
					const pic = (await page.locator('.pv-mpic').first().boundingBox())!;
					expect(pic.height, `${width} × ${height} picture`).toBeGreaterThanOrEqual(36);
				}
			}
			// The song's cells stay readable
			const cell = (await page.locator('.pv-cells i').first().boundingBox())!;
			expect(cell.width, `${width} × ${height} song cell`).toBeGreaterThanOrEqual(16);
		}
	});

	// Item 60 (option A of two, the maintainer's 4c: "if someone has a really wide monitor, the
	// entire app stretches across it, making everything huge")
	test('item 60: on a wide screen the frame stops at 1440 × 960, in the middle; a tablet as before', async ({ page }) => {
		const frame = () => page.evaluate(() => {
			const top = document.querySelector('.pv .pl-top')!.getBoundingClientRect();
			const foot = document.querySelector('.pv-transport')!.getBoundingClientRect();
			return [top.left, top.right, top.top, foot.bottom].map(Math.round);
		});
		// A tablet: the frame fills the screen, its usual margins
		expect(await frame()).toEqual([16, 1164, 12, 808]);
		await page.setViewportSize({ width: 1366, height: 1024 });
		expect(await frame()).toEqual([16, 1350, 12, 1012]);
		// 1920 × 1080, 2560 × 1440 and an ultrawide: 1440 × 960 in the middle, top bar and transport with it
		for (const [w, h] of [[1920, 1080], [2560, 1440], [3440, 1440]]) {
			await page.setViewportSize({ width: w, height: h });
			expect(await frame(), `${w} × ${h}`).toEqual([(w - 1440) / 2, (w + 1440) / 2, (h - 960) / 2, (h + 960) / 2]);
			expect(await noScroll(page)).toBe(true);
		}
		// A screen on its side: 1100 × 1440
		await page.setViewportSize({ width: 1440, height: 2560 });
		expect(await frame()).toEqual([170, 1270, 560, 2000]);
	});

	// Part 2: the Sound, Mod, FX and Key pages, for a finger (option C, "rows, as a rack")
	// What's in the page's frame and can be seen: text under 10 px, and anything past the frame's edge
	const pageTrouble = (page: Page) => page.evaluate(() => {
		const frame = [...document.querySelectorAll<HTMLElement>('.pv .pl-frame')].find((e) => e.getClientRects().length)!;
		const fr = frame.getBoundingClientRect();
		const small: string[] = [], out: string[] = [];
		const walk = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT);
		let n: Node | null;
		while ((n = walk.nextNode())) {
			const el = n.parentElement!;
			const text = n.textContent!.trim();
			if (!text || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
			const fs = parseFloat(getComputedStyle(el).fontSize);
			// 0 px: a screen's title, said by the row's name instead
			if (fs > 0 && fs < 10) small.push(`${fs}px "${text}"`);
			const r = el.getBoundingClientRect();
			if (r.right > fr.right + 1 || r.bottom > fr.bottom + 1 || r.left < fr.left - 1 || r.top < fr.top - 1) out.push(`"${text}"`);
		}
		return { small, out };
	});
	const PAGES: [string, string][] = [['Synth', 'Pads'], ['Synth', 'Sound'], ['Synth', 'Mod'], ['Synth', 'FX'], ['Synth', 'Key'],
		['Bass', 'Sound'], ['Drums', 'Sound'], ['Drift', 'Sound'], ['Drift', 'Mod']];

	test('part 2: every page fits tablets either way, nothing past its frame, its text 10 px or more', async ({ page }) => {
		test.setTimeout(180_000);
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		for (const [width, height] of [[1180, 820], [1133, 744], [820, 1180], [1366, 1024], [1024, 768], [768, 1024], [960, 600], [600, 960]]) {
			await page.setViewportSize({ width, height });
			for (const [m, tab] of PAGES) {
				await machines.getByRole('radio', { name: m, exact: true }).click();
				await page.getByRole('tab', { name: tab, exact: true }).click();
				const at = `${width} × ${height} ${m} ${tab}`;
				expect(await noScroll(page), at).toBe(true);
				expect(await pageTrouble(page), at).toEqual({ small: [], out: [] });
			}
		}
		// A computer's Simple: the pages' contents at most 1100 × 720, in the middle
		await page.setViewportSize({ width: 1600, height: 1000 });
		await page.getByRole('tab', { name: 'Sound', exact: true }).click();
		const box = (await page.locator('.pv-page:visible').boundingBox())!;
		expect(box.width).toBeLessThanOrEqual(1101);
		expect(box.height).toBeLessThanOrEqual(721);
	});

	test('part 2: the Synth\'s Sound page in five rows, its waves on the Pads page; keys a finger\'s size', async ({ page }) => {
		// Pads: the eight waves, Random and the Sample strip under Edit (the Synth's only)
		const waves = page.getByRole('radiogroup', { name: 'Waveforms' });
		await expect(waves.getByRole('radio')).toHaveCount(8);
		await expect(page.locator('.pv .pl-play').getByRole('button', { name: /^Random waves/ })).toBeVisible();
		await expect(page.locator('.pv .pl-play .pv-wsample')).toBeVisible();
		// Which waves Random picks from is the Full view's: no tick boxes here
		await expect(page.locator('.pv .pl-play .mix-tick')).toHaveCount(0);
		for (const tile of await waves.getByRole('radio').all()) {
			const b = (await tile.boundingBox())!;
			expect(b.height).toBeGreaterThanOrEqual(44);
		}
		// A tile gives every pad its wave, as the Full view's does
		await waves.getByRole('radio', { name: 'SQUARE', exact: true }).click();
		await expect(waves.getByRole('radio', { name: 'SQUARE', exact: true })).toHaveAttribute('aria-checked', 'true');
		const machines = page.getByRole('radiogroup', { name: 'Instrument' });
		for (const m of ['Bass', 'Drums', 'Drift']) {
			await machines.getByRole('radio', { name: m, exact: true }).click();
			await expect(page.locator('.pv .pl-wavecol')).toHaveCount(0);
		}
		await machines.getByRole('radio', { name: 'Synth', exact: true }).click();

		// Sound: Envelope, Pitch, Filter, FM and Unison, a row each, one over the other; no waves
		await page.getByRole('tab', { name: 'Sound', exact: true }).click();
		const rows = page.locator('.pv-rows > .pv-row');
		await expect(rows).toHaveCount(5);
		await expect(page.locator('.pv-rows').getByRole('radiogroup', { name: 'Waveforms' })).toHaveCount(0);
		const names = await rows.evaluateAll((els) => els.map((e) => (e.querySelector('.pv-name, .sp-ribbon-label') as HTMLElement).innerText.trim().toUpperCase()));
		expect(names).toEqual(['ENVELOPE', 'PITCH', 'FILTER', 'FM', 'UNISON']);
		const boxes = await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
		for (let i = 1; i < 5; i++) expect(boxes[i].y).toBeGreaterThan(boxes[i - 1].y + boxes[i - 1].height - 1);
		// Its keys (FM's, Unison's), Scatter and VEL a finger's height; its knobs 52 px
		for (const key of await page.locator('.pv-rows .sp-key, .pv-rows .sp-pill, .pv-rows .pill-switch').all()) {
			expect((await key.boundingBox())!.height).toBeGreaterThanOrEqual(44);
		}
		for (const knob of await page.locator('.pv-rows .knob-wrapper').all()) {
			expect((await knob.boundingBox())!.width).toBeGreaterThanOrEqual(52);
		}
		// The Full view has it all as before
		await toFullView(page);
		await expect(page.getByRole('radiogroup', { name: 'Waveforms' }).getByRole('radio', { name: 'SQUARE', exact: true })).toHaveAttribute('aria-checked', 'true');
	});

	test('part 2: the pedals capped, PHONE on lo-fi, REV left to the Full view; Drift\'s Pulse without 1/32', async ({ page }) => {
		await page.getByRole('tab', { name: 'FX', exact: true }).click();
		const fx = page.locator('.pv-fx');
		// Three pedals in a row, none wider than 240, in the Full view's shape; the lo-fi deck under
		// them (item 71; four in a row until then, none bigger than 220 × 340)
		const pedals = fx.locator('.delay-pedal, .drive-pedal, .reverb-pedal');
		await expect(pedals).toHaveCount(3);
		const boxes = await pedals.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
		for (const b of boxes) {
			expect(b.width).toBeLessThanOrEqual(241);
			expect(b.height / b.width).toBeCloseTo(183 / 118, 1);
			expect(Math.abs(b.y - boxes[0].y)).toBeLessThan(1);
			expect(Math.abs(b.height - boxes[0].height)).toBeLessThan(1);
		}
		const deck = (await fx.locator('.tape-pedal.is-deck').boundingBox())!;
		expect(deck.y).toBeGreaterThan(boxes[0].y + boxes[0].height);
		// REV is the Full view's; PHONE is here, and works; the small switches a finger's size
		await expect(fx.getByRole('switch', { name: 'Reverse reverb' })).toHaveCount(0);
		const phone = fx.getByRole('switch', { name: 'Phone line' });
		await expect(phone).toBeVisible();
		const lofi = fx.getByRole('button', { name: 'Lo-fi pedal' });
		if ((await lofi.getAttribute('aria-pressed')) !== 'true') await lofi.click();
		await phone.click();
		await expect(phone).toHaveAttribute('aria-checked', 'true');
		for (const name of ['Ping-pong delay', 'Bit crusher', 'Phone line']) {
			const b = (await fx.getByRole('switch', { name }).boundingBox())!;
			expect(b.height, name).toBeGreaterThanOrEqual(44);
			expect(b.width, name).toBeGreaterThanOrEqual(40);
		}

		// Drift's Mod: Pulse's keys without 1/32 (the Full view keeps it)
		await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: 'Drift', exact: true }).click();
		await page.getByRole('tab', { name: 'Mod', exact: true }).click();
		const pulse = page.getByRole('radiogroup', { name: 'Pulse', exact: true });
		await expect(pulse.getByRole('radio')).toHaveText(['Off', '1/4', '1/8', '1/16', 'Duck']);
		for (const key of await pulse.getByRole('radio').all()) expect((await key.boundingBox())!.height).toBeGreaterThanOrEqual(44);
		await pulse.getByRole('radio', { name: 'Duck' }).click();
		await expect(pulse.getByRole('radio', { name: 'Duck' })).toHaveAttribute('aria-checked', 'true');

		// Key: the Melody Maker's steps and Generate a finger's size
		await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: 'Synth', exact: true }).click();
		await page.getByRole('tab', { name: 'Key', exact: true }).click();
		for (const b of await page.locator('.pv-key .mm-step, .pv-key .mm-gen-bar').all()) {
			const box = (await b.boundingBox())!;
			expect(box.width).toBeGreaterThanOrEqual(44);
			expect(box.height).toBeGreaterThanOrEqual(44);
		}
	});

	test('the tiny scope draws only while something sounds; at rest its flat line stays (item 54)', async ({ page }) => {
		// Counts the scope's drawings (it clears its canvas for each)
		await page.evaluate(() => {
			const w = window as any;
			const g = (document.querySelector('.pv .pl-scope') as HTMLCanvasElement).getContext('2d')!;
			const clear = g.clearRect;
			w.__scopeDraws = 0;
			g.clearRect = function (this: CanvasRenderingContext2D, ...a: any[]) { w.__scopeDraws++; return (clear as any).apply(this, a); };
		});
		const drawsOver = async (ms: number) => {
			const a = await page.evaluate(() => (window as any).__scopeDraws as number);
			await page.waitForTimeout(ms);
			return (await page.evaluate(() => (window as any).__scopeDraws as number)) - a;
		};
		await page.waitForTimeout(500);
		expect(await drawsOver(1000), 'at rest (every frame until item 54)').toBe(0);
		// A pad tapped while stopped plays its sound, which wakes the views' clock (it was at
		// rest) for the 1.5 s they show a note; then it rests again
		await pvPads(page).nth(0).click();
		expect(await drawsOver(800), 'a note while stopped').toBeGreaterThan(5);
		await page.waitForTimeout(1500);
		expect(await drawsOver(1000), 'at rest again').toBe(0);
		await page.locator('.pv-transport').getByRole('button', { name: 'Play', exact: true }).click();
		await page.waitForTimeout(300);
		const playing = await drawsOver(1000);
		expect(playing).toBeGreaterThan(10);
		expect(playing, '30 a second').toBeLessThan(45);
		await page.locator('.pv-transport').getByRole('button', { name: 'Stop', exact: true }).click();
		await page.waitForTimeout(2000);
		expect(await drawsOver(1000)).toBe(0);
	});

	// Item 56: the ☰ menu's About & help; the panel fills the screen, its type a step larger
	test('the About panel from the ☰ menu fills the screen, with the Keys page (a keyboard may be attached)', async ({ page }) => {
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'About & help' }).click();
		const about = page.getByRole('dialog', { name: 'Ephemeral Wave Studio' });
		await expect(about).toBeVisible();
		await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden();
		expect(await about.boundingBox()).toEqual({ x: 0, y: 0, width: 1180, height: 820 });
		await expect(about.getByRole('tab')).toHaveText(['About', 'Start here', 'Keys', 'Privacy']);
		await about.getByRole('tab', { name: 'Start here' }).click();
		await expect(about.getByRole('tabpanel')).toContainText('Roll a song');
		expect(await about.getByRole('tab', { name: 'About' }).evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
		expect(await noScroll(page)).toBe(true);
		await about.getByRole('button', { name: 'Close' }).click();
		await expect(about).toBeHidden();
	});

	// Item 74, note 2: on a Pixel the sound came back broken after the screen slept mid-song. Now
	// a touch screen hidden stops the song and rests the audio; shown again, the audio runs and
	// Play starts the song from bar 1
	test('item 74: the screen turning off stops the song and rests the audio; back on, Play plays', async ({ page }) => {
		const transport = page.locator('.pv-transport');
		for (const i of [0, 4, 8, 12]) await pvPads(page).nth(i).click();
		await transport.getByRole('button', { name: 'Play', exact: true }).click();
		await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
		await expect.poll(() => audioState(page)).toBe('running');
		await setHidden(page, true);
		await expect(transport.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
		await expect.poll(() => audioState(page)).toBe('suspended');
		const before = await notesPlayed(page);
		await page.waitForTimeout(500);
		expect(await notesPlayed(page)).toBe(before);
		await setHidden(page, false);
		await expect.poll(() => audioState(page)).toBe('running');
		await transport.getByRole('button', { name: 'Play', exact: true }).click();
		await expect.poll(() => notesPlayed(page)).toBeGreaterThan(before);
		await transport.getByRole('button', { name: 'Stop', exact: true }).click();
	});

	// Item 74, notes 11, 12 and 13, at the maintainer's iPad's size held sideways: Roll a song's
	// style list started 38 px off the left edge, the 4th drum slot's list ran past the frame, and
	// the name box's 15 px text made iOS zoom in on focus
	test('item 74: at 1080 × 740 the style list and the 4th slot\'s list stay in view; the name box is 16 px', async ({ page }) => {
		await page.setViewportSize({ width: 1080, height: 740 });
		await page.getByRole('button', { name: /^Style:/ }).click();
		const styles = (await page.getByRole('listbox', { name: 'Style' }).boundingBox())!;
		expect(styles.x).toBeGreaterThanOrEqual(0);
		expect(styles.x + styles.width).toBeLessThanOrEqual(1080);
		await page.keyboard.press('Escape');

		await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: 'Drums', exact: true }).click();
		await page.locator('.pv .pl-tab[aria-label="Sound"]').click();
		await page.getByRole('button', { name: /^Slot 4 sound:/ }).click();
		const list = page.getByRole('listbox', { name: 'Slot 4 sound' });
		// Inside every box that clips it, and the window; each sound there to tap
		const fits = await list.evaluate((el) => {
			const r = el.getBoundingClientRect();
			let top = 0, bottom = innerHeight;
			for (let p = el.parentElement; p; p = p.parentElement) {
				if (getComputedStyle(p).overflowY === 'visible') continue;
				const pr = p.getBoundingClientRect();
				top = Math.max(top, pr.top);
				bottom = Math.min(bottom, pr.bottom);
			}
			return r.top >= top && r.bottom <= bottom;
		});
		expect(fits).toBe(true);
		const hat = list.getByRole('option', { name: 'Crash' });
		await expect(hat).toBeInViewport();
		await hat.click();
		await expect(page.getByRole('button', { name: /^Slot 4 sound:/ })).toHaveAttribute('aria-label', 'Slot 4 sound: Crash');

		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		expect(await page.getByRole('textbox', { name: 'Project name' }).evaluate((el) => getComputedStyle(el).fontSize)).toBe('16px');
	});

	// Item 62 (the brush, B of three mockups): the Song box's Song key goes back to the song once
	// a pattern was picked; a tap on its cells opens the Song sheet, where a pattern picked paints
	// the cells tapped (again: out), and a cell held steps its ×N. What plays doesn't change
	test('item 62: the Song key, and the Song sheet builds a song with a brush', async ({ page }) => {
		const foot = page.locator('.pv-transport');
		const song = foot.getByRole('switch', { name: 'Song', exact: true });
		await expect(song).toBeDisabled();
		await foot.getByRole('button', { name: 'Song off. Build the song' }).click();
		const sheet = page.getByRole('dialog', { name: 'Build the song' });
		await expect(sheet).toBeVisible();
		expect(await page.evaluate(() => (window as any).__counted)).toContain('song/sheet');
		const cell = (i: number) => sheet.locator('.pv-ss-cell').nth(i);
		const brush = (n: string) => sheet.getByRole('radio', { name: `Pattern ${n}`, exact: true });
		// The brush starts as the pattern showing (A)
		await expect(brush('A')).toHaveAttribute('aria-checked', 'true');
		await cell(0).click();
		await expect(cell(0)).toHaveAccessibleName('Cell 1: pattern A');
		await expect(sheet.getByRole('switch', { name: 'Song', exact: true })).toBeEnabled();
		// Again: out, and with no cell left Song greys out
		await cell(0).click();
		await expect(cell(0)).toHaveAccessibleName('Cell 1: empty');
		await expect(song).toBeDisabled();
		// B painted into cells 1 and 2; the pattern showing stays A
		await brush('B').click();
		await cell(0).click();
		await cell(1).click();
		await expect(cell(1)).toHaveAccessibleName('Cell 2: pattern B');
		await expect(foot.getByRole('radio', { name: 'Pattern A', exact: true })).toHaveAttribute('aria-checked', 'true');
		// A cell held: ×2, then ×4 (and the hold's tap doesn't take it out)
		const hold = async (i: number) => {
			const b = (await cell(i).boundingBox())!;
			await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
			await page.mouse.down();
			await page.waitForTimeout(600);
			await page.mouse.up();
		};
		await hold(1);
		await expect(cell(1)).toHaveAccessibleName('Cell 2: pattern B ×2');
		await hold(1);
		await expect(cell(1)).toHaveAccessibleName('Cell 2: pattern B ×4');
		// Song on: the box reads the song, 5 bars
		await sheet.getByRole('switch', { name: 'Song', exact: true }).click();
		await expect(song).toHaveAttribute('aria-checked', 'true');
		await expect(song).toContainText('5 bars');
		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await expect(foot.getByRole('button', { name: 'Song: B B×4, 5 bars. Build the song' })).toBeVisible();
		// Playing the song, B plays; A picked by hand loops it, and Song goes back to the song
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await expect(foot.getByRole('radio', { name: 'Pattern B', exact: true })).toHaveAttribute('aria-checked', 'true', { timeout: 6000 });
		await foot.getByRole('radio', { name: 'Pattern A', exact: true }).click();
		await expect(song).toHaveAttribute('aria-checked', 'false');
		await song.click();
		await expect(song).toHaveAttribute('aria-checked', 'true');
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		// Saved with the project, as the Full view's chain
		await toFullView(page);
		await expect(chainCell(page, 1)).toHaveAccessibleName('Chain cell 1: pattern B');
		await expect(chainCell(page, 2)).toHaveAccessibleName('Chain cell 2: pattern B');
	});

	// Item 80 (look A of three mockups each, the maintainer's notes 1 and 4): each card's level as
	// Stairs, a finger's height (a tap sets a stair, a drag slides along, the keys a stair at a
	// time); in the Song sheet a ▶ on each cell, a jump there at the next bar line
	test('item 80: each card\'s level is ten Stairs; the Song sheet\'s ▶ on a cell jumps there at the next bar line', async ({ page }) => {
		const card = page.locator('.pv-mcard[data-machine="bass"]');
		const stairs = card.locator('.pv-stairs');
		const level = card.getByRole('slider', { name: 'Bass level', exact: true });
		const box = (await stairs.boundingBox())!;
		expect(box.height).toBeGreaterThanOrEqual(44);
		await expect(stairs.locator('i')).toHaveCount(10);
		// The third stair tapped: 30 %, three lit
		await page.touchscreen.tap(box.x + box.width * 0.25, box.y + box.height / 2);
		await expect(level).toHaveValue('0.3');
		await expect(stairs.locator('i.lit')).toHaveCount(3);
		await expect(level).toHaveAttribute('aria-valuetext', '30%');
		// A drag along to the eighth
		await page.mouse.move(box.x + 4, box.y + box.height / 2);
		await page.mouse.down();
		await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2, { steps: 6 });
		await page.mouse.up();
		await expect(level).toHaveValue('0.8');
		// The keys: a stair down; Home, silence; End, all ten
		await level.focus();
		await page.keyboard.press('ArrowLeft');
		await expect(level).toHaveValue('0.7');
		await page.keyboard.press('Home');
		await expect(stairs.locator('i.lit')).toHaveCount(0);
		await page.keyboard.press('End');
		await expect(level).toHaveValue('1');
		await expect(stairs.locator('i.lit')).toHaveCount(10);
		// Muted, they grey out
		const led = card.getByRole('switch', { name: 'Bass on', exact: true });
		await led.click();
		expect(Number(await stairs.locator('.pv-stair-row').evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.6);
		await led.click();
		expect(await noScroll(page)).toBe(true);

		// The Song sheet while the song plays: a ▶ on each filled cell, a finger's size
		await page.getByRole('button', { name: /^Roll a song/ }).first().click();
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.locator('.pv-transport .pv-cells').click();
		const sheet = page.getByRole('dialog', { name: 'Build the song' });
		const go = sheet.getByRole('button', { name: /^Play from cell / });
		const cells = sheet.locator('.pv-ss-cell');
		expect(await go.count()).toBe(await sheet.locator('.pv-ss-cell.filled').count());
		const gb = (await go.first().boundingBox())!;
		expect(Math.min(gb.width, gb.height)).toBeGreaterThanOrEqual(44);
		await expect(sheet.locator('.pv-ss-how')).toContainText('▶ goes there at the next bar.');
		// Its fourth: marked next, then playing at the next bar line
		const target = go.nth(3);
		const at = Number((await target.getAttribute('aria-label'))!.match(/cell (\d+)/)![1]) - 1;
		await target.click();
		await expect(target).toHaveAttribute('aria-pressed', 'true');
		await expect(cells.nth(at)).toHaveClass(/next/);
		await expect(cells.nth(at)).toContainText('next');
		await expect(cells.nth(at)).toHaveClass(/now/, { timeout: 8000 });
		await expect(cells.nth(at)).not.toHaveClass(/next/);
		await expect(target).toHaveAttribute('aria-pressed', 'false');
		// Its ▶ took nothing from the cell: still the same pattern
		await expect(cells.nth(at)).toHaveClass(/filled/);
		// Song off: no ▶
		await sheet.getByRole('switch', { name: 'Song', exact: true }).click();
		await expect(go).toHaveCount(0);
		await page.keyboard.press('Escape');
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
	});
});

// A computer opens in the Full view; its Simple view key shows the Play view, remembered; a window
// too small for it keeps the Full view, without the key (item 71: a key, not Simple | Full)
test('Simple | Full on a computer: Full first, Simple the Play view, remembered; not in a small window', async ({ page }) => {
	const key = page.getByRole('button', { name: 'Simple view', exact: true });
	await expect(page.locator('.ds-grid')).toBeVisible();
	await expect(page.locator('.phone-layout')).toHaveCount(0);
	await key.click();
	await expect(page.locator('.phone-layout.pv')).toBeVisible();
	await expect(page.locator('.ds-grid')).toBeHidden();
	expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
	await page.reload();
	await expect(page.locator('.phone-layout.pv')).toBeVisible();
	// Narrower than 600 px: the Full view, and no switch
	await page.setViewportSize({ width: 500, height: 900 });
	await expect(page.locator('.phone-layout')).toHaveCount(0);
	await expect(page.locator('.ds-grid')).toBeVisible();
	await expect(key).toHaveCount(0);
	await page.setViewportSize({ width: 1600, height: 1200 });
	await expect(page.locator('.phone-layout.pv')).toBeVisible();
	await toFullView(page);
	await expect(page.locator('.ds-grid')).toBeVisible();
	await expect(key).toBeVisible();
});

test("Melody Maker: an arpeggio's Octaves aren't held back by Range (PR 97: Narrow kept 3 octaves to two)", async ({ page }) => {
	const card = page.locator('.module.melody');
	await openPart(page, 'Compose');
	await expect(card.getByRole('radiogroup', { name: 'Range' }).getByRole('radio', { name: 'Narrow' })).toHaveAttribute('aria-checked', 'true');
	await card.getByRole('button', { name: 'Arpeggio', exact: true }).click();
	const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
	const span = async () => {
		const labels = await page.locator('.step-card [aria-label^="Step "]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
		const midi = labels.map((l) => /, ([A-G])([#b]?)(-?\d+)/.exec(l)).filter(Boolean)
			.map((m) => 12 * (Number(m![3]) + 1) + NOTE[m![1]] + (m![2] === '#' ? 1 : m![2] === 'b' ? -1 : 0));
		expect(midi).toHaveLength(16);
		return Math.max(...midi) - Math.min(...midi);
	};
	// Each octave more spans an octave more (the cycle fills the bar, so not exactly); Narrow's
	// notes spanned 23 semitones at most, whatever Octaves said
	for (const [octaves, from, to] of [[1, 12, 12], [2, 13, 24], [3, 25, 36]] as const) {
		await card.getByRole('radiogroup', { name: 'Arp octaves' }).getByRole('radio', { name: String(octaves), exact: true }).click();
		await card.getByRole('button', { name: 'Generate arpeggio' }).click();
		const s = await span();
		expect(s, `${octaves} octaves`).toBeGreaterThanOrEqual(from);
		expect(s, `${octaves} octaves`).toBeLessThanOrEqual(to);
	}
});

test('a knob drag ends when the button turns out to be up, even if its release never reached the page', async ({ page }) => {
	await openPart(page, 'Pedals');
	await page.getByRole('button', { name: 'Lo-fi pedal' }).first().click();
	const knob = page.locator('[data-midi-id="tape.wobble"]').first();
	const box = (await knob.boundingBox())!;
	const x = box.x + box.width / 2, y = box.y + box.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, y - 400, { steps: 8 });
	await expect(knob).toHaveAttribute('aria-valuenow', '1');
	// The button let go where the page didn't hear it: the next move comes with no button held
	await page.evaluate(([cx, cy]) => window.dispatchEvent(new MouseEvent('mousemove', { clientX: cx, clientY: cy, buttons: 0 })), [x, y + 300]);
	await expect(knob).toHaveAttribute('aria-valuenow', '1');
	await page.evaluate(([cx, cy]) => window.dispatchEvent(new MouseEvent('mousemove', { clientX: cx, clientY: cy, buttons: 0 })), [x, y + 400]);
	await expect(knob).toHaveAttribute('aria-valuenow', '1');
	await page.mouse.up();
	// An ordinary drag still turns it, and its release still ends it
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, y + 400, { steps: 8 });
	await page.mouse.up();
	await expect(knob).toHaveAttribute('aria-valuenow', '0');
	await page.mouse.move(x, y - 400, { steps: 4 });
	await expect(knob).toHaveAttribute('aria-valuenow', '0');
});

test('PR 99: the pedals: the name on a ribbon, every caption under its own knob, a rubber treadle; the deck is lo-fi', async ({ page }) => {
	const fx = page.locator('.module.fx');
	const pedals = ['delay', 'drive', 'reverb'];
	const overlap = (a: DOMRect | any, b: DOMRect | any) =>
		a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
	for (const width of [1600, 1024, 390]) {
		await page.setViewportSize({ width, height: 1000 });
		await openPart(page, 'Pedals');
		// No caption overlaps a knob or another caption, and each sits under its own knob
		const boxes = await page.evaluate((names) => names.map((n) => {
			const ped = document.querySelector(`.module.fx .${n}-pedal`)!;
			const rect = (e: Element) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
			return {
				pedal: rect(ped),
				ribbon: rect(ped.querySelector('.panel-bottom')!),
				treadle: rect(ped.querySelector('.footswitch')!),
				knobs: [...ped.querySelectorAll('.knob-cell')].map((c) => ({
					dial: rect(c.querySelector('.knob-dial')!), label: rect(c.querySelector('.knob-label')!),
				})),
			};
		}), pedals);
		for (const [i, b] of boxes.entries()) {
			const name = `${pedals[i]} at ${width}`;
			expect(b.knobs).toHaveLength(3); // the reverb's PRE went in PR 126
			for (const k of b.knobs) {
				expect(k.label.top, name).toBeGreaterThanOrEqual(k.dial.bottom - 1);
				for (const other of b.knobs) {
					if (other !== k) {
						expect(overlap(k.label, other.dial), name).toBe(false);
						expect(overlap(k.label, other.label), name).toBe(false);
					}
				}
			}
			// The name runs down the ribbon on the left; the treadle is inside the face, under the knobs
			expect(b.ribbon.left).toBeCloseTo(b.pedal.left, 0);
			expect(b.ribbon.bottom - b.ribbon.top).toBeCloseTo(b.pedal.bottom - b.pedal.top, 0);
			expect(b.treadle.left).toBeGreaterThan(b.ribbon.right);
			expect(b.treadle.bottom).toBeLessThanOrEqual(b.pedal.bottom);
			for (const k of b.knobs) expect(overlap(k.label, b.treadle), name).toBe(false);
		}
		// The deck is lo-fi, and TAPE | VINYL stays inside it
		const deck = fx.locator('.tape-pedal');
		await expect(deck.locator('.effect-label')).toHaveText(/lo-fi/);
		const inside = await deck.evaluate((d) => d.querySelector('.ms-vinyl')!.getBoundingClientRect().right <= d.getBoundingClientRect().right);
		expect(inside, `VINYL inside the deck at ${width}`).toBe(true);
	}
	// The treadles still switch their pedals, with names a screen reader can say
	for (const name of ['Delay pedal', 'Overdrive pedal', 'Reverb pedal', 'Lo-fi pedal']) {
		const sw = fx.getByRole('button', { name });
		await expect(sw).toHaveAttribute('aria-pressed', 'false');
		await sw.click();
		await expect(sw).toHaveAttribute('aria-pressed', 'true');
	}
});

test('Move: labelled caps whose rows line up with Step Fills\'; the Melody Maker\'s Scale keeps its width in both modes', async ({ page }) => {
	// (on the page, not in the window: opening Compose moves the page down to it)
	const tops = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top + scrollY)));
	const move = page.locator('.pt-section-move .pt-btn');
	const scale = page.locator('.module.melody .mm-scale-row .mm-stepper');
	const card = page.locator('.module.melody');
	for (const width of [1600, 1024, 390]) {
		await page.setViewportSize({ width, height: 1000 });
		await openPart(page, 'Compose');
		await expect(move).toHaveText(['↓ Oct', 'Oct ↑', '◂ Shift', 'Shift ▸', '⇄ Reverse']);
		const t = await tops('.pt-section-move .pt-btn');
		if (width === 1024) {
			// Three rows, two by two and Reverse across, level with Step Fills' three rows
			const fills = [...new Set(await tops('.pt-section:first-child .pt-btn'))];
			expect([...new Set(t)]).toEqual(fills);
			const rev = (await move.nth(4).boundingBox())!, oct = (await move.nth(0).boundingBox())!;
			expect(rev.width).toBeGreaterThan(oct.width * 1.8);
		} else {
			// The five on one row: in a narrow card, and under Step Fills and Humanize in Compose's tall
			// one (item 83)
			expect(new Set(t).size, `${width} px`).toBe(1);
			if (width === 1600) expect(t[0]).toBeGreaterThan(Math.max(...await tops('.pt-section:nth-child(2) .pt-btn')));
		}
		// The Scale stepper is as wide with Octaves beside it as with Narrow | Wide
		await card.getByText('Melody', { exact: true }).click();
		const melodyW = (await scale.boundingBox())!.width;
		await card.getByText('Arpeggio', { exact: true }).click();
		expect(Math.abs((await scale.boundingBox())!.width - melodyW)).toBeLessThan(1);
	}
});

// The Bass machine (the plan's item 4, part 1) START

// (what a row says, whether or not its part, Song, is the one open: item 83)
const railRow = (page: Page, name: string) => page.locator('.mr-row', { has: page.getByRole('button', { name: `Show ${name}`, includeHidden: true }) });

test('the Bass machine: its rail row shows it on the pads and in Sound, with Accent, Slide and Tie; saved, one undo step each', async ({ page }) => {
	await expect(showKey(page, 'Bass')).toHaveAttribute('aria-pressed', 'false');
	await showKey(page, 'Bass').click();
	await expect(showKey(page, 'Bass')).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.step-card .ds-head b')).toHaveText('Bass');
	await expect(page.getByRole('radiogroup', { name: 'Bass wave' })).toBeVisible();
	await expect(page.getByRole('slider', { name: 'Cutoff', exact: true }).first()).toBeVisible();
	await expect(page.getByRole('group', { name: 'Repeats brush' })).toHaveCount(0);
	await page.waitForTimeout(SETTLED);

	await turnOnPads(page, [0, 1, 4]);
	// Rhythm's pads stayed as they were; the rail's Bass row shows the steps
	await expect(railRow(page, 'Bass').locator('.mr-cells i.on')).toHaveCount(3);
	await expect(railRow(page, 'Synth').locator('.mr-cells i.on')).toHaveCount(0);
	await page.getByRole('button', { name: 'Accent on step 1', exact: true }).click();
	await page.getByRole('button', { name: 'Slide on step 1', exact: true }).click();
	// The strips (item 42): the Slide strip's key draws the arc, lit
	await expect(page.locator('.rs-strip[data-row="slides"] .rs-key.lit')).toHaveCount(1);
	// Tie on the same step takes Slide's place
	await page.getByRole('button', { name: 'Tie on step 1', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Slide on step 1', exact: true })).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('.rs-strip[data-row="ties"] .rs-key.lit')).toHaveCount(1);
	await page.waitForTimeout(SETTLED);
	await page.getByRole('radio', { name: 'Square', exact: true }).click();
	await page.waitForTimeout(SETTLED);

	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(saved.bass.lane.steps.slice(0, 5)).toEqual([true, true, false, false, true]);
	expect(saved.bass.lane.accents[0]).toBe(true);
	expect(saved.bass.lane.ties[0]).toBe(true);
	expect(saved.bass.lane.slides[0]).toBe(false);
	expect(saved.bass.lane.pitches[0]).toBeCloseTo(55);
	expect(saved.bass.sound.wave).toBe('square');
	expect(saved.patterns.slots[0].tracks.map((t: any) => t.machine)).toEqual(['rhythm', 'bass', 'drums', 'drift']); // Drift's Pulse since item 40

	// One undo step each: the wave, then the tie
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.getByRole('radio', { name: 'Saw', exact: true })).toHaveAttribute('aria-checked', 'true');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Tie on step 1', exact: true })).toHaveAttribute('aria-pressed', 'false');

	// Back to Rhythm: its pads and Sound section
	await showKey(page, 'Synth').click();
	await expect(page.getByRole('radiogroup', { name: 'Bass wave' })).toBeHidden();
	await expect(page.getByRole('radiogroup', { name: 'Waveforms' })).toBeVisible();
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(0);
});

test('the Bass machine plays: live (muted from the rail), in the export at its pitch, a slide gliding without starting again', async ({ page }) => {
	await setTempo(page, 80); // a step is 0.1875 s
	// Bass alone: steps 1 and 3 on, A1 then A2, step 1's Slide doing nothing (step 2 is off); a
	// sound that holds its pitch (no sub, the filter's envelope off)
	await importChanged(page, 'Bass alone', (d) => {
		const n = 16, on = [0, 2];
		d.bass = {
			sound: { wave: 'saw', sub: 0, cutoff: 300, resonance: 0, envAmount: 0, decayMs: 2000, accent: 0.6, slideMs: 30 },
			muted: false, level: 0.8,
			lane: {
				steps: Array.from({ length: n }, (_, i) => on.includes(i)), velocities: Array(n).fill(1),
				pitches: Array.from({ length: n }, (_, i) => (i === 2 ? 110 : 55)),
				accents: Array(n).fill(false), slides: Array.from({ length: n }, (_, i) => i === 0), ties: Array(n).fill(false),
			},
		};
	});
	const bytes = await exportWav(page);
	expect(wavPeak(bytes)).toBeGreaterThan(0.05);
	expect(wavPitchHz(bytes, 0.05, 0.3)).toBeGreaterThan(50);
	expect(wavPitchHz(bytes, 0.05, 0.3)).toBeLessThan(60);
	expect(wavPitchHz(bytes, 0.45, 0.7)).toBeGreaterThan(100);
	expect(wavPitchHz(bytes, 0.45, 0.7)).toBeLessThan(120);

	// Now step 2 on too, step 1 sliding into it: one note gliding A1 → A1 (its own pitch), then
	// step 3; live, two notes a bar (two oscillators each), not three
	await showKey(page, 'Bass').click();
	await pads(page).nth(1).click();
	await page.getByRole('button', { name: 'Slide on step 2', exact: true }).click();
	const playAt = await page.evaluate(() => (window as any).__ctx.currentTime as number);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const peak = await page.evaluate(() => (window as any).__peakOver(1200) as Promise<number>);
	expect(peak).toBeGreaterThan(0.02);
	// Steps 1, 2 and 3 slide into one note: every oscillator started this bar starts on step 1
	// (without the slides, step 3 would start one 0.375 s later)
	const whens = await page.evaluate((t0) => (window as any).__starts
		.filter((s: any) => s.osc && s.when >= t0 - 0.01).map((s: any) => s.when as number), playAt);
	expect(whens.length).toBeGreaterThan(0);
	expect(Math.max(...whens) - Math.min(...whens)).toBeLessThan(0.01);
	// The rail's LED mutes it
	await openPart(page, 'Song');
	await railRow(page, 'Bass').getByRole('switch', { name: 'Bass on' }).click();
	await page.waitForTimeout(3200); // the held note dies away
	const after = await page.evaluate(() => (window as any).__swingOver(800) as Promise<number>); // the drive's steady offset aside
	expect(after).toBeLessThan(0.002);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

test('the Bass machine: a project from before it opens with an empty Bass lane; File → New empties it; slots keep their own', async ({ page }) => {
	await showKey(page, 'Bass').click();
	await turnOnPads(page, [0, 5]);
	// Pattern B: Bass empty; back to A: its two steps
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(0);
	await pads(page).nth(3).click();
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await expect(railRow(page, 'Bass').locator('.mr-cells i.on')).toHaveCount(2);
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await expect(railRow(page, 'Bass').locator('.mr-cells i.on')).toHaveCount(1);

	await importChanged(page, 'Before Bass', (d) => { delete d.bass; d.patterns.slots = d.patterns.slots.map((s: any) => s && { tracks: s.tracks.filter((t: any) => t.machine === 'rhythm') }); });
	await expect(railRow(page, 'Bass').locator('.mr-cells i.on')).toHaveCount(0);
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await expect(railRow(page, 'Bass').locator('.mr-cells i.on')).toHaveCount(0);
});

// The Bass machine END

// The rail's mixer (the plan's item 4, part 2a) START

// Bass on steps 1, 5, 9 and 13 (and Rhythm on 1 and 9), a sound that rings, the reverb on
async function importBassMix(page: Page, id: string, change: (d: any) => void = () => {}) {
	await importChanged(page, id, (d) => {
		const n = 16;
		const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
		lane.steps = lane.steps.map((_: boolean, i: number) => i === 0 || i === 8);
		d.bass = {
			sound: { wave: 'saw', sub: 0.5, cutoff: 600, resonance: 0.3, envAmount: 2, decayMs: 300, accent: 0.6, slideMs: 60 },
			muted: false, level: 0.8, pedals: 1,
			lane: {
				steps: Array.from({ length: n }, (_, i) => i % 4 === 0), velocities: Array(n).fill(1), pitches: Array(n).fill(55),
				accents: Array(n).fill(false), slides: Array(n).fill(false), ties: Array(n).fill(false),
			},
		};
		d.fx.reverb = { ...d.fx.reverb, enabled: true, mix: 0.6, decay: 1.5 };
		change(d);
	});
}

test('the rail mixer: each machine has a meter that lights while it plays, and Pedals; saved, an undo step', async ({ page }) => {
	await importBassMix(page, 'Mixer');
	await expect(page.locator('.mr-heads')).toContainText('Pedals');
	const meter = (name: string) => railRow(page, name).getByRole('meter', { name: `${name} level meter` });
	await openPart(page, 'Song');
	await expect(meter('Bass')).toHaveAttribute('aria-valuenow', '0');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(async () => Number(await meter('Bass').getAttribute('aria-valuenow')), { timeout: 3000 }).toBeGreaterThan(2);
	await expect.poll(async () => Number(await meter('Synth').getAttribute('aria-valuenow')), { timeout: 3000 }).toBeGreaterThan(0);
	// Muted, its meter goes dark
	await railRow(page, 'Bass').getByRole('switch', { name: 'Bass on' }).click();
	await expect.poll(async () => Number(await meter('Bass').getAttribute('aria-valuenow')), { timeout: 4000 }).toBe(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await railRow(page, 'Bass').getByRole('switch', { name: 'Bass on' }).click();
	await page.waitForTimeout(SETTLED);

	// Pedals: Home turns it to none
	const pedals = page.getByRole('slider', { name: 'Bass into the pedals' });
	await expect(pedals).toHaveAttribute('aria-valuenow', '1');
	await pedals.focus();
	await page.keyboard.press('Home');
	await pedals.blur();
	await page.waitForTimeout(SETTLED);
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(saved.bass.pedals).toBe(0);
	expect(saved.mixer.rhythm.pedals).toBe(1);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(pedals).toHaveAttribute('aria-valuenow', '1');
});

test('the rail mixer: Pedals at none keeps a machine out of the reverb; machine stems add up to the mix; Bass in the MIDI file', async ({ page }) => {
	await setTempo(page, 120);
	// Rhythm all through the pedals, Bass none of it
	await importBassMix(page, 'Machines', (d) => { d.bass.pedals = 0; });
	const zip = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, machineStems: true, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const f = (part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	expect(Object.keys(files).filter((k) => k.endsWith('.wav')).map((k) => k.split('_').at(-1)).sort())
		.toEqual(['bass.wav', 'dry.wav', 'mix.wav', 'reverb.wav', 'synth.wav']);
	// The machine stems add up to the mix, sample for sample
	for (const ch of [0, 1]) {
		const mix = wavSamples(f('mix'), ch).samples;
		const [r, b] = ['synth', 'bass'].map((p) => wavSamples(f(p), ch).samples);
		let worst = 0;
		for (let i = 0; i < mix.length; i++) worst = Math.max(worst, Math.abs(r[i] + b[i] - mix[i]));
		expect(worst, `channel ${ch}`).toBeLessThan(1e-3);
		expect(r.length).toBe(mix.length);
	}
	expect(wavPeak(f('bass'))).toBeGreaterThan(0.05);
	// Bass's stem has no reverb: it's dry after its last note (step 13 starts at 1.5 s, a 0.3 s decay)
	expect(wavWindow(f('bass'), 2.4, 2.9).peak).toBeLessThan(1e-4);
	// ...while Rhythm's rings into the reverb after its last hit
	expect(wavWindow(f('synth'), 1.9, 2.4).peak).toBeGreaterThan(1e-3);

	// The MIDI file has Bass's four notes on channel 2
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	let bassOns = 0;
	for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x91 && midi[i + 1] === 33) bassOns++;
	expect(bassOns).toBe(4);
});

// FX and Solo per machine (the plan's item 12): two caps on each rail row
test('FX and Solo: caps on each rail row; saved, one undo step each, File → New puts them back', async ({ page }) => {
	await importBassMix(page, 'FX and Solo');
	await page.waitForTimeout(SETTLED); // a new project's first moments are its starting point, not an undo step
	const fx = (name: string) => railRow(page, name).getByRole('switch', { name: `${name} FX` });
	const solo = (name: string) => railRow(page, name).getByRole('switch', { name: `Solo ${name}` });
	for (const name of ['Synth', 'Bass', 'Drums', 'Drift']) {
		await openPart(page, 'Song');
		await expect(fx(name)).toHaveAttribute('aria-checked', 'true');
		await expect(solo(name)).toHaveAttribute('aria-checked', 'false');
	}
	// The caps don't pick the row (as the LED and the knobs don't)
	await fx('Bass').click();
	await expect(fx('Bass')).toHaveAttribute('aria-checked', 'false');
	await expect(showKey(page, 'Bass')).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(SETTLED);
	await solo('Drums').click();
	await expect(solo('Drums')).toHaveAttribute('aria-checked', 'true');
	// The others dim
	await expect(railRow(page, 'Synth')).toHaveClass(/is-soloed-out/);
	await expect(railRow(page, 'Drums')).not.toHaveClass(/is-soloed-out/);
	await page.waitForTimeout(SETTLED);
	const saved = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(saved.mixer.fx).toEqual({ rhythm: true, bass: false, drums: true, drift: true });
	expect(saved.mixer.solo).toEqual({ rhythm: false, bass: false, drums: true, drift: false });
	// One undo step each
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(solo('Drums')).toHaveAttribute('aria-checked', 'false');
	await expect(fx('Bass')).toHaveAttribute('aria-checked', 'false');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(fx('Bass')).toHaveAttribute('aria-checked', 'true');
	// File → New: FX on, nothing soloed
	await fx('Synth').click();
	await solo('Bass').click();
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(fx('Synth')).toHaveAttribute('aria-checked', 'true');
	await expect(solo('Bass')).toHaveAttribute('aria-checked', 'false');
	await expect(railRow(page, 'Synth')).not.toHaveClass(/is-soloed-out/);
});

test('FX off plays a machine dry, round every pedal; Solo leaves the others out, live, in the export and the MIDI file', async ({ page }) => {
	await setTempo(page, 120);
	// Rhythm (steps 1 and 9) and Bass (every beat) through a big reverb; the lo-fi pedal on too
	const files = async (id: string, mixer: any) => {
		await importBassMix(page, id, (d) => {
			d.fx.tape = { enabled: true, age: 0.6, wobble: 0, mode: 'tape' };
			d.mixer = { rhythm: { pedals: 1 }, ...mixer };
		});
		const zip = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: true, machineStems: true, midi: true, oneShot: false, normalize: false });
		const all = unzip(zip.bytes);
		return (part: string) => all[Object.keys(all).find((k) => k.endsWith(part))!];
	};
	// FX on: Rhythm's stem rings into the reverb after its last hit (step 9 at 1 s; its 0.42 s
	// decay is over by 1.5 s), and the lo-fi pedal's hiss is in it
	const wet = await files('FX on', {});
	expect(wavWindow(wet('_synth.wav'), 1.9, 2.4).peak).toBeGreaterThan(1e-3);
	// FX off: Rhythm is dry, its stem silent after its last note; Bass still rings
	const dryF = await files('FX off', { fx: { rhythm: false } });
	expect(wavPeak(dryF('_synth.wav'))).toBeGreaterThan(0.02);
	expect(wavWindow(dryF('_synth.wav'), 1.9, 2.4).peak).toBeLessThan(1e-4);
	expect(wavWindow(dryF('_bass.wav'), 2.4, 2.9).peak).toBeGreaterThan(1e-3);
	// The machine stems still add up to the mix (the lo-fi pedal bends the sum: nearly)
	for (const ch of [0, 1]) {
		const mix = wavSamples(dryF('_mix.wav'), ch).samples;
		const [r, b] = ['_synth.wav', '_bass.wav'].map((p) => wavSamples(dryF(p), ch).samples);
		let worst = 0;
		for (let i = 0; i < mix.length; i++) worst = Math.max(worst, Math.abs(r[i] + b[i] - mix[i]));
		expect(worst, `channel ${ch}`).toBeLessThan(0.05);
	}

	// Bass soloed: Rhythm is left out of the mix and the MIDI file; Bass's notes are there
	const soloF = await files('Solo Bass', { solo: { bass: true } });
	const midi = soloF('.mid');
	let rhythmOns = 0, bassOns = 0;
	for (let i = 0; i < midi.length - 2; i++) {
		if (midi[i] === 0x90 && midi[i + 2] > 0) rhythmOns++;
		if (midi[i] === 0x91 && midi[i + 1] === 33) bassOns++;
	}
	expect(rhythmOns).toBe(0);
	expect(bassOns).toBe(4);
	const mix = wavSamples(soloF('_mix.wav'), 0).samples, bassOnly = wavSamples(soloF('_bass.wav'), 0).samples;
	let diff = 0;
	for (let i = 0; i < mix.length; i++) diff = Math.max(diff, Math.abs(mix[i] - bassOnly[i]));
	expect(diff).toBeLessThan(0.05);

	// Live: Drums soloed (its rows empty), nothing is heard; unsoloed, Rhythm and Bass play
	await importBassMix(page, 'Solo live', (d) => {
		d.fx.tape = { ...d.fx.tape, enabled: false }; // its hiss plays while the sequencer does
		d.mixer = { rhythm: { pedals: 1 }, solo: { drums: true } };
	});
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	expect(await page.evaluate(() => (window as any).__swingOver(1200) as Promise<number>)).toBeLessThan(0.01);
	await openPart(page, 'Song');
	await railRow(page, 'Drums').getByRole('switch', { name: 'Solo Drums' }).click();
	expect(await page.evaluate(() => (window as any).__swingOver(1200) as Promise<number>)).toBeGreaterThan(0.05);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

// The rail's mixer END

// The Bass machine, part 2b START

test('Bass sounds and patterns: the headers\' steppers are Bass\'s while Bass is shown; named, the dice, one undo step', async ({ page }) => {
	const sounds = page.getByRole('group', { name: 'Sound presets · Bass', exact: true });
	const patterns = page.getByRole('group', { name: 'Pattern presets · Bass', exact: true });
	await expect(soundsBox(page)).toBeVisible();
	await showKey(page, 'Bass').click();
	await expect(soundsBox(page)).toHaveCount(0);
	await expect(sounds).toBeVisible();
	await page.waitForTimeout(SETTLED);

	await pick(sounds, 'Acid');
	await expect(shown(sounds)).toHaveText('Acid');
	await expect(page.getByRole('slider', { name: 'Reso', exact: true })).toHaveAttribute('aria-valuenow', '0.85');
	await pick(patterns, 'Squelch');
	await expect(shown(patterns)).toHaveText('Squelch');
	await expect(railRow(page, 'Bass').locator('.mr-cells i.on')).toHaveCount(13);
	// Rhythm's pattern stayed empty
	await expect(railRow(page, 'Synth').locator('.mr-cells i.on')).toHaveCount(0);
	await page.waitForTimeout(SETTLED);
	// A knob turned: no preset named
	const cutoff = page.getByRole('slider', { name: 'Cutoff', exact: true }).first();
	await cutoff.focus();
	await page.keyboard.press('ArrowUp');
	await cutoff.blur();
	await expect(shown(sounds)).toHaveText('—');
	await page.waitForTimeout(SETTLED);
	// Undo: Acid again
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(shown(sounds)).toHaveText('Acid');

	// The dice: a new pattern and sound, "Rolled"
	await page.getByRole('button', { name: 'Random Bass pattern' }).click();
	await expect(shown(patterns)).toHaveText('Rolled');
	await page.getByRole('button', { name: 'Random Bass sound' }).click();
	await expect(shown(sounds)).toHaveText('Rolled');

	// Back to Rhythm: its steppers, which no dice rolled
	await showKey(page, 'Synth').click();
	await expect(soundsBox(page)).toBeVisible();
	await expect(shown(soundsBox(page))).not.toHaveText('Rolled');
});

test('Pattern Tools and Generate edit the machine shown: Bass\'s steps, its notes in its range', async ({ page }) => {
	await turnOnPads(page, [0, 4]); // Rhythm
	await showKey(page, 'Bass').click();
	await pick(page.getByRole('group', { name: 'Pattern presets · Bass', exact: true }), 'Walk');
	await page.waitForTimeout(SETTLED);
	const bass = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const before = (await bass()).bass.lane;

	// Shift later: Bass's lists move a step, its slide too; Rhythm's don't
	await openPart(page, 'Compose');
	await page.getByRole('button', { name: 'Shift later' }).click();
	await page.waitForTimeout(SETTLED);
	const after = await bass();
	expect(after.bass.lane.steps).toEqual([before.steps[15], ...before.steps.slice(0, 15)]);
	expect(after.bass.lane.slides).toEqual([before.slides[15], ...before.slides.slice(0, 15)]);
	expect(after.instruments.find((i: any) => i.name === 'synth-voice').steps.slice(0, 5)).toEqual([true, false, false, false, true]);

	// Step Fills' All turns every Bass step on
	await page.locator('.module.pattern-tools, .pattern-tools').first().getByRole('button', { name: 'All', exact: true }).click();
	await expect(railRow(page, 'Bass').locator('.mr-cells i.on')).toHaveCount(16);

	// Generate: new notes for Bass's pads, every one within 30–250 Hz
	const card = page.locator('.module.melody');
	await card.getByRole('button', { name: 'Generate melody' }).click();
	await page.waitForTimeout(SETTLED);
	const gen = await bass();
	expect(gen.bass.lane.pitches.every((hz: number) => hz >= 30 && hz <= 250)).toBe(true);
	// Narrow is two octaves down for Bass: its notes sit low (under 130 Hz), not at the top of its range
	expect(Math.max(...gen.bass.lane.pitches)).toBeLessThan(130);
	expect(new Set(gen.bass.lane.pitches.map((hz: number) => Math.round(hz))).size).toBeGreaterThan(1);
	expect(gen.instruments.find((i: any) => i.name === 'synth-voice').pitches.every((hz: number) => hz >= 100)).toBe(true);
});

// The Bass machine, part 2b END

// The Drums machine START

// A project with the Drums machine's rows set: `on[k]` the steps that are on in row k
async function importDrums(page: Page, id: string, on: number[][], change: (d: any) => void = () => { }) {
	await importChanged(page, id, (d) => {
		d.drums.lane.rows = on.map((steps) => ({
			steps: Array.from({ length: 16 }, (_, i) => steps.includes(i)), velocities: Array(16).fill(1),
		}));
		change(d);
	});
}

test('the Drums machine: four rows on the pads; steps, velocity by dragging, mutes, the picked row for Pattern Tools; saved, one undo step each', async ({ page }) => {
	await showKey(page, 'Drums').click();
	await expect(page.locator('.step-card .ds-head b')).toHaveText('Drums');
	// (each step's ⋮ is named "Kick, step 3: settings", item 34)
	for (const n of ['Kick', 'Snare', 'Tom', 'Hat']) await expect(page.getByRole('group', { name: `${n} steps` }).getByRole('button', { name: /, step \d+$/ })).toHaveCount(16);
	await expect(page.getByRole('group', { name: 'Repeats brush' })).toHaveCount(0);
	// The presets are Drums' kits and patterns (the item's part 2)
	await expect(page.getByRole('group', { name: 'Sound presets · Synth' })).toHaveCount(0);
	await expect(page.getByRole('group', { name: 'Sound presets · Drums' })).toBeVisible();
	// The Melody Maker has nothing to do here; Pattern Tools' octave arrows neither
	await openPart(page, 'Compose');
	await expect(page.getByText('The Melody Maker works on Synth and Bass')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Octave up' }).first()).toBeDisabled();
	await page.waitForTimeout(SETTLED);

	const step = (row: string, i: number) => page.getByRole('button', { name: `${row}, step ${i}`, exact: true });
	await step('Kick', 1).click();
	await step('Kick', 9).click();
	await step('Snare', 5).click();
	await expect(step('Kick', 1)).toHaveAttribute('aria-pressed', 'true');
	// The rail's Drums row shows them, stacked (Kick on top)
	await openPart(page, 'Song');
	await expect(railRow(page, 'Drums').locator('.mr-stack').nth(0).locator('b').first()).toHaveAttribute('style', /background/);
	await expect(railRow(page, 'Drums').locator('.mr-stack').nth(4).locator('b').nth(1)).toHaveAttribute('style', /background/);
	// Rhythm's pads stayed off
	await page.waitForTimeout(SETTLED);

	// A lit step dragged down: softer
	const box = (await step('Kick', 9).boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 30, { steps: 5 });
	await page.mouse.up();
	await expect(step('Kick', 9)).toHaveAttribute('title', /50%/);
	await expect(step('Kick', 9)).toHaveAttribute('aria-pressed', 'true'); // a drag doesn't toggle
	await page.waitForTimeout(SETTLED);

	// Pick the Snare row: Step Fills work on it, Shift moves every row
	await page.getByRole('button', { name: 'Pick Snare' }).click();
	await openPart(page, 'Compose');
	await expect(page.getByRole('heading', { name: 'Pattern Tools · Snare' })).toBeVisible();
	await page.getByRole('button', { name: 'Every 4', exact: true }).click();
	for (const i of [1, 5, 9, 13]) await expect(step('Snare', i)).toHaveAttribute('aria-pressed', 'true');
	await expect(step('Kick', 5)).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Shift later' }).click();
	await expect(step('Kick', 2)).toHaveAttribute('aria-pressed', 'true');
	await expect(step('Snare', 2)).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	// Undo: back one step at a time
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(step('Kick', 1)).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(step('Snare', 9)).toHaveAttribute('aria-pressed', 'false');

	// A slot's LED mutes it; the rail's mutes the machine
	await page.getByRole('group', { name: 'Hat steps' }).getByRole('switch', { name: 'Hat on' }).click();
	await openPart(page, 'Song');
	await railRow(page, 'Drums').getByRole('switch', { name: 'Drums on' }).click();
	await openPart(page, 'Sound');
	await page.getByRole('slider', { name: 'Hat tune' }).focus();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp');
	await page.waitForTimeout(SETTLED);

	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drums.muted).toBe(true);
	expect(data.drums.slots[3]).toMatchObject({ sound: 'kit:closed', muted: true, tune: 2 });
	expect(data.drums.lane.rows[0].steps.map((s: boolean, i: number) => (s ? i : -1)).filter((i: number) => i >= 0)).toEqual([0, 8]);
	expect(data.drums.lane.rows[0].velocities[8]).toBeCloseTo(0.5, 1);
	// Pattern A's Drums track is the rows
	expect(data.patterns.slots[0].tracks.find((t: any) => t.machine === 'drums').rows[1].steps[4]).toBe(true);

	// Pattern B has its own (empty) rows; back to A brings them back
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await expect(step('Kick', 1)).toHaveAttribute('aria-pressed', 'false');
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await expect(step('Kick', 1)).toHaveAttribute('aria-pressed', 'true');

	// File → New: the kit again, empty rows
	await chooseFromFileMenu(page, 'New');
	await showKey(page, 'Drums').click();
	await expect(step('Kick', 1)).toHaveAttribute('aria-pressed', 'false');
	await expect(page.getByRole('group', { name: 'Hat steps' }).getByRole('switch', { name: 'Hat on' })).toHaveAttribute('aria-checked', 'true');
});

test('the Drums machine plays: the kit at its steps in the export, its stem and MIDI channel 10; live, muted from the rail; a picture plays its hit', async ({ page }) => {
	await setTempo(page, 120); // a step is 0.125 s
	await importDrums(page, 'Drums alone', [[0, 8], [4], [], []]);
	const zip = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: false, machineStems: true, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const f = (part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	expect(Object.keys(files).filter((k) => k.endsWith('.wav')).map((k) => k.split('_').at(-1)).sort()).toEqual(['drums.wav', 'mix.wav', 'synth.wav']);
	const mix = f('mix');
	// The kick on step 1, the snare on step 5 (0.5 s), the kick again on step 9 (1 s); quiet between
	expect(wavWindow(mix, 0, 0.05).peak).toBeGreaterThan(0.2);
	expect(wavWindow(mix, 0.4, 0.49).peak).toBeLessThan(0.02);
	expect(wavWindow(mix, 0.5, 0.56).peak).toBeGreaterThan(0.1);
	expect(wavWindow(mix, 0.75, 0.99).peak).toBeLessThan(0.02);
	expect(wavWindow(mix, 1, 1.05).peak).toBeGreaterThan(0.2);
	// The drums stem is all of it (Rhythm has no step on)
	const d = wavSamples(f('drums')).samples, m = wavSamples(mix).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(d[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
	// The MIDI file: the kicks and the snare on channel 10 (General MIDI's 36 and 38)
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	const ons = (note: number) => { let c = 0; for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x99 && midi[i + 1] === note && midi[i + 2] > 0) c++; return c; };
	expect([ons(36), ons(38)]).toEqual([2, 1]);

	// Live: it plays; the rail's LED mutes it
	await showKey(page, 'Drums').click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(1100) as Promise<number>)).toBeGreaterThan(0.05);
	await openPart(page, 'Song');
	await railRow(page, 'Drums').getByRole('switch', { name: 'Drums on' }).click();
	await page.waitForTimeout(500);
	expect(await page.evaluate(() => (window as any).__swingOver(800) as Promise<number>)).toBeLessThan(0.002);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await railRow(page, 'Drums').getByRole('switch', { name: 'Drums on' }).click();

	// Stopped, a click on a slot's picture plays its hit, and one of the shelf's sounds too
	await page.waitForTimeout(500);
	await openPart(page, 'Sound');
	await page.getByRole('button', { name: 'Hear slot 1: Kick' }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(300) as Promise<number>)).toBeGreaterThan(0.05);
	await page.waitForTimeout(500);
	await page.getByRole('button', { name: 'Hear Hat', exact: true }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(200) as Promise<number>)).toBeGreaterThan(0.02);
});

// --- Drum variations (the plan's item 34) ------------------------------------------------------

test("item 34: a Drums step's variations: the brushes along a row, its pop-up (⋮ or right-click), saved per slot, an undo step", async ({ page }) => {
	await showKey(page, 'Drums').click();
	await page.waitForTimeout(SETTLED);
	const cell = (n: string, i: number) => page.getByRole('button', { name: `${n}, step ${i}`, exact: true });
	const box = async (n: string, i: number) => (await cell(n, i).boundingBox())!;
	// ×3 along the hat row: steps 5–7 get three hits each and come on
	await page.getByRole('button', { name: 'Drum repeats brush ×3' }).click();
	await expect(page.locator('.brush-note')).toContainText('Painting ×3 repeats');
	const a = await box('Hat', 5), z = await box('Hat', 7);
	await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
	await page.mouse.down();
	await page.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 8 });
	await page.mouse.up();
	for (const i of [5, 6, 7]) {
		await expect(cell('Hat', i)).toHaveAttribute('aria-pressed', 'true');
		await expect(cell('Hat', i).locator('.dm-x')).toHaveText('×3');
	}
	await expect(cell('Snare', 6).locator('.dm-x')).toHaveCount(0); // it stays in its row
	// A step that has it already: the brush takes it off (and the step stays on)
	await cell('Hat', 7).click();
	await expect(cell('Hat', 7).locator('.dm-x')).toHaveCount(0);
	await expect(cell('Hat', 7)).toHaveAttribute('aria-pressed', 'true');
	// Ghost: a dashed outline and specks (it plays half the time)
	await page.getByRole('button', { name: 'Ghost brush' }).click();
	await expect(page.getByRole('button', { name: 'Drum repeats brush ×3' })).toHaveAttribute('aria-pressed', 'false');
	await cell('Snare', 9).click();
	await expect(cell('Snare', 9).locator('.dm-ghost')).toHaveCount(1);
	await expect(cell('Snare', 9).locator('.dm-specks')).toHaveCount(1);
	// Esc puts the brush down: a click toggles a step again
	await page.keyboard.press('Escape');
	await expect(page.getByRole('button', { name: 'Ghost brush' })).toHaveAttribute('aria-pressed', 'false');
	await cell('Kick', 1).click();
	await expect(cell('Kick', 1)).toHaveAttribute('aria-pressed', 'true');

	// The step's ⋮, shown while the mouse is over it, opens its pop-up under the step
	await page.mouse.move(5, 5);
	await expect(page.getByRole('button', { name: 'Kick, step 1: settings' })).toHaveCSS('opacity', '0');
	await cell('Kick', 1).hover();
	await page.getByRole('button', { name: 'Kick, step 1: settings' }).click();
	const pop = page.locator('.pad-popover');
	await expect(pop).toContainText('Kick · step 1');
	expect((await pop.boundingBox())!.y).toBeGreaterThan((await box('Kick', 1)).y + (await box('Kick', 1)).height);
	await expect(pop.getByRole('button', { name: 'Hear the step' })).toBeVisible();
	await pop.getByRole('button', { name: 'The 1st bar of every 4' }).click();
	await expect(cell('Kick', 1).locator('.dm-bars i')).toHaveCount(4);
	await expect(cell('Kick', 1).locator('.dm-bars i.lit')).toHaveCount(1);
	await pop.getByRole('group', { name: 'Chance' }).getByRole('button', { name: '75%' }).click();
	await expect(cell('Kick', 1).locator('.dm-specks')).toHaveCount(1);
	await expect(pop).toContainText('75% of the time');
	// Ghost greys Chance out (a ghost plays half the time)
	await pop.getByRole('button', { name: 'Ghost', exact: true }).click();
	await expect(pop.getByRole('group', { name: 'Chance' }).getByRole('button', { name: '50%' })).toBeDisabled();
	await pop.getByRole('button', { name: 'Ghost', exact: true }).click();
	await page.keyboard.press('Escape');
	await expect(pop).toHaveCount(0);
	await page.waitForTimeout(SETTLED);

	// A right-click on a step that's off opens it too; a change turns it on
	await cell('Tom', 3).click({ button: 'right' });
	await expect(pop).toContainText('Tom · step 3');
	await pop.getByRole('group', { name: 'Repeats' }).getByRole('button', { name: '×2' }).click();
	await expect(cell('Tom', 3)).toHaveAttribute('aria-pressed', 'true');
	await expect(cell('Tom', 3).locator('.dm-x')).toHaveText('×2');
	await page.keyboard.press('Escape');
	await page.waitForTimeout(SETTLED);

	// Saved with the rows, and in the pattern slot; a list that nothing uses isn't saved
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const rows = data.drums.lane.rows;
	expect(rows[3].repeats.slice(4, 7)).toEqual([3, 3, 1]);
	expect(rows[1].ghosts[8]).toBe(true);
	expect([rows[0].every[0], rows[0].chances[0], rows[0].ghosts]).toEqual(['1/4', 75, undefined]);
	expect([rows[2].repeats[2], rows[2].chances]).toEqual([2, undefined]);
	const track = data.patterns.slots[data.patterns.current].tracks.find((t: any) => t.machine === 'drums');
	expect(track.rows[0].every[0]).toBe('1/4');

	// One undo step: Tom's ×2 goes, and its step with it
	await page.keyboard.press('Control+z');
	await expect(cell('Tom', 3)).toHaveAttribute('aria-pressed', 'false');
	await expect(cell('Kick', 1).locator('.dm-bars i')).toHaveCount(4);

	// Another pattern slot: its own rows, without them; back to A, they're there
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await expect(page.locator('.drum-pads .dm-x, .drum-pads .dm-ghost')).toHaveCount(0);
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await expect(cell('Hat', 5).locator('.dm-x')).toHaveText('×3');

	// Shift moves a step's variations with it
	await openPart(page, 'Compose');
	await page.getByRole('button', { name: 'Shift later' }).click();
	await expect(cell('Hat', 6).locator('.dm-x')).toHaveText('×3');
	await expect(cell('Kick', 2).locator('.dm-bars i')).toHaveCount(4);
});

test('item 34: drum variations in the export and live: repeats, the 4th bar of 4, a chance and a ghost, the same in the mix, the stem and the MIDI file', async ({ page }) => {
	await setTempo(page, 120); // a step is 0.125 s, a bar 2 s
	// Kick: step 1 on the 4th bar of every 4; Snare: step 5 half the time; Tom: step 9 a ghost; Hat: step 13 ×3
	await importDrums(page, 'Drum variations', [[0], [4], [8], [12]], (d) => {
		const r = d.drums.lane.rows;
		r[0].every = Array(16).fill('all'); r[0].every[0] = '4/4';
		r[1].chances = Array(16).fill(100); r[1].chances[4] = 50;
		r[2].ghosts = Array(16).fill(false); r[2].ghosts[8] = true;
		r[3].repeats = Array(16).fill(1); r[3].repeats[12] = 3;
	});
	const zip = await exportAudio(page, { bars: 4, ending: 'Loop', mix: true, stems: false, machineStems: true, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const f = (part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	// The MIDI file's drum notes: [note, tick, velocity]
	const notes: [number, number, number][] = [];
	{
		let i = 14 + 8, tick = 0, status = 0;
		const vlq = () => { let v = 0, b = 0; do { b = midi[i++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
		while (i < midi.length) {
			tick += vlq();
			if (midi[i] & 0x80) status = midi[i++];
			if (status === 0xff) { i++; const len = vlq(); i += len; continue; }
			const a = midi[i++], b = (status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 0 : midi[i++];
			if (status === 0x99 && b > 0) notes.push([a, tick, b]);
		}
	}
	const T = 120; // ticks a step (480 a quarter)
	const of = (note: number) => notes.filter((n) => n[0] === note);
	// The kick only on bar 4's first step
	expect(of(36).map((n) => n[1])).toEqual([3 * 16 * T]);
	// The hat's three hits a step, every bar
	expect(of(42).map((n) => n[1])).toEqual([0, 1, 2, 3].flatMap((b) => [0, 40, 80].map((t) => (b * 16 + 12) * T + t)));
	// The snare half the time and the ghost (at 30 %) half the time: the bars the rolls give
	const snareBars = [0, 1, 2, 3].filter((b) => drumStepPlays({ ...drumRow(16), chances: Object.assign(Array(16).fill(100), { 4: 50 }) } as any, 4, 1, b));
	const ghostBars = [0, 1, 2, 3].filter((b) => drumStepPlays({ ...drumRow(16), ghosts: Object.assign(Array(16).fill(false), { 8: true }) } as any, 8, 2, b));
	expect(of(38).map((n) => n[1])).toEqual(snareBars.map((b) => (b * 16 + 4) * T));
	expect(of(45).map((n) => [n[1], n[2]])).toEqual(ghostBars.map((b) => [(b * 16 + 8) * T, 38]));
	expect(snareBars.length).toBeGreaterThan(0);
	expect(snareBars.length).toBeLessThan(4); // (the rolls of these four bars, fixed)

	// The mix plays the same: the kick at 6 s only, the snare in its bars only
	const mix = f('mix');
	for (const b of [0, 1, 2]) expect(wavWindow(mix, b * 2, b * 2 + 0.04).peak, `bar ${b + 1}'s step 1`).toBeLessThan(0.02);
	expect(wavWindow(mix, 6, 6.04).peak).toBeGreaterThan(0.2);
	for (const b of [0, 1, 2, 3]) {
		const p = wavWindow(mix, b * 2 + 0.5, b * 2 + 0.54).peak;
		if (snareBars.includes(b)) expect(p, `the snare in bar ${b + 1}`).toBeGreaterThan(0.05);
		else expect(p, `no snare in bar ${b + 1}`).toBeLessThan(0.02);
	}
	// The drums stem is all of it (nothing else plays), so it plays the same rolls
	const d = wavSamples(f('drums')).samples, m = wavSamples(mix).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(d[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);

	// Live: the hat's three hits a step, the kick only in bar 4 (bars counted from Play)
	await page.evaluate(() => {
		const w = window as any;
		w.__drumHits = [];
		const orig = AudioBufferSourceNode.prototype.start;
		AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, when = 0, ...rest: any[]) {
			if (this.context instanceof AudioContext && this.buffer) w.__drumHits.push({ when, dur: this.buffer.duration });
			return (orig as any).call(this, when, ...rest);
		};
	});
	await setTempo(page, 300); // a bar 0.8 s
	await showKey(page, 'Drums').click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(3600); // four bars and a bit
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const hits = (await page.evaluate(() => (window as any).__drumHits as { when: number; dur: number }[])).sort((a, b) => a.when - b.when);
	// The hat's three hits, 1/60 s apart (the only ×3), are on bar 1's step 13: they time the rest
	const k = hits.findIndex((h, i) => i + 2 < hits.length && Math.abs(hits[i + 1].when - h.when - 0.05 / 3) < 0.001 && Math.abs(hits[i + 2].when - hits[i + 1].when - 0.05 / 3) < 0.001);
	expect(k).toBeGreaterThanOrEqual(0);
	const t0 = hits[k].when - 12 * 0.05;
	const at = (bar: number, step: number) => hits.filter((h) => Math.abs(h.when - t0 - (bar * 16 + step) * 0.05) < 0.002).length;
	// Step 1: nothing until bar 4 (the kick is the only hit on a step 1); the hat's three every bar
	expect([0, 1, 2, 3].map((b) => at(b, 0))).toEqual([0, 0, 0, 1]);
	expect([0, 1, 2, 3].map((b) => at(b, 12))).toEqual([1, 1, 1, 1]);
	// The snare and the ghost in the bars their rolls give, as exported
	expect([0, 1, 2, 3].filter((b) => at(b, 4))).toEqual(snareBars);
	expect([0, 1, 2, 3].filter((b) => at(b, 8))).toEqual(ghostBars);
});

// PR 135 (the plan's item 17): the kit's new sounds (recipes of their own, picked by ear), Tom
// and Hat in the factory slots, Sub and Dub in Tight's and Click's places; a project saved with
// the first kit keeps its Metal and old Hat, which still play and export
test('PR 135: the new kit sounds, Tom and Hat in a fresh kit, the Sub and Dub kits; a project with the first kit\'s Metal and Hat keeps them', async ({ page }) => {
	await showKey(page, 'Drums').click();
	await expect(page.getByRole('button', { name: 'Hear slot 3: Tom' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Hear slot 4: Hat' })).toBeVisible();
	const kits = page.getByRole('group', { name: 'Sound presets · Drums' });
	await kits.getByRole('button', { name: /^Sound: / }).click();
	await expect(kits.getByRole('option')).toHaveText(['Kit', 'Sub', 'Deep', 'Tin', 'Boom', 'Dub']);
	await page.keyboard.press('Escape');
	await pick(kits, 'Sub');
	for (const [k, n] of [[1, 'Sub'], [2, 'Clap'], [3, 'Open hat'], [4, 'Hat']]) await expect(page.getByRole('button', { name: `Hear slot ${k}: ${n}` })).toBeVisible();
	await pick(kits, 'Dub');
	for (const [k, n] of [[1, 'Round'], [2, 'Rim'], [3, 'Tom'], [4, 'Shaker']]) await expect(page.getByRole('button', { name: `Hear slot ${k}: ${n}` })).toBeVisible();
	// Every new sound on the shelf is heard
	for (const n of ['Sub', 'Sub click', 'Round', 'Clap', 'Rim', 'Tom', 'Conga', 'Wood', 'Shaker', 'Hat', 'Open hat']) {
		await page.waitForTimeout(250);
		await page.getByRole('button', { name: `Hear ${n}`, exact: true }).click();
		expect(await page.evaluate(() => (window as any).__peakOver(200) as Promise<number>), n).toBeGreaterThan(0.02);
	}

	// A project saved with the first kit: its slots name 'kit:metal' and 'kit:hat', which stay
	await setTempo(page, 120);
	await importDrums(page, 'First kit', [[], [], [0], [4]], (d) => {
		d.drums.slots[2].sound = 'kit:metal';
		d.drums.slots[3].sound = 'kit:hat';
	});
	await showKey(page, 'Drums').click();
	await expect(page.getByRole('button', { name: 'Hear slot 3: Metal' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Hear slot 4: Tin hat' })).toBeVisible();
	const zip = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: false, machineStems: false, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const mix = files[Object.keys(files).find((k) => k.endsWith('_mix.wav'))!];
	expect(wavWindow(mix, 0, 0.05).peak).toBeGreaterThan(0.05); // the Metal on step 1
	expect(wavWindow(mix, 0.5, 0.55).peak).toBeGreaterThan(0.05); // the old Hat on step 5
	// The MIDI file: the Metal as a cowbell (56), the old Hat as a closed hi-hat (42)
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	const ons = (note: number) => { let c = 0; for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x99 && midi[i + 1] === note && midi[i + 2] > 0) c++; return c; };
	expect([ons(56), ons(42)]).toEqual([1, 1]);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drums.slots.slice(2).map((sl: any) => sl.sound)).toEqual(['kit:metal', 'kit:hat']);

	// The plan's item 29: Metal and Tin hat are no longer offered (not on the shelf, not in a slot's
	// list), the shelf is a row per kind, and a click on a slot's name opens the list
	await expect(page.getByRole('button', { name: 'Hear Metal', exact: true })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Hear Tin hat', exact: true })).toHaveCount(0);
	const chipX = async (n: string) => (await page.getByRole('button', { name: `Hear ${n}`, exact: true }).boundingBox())!;
	const start = async (n: string) => { const b = await chipX(n); return [Math.round(b.x), Math.round(b.y)]; };
	const [kick, snare, tom, hat] = [await start('Kick'), await start('Snare'), await start('Tom'), await start('Hat')];
	// From 1200 px two kinds a row (item 83: the page's width): kicks and snares, toms and cymbals
	expect([snare[1], hat[1], tom[0], hat[0]]).toEqual([kick[1], tom[1], kick[0], snare[0]]);
	expect(tom[1]).toBeGreaterThan(kick[1] + 10);
	// The new sounds: the Pang ends the snares' (five since item 68's Crack: the shelf has a
	// column for each, so it doesn't wrap), Crash and China the cymbals'; each plays
	expect((await start('Pang'))[1]).toBe(snare[1]);
	expect((await chipX('Pang')).x).toBeGreaterThan((await chipX('Rim')).x + 10);
	for (const n of ['Open hat', 'Crash', 'China']) expect((await start(n))[1], n).toBe(hat[1]);
	// Narrower, a row per kind, their first sounds in one column
	await page.setViewportSize({ width: 1024, height: 1200 });
	await openPart(page, 'Sound');
	for (const first of ['Snare', 'Tom', 'Hat']) expect((await start(first))[0], first).toBe((await start('Kick'))[0]);
	expect((await chipX('Snare')).y).toBeGreaterThan((await chipX('Round')).y + 10);
	expect((await start('Pang'))[1]).toBe((await start('Snare'))[1]);
	await page.setViewportSize({ width: 1600, height: 1200 });
	for (const n of ['Crash', 'China', 'Pang']) {
		await page.waitForTimeout(250);
		await page.getByRole('button', { name: `Hear ${n}`, exact: true }).click();
		expect(await page.evaluate(() => (window as any).__peakOver(300) as Promise<number>), n).toBeGreaterThan(0.02);
	}
	// The Sound part keeps its height with the shelf's sounds
	expect(Math.round((await page.locator('.ds-sound').boundingBox())!.height)).toBe(379);
	const name3 = page.getByRole('button', { name: 'Slot 3 sound: Metal' });
	await name3.click();
	const list = page.getByRole('listbox', { name: 'Slot 3 sound' });
	await expect(list).toBeVisible();
	await expect(list.getByRole('option', { name: 'Metal', exact: true })).toHaveCount(0);
	await expect(list.getByRole('option', { name: 'Conga', exact: true })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(list).toHaveCount(0);
	await name3.click();
	await list.getByRole('option', { name: 'Conga', exact: true }).click();
	await expect(list).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Hear slot 3: Conga' })).toBeVisible();
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Hear slot 3: Metal' })).toBeVisible();
});

test('item 68: the Crack beside the Snare, heard, in a slot\'s list and the MIDI file; Snap on a slot (counted) sharpens each hit\'s start in the export, saved, one undo step; a kit or an older project leaves it off', async ({ page }) => {
	await showKey(page, 'Drums').click();
	const chip = async (n: string) => (await page.getByRole('button', { name: `Hear ${n}`, exact: true }).boundingBox())!;
	expect(Math.abs((await chip('Crack')).y - (await chip('Snare')).y)).toBeLessThan(1);
	expect((await chip('Crack')).x).toBeGreaterThan((await chip('Snare')).x + 10);
	expect((await chip('Clap')).x).toBeGreaterThan((await chip('Crack')).x + 10);
	await page.waitForTimeout(250);
	await page.getByRole('button', { name: 'Hear Crack', exact: true }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(300) as Promise<number>)).toBeGreaterThan(0.02);
	// In slot 2's list, after the Snare
	await page.getByRole('button', { name: 'Slot 2 sound: Snare' }).click();
	const list = page.getByRole('listbox', { name: 'Slot 2 sound' });
	const names = await list.getByRole('option').allTextContents();
	expect(names.map((n) => n.trim()).indexOf('Crack')).toBe(names.map((n) => n.trim()).indexOf('Snare') + 1);
	await list.getByRole('option', { name: 'Crack', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Hear slot 2: Crack' })).toBeVisible();
	await page.waitForTimeout(SETTLED);

	// Snap: a toggle on each slot's screen, off to begin with; counted when switched on
	const snap = page.getByRole('switch', { name: 'Slot 2 snap', exact: true });
	await expect(snap).toHaveAttribute('aria-checked', 'false');
	await expect(page.getByRole('switch', { name: /^Slot \d snap$/ })).toHaveCount(4);
	expect(await page.evaluate(() => (window as any).__counted)).not.toContain('tool/snap');
	await snap.click();
	await expect(snap).toHaveAttribute('aria-checked', 'true');
	expect(await page.evaluate(() => (window as any).__counted)).toContain('tool/snap');
	await page.waitForTimeout(SETTLED);
	const slots = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.drums.slots;
	expect((await slots()).map((sl: any) => [sl.sound, sl.snap])).toEqual([['kit:kick', false], ['kit:crack', true], ['kit:tom', false], ['kit:closed', false]]);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(snap).toHaveAttribute('aria-checked', 'false');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Hear slot 2: Snare' })).toBeVisible();

	// The export: the Snare alone on step 1, with Snap and without. With it, its first few
	// milliseconds are louder; since item 79 (Snap evened) the hit is as loud as without: its body
	// from 30 ms on trimmed (about 4 dB on the Snare), its energy over the hit the same
	await setTempo(page, 120);
	const hit = async (on: boolean) => {
		await importDrums(page, on ? 'Snapped' : 'Unsnapped', [[], [0], [], []], (d) => {
			d.drums.pedals = 0;
			d.drums.slots[1] = { ...d.drums.slots[1], sound: 'kit:snare', tune: 0, decay: 1, level: 0.7, snap: on };
		});
		return wavSamples(await exportWav(page));
	};
	const [plain, snapped] = [await hit(false), await hit(true)];
	// The loudest sample from `a` to `b` ms
	const peak = (w: ReturnType<typeof wavSamples>, a: number, b: number) => w.samples.subarray(Math.round((a * w.rate) / 1000), Math.round((b * w.rate) / 1000)).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
	expect(peak(snapped, 0, 4)).toBeGreaterThan(peak(plain, 0, 4) * 1.25);
	expect(peak(snapped, 0, 4)).toBeLessThanOrEqual(0.8915);
	const body = peak(snapped, 40, 150) / peak(plain, 40, 150);
	expect(body).toBeGreaterThan(0.55);
	expect(body).toBeLessThan(0.75);
	expect(peak(plain, 40, 150)).toBeGreaterThan(0.01);
	const energy = (w: ReturnType<typeof wavSamples>) => w.samples.subarray(0, Math.round(0.4 * w.rate)).reduce((t, v) => t + v * v, 0);
	expect(Math.abs(10 * Math.log10(energy(snapped) / energy(plain)))).toBeLessThan(1);

	// A kit puts Snap off, as a project saved before it has it
	await showKey(page, 'Drums').click();
	await expect(page.getByRole('switch', { name: 'Slot 2 snap', exact: true })).toHaveAttribute('aria-checked', 'true');
	await pick(page.getByRole('group', { name: 'Sound presets · Drums' }), 'Deep');
	await expect(page.getByRole('switch', { name: 'Slot 2 snap', exact: true })).toHaveAttribute('aria-checked', 'false');
	await importChanged(page, 'Before Snap', (d) => {
		d.drums.slots = d.drums.slots.map((sl: any) => { const { snap: _, ...rest } = sl; return { ...rest, sound: 'kit:crack' }; });
	});
	await showKey(page, 'Drums').click();
	for (const k of [1, 2, 3, 4]) await expect(page.getByRole('switch', { name: `Slot ${k} snap`, exact: true })).toHaveAttribute('aria-checked', 'false');
	await expect(page.getByRole('button', { name: 'Hear slot 1: Crack' })).toBeVisible();
	// The MIDI file: the Crack as General MIDI's Electric Snare (40)
	await importDrums(page, 'Crack MIDI', [[], [4], [], []], (d) => { d.drums.slots[1].sound = 'kit:crack'; });
	const zip = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: false, machineStems: false, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	let ons = 0;
	for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x99 && midi[i + 1] === 40 && midi[i + 2] > 0) ons++;
	expect(ons).toBe(1);
});

test('Keep as drum: a hit of Rhythm\'s sound on the shelf and in a slot, one undo step; deleted; saved. Bass\'s screen plays its note', async ({ page }) => {
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Keep as drum in slot 4' }).click();
	await expect(page.getByRole('group', { name: 'Keep as drum' })).toContainText('Kept as Kept 1, in Drums slot 4');
	await page.waitForTimeout(SETTLED);
	await showKey(page, 'Drums').click();
	await expect(page.getByRole('button', { name: 'Hear slot 4: Kept 1' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Pick Kept 1' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Hear Kept 1' })).toBeVisible();
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drums.kept).toHaveLength(1);
	expect(data.drums.kept[0]).toMatchObject({ id: 'kept:1', name: 'Kept 1' });
	expect(data.drums.kept[0].data.length).toBeGreaterThan(1000);
	expect(data.drums.slots[3].sound).toBe('kept:1');
	// It plays
	await page.getByRole('button', { name: 'Hear slot 4: Kept 1' }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(300) as Promise<number>)).toBeGreaterThan(0.02);
	// One undo step; redo; then deleted, the slot goes back to the kit's Hat
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Hear slot 4: Hat' })).toBeVisible();
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Hear slot 4: Kept 1' })).toBeVisible();
	await page.getByRole('button', { name: 'Delete Kept 1' }).click();
	await expect(page.getByRole('button', { name: 'Hear slot 4: Hat' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Hear Kept 1' })).toHaveCount(0);
	// A slot's ◂ ▸ steps through the sounds: after the Kick the other kicks (PR 135)
	await page.getByRole('button', { name: 'Slot 1: next sound' }).click();
	await expect(page.getByRole('button', { name: 'Hear slot 1: Sub' })).toBeVisible();

	// Bass's screen: a click plays the note it draws
	await showKey(page, 'Bass').click();
	await page.waitForTimeout(400);
	await page.getByRole('button', { name: 'Hear A1' }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(300) as Promise<number>)).toBeGreaterThan(0.02);
});

// The plan's item 11: a chip beside Keep as drum draws the hit Keep would save, and plays it while
// stopped. The head keeps its height; the chip follows the sound; it's Rhythm's only
test('Keep as drum: the chip draws and plays the hit Keep would save', async ({ page }) => {
	await page.waitForTimeout(SETTLED);
	const chip = page.getByRole('button', { name: /^Hear the hit Keep would save: A3 Sine, \d+ ms$/ });
	await expect(chip).toBeVisible();
	expect(Math.round((await page.locator('.ds-sound-head').boundingBox())!.height)).toBeLessThanOrEqual(19);
	const box = (await chip.boundingBox())!;
	expect(box.height).toBeLessThanOrEqual(18);
	// After the title, before the caps
	expect(box.x).toBeGreaterThan((await page.locator('.keep-drum__cap').boundingBox())!.x);
	expect(box.x + box.width).toBeLessThan((await page.getByRole('button', { name: 'Keep as drum in slot 1' }).boundingBox())!.x);
	// It plays while stopped
	await chip.click();
	expect(await page.evaluate(() => (window as any).__peakOver(300) as Promise<number>)).toBeGreaterThan(0.02);
	// Its length is the kept sound's
	const ms = Number((await chip.getAttribute('aria-label'))!.match(/(\d+) ms$/)![1]);
	await page.getByRole('button', { name: 'Keep as drum in slot 2' }).click();
	await expect(page.getByRole('group', { name: 'Keep as drum' })).toContainText('Kept as Kept 1');
	await page.waitForTimeout(SETTLED);
	const kept = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.drums.kept[0];
	const samples = (kept.data.length * 3) / 4 / 2;
	expect(Math.abs((samples / kept.sampleRate) * 1000 - ms)).toBeLessThanOrEqual(2);
	// A new sound: a new picture
	const before = await page.locator('.keep-hit path').getAttribute('d');
	await pick(soundsBox(page), 'Keys');
	await expect(page.locator('.keep-hit path')).not.toHaveAttribute('d', before!);
	await expect(page.getByRole('button', { name: /^Hear the hit Keep would save: A3 / })).toBeVisible();
	// Silent while playing (the pads are empty, so anything heard would be the chip's)
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(300);
	await page.locator('.keep-hit').click();
	expect(await page.evaluate(() => (window as any).__swingOver(300) as Promise<number>)).toBeLessThan(0.01);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// Rhythm's only
	await showKey(page, 'Bass').click();
	await expect(page.locator('.keep-hit')).toHaveCount(0);
});

test('the Drums machine: a project from before it opens with the kit and empty rows', async ({ page }) => {
	await importChanged(page, 'Before Drums', (d) => {
		delete d.drums;
		for (const s of d.patterns.slots) if (s) s.tracks = s.tracks.filter((t: any) => t.machine !== 'drums');
	});
	await showKey(page, 'Drums').click();
	await expect(page.getByRole('button', { name: 'Hear slot 1: Kick' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Hear slot 4: Hat' })).toBeVisible();
	await expect(page.getByRole('group', { name: 'Kick steps' }).locator('.dp-cell[aria-pressed="true"]')).toHaveCount(0);
	// Nothing changed by opening it: no unsaved dot
	await expect(page.locator('.pc-primary')).toHaveText('Saved');
});

test('Drum kits and Drum patterns: the headers\' steppers while Drums is shown; named, the dice, one undo step each', async ({ page }) => {
	await showKey(page, 'Drums').click();
	const kits = page.getByRole('group', { name: 'Sound presets · Drums' });
	const patterns = page.getByRole('group', { name: 'Pattern presets · Drums' });
	await expect(kits).toBeVisible();
	await expect(patterns).toBeVisible();
	// A fresh page plays the kit as it comes: Kit is named; no pattern yet
	await expect(shown(kits)).toHaveText('Kit');
	await expect(shown(patterns)).toHaveText('—');
	await page.waitForTimeout(SETTLED);

	// A kit: the slots' Tune, Decay and Level; a slot's mute kept
	await page.getByRole('switch', { name: 'Tom on' }).first().click();
	await pick(kits, 'Deep');
	await expect(shown(kits)).toHaveText('Deep');
	await expect(page.getByRole('slider', { name: 'Kick tune' })).toHaveAttribute('aria-valuenow', '-5');
	await expect(page.getByRole('slider', { name: 'Tom tune' })).toHaveAttribute('aria-valuenow', '-5');
	await expect(page.getByRole('switch', { name: 'Tom on' }).first()).toHaveAttribute('aria-checked', 'false');
	await page.waitForTimeout(SETTLED);

	// A pattern: the rows, the kit untouched
	await pick(patterns, 'Breaks');
	await expect(shown(patterns)).toHaveText('Breaks');
	const on = (row: string) => page.getByRole('group', { name: `${row} steps` }).locator('.dp-cell[aria-pressed="true"]');
	await expect(on('Kick')).toHaveCount(3);
	await expect(on('Snare')).toHaveCount(4);
	await expect(on('Hat')).toHaveCount(10);
	await expect(shown(kits)).toHaveText('Deep');
	// Rhythm's pattern stayed empty
	await expect(railRow(page, 'Synth').locator('.mr-cells i.on')).toHaveCount(0);
	await page.waitForTimeout(SETTLED);

	// A step changed: no pattern named; Undo names it again
	await page.getByRole('button', { name: 'Kick, step 2', exact: true }).click();
	await expect(shown(patterns)).toHaveText('—');
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(shown(patterns)).toHaveText('Breaks');
	// One more undo: the kit as it was, the pattern too stays (separate steps)
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(on('Kick')).toHaveCount(0);
	await expect(shown(kits)).toHaveText('Deep');

	// The dice: a new kit and a new pattern, "Rolled"; a kick on step 1
	await page.getByRole('button', { name: 'Random Drums sound' }).click();
	await page.getByRole('button', { name: 'Random Drums pattern' }).click();
	// (the random kit may have put another sound in slot 1, which names its row: the first row)
	await expect(page.getByRole('group', { name: / steps$/ }).first().locator('.dp-cell').first()).toHaveAttribute('aria-pressed', 'true');
	await expect(shown(patterns)).toHaveText('Rolled');
	await expect(shown(kits)).toHaveText('Rolled');

	// Back to Rhythm: its steppers
	await showKey(page, 'Synth').click();
	await expect(page.getByRole('group', { name: 'Sound presets · Synth' })).toBeVisible();
});

test('Gallop replaced (item 30): Bounce, Rolling, and Follow, a drum pattern from the Bass machine\'s', async ({ page }) => {
	// The Synth's and Bass's Gallop are gone: Bounce and Rolling in their place
	const synthPatterns = page.getByRole('group', { name: 'Pattern presets · Synth' });
	expect(await listed(synthPatterns)).toEqual(['Tresillo', 'Halftime', 'Bounce', 'Rolls', 'Bassline', 'Breaks']);
	await pick(synthPatterns, 'Bounce');
	await expect(railRow(page, 'Synth').locator('.mr-cells i.on')).toHaveCount(8);
	await showKey(page, 'Bass').click();
	const bassPatterns = page.getByRole('group', { name: 'Pattern presets · Bass' });
	expect(await listed(bassPatterns)).toEqual(['Root', 'Octaves', 'Offbeat', 'Rolling', 'Walk', 'Squelch']);
	await pick(bassPatterns, 'Rolling');
	await page.waitForTimeout(SETTLED);

	// Follow: four on the floor under a rolling bass, the snare on 2 and 4, the hats between
	await showKey(page, 'Drums').click();
	const patterns = page.getByRole('group', { name: 'Pattern presets · Drums' });
	expect(await listed(patterns)).toEqual(['Four', 'Backbeat', 'Halftime', 'Breaks', 'Electro', 'Follow']);
	await expect(shown(patterns)).not.toHaveText('Follow');
	await pick(patterns, 'Follow');
	await expect(shown(patterns)).toHaveText('Follow');
	const lit = async (row: string) => {
		const cells = page.getByRole('group', { name: `${row} steps` }).locator('.dp-cell');
		const out: number[] = [];
		for (let i = 0; i < 16; i++) if ((await cells.nth(i).getAttribute('aria-pressed')) === 'true') out.push(i + 1);
		return out;
	};
	expect(await lit('Kick')).toEqual([1, 5, 9, 13]);
	expect(await lit('Snare')).toEqual([5, 13]);
	expect(await lit('Hat')).toEqual([3, 7, 11, 15]);
	await page.waitForTimeout(SETTLED);

	// A new bassline: Follow no longer matches until pressed again, then follows it
	await showKey(page, 'Bass').click();
	await pick(bassPatterns, 'Root');
	await page.waitForTimeout(SETTLED);
	await showKey(page, 'Drums').click();
	await expect(shown(patterns)).not.toHaveText('Follow');
	await pick(patterns, 'Follow');
	expect(await lit('Kick')).toEqual([1, 9]);
	await page.waitForTimeout(SETTLED);
	// One undo step: the rolling bass's beat again
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect.poll(() => lit('Kick')).toEqual([1, 5, 9, 13]);
});

test('the old hidden drum lanes: a project from before the Drums machine gets their steps in its rows', async ({ page }) => {
	await importChanged(page, 'Old lanes', (d) => {
		delete d.drums;
		for (const s of d.patterns.slots) if (s) s.tracks = s.tracks.filter((t: any) => t.machine !== 'drums');
		const steps = (...k: number[]) => Array.from({ length: 16 }, (_, i) => k.includes(i));
		d.instruments.push(
			{ name: 'kick', label: 'Kick', type: 'sample', isCustom: false, muted: false, channelVolume: 0.5, steps: steps(0, 8), velocities: Array(16).fill(1) },
			{ name: 'hihat', label: 'Hi-Hat', type: 'sample', isCustom: false, muted: false, channelVolume: 0.5, steps: steps(2, 6), velocities: Array(16).fill(1) },
		);
	});
	await showKey(page, 'Drums').click();
	const on = (row: string) => page.getByRole('group', { name: `${row} steps` }).locator('.dp-cell[aria-pressed="true"]');
	await expect(on('Kick')).toHaveCount(2);
	await expect(on('Hat')).toHaveCount(2);
	await expect(on('Snare')).toHaveCount(0);
	// Saved, there are no lanes but the synth's
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.instruments.map((i: any) => i.name)).toEqual(['synth-voice']);
	expect(data.drums.lane.rows[0].steps.slice(0, 9)).toEqual([true, false, false, false, false, false, false, false, true]);
});

// The Drums machine END

// The Drift machine START (the plan's item 6)

// A project with Drift's chords: per bar, the plates held (0–5: in A minor A3 C4 E4 G4 B4 D5)
async function importDrift(page: Page, id: string, bars: number[][], change: (d: any) => void = () => { }) {
	await importChanged(page, id, (d) => {
		d.drift.chords = Array.from({ length: 8 }, (_, b) => Array.from({ length: 6 }, (_, k) => (bars[b] ?? []).includes(k)));
		change(d);
	});
}

test('the Drift machine: six plates in the key, a chord a bar (4 or 8), named on the pads and in the rail; saved, one undo step each, not a pattern slot\'s', async ({ page }) => {
	await showKey(page, 'Drift').click();
	await expect(page.locator('.step-card .ds-head b')).toHaveText('Drift');
	await expect(page.locator('#sound-title')).toContainText('Drift');
	const plates = page.getByRole('group', { name: /^Plates, bar / });
	// A minor's chord in thirds: A C E G B D
	await expect(plates.locator('.dr-plate-name')).toHaveText(['AA3', 'CC4', 'EE4', 'GG4', 'BB4', 'DD5']);
	const bars = page.getByRole('radiogroup', { name: 'Bar the plates edit' }).getByRole('radio');
	await expect(bars).toHaveCount(4);
	await expect(page.getByRole('group', { name: 'Repeats brush' })).toHaveCount(0);
	// Pattern Tools work on the step machines; the Melody Maker's key stays live (it moves the plates)
	await openPart(page, 'Compose');
	await expect(page.getByText('Pattern Tools work on the Synth, Bass and Drums')).toBeVisible();
	await page.waitForTimeout(SETTLED);

	const plate = (n: string) => plates.getByRole('button', { name: new RegExp(`^${n} \\(`) });
	// Bar 1: A C E, bar 2: C E G, each named
	for (const n of ['A', 'C', 'E']) await plate(n).click();
	await page.waitForTimeout(SETTLED);
	await bars.nth(1).click();
	await expect(plates).toHaveAttribute('aria-label', 'Plates, bar 2');
	for (const n of ['C', 'E', 'G']) await plate(n).click();
	await expect(plate('G')).toHaveAttribute('aria-pressed', 'true');
	await expect(bars.nth(0)).toHaveAccessibleName('Bar 1: Am');
	await expect(bars.nth(1)).toHaveAccessibleName('Bar 2: C');
	await openPart(page, 'Song');
	await expect(railRow(page, 'Drift').locator('.mr-bar')).toHaveText(['Am', 'C', '·', '·']);
	await page.waitForTimeout(SETTLED);
	// Bar 2 a 7th chord; then undo takes it back (one step)
	await plate('B').click();
	await expect(bars.nth(1)).toHaveAccessibleName('Bar 2: Cmaj7');
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(bars.nth(1)).toHaveAccessibleName('Bar 2: C');

	// 8 bars
	await page.getByRole('radio', { name: '8 bars' }).click();
	await expect(bars).toHaveCount(8);
	await expect(railRow(page, 'Drift').locator('.mr-bar')).toHaveCount(8);
	// The X/Y pad's knobs, and the swarm's
	await openPart(page, 'Sound');
	await page.getByRole('slider', { name: 'Drift spread' }).focus();
	await page.keyboard.press('End');
	await page.getByRole('slider', { name: 'Attack' }).focus();
	await page.keyboard.press('ArrowUp');
	await page.waitForTimeout(SETTLED);

	// A pattern slot doesn't change Drift (its chords are the project's)
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await expect(bars.nth(0)).toHaveAccessibleName('Bar 1: Am');
	await page.getByRole('button', { name: 'Pattern A' }).click();

	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.length).toBe(8);
	expect(data.drift.chords[0]).toEqual([true, true, true, false, false, false]);
	expect(data.drift.chords[1]).toEqual([false, true, true, true, false, false]);
	expect(data.drift.sound).toMatchObject({ spread: 1, attack: 1.25, voices: 5 });

	// A new key moves the plates: C minor's chord is C Eb G Bb D F (flats: a letter each), bar 1
	// holds C Eb G now
	await openPart(page, 'Compose');
	await page.locator('.ds-compose .mm-kb').getByRole('radio', { name: 'C', exact: true }).click();
	await expect(plates.locator('.dr-plate-name')).toHaveText(['CC3', 'EbEb3', 'GG3', 'BbBb3', 'DD4', 'FF4']);
	await expect(bars.nth(0)).toHaveAccessibleName('Bar 1: Cm');

	// File → New: nothing held, 4 bars
	await chooseFromFileMenu(page, 'New');
	await showKey(page, 'Drift').click();
	await expect(bars).toHaveCount(4);
	await expect(bars.nth(0)).toHaveAccessibleName('Bar 1: nothing held');
});

test('the Drift machine plays: held notes carry over the bar line, fade out over Release, its stem and MIDI channel 3; a seamless loop; live, muted from the rail', async ({ page }) => {
	await setTempo(page, 120); // a bar is 2 s
	// A held through bars 1 and 2, E in bar 1 only; nothing in bars 3 and 4. Fast fades: a
	// quarter of a bar (0.5 s), no reverb send; a soft wave, the voices together (for its pitch)
	await importDrift(page, 'Drift alone', [[0, 2], [0]], (d) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0, spread: 0, drift: 0 });
		d.drift.pedals = 0;
	});
	const zip = await exportAudio(page, { bars: 4, ending: 'With tail', mix: true, stems: false, machineStems: true, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const f = (part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	expect(Object.keys(files).filter((k) => k.endsWith('.wav')).map((k) => k.split('_').at(-1)).sort()).toEqual(['drift.wav', 'mix.wav', 'synth.wav']);
	const mix = f('mix');
	// It fades in over the first 0.5 s, then holds
	expect(wavWindow(mix, 0, 0.05).rms).toBeLessThan(wavWindow(mix, 1, 1.5).rms * 0.3);
	expect(wavWindow(mix, 1, 1.5).peak).toBeGreaterThan(0.05);
	// Bar 2 holds A alone: E fades out over 0.5 s, A carries on (no dip at the bar line)
	const before = wavWindow(mix, 1.9, 2).rms, at = wavWindow(mix, 2, 2.05).rms, after = wavWindow(mix, 2.9, 3.4).rms;
	expect(at).toBeGreaterThan(before * 0.6);
	expect(after).toBeLessThan(before * 0.95);
	expect(after).toBeGreaterThan(before * 0.3);
	// A alone in bar 2: at its pitch (220 Hz, the swarm a few cents either way)
	expect(wavPitchHz(mix, 3, 3.8)).toBeGreaterThan(214);
	expect(wavPitchHz(mix, 3, 3.8)).toBeLessThan(226);
	// Silent once A has faded (bars 3 and 4)
	expect(wavWindow(mix, 4.6, 7.9).peak).toBeLessThan(0.002);
	// The drift stem is all of it
	const d = wavSamples(f('drift')).samples, m = wavSamples(mix).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(d[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
	// The MIDI file: A3 (57) for two bars and E4 (64) for one, on channel 3
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	const ons = (note: number) => { let c = 0; for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x92 && midi[i + 1] === note && midi[i + 2] > 0) c++; return c; };
	expect([ons(57), ons(64)]).toEqual([1, 1]);

	// A seamless loop of 2 bars with A held in both: it starts at full level (carried round the end)
	await importDrift(page, 'Drift loop', [[0], [0]], (d) => {
		Object.assign(d.drift.sound, { attack: 1, release: 0.25 });
		d.drift.pedals = 0;
		d.drift.length = 4;
		d.drift.chords[2] = d.drift.chords[3] = Array(6).fill(false);
	});
	const loop = await exportAudio(page, { bars: 2, ending: 'Loop', mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: false });
	expect(wavWindow(loop.bytes, 0.05, 0.3).rms).toBeGreaterThan(wavWindow(loop.bytes, 2, 3).rms * 0.7);

	// Live: it plays; the rail's LED mutes it; Stop fades it (the chord in all four bars: on a busy
	// machine this takes longer than two of them, and stopped, the bar it got to is the one shown)
	await importDrift(page, 'Drift live', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], (d) => { d.drift.sound.attack = 0.25; });
	await showKey(page, 'Drift').click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(600);
	expect(await page.evaluate(() => (window as any).__peakOver(800) as Promise<number>)).toBeGreaterThan(0.03);
	await expect(railRow(page, 'Drift').locator('.mr-bar.now')).toHaveCount(1);
	await openPart(page, 'Song');
	await railRow(page, 'Drift').getByRole('switch', { name: 'Drift on' }).click();
	await page.waitForTimeout(400);
	expect(await page.evaluate(() => (window as any).__swingOver(600) as Promise<number>)).toBeLessThan(0.002);
	await railRow(page, 'Drift').getByRole('switch', { name: 'Drift on' }).click();
	await page.waitForTimeout(600);
	expect(await page.evaluate(() => (window as any).__peakOver(500) as Promise<number>)).toBeGreaterThan(0.03);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.waitForTimeout(1800);
	expect(await page.evaluate(() => (window as any).__swingOver(500) as Promise<number>)).toBeLessThan(0.002);

	// Stopped, the Chord keyboard plays the bar's chord (and a click on the swarm's screen)
	await openPart(page, 'Sound');
	await page.getByRole('button', { name: 'Hear Asus2', exact: true }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(800) as Promise<number>)).toBeGreaterThan(0.02);
});

test('PR 133: a Drift note whose fade-in lasts its whole bar is heard all through it, with no gap at the bar line, in the export and live', async ({ page }) => {
	await setTempo(page, 120); // a bar is 2 s
	// A in bars 1 and 3, G in bars 2 and 4 (no note shared), each fading in over its whole bar
	// (Attack 1 bar, the factory's) and out over the next (Release 1 bar). Until PR 133 the
	// release erased the fade-in when it ended on the bar line, so the note was silent until
	// then: its whole bar in an export, about 0.1 s before each bar line live. No reverb send; a
	// soft wave, the voices together
	await importDrift(page, 'Drift gap', [[0], [3], [0], [3]], (d) => {
		Object.assign(d.drift.sound, { attack: 1, release: 1, wave: 0, spread: 0, drift: 0 });
		d.drift.pedals = 0;
	});
	const wav = (await exportAudio(page, { bars: 4, ending: 'With tail', mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: false })).bytes;
	// A rises through bar 1, halfway up at its middle
	const mid = wavWindow(wav, 0.9, 1.1).rms, end = wavWindow(wav, 1.85, 1.98).rms;
	expect(end).toBeGreaterThan(0.02);
	expect(mid).toBeGreaterThan(end * 0.35);
	expect(mid).toBeLessThan(end * 0.65);
	// Over the bar line A fades out from there while G rises: no gap, and G is heard in bar 2
	expect(wavWindow(wav, 2, 2.1).rms).toBeGreaterThan(end * 0.8);
	expect(wavWindow(wav, 2.9, 3.1).rms).toBeGreaterThan(end * 0.5);
	expect(wavWindow(wav, 3.85, 3.98).rms).toBeGreaterThan(end * 0.8);

	// Live: from the middle of bar 2 to the middle of bar 4 (two bar lines) the level never drops
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(2600);
	const peaks = (await page.evaluate(() => (window as any).__channelPeaksOver(4200) as Promise<number[][]>)).map((lr) => Math.max(...lr));
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const loudest = Math.max(...peaks);
	expect(loudest).toBeGreaterThan(0.05);
	expect(Math.min(...peaks)).toBeGreaterThan(loudest * 0.3);
});

test('the Drift machine: a project from before it opens with nothing held, and the export dialog fits a loop to its bars', async ({ page }) => {
	await importChanged(page, 'Before Drift', (d) => { delete d.drift; });
	await showKey(page, 'Drift').click();
	await expect(page.getByRole('radiogroup', { name: 'Bar the plates edit' }).getByRole('radio')).toHaveCount(4);
	await expect(railRow(page, 'Drift').locator('.mr-bar.on')).toHaveCount(0);

	await importDrift(page, 'Drift fit', [[0], [1], [2], [3]]);
	await chooseFromFileMenu(page, 'Export audio…');
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	// The dialog opens on 4 bars (Drift's chords), and says so for a shorter loop
	await expect(dialog.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '4', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await dialog.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '2', exact: true }).click();
	await expect(dialog.getByText("Drift's chords take 4 bars")).toBeVisible();
	await dialog.getByRole('button', { name: 'Use 4 bars' }).click();
	await expect(dialog.getByText("Drift's chords take 4 bars")).toBeHidden();
	await expect(dialog.getByText(/synth and drift: they add up/)).toBeVisible();
});

test('the Drift machine goes straight to the reverb: its Pedals is its send, the delay never hears it, and the effects stems still add up', async ({ page }) => {
	await setTempo(page, 120);
	await importDrift(page, 'Drift reverb', [[0, 2]], (d) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25 });
		d.drift.pedals = 1;
		Object.assign(d.fx.reverb, { enabled: true, mix: 0.6, decay: 2, reverse: false });
		Object.assign(d.fx.delay, { enabled: true, mix: 0.5 });
	});
	const zip = await exportAudio(page, { bars: 4, ending: 'With tail', mix: true, stems: true, machineStems: false, midi: false, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const f = (part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	expect(wavWindow(f('reverb'), 0.5, 3).peak).toBeGreaterThan(0.01);
	// The delay is on, but only Drift plays: no echoes
	const delay = Object.keys(files).find((k) => k.endsWith('_delay.wav'));
	if (delay) expect(wavPeak(files[delay])).toBeLessThan(1e-4);
	const m = wavSamples(f('mix')).samples, dry = wavSamples(f('dry')).samples, rev = wavSamples(f('reverb')).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(dry[i] + rev[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
});

test('Drift sounds and Progressions: the headers\' steppers while Drift is shown; named, the dice, one undo step each', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const sounds = page.getByRole('group', { name: 'Sound presets · Drift' });
	const progs = page.getByRole('group', { name: 'Pattern presets · Drift' });
	await expect(sounds).toBeVisible();
	await expect(progs).toBeVisible();
	await expect(page.getByRole('group', { name: 'Sound presets · Synth' })).toHaveCount(0);
	// A fresh page: the factory sound and nothing held, so no preset is named
	await expect(shown(sounds)).toHaveText('—');
	await expect(shown(progs)).toHaveText('—');
	await page.waitForTimeout(SETTLED);
	const bars = page.getByRole('radiogroup', { name: 'Bar the plates edit' }).getByRole('radio');

	// A progression: its bars, from the key (A minor); the sound untouched
	await pick(progs, 'Rise');
	await expect(shown(progs)).toHaveText('Rise');
	await expect(bars).toHaveCount(4);
	for (const [i, name] of ['Am', 'C', 'Em', 'G'].entries()) await expect(bars.nth(i)).toHaveAccessibleName(`Bar ${i + 1}: ${name}`);
	await openPart(page, 'Song');
	await expect(railRow(page, 'Drift').locator('.mr-bar')).toHaveText(['Am', 'C', 'Em', 'G']);
	await openPart(page, 'Sound');
	await expect(page.getByRole('slider', { name: 'Voices' })).toHaveAttribute('aria-valuenow', '5');
	await page.waitForTimeout(SETTLED);
	// Eight bars
	await pick(progs, 'Wander');
	await expect(bars).toHaveCount(8);
	await expect(bars.nth(7)).toHaveAccessibleName(/^Bar 8: /);
	await page.waitForTimeout(SETTLED);

	// A sound: Drift's knobs; the bars untouched
	await pick(sounds, 'Glass');
	await expect(shown(sounds)).toHaveText('Glass');
	await expect(page.getByRole('slider', { name: 'Voices' })).toHaveAttribute('aria-valuenow', '3');
	await expect(page.getByRole('slider', { name: 'Drift filter' })).toHaveAttribute('aria-valuenow', '6000');
	await expect(shown(progs)).toHaveText('Wander');
	// Rhythm's sound wasn't touched: its pads still off
	await expect(railRow(page, 'Synth').locator('.mr-cells i.on')).toHaveCount(0);
	await page.waitForTimeout(SETTLED);

	// A knob turned: no preset named; Undo names it again (one step)
	await page.getByRole('slider', { name: 'Release' }).focus();
	await page.keyboard.press('ArrowUp');
	await expect(shown(sounds)).toHaveText('—');
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(shown(sounds)).toHaveText('Glass');
	// One more: back to Rise
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(shown(progs)).toHaveText('Rise');

	// The dice: a new sound ("Rolled") and a progression starting on the key's chord
	await page.getByRole('button', { name: 'Random Drift sound' }).click();
	await expect(shown(sounds)).toHaveText('Rolled');
	const voices = Number(await page.getByRole('slider', { name: 'Voices' }).getAttribute('aria-valuenow'));
	expect(voices).toBeGreaterThanOrEqual(3);
	expect(voices).toBeLessThanOrEqual(7);
	await page.getByRole('button', { name: 'Random Drift pattern' }).click();
	await expect(bars.nth(0)).toHaveAccessibleName('Bar 1: Am');
	expect([4, 8]).toContain(await bars.count());

	// Saved with the project
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.chords[0]).toEqual([true, true, true, false, false, false]);
	expect(data.drift.sound.voices).toBe(voices);
});

test('every Drift sound is heard and stays under the limiter, on a four-note chord', async ({ page }) => {
	await setTempo(page, 120);
	await importDrift(page, 'Drift sounds loud', [[0, 1, 2, 3], [0, 1, 2, 3]], (d) => { d.drift.pedals = 0; });
	await showKey(page, 'Drift').click();
	const peaks: Record<string, number> = {};
	for (const name of ['Strings', 'Haze', 'Glass', 'Tide', 'Pump', 'Trance']) {
		await pick(page.getByRole('group', { name: 'Sound presets · Drift' }), name);
		const wav = (await exportAudio(page, { bars: 2, ending: 'With tail', mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: false })).bytes;
		peaks[name] = wavPeak(wav);
	}
	for (const [name, peak] of Object.entries(peaks)) {
		expect(peak, `${name}: ${peak}`).toBeGreaterThan(0.05);
		expect(peak, `${name}: ${peak}`).toBeLessThan(0.9);
	}
	console.log('Drift sounds, peaks:', JSON.stringify(peaks));
});

test('item 41: Drift\'s six sounds use its newer features (Motion, Pulse, Octave, Voicing, Wave ↔ particle), each lit once picked', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const sounds = page.getByRole('group', { name: 'Sound presets · Drift' });
	expect(await listed(sounds)).toEqual(['Strings', 'Haze', 'Glass', 'Tide', 'Pump', 'Trance']);
	const radio = (group: string, name: string | RegExp) => page.getByRole('radiogroup', { name: group }).getByRole('radio', { name, exact: typeof name === 'string' });
	const pulse = (name: RegExp) => page.getByRole('group', { name: /^Drift pulse/ }).getByRole('radio', { name });
	const checked = async (l: ReturnType<Page['getByRole']>) => expect(l).toHaveAttribute('aria-checked', 'true');
	const choose = async (name: string) => {
		await pick(sounds, name);
		await page.waitForTimeout(SETTLED);
		await expect(shown(sounds)).toHaveText(name);
	};
	const particle = page.getByRole('slider', { name: 'Particle' });

	// Strings: Swell, the root an octave under
	await choose('Strings');
	await checked(radio('Drift voicing', 'Low root'));
	await checked(page.getByRole('group', { name: 'Drift motion' }).getByRole('radio', { name: /^Swell/ }));
	// Haze: Fine grains
	await choose('Haze');
	await expect(particle).toHaveAttribute('aria-valuetext', '35%');
	await checked(radio('Particle grains', 'Fine'));
	await checked(radio('Drift voicing', 'Close'));
	// Glass: an octave up, Drops spinning every bar
	await choose('Glass');
	await checked(radio('Drift octave', 'Octave up'));
	await expect(particle).toHaveAttribute('aria-valuetext', '60%');
	await checked(radio('Particle grains', 'Drops'));
	await checked(radio('Drops shape', 'Spin'));
	await checked(radio('Drops run, every', 'A run every 1 bar'));
	// Tide: an octave down, the root under it
	await choose('Tide');
	await checked(radio('Drift octave', 'Octave down'));
	await checked(radio('Drift voicing', 'Low root'));
	await expect(particle).toHaveAttribute('aria-valuetext', 'Off: a wave');
	await checked(pulse(/^Pulse off/));
	// Pump: Duck, in every pattern (a sound sets every pattern's Pulse, item 40)
	await choose('Pump');
	await checked(pulse(/^Pulse: Duck/));
	await checked(radio('Drift octave', 'Octave as the plates'));
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await openPart(page, 'Sound');
	await checked(pulse(/^Pulse: Duck/));
	await openPart(page, 'Song');
	await slotButton(page, 'A').click();
	// Trance: sixteenths, open
	await openPart(page, 'Sound');
	await choose('Trance');
	await checked(pulse(/a gate every step,/));
	await checked(radio('Drift voicing', 'Open'));
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.sound).toMatchObject({ pulseMode: '1/16', pulseDepth: 0.8, voicing: 'open', motionShape: 'sweep', motionRate: 4, motionDepth: 0.5, cutoff: 1600 });
	expect(data.patterns.slots[1].tracks.find((t: any) => t.machine === 'drift')).toMatchObject({ pulseMode: '1/16', pulseDepth: 0.8 });
});

test('item 37: Drift\'s Depth knobs stay put, Swell has no Rate, its presets play nothing, and the rail draws plates where a chord\'s name doesn\'t fit', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const motion = page.getByRole('group', { name: 'Drift motion' });
	const x = async (name: string) => (await page.getByRole('slider', { name }).boundingBox())!.x;

	// The Depth knobs don't move as their value's text grows: Off, 9 %, 10 %, 100 % (they moved
	// at each, since the text beside them changed width)
	const motionDepth = page.getByRole('slider', { name: 'Motion depth' });
	const at0 = await x('Motion depth');
	await motionDepth.focus();
	for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowUp');
	await expect(motionDepth).toHaveAttribute('aria-valuetext', '9%');
	expect(await x('Motion depth')).toBe(at0);
	await page.keyboard.press('ArrowUp');
	await expect(motionDepth).toHaveAttribute('aria-valuetext', '10%');
	expect(await x('Motion depth')).toBe(at0);
	await page.keyboard.press('End');
	await expect(motionDepth).toHaveAttribute('aria-valuetext', '100%');
	expect(await x('Motion depth')).toBe(at0);
	const pulse = page.getByRole('group', { name: 'Drift pulse' });
	await pulse.getByRole('radio', { name: /a gate every beat/ }).click();
	const pulseDepth = page.getByRole('slider', { name: 'Pulse depth' });
	const pAt = await x('Pulse depth');
	await pulseDepth.focus();
	await page.keyboard.press('Home');
	for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowUp');
	await expect(pulseDepth).toHaveAttribute('aria-valuetext', '9%');
	expect(await x('Pulse depth')).toBe(pAt);
	await page.keyboard.press('End');
	await expect(pulseDepth).toHaveAttribute('aria-valuetext', '100%');
	expect(await x('Pulse depth')).toBe(pAt);

	// Swell has no Rate: its keys can't be pressed, the caption says it follows the chords
	const rate = motion.getByRole('radiogroup', { name: 'Motion rate, in bars' }).getByRole('radio');
	await motion.getByRole('radio', { name: 'Swell' }).click();
	await expect(rate).toHaveCount(5);
	for (let i = 0; i < 5; i++) await expect(rate.nth(i)).toBeDisabled();
	await expect(motion.locator('.df-mcap')).toHaveText('each chord');
	await motion.getByRole('radio', { name: 'Sweep' }).click();
	for (let i = 0; i < 5; i++) await expect(rate.nth(i)).toBeEnabled();
	await expect(motion.locator('.df-mcap')).toHaveText('bars');
	await page.waitForTimeout(SETTLED);

	// Stopped, a progression, a sound and their dice play nothing (no other machine's preset
	// does); the Chord keyboard still plays the bar's chord
	const silentAfter = async (click: () => Promise<void>) => {
		await click();
		expect(await page.evaluate(() => (window as any).__swingOver(900) as Promise<number>)).toBeLessThan(0.002);
	};
	await silentAfter(() => pick(page.getByRole('group', { name: 'Pattern presets · Drift' }), 'Rise'));
	await silentAfter(() => pick(page.getByRole('group', { name: 'Sound presets · Drift' }), 'Glass'));
	await silentAfter(() => page.getByRole('button', { name: 'Random Drift pattern' }).click());
	await silentAfter(() => page.getByRole('button', { name: 'Random Drift sound' }).click());
	await page.getByRole('button', { name: /^Hear / }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(800) as Promise<number>)).toBeGreaterThan(0.02);

	// The rail: at 8 bars "Cmaj9" can't fit its cell (about 16 px) in a narrower window, so every bar
	// draws its held plates as dashes, lowest first, its name on hover; at 4 bars the names fit
	// again. From 1200 px Song's cells are wide enough for it (item 83)
	await importDrift(page, 'Drift rail', [[0, 1, 2], [1, 2, 3, 4, 5], [0, 2, 4], [0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5], [0, 1, 2, 3]],
		(d) => { d.drift.length = 8; });
	await showKey(page, 'Drift').click();
	const row = railRow(page, 'Drift');
	const cells = row.locator('.mr-bar');
	await expect(cells).toHaveCount(8);
	await expect(cells).toHaveText(['Am', 'Cmaj9', 'Asus2', 'Am', 'C', 'Em', 'G', 'Am7']);
	await openPart(page, 'Song');
	await expect(cells.nth(1).locator('.mr-bar-name')).toBeVisible();
	await expect(row.locator('.mr-cells')).not.toHaveClass(/mr-dashes/);
	await page.setViewportSize({ width: 1024, height: 1000 });
	await expect(row.locator('.mr-cells')).toHaveClass(/mr-dashes/);
	await expect(cells.nth(1).locator('.mr-bar-name')).toBeHidden();
	await expect(cells.nth(1).locator('.mr-bar-dots b')).toHaveCount(5);
	await expect(cells.nth(0).locator('.mr-bar-dots b')).toHaveCount(3);
	await expect(cells.nth(1)).toHaveAttribute('title', 'Bar 2: Cmaj9');
	// Each dash in its plate's colour, as Drift's own bars: the lowest (A) bluer than the highest (D)
	const hues = await cells.nth(1).locator('.mr-bar-dots b').evaluateAll((bs) => bs.map((b) => getComputedStyle(b).backgroundColor));
	expect(new Set(hues).size).toBeGreaterThan(1);
	const dash = (await cells.nth(1).locator('.mr-bar-dots b').first().boundingBox())!;
	expect(dash.height).toBeGreaterThanOrEqual(1);
	expect(dash.width).toBeGreaterThan(6);
	await page.getByRole('radio', { name: '4 bars', exact: true }).click();
	await expect(cells).toHaveCount(4);
	await expect(row.locator('.mr-cells')).not.toHaveClass(/mr-dashes/);
	await expect(cells.nth(1).locator('.mr-bar-name')).toBeVisible();
	await expect(cells.nth(1).locator('.mr-bar-dots')).toHaveCount(0);
	// The names aren't cut: each fits inside its cell
	for (let i = 0; i < 4; i++) {
		const fits = await cells.nth(i).locator('.mr-bar-name').evaluate((el) => el.getBoundingClientRect().width <= el.parentElement!.clientWidth);
		expect(fits, `bar ${i + 1}`).toBe(true);
	}
});

// The Drift machine END

test('Drift\'s Motion: its keys and Depth under the X/Y pad, saved, one undo step; the dot moves while playing; the export dialog fits a loop to its cycle', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const motion = page.getByRole('group', { name: 'Drift motion' });
	await expect(motion.getByRole('radio', { name: 'Circle' })).toHaveAttribute('aria-checked', 'true');
	await expect(motion.getByRole('radio', { name: '4-bar cycle' })).toHaveAttribute('aria-checked', 'true');
	await expect(page.getByRole('slider', { name: 'Motion depth' })).toHaveAttribute('aria-valuetext', 'Off');
	// Nothing drawn while Depth is 0
	await expect(page.locator('.ds-sound .df-xy-path')).toHaveCount(0);
	await page.waitForTimeout(SETTLED);

	await motion.getByRole('radio', { name: 'Sweep' }).click();
	await motion.getByRole('radio', { name: '2-bar cycle' }).click();
	await page.getByRole('slider', { name: 'Motion depth' }).focus();
	for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowUp');
	await page.waitForTimeout(SETTLED);
	await expect(page.getByRole('slider', { name: 'Motion depth' })).toHaveAttribute('aria-valuetext', '40%');
	await expect(page.locator('.ds-sound .df-xy-path')).toHaveCount(1);
	await expect(page.locator('.ds-sound .df-xy-lab.m')).toHaveText('SWEEP · 2 BARS');
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.sound).toMatchObject({ motionShape: 'sweep', motionRate: 2, motionDepth: 0.4 });
	// The Depth turn is one undo step
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.getByRole('slider', { name: 'Motion depth' })).toHaveAttribute('aria-valuetext', 'Off');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(page.getByRole('slider', { name: 'Motion depth' })).toHaveAttribute('aria-valuetext', '40%');

	// Playing, the amber dot moves along the path; after Stop it goes home
	await motion.getByRole('radio', { name: '1-bar cycle' }).click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const dot = page.locator('.ds-sound .df-xy-mdot');
	await expect(dot).toBeVisible();
	const a = await dot.boundingBox();
	await page.waitForTimeout(500);
	const b = await dot.boundingBox();
	expect(Math.abs(a!.x - b!.x)).toBeGreaterThan(3);
	expect(Math.abs(a!.y - b!.y)).toBeLessThan(1); // Sweep: the filter only
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await expect(dot).toHaveCount(0, { timeout: 5000 });

	// The export dialog: a cycle of 8 bars wants an 8-bar loop (Drift must hold something to play)
	await importDrift(page, 'Motion loop', [[0, 2]], (d) => { Object.assign(d.drift.sound, { motionShape: 'circle', motionRate: 8, motionDepth: 0.3 }); });
	await chooseFromFileMenu(page, 'Export audio…');
	const dialog = page.getByRole('dialog', { name: 'Export audio' });
	await expect(dialog.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '8', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await dialog.getByRole('group', { name: 'Bars' }).getByRole('button', { name: '4', exact: true }).click();
	await expect(dialog.locator('.export-motion-note')).toContainText('Drift\'s Motion takes 8 bars a cycle');
	await dialog.locator('.export-motion-note').getByRole('button', { name: 'Use 8 bars' }).click();
	await expect(dialog.locator('.export-motion-note')).toHaveCount(0);
	await dialog.getByRole('button', { name: 'Cancel' }).click();
});

test('Drift\'s Motion in the export: Sweep opens and closes the filter every cycle; Swell closes it at each new chord and opens it over Attack', async ({ page }) => {
	await setTempo(page, 120); // a bar is 2 s
	const chord = (d: any) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 1, spread: 0.3, drift: 0, cutoff: 1200, motionDepth: 0 });
		d.drift.pedals = 0;
	};
	const render = async () => (await exportAudio(page, { bars: 4, ending: 'Loop', mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: false })).bytes;
	// One chord held for all four bars: without Motion as bright all through
	await importDrift(page, 'Motion still', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], chord);
	const still = await render();
	// (Its brightness wavers a little as the voices beat: the ratio of a bar's second quarter to its fourth)
	const ratio = (w: Buffer, bar: number) => wavBrightness(w, bar * 2 + 0.4, bar * 2 + 0.6) / wavBrightness(w, bar * 2 + 1.4, bar * 2 + 1.6);
	// Sweep, a cycle a bar, full depth: brightest a quarter of the way through each bar, darkest three quarters
	await importDrift(page, 'Motion sweep', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], (d) => {
		chord(d);
		Object.assign(d.drift.sound, { motionShape: 'sweep', motionRate: 1, motionDepth: 1 });
	});
	const sweep = await render();
	for (const bar of [1, 2, 3]) expect(ratio(sweep, bar)).toBeGreaterThan(ratio(still, bar) * 2);
	// About as loud as without it (it moves the filter, not the level, so somewhat)
	expect(wavWindow(sweep, 2, 4).rms).toBeGreaterThan(wavWindow(still, 2, 4).rms * 0.4);
	// Swell: a new chord each bar (Am, C), the filter shut at the bar line, open again over Attack
	// (a bar): darker just after each bar line than at its end
	await importDrift(page, 'Motion swell', [[0, 1, 2], [1, 2, 3], [0, 1, 2], [1, 2, 3]], (d) => {
		chord(d);
		Object.assign(d.drift.sound, { attack: 1, motionShape: 'swell', motionRate: 4, motionDepth: 1 });
	});
	const swell = await render();
	// Against the same chords without it
	await importDrift(page, 'Motion no swell', [[0, 1, 2], [1, 2, 3], [0, 1, 2], [1, 2, 3]], (d) => {
		chord(d);
		Object.assign(d.drift.sound, { attack: 1, motionDepth: 0 });
	});
	const plain = await render();
	const opened = (w: Buffer, bar: number) => wavBrightness(w, bar * 2 + 1.7, bar * 2 + 1.95) / wavBrightness(w, bar * 2 + 0.1, bar * 2 + 0.35);
	for (const bar of [1, 2, 3]) expect(opened(swell, bar)).toBeGreaterThan(opened(plain, bar) * 1.3);
});

test('Drift\'s Pulse: its keys and Depth under its screen in Movement, saved, one undo step each', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const pulse = page.getByRole('group', { name: 'Drift pulse' });
	await expect(pulse.getByRole('radio')).toHaveText(['Off', '1/4', '1/8', '1/16', '1/32', 'Duck']);
	await expect(pulse.getByRole('radio', { name: /^Pulse off/ })).toHaveAttribute('aria-checked', 'true');
	await expect(page.getByRole('slider', { name: 'Pulse depth' })).toHaveAttribute('aria-disabled', 'true');
	await page.waitForTimeout(SETTLED);
	await pulse.getByRole('radio', { name: /a gate every 1\/8/ }).click();
	await page.waitForTimeout(SETTLED);
	await page.getByRole('slider', { name: 'Pulse depth' }).focus();
	for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowUp');
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.sound).toMatchObject({ pulseMode: '1/8', pulseDepth: 0.8 });
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(page.getByRole('slider', { name: 'Pulse depth' })).toHaveAttribute('aria-valuetext', '70%');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(pulse.getByRole('radio', { name: /^Pulse off/ })).toHaveAttribute('aria-checked', 'true');
});

test('Drift\'s Pulse in the export: a 1/8 gate, and Duck at every hit of Drums\' slot 1, muted or not; the stems still add up', async ({ page }) => {
	await setTempo(page, 120); // a step is 0.125 s
	const chord = (d: any) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0.5, spread: 0, drift: 0, cutoff: 3000 });
		d.drift.pedals = 0;
	};
	const held = [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]];
	const render = async (machineStems = false) => exportAudio(page, { bars: 4, ending: 'Loop', mix: true, stems: false, machineStems, midi: false, oneShot: false, normalize: false });
	// A 1/8 gate at full Depth: each 1/8 sounds for its first half, then nothing
	await importDrift(page, 'Pulse gate', held, (d) => { chord(d); Object.assign(d.drift.sound, { pulseMode: '1/8', pulseDepth: 1 }); });
	const gate = (await render()).bytes;
	for (let k = 8; k < 16; k++) {
		const t = k * 0.25;
		const open = wavWindow(gate, t + 0.02, t + 0.11).rms, shut = wavWindow(gate, t + 0.14, t + 0.24).rms;
		expect(open).toBeGreaterThan(0.02);
		expect(shut).toBeLessThan(open * 0.02);
	}
	// Duck at Depth 0.8 on Drums' slot 1, four on the floor, with Drums muted (a ghost kick):
	// the mix is Drift alone, low just after each beat (−28 dB: Depth in dB, item 39), still low
	// a third of the way to the next, and back up just before it
	await importDrift(page, 'Pulse duck', held, (d) => {
		chord(d);
		Object.assign(d.drift.sound, { pulseMode: 'duck', pulseDepth: 0.8 });
		d.drums.lane.rows = [[0, 4, 8, 12], [], [], []].map((on) => ({ steps: Array.from({ length: 16 }, (_, i) => on.includes(i)), velocities: Array(16).fill(1) }));
		d.drums.muted = true;
	});
	const duck = await render(true);
	const files = unzip(duck.bytes);
	const f = (part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	const mix = f('mix');
	for (let beat = 4; beat < 16; beat++) {
		const t = beat * 0.5;
		const dipped = wavWindow(mix, t + 0.01, t + 0.04).rms, held = wavWindow(mix, t + 0.1, t + 0.14).rms;
		const back = wavWindow(mix, t + 0.45, t + 0.48).rms;
		expect(dipped).toBeLessThan(back * 0.1);
		expect(held).toBeLessThan(back * 0.1);
		expect(back).toBeGreaterThan(0.02);
	}
	// The machine stems still add up to the mix (Drift's is all of it)
	const d = wavSamples(f('drift')).samples, m = wavSamples(mix).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(d[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
});

test('Drift\'s Duck (item 39): every beat with nothing in Drums\' slot 1, Depth in dB, and the reverb\'s return dips with it; the stems still add up', async ({ page }) => {
	await setTempo(page, 120); // a beat is 0.5 s
	const held = [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]];
	// Drift into the reverb (Pedals 60 %), nothing in the Drums machine
	const setup = (pulseMode: string) => (d: any) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0.5, spread: 0, drift: 0, cutoff: 3000, pulseMode, pulseDepth: 0.5 });
		d.drift.pedals = 0.6;
		Object.assign(d.fx.reverb, { enabled: true, mix: 0.5, decay: 2.5 });
	};
	const render = async () => unzip((await exportAudio(page, { bars: 4, ending: 'Loop', mix: true, stems: true, machineStems: false, midi: false, oneShot: false, normalize: false })).bytes);
	const get = (files: Record<string, Buffer>, part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	await importDrift(page, 'Duck off', held, setup('off'));
	const off = await render();
	await importDrift(page, 'Duck', held, setup('duck'));
	const duck = await render();
	for (let beat = 4; beat < 16; beat++) {
		const t = beat * 0.5;
		const ratio = (part: string, from: number, to: number) => wavWindow(get(duck, part), t + from, t + to).rms / wavWindow(get(off, part), t + from, t + to).rms;
		// Just after each beat: the dry chord at −12 dB (Depth 50 %), and the reverb too
		expect(ratio('dry', 0.01, 0.04), `beat ${beat} dry`).toBeGreaterThan(0.2);
		expect(ratio('dry', 0.01, 0.04), `beat ${beat} dry`).toBeLessThan(0.3);
		expect(ratio('reverb', 0.01, 0.04), `beat ${beat} reverb`).toBeLessThan(0.35);
		// Back just before the next beat
		expect(ratio('dry', 0.46, 0.48), `beat ${beat} back`).toBeGreaterThan(0.9);
	}
	// The effects stems add up to the mix
	const m = wavSamples(get(duck, 'mix')).samples, dry = wavSamples(get(duck, 'dry')).samples, rev = wavSamples(get(duck, 'reverb')).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(dry[i] + rev[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
});

test('Drift\'s Pulse live: a 1/4 gate at full Depth opens and shuts while playing', async ({ page }) => {
	await setTempo(page, 60); // a beat is 1 s: half open, half shut
	await importDrift(page, 'Pulse live', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], (d) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, pulseMode: '1/4', pulseDepth: 1 });
		d.drift.pedals = 0;
	});
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(1500);
	// Read the level every 50 ms for 2 s: loud stretches and silent ones
	const levels: number[] = [];
	for (let i = 0; i < 40; i++) levels.push(await page.evaluate(() => (window as any).__swingOver(40) as Promise<number>));
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(Math.max(...levels)).toBeGreaterThan(0.05);
	expect(levels.filter((l) => l < 0.005).length).toBeGreaterThan(8);
});

test('Pulse per pattern (item 40): the keys and Depth edit the pattern showing, Copy copies it, a Drift sound sets every pattern\'s; saved, one undo step', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const pulse = page.getByRole('group', { name: /^Drift pulse/ });
	const key = (name: RegExp) => pulse.getByRole('radio', { name });
	const depth = page.getByRole('slider', { name: 'Pulse depth' });
	const gate = /a gate every beat/, duck = /^Pulse: Duck/, off = /^Pulse off/;
	// Its screen's title names the pattern it edits
	await expect(pulse.locator('.df-ptitle')).toHaveText('Pulse · A');
	await expect(pulse).toHaveAccessibleName('Drift pulse, pattern A');
	await page.waitForTimeout(SETTLED);
	// A: a gate every beat
	await key(gate).click();
	await page.waitForTimeout(SETTLED);
	// B, never used: Off, the Depth where it was; Duck at 65 % there
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await openPart(page, 'Sound');
	await expect(pulse.locator('.df-ptitle')).toHaveText('Pulse · B');
	await expect(key(off)).toHaveAttribute('aria-checked', 'true');
	await expect(depth).toHaveAttribute('aria-valuetext', '70%');
	await key(duck).click();
	await depth.focus();
	for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
	await page.waitForTimeout(SETTLED);
	// Back to A: its gate at 70 %
	await openPart(page, 'Song');
	await slotButton(page, 'A').click();
	await openPart(page, 'Sound');
	await expect(key(gate)).toHaveAttribute('aria-checked', 'true');
	await expect(depth).toHaveAttribute('aria-valuetext', '70%');
	// Copy A to C: C gates too
	await page.waitForTimeout(SETTLED);
	await openPart(page, 'Song');
	await page.locator('.mr-copy').click();
	await slotButton(page, 'C').click();
	await openPart(page, 'Sound');
	await expect(pulse.locator('.df-ptitle')).toHaveText('Pulse · C');
	await expect(key(gate)).toHaveAttribute('aria-checked', 'true');
	await page.waitForTimeout(SETTLED);
	// Saved, each slot its own (C showing: Drift's own is C's)
	const pulses = async () => {
		const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
		return {
			sound: [data.drift.sound.pulseMode, data.drift.sound.pulseDepth],
			slots: data.patterns.slots.map((slot: any) => {
				const t = slot?.tracks.find((x: any) => x.machine === 'drift');
				return t ? [t.pulseMode, t.pulseDepth] : null;
			}),
		};
	};
	expect(await pulses()).toEqual({ sound: ['1/4', 0.7], slots: [['1/4', 0.7], ['duck', 0.65], ['1/4', 0.7], null, null, null] });
	// One undo step takes the copy back (A showing, C never used)
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await openPart(page, 'Song');
	await expect(slotButton(page, 'A')).toHaveAttribute('aria-pressed', 'true');
	await slotButton(page, 'C').click();
	await openPart(page, 'Sound');
	await expect(key(off)).toHaveAttribute('aria-checked', 'true');
	// A Drift sound sets every pattern's: Tide (no Pulse) turns B's Duck off too
	await openPart(page, 'Song');
	await slotButton(page, 'A').click();
	await page.waitForTimeout(SETTLED);
	await openPart(page, 'Sound');
	await pick(page.getByRole('group', { name: 'Sound presets · Drift' }), 'Tide');
	await expect(key(off)).toHaveAttribute('aria-checked', 'true');
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await openPart(page, 'Sound');
	await expect(key(off)).toHaveAttribute('aria-checked', 'true');
	await page.waitForTimeout(SETTLED);
	expect((await pulses()).slots.map((p: any) => p?.[0] ?? null)).toEqual(['off', 'off', 'off', null, null, null]);
});

test('Pulse per pattern (item 40) in the chain: each bar its pattern\'s, in the export and live', async ({ page }) => {
	// A: a gate every beat at full Depth; B: none. The chain A B, on
	const setup = (d: any) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0.5, spread: 0, drift: 0, cutoff: 3000, pulseMode: '1/4', pulseDepth: 1 });
		d.drift.pedals = 0;
		d.patterns.current = 0;
		d.patterns.slots[1] = { tracks: [{ machine: 'drift', pulseMode: 'off', pulseDepth: 1 }] };
		d.patterns.chain = [0, 1, null, null, null, null, null, null];
		d.patterns.chainOn = true;
	};
	await setTempo(page, 120); // a beat is 0.5 s, a bar 2 s
	await importDrift(page, 'Pulse chain', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], setup);
	const wav = (await exportAudio(page, { ending: 'Loop', mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: false })).bytes;
	expect(wavSamples(wav).frames / wavSamples(wav).rate).toBeCloseTo(4, 2); // two bars, A then B
	for (let beat = 1; beat < 8; beat++) {
		const t = beat * 0.5;
		const open = wavWindow(wav, t + 0.03, t + 0.2).rms, second = wavWindow(wav, t + 0.3, t + 0.45).rms;
		expect(open, `beat ${beat}`).toBeGreaterThan(0.02);
		// A's bar shuts for each beat's second half, B's holds the chord
		if (beat < 4) expect(second, `beat ${beat}`).toBeLessThan(open * 0.02);
		else expect(second, `beat ${beat}`).toBeGreaterThan(open * 0.7);
	}

	// Live: no silence while B plays, a gate's while A does
	await setTempo(page, 60); // a bar is 4 s
	await importDrift(page, 'Pulse chain live', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], setup);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	const listen = async (slot: string) => {
		await expect(slotButton(page, slot)).toHaveAttribute('aria-pressed', 'true', { timeout: 9000 });
		await page.waitForTimeout(400);
		const levels: number[] = [];
		for (let i = 0; i < 30; i++) levels.push(await page.evaluate(() => (window as any).__swingOver(40) as Promise<number>));
		return levels;
	};
	await openPart(page, 'Song');
	const b = await listen('B');
	const a = await listen('A');
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(Math.min(...b)).toBeGreaterThan(0.01);
	expect(a.filter((l) => l < 0.005).length).toBeGreaterThan(6);
});

test('Drift\'s Drops live (item 39): a Spin a bar from Play, resting before each bar line; Fine leaves no such gaps', async ({ page }) => {
	await setTempo(page, 60); // a bar is 4 s: Spin's last drop at 3 s, then the ball at rest
	const listen = async () => {
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.waitForTimeout(1000);
		const levels: number[] = [];
		for (let i = 0; i < 80; i++) levels.push(await page.evaluate(() => (window as any).__swingOver(40) as Promise<number>));
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		await page.waitForTimeout(2000);
		return levels;
	};
	const setup = (grain: string) => (d: any) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, particle: 1, grain, spinShape: 'spin', spinLength: 1 });
		d.drift.pedals = 0;
	};
	await importDrift(page, 'Drops live', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], setup('drops'));
	const drops = await listen();
	expect(Math.max(...drops)).toBeGreaterThan(0.05);
	expect(drops.filter((l) => l < 0.002).length).toBeGreaterThan(8);
	await importDrift(page, 'Fine live', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], setup('fine'));
	const fine = await listen();
	expect(fine.filter((l) => l < 0.002).length).toBeLessThan(3);
});

test('Drift\'s Octave and Voicing: keys under the Chord keyboard, saved, one undo step; the export (audio and MIDI) plays the chord as voiced', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const chord = page.getByRole('group', { name: 'Drift chord' });
	await expect(chord.getByRole('radiogroup', { name: 'Drift octave' }).getByRole('radio')).toHaveText(['−1', '0', '+1']);
	await expect(chord.getByRole('radiogroup', { name: 'Drift voicing' }).getByRole('radio')).toHaveText(['Close', 'Open', 'Low']);
	await expect(chord.getByRole('radio', { name: 'Close' })).toHaveAttribute('aria-checked', 'true');
	await page.waitForTimeout(SETTLED);
	await chord.getByRole('radio', { name: 'Octave up' }).click();
	await page.waitForTimeout(SETTLED);
	await chord.getByRole('radio', { name: 'Low root' }).click();
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.sound).toMatchObject({ octave: 1, voicing: 'lowroot' });
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(chord.getByRole('radio', { name: 'Close' })).toHaveAttribute('aria-checked', 'true');
	await expect(chord.getByRole('radio', { name: 'Octave up' })).toHaveAttribute('aria-checked', 'true');

	// The MIDI file (channel 3) has the notes as voiced: A minor's A C E is A3 C4 E4 (57 60 64)
	const notesOf = async (id: string, sound: any) => {
		await importDrift(page, id, [[0, 1, 2]], (d) => { Object.assign(d.drift.sound, { attack: 0.25, release: 0.25 }, sound); d.drift.pedals = 0; });
		const zip = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: false, machineStems: false, midi: true, oneShot: false, normalize: false });
		const files = unzip(zip.bytes);
		const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
		const on: number[] = [];
		for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x92 && midi[i + 2] > 0 && midi[i + 1] < 128) on.push(midi[i + 1]);
		return { notes: [...new Set(on)].sort((a, b) => a - b), mix: files[Object.keys(files).find((k) => k.endsWith('_mix.wav'))!] };
	};
	expect((await notesOf('Voicing close', { octave: 0, voicing: 'close' })).notes).toEqual([57, 60, 64]);
	expect((await notesOf('Voicing open', { octave: 0, voicing: 'open' })).notes).toEqual([57, 64, 72]); // C up an octave
	expect((await notesOf('Voicing low root', { octave: 0, voicing: 'lowroot' })).notes).toEqual([45, 57, 60, 64]); // A2 under it
	expect((await notesOf('Voicing down', { octave: -1, voicing: 'close' })).notes).toEqual([45, 48, 52]);

	// The audio: A alone, an octave up, sounds at 440 Hz (the swarm a few cents either way)
	await importDrift(page, 'Octave up audio', [[0]], (d) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0, spread: 0, drift: 0, octave: 1 });
		d.drift.pedals = 0;
	});
	const one = await exportAudio(page, { bars: 1, ending: 'With tail', mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: false });
	expect(wavPitchHz(one.bytes, 0.8, 1.6)).toBeGreaterThan(428);
	expect(wavPitchHz(one.bytes, 0.8, 1.6)).toBeLessThan(452);
});

test('item 43: Drift\'s rows: a click on a bar line strikes the bar (its notes start again), Oct ↑ lifts it; a drag paints, one undo step; saved; a progression and Reset clear them', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const progs = page.getByRole('group', { name: 'Pattern presets · Drift', exact: true });
	await pick(progs, 'Rise');
	await expect(shown(progs)).toHaveText('Rise');
	await page.waitForTimeout(SETTLED);
	const roll = page.getByRole('group', { name: 'Drift\'s notes: Strike and Lift' });
	const bars = page.getByRole('radiogroup', { name: 'Bar the plates edit' }).getByRole('radio');
	const strike = (n: number) => roll.getByRole('button', { name: `Strike bar ${n}`, exact: true });
	const lift = (n: number) => roll.getByRole('button', { name: `Lift bar ${n} an octave`, exact: true });
	const cell = (n: number) => page.locator('.dr-roll .dr-cell').nth(n - 1);
	// Rise (Am C Em G): neighbouring triads share two notes, which carry on into bar 2
	await expect(cell(2).locator('.dr-line.in')).toHaveCount(2);
	// The card is the size it was (a steady right side)
	const card = await page.locator('.ds-steps').boundingBox();
	expect(Math.round(card!.height)).toBe(326);

	// A bar line: bar 2 starts its notes again, the lines cut there; the progression no longer named
	await strike(2).click();
	await expect(strike(2)).toHaveAttribute('aria-pressed', 'true');
	await expect(bars.nth(1)).toHaveAccessibleName('Bar 2: C, struck');
	await expect(cell(2).locator('.dr-line.in')).toHaveCount(0);
	await expect(cell(1).locator('.dr-line.out')).toHaveCount(0);
	await expect(shown(progs)).toHaveText('—');
	await page.waitForTimeout(SETTLED);

	// Oct ↑: bar 4 an octave up, a tag on the bar; its notes no longer join bar 3's or bar 1's
	await lift(4).click();
	await expect(lift(4)).toHaveAttribute('aria-pressed', 'true');
	await expect(bars.nth(3)).toHaveAccessibleName('Bar 4: G, an octave up');
	await expect(bars.nth(3).locator('.dr-bar-oct')).toHaveText('Oct ↑');
	await expect(cell(4).locator('.dr-line.in')).toHaveCount(0);
	await page.waitForTimeout(SETTLED);

	// A drag across the Oct ↑ keys of bars 1 to 3 lifts them all: one undo step
	const at = async (n: number) => { const b = (await lift(n).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
	const [x1, y1] = await at(1), [x3, y3] = await at(3);
	await page.mouse.move(x1, y1);
	await page.mouse.down();
	await page.mouse.move((x1 + x3) / 2, y1, { steps: 4 });
	await page.mouse.move(x3, y3, { steps: 4 });
	await page.mouse.up();
	for (const n of [1, 2, 3, 4]) await expect(lift(n)).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	for (const n of [1, 2, 3]) await expect(lift(n)).toHaveAttribute('aria-pressed', 'false');
	await expect(lift(4)).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);

	// The keyboard: Enter on a bar line toggles it
	await strike(3).focus();
	await page.keyboard.press('Enter');
	await expect(strike(3)).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);

	// Saved with the bars
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.strikes.slice(0, 4)).toEqual([false, true, true, false]);
	expect(data.drift.lifts.slice(0, 4)).toEqual([false, false, false, true]);
	expect(await page.locator('.ds-steps').boundingBox()).toEqual(card);

	// A progression clears them (and is named again); so does the header's Reset
	await pick(progs, 'Rise');
	await expect(shown(progs)).toHaveText('Rise');
	await expect(roll.locator('[aria-pressed="true"]')).toHaveCount(0);
	await page.waitForTimeout(SETTLED);
	await lift(2).click();
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Reset Drift\'s pads' }).click();
	await expect(roll.locator('[aria-pressed="true"]')).toHaveCount(0);
});

test('item 43: Drift\'s Strike and Lift play in both engines: a struck bar starts its held note again, a lifted one sounds an octave up (the export, its MIDI file, and live)', async ({ page }) => {
	// A3 held through four bars: bar 3 struck, bar 4 lifted
	const marks = (d: any) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0, spread: 0, drift: 0 });
		d.drift.pedals = 0;
		d.drift.strikes = [false, false, true, false, false, false, false, false];
		d.drift.lifts = [false, false, false, true, false, false, false, false];
	};
	await setTempo(page, 120);
	await importDrift(page, 'Strike and Lift', [[0], [0], [0], [0]], marks);
	const zip = await exportAudio(page, { bars: 4, ending: 'With tail', mix: true, stems: false, machineStems: false, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	const on: number[] = [];
	for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x92 && midi[i + 2] > 0 && midi[i + 1] < 128) on.push(midi[i + 1]);
	// Bars 1–2 one note, bar 3 the same note again, bar 4 an octave up
	expect(on).toEqual([57, 57, 69]);
	// The audio (a bar is 2 s at 120 BPM): A3 in bar 2, A4 in bar 4
	const mix = files[Object.keys(files).find((k) => k.endsWith('_mix.wav'))!];
	expect(wavPitchHz(mix, 2.6, 3.6)).toBeGreaterThan(214);
	expect(wavPitchHz(mix, 2.6, 3.6)).toBeLessThan(226);
	expect(wavPitchHz(mix, 6.6, 7.6)).toBeGreaterThan(428);
	expect(wavPitchHz(mix, 6.6, 7.6)).toBeLessThan(452);

	// Live: the swarm's oscillators start at A3 on Play, again at bar 3 (struck), and at A4 in bar 4
	await page.evaluate(() => {
		const w = window as any;
		w.__driftStarts = [];
		const orig = OscillatorNode.prototype.start;
		OscillatorNode.prototype.start = function (this: OscillatorNode, when = 0, ...rest: any[]) {
			if (this.context instanceof AudioContext) w.__driftStarts.push({ when, hz: this.frequency.value });
			return (orig as any).call(this, when, ...rest);
		};
	});
	await setTempo(page, 300); // a bar is 0.8 s
	await showKey(page, 'Drift').click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(3600);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const starts: { when: number; hz: number }[] = await page.evaluate(() => (window as any).__driftStarts);
	// Notes (groups of a swarm's voices) by when they start, A3's and A4's, from Play's first bar on
	// (an oscillator is at 440 Hz until it's told otherwise: one started at once isn't Drift's)
	const groups = (lo: number, hi: number, from = 0) => [...new Set(starts.filter((s) => s.when > from && s.hz > lo && s.hz < hi)
		.map((s) => Math.round(s.when * 20) / 20))].sort((a, b) => a - b);
	const t0 = groups(212, 228)[0];
	const a3 = groups(212, 228, t0 - 0.05), a4 = groups(425, 455, t0 - 0.05);
	expect(a3.length).toBeGreaterThanOrEqual(2);
	expect(a3[1] - t0).toBeCloseTo(1.6, 1); // struck at bar 3, not at bar 2
	expect(a4.length).toBeGreaterThanOrEqual(1);
	expect(a4[0] - t0).toBeCloseTo(2.4, 1); // bar 4, an octave up
});

test('Drift\'s Wave ↔ particle: a mini knob and Fine | Drops under the swarm\'s screen, Drops\' keys only with Drops; saved, one undo step; the lines turn to dots', async ({ page }) => {
	await showKey(page, 'Drift').click();
	const group = page.getByRole('group', { name: 'Drift wave or particle' });
	await expect(group.getByRole('radio')).toHaveText(['Fine', 'Drops']);
	await expect(group.getByRole('radio', { name: 'Fine' })).toHaveAttribute('aria-checked', 'true');
	const knob = page.getByRole('slider', { name: 'Particle' });
	await expect(knob).toHaveAttribute('aria-valuetext', 'Off: a wave');
	// Drops' runs (item 39) are shown only while Drops is picked (item 52): a line of help in
	// their place, the swarm's card and screen the same size with either
	const drops = page.getByRole('group', { name: 'Drift drops' });
	await expect(drops).toHaveCount(0);
	await expect(page.locator('.df-swarm .df-hint')).toHaveText('Turn Particle up to break the chord into grains');
	const card = await page.locator('.df-swarm').boundingBox();
	const screen = await page.locator('.df-swarm .df-big').boundingBox();
	await pick(page.getByRole('group', { name: 'Pattern presets · Drift', exact: true }), 'Rise');
	await page.waitForTimeout(SETTLED);
	await expect(page.locator('.df-line').first()).not.toHaveAttribute('style', /dasharray/);
	await knob.focus();
	for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowUp');
	await page.waitForTimeout(SETTLED);
	await expect(page.locator('.df-swarm .df-hint')).toHaveText('Fine: soft grains, many a second');
	await group.getByRole('radio', { name: 'Drops' }).click();
	await page.waitForTimeout(SETTLED);
	await expect(page.locator('.df-line').first()).toHaveAttribute('style', /dasharray/);
	await expect(page.locator('.df-swarm .df-hint')).toHaveCount(0);
	const shape = drops.getByRole('radiogroup', { name: 'Drops shape' }).getByRole('radio');
	const every = drops.getByRole('radiogroup', { name: 'Drops run, every' }).getByRole('radio');
	await expect(shape).toHaveText(['Spin', 'Bounce', 'Rise']);
	await expect(every).toHaveText(['1', '2', '4', 'Chord']);
	await expect(drops.getByRole('radio', { name: 'Spin' })).toHaveAttribute('aria-checked', 'true');
	await expect(drops.getByRole('radio', { name: 'A run every 2 bars' })).toHaveAttribute('aria-checked', 'true');
	await drops.getByRole('radio', { name: 'Bounce' }).click();
	await page.waitForTimeout(SETTLED);
	await drops.getByRole('radio', { name: 'A run at each new chord' }).click();
	await page.waitForTimeout(SETTLED);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.sound).toMatchObject({ particle: 0.5, grain: 'drops', spinShape: 'bounce', spinLength: 'chord' });
	expect(await page.locator('.df-swarm').boundingBox()).toEqual(card);
	expect(await page.locator('.df-swarm .df-big').boundingBox()).toEqual(screen);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(drops.getByRole('radio', { name: 'A run every 2 bars' })).toHaveAttribute('aria-checked', 'true');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(drops.getByRole('radio', { name: 'Spin' })).toHaveAttribute('aria-checked', 'true');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(group.getByRole('radio', { name: 'Fine' })).toHaveAttribute('aria-checked', 'true');
	await expect(drops).toHaveCount(0);
	expect(await page.locator('.df-swarm .df-big').boundingBox()).toEqual(screen);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(knob).toHaveAttribute('aria-valuetext', 'Off: a wave');
});

// Item 52: Drift's Sound section from the Synth's cards' parts (option C of three mockups): the
// fades on the swarm's screen, a keyboard of the chord, Pulse's screen
test('item 52: Drift\'s fades dragged on the swarm\'s screen (9 bars spaced by the square root), one undo step a drag; a click away from the grips plays the chord', async ({ page }) => {
	// Tall enough for the whole screen: the drags are by mouse, its lower grip about 1000 px down (item 82)
	await page.setViewportSize({ width: 1600, height: 1100 });
	await showKey(page, 'Drift').click();
	const plates = page.getByRole('group', { name: /^Plates, bar / });
	for (const n of ['A', 'C', 'E']) await plates.getByRole('button', { name: new RegExp(`^${n} \\(`) }).click();
	const screen = page.locator('.df-swarm .df-big');
	const attack = page.getByRole('slider', { name: 'Attack' }), release = page.getByRole('slider', { name: 'Release' });
	await expect(attack).toHaveAttribute('aria-valuetext', '1 bar');
	await expect(release).toHaveAttribute('aria-valuetext', '1 bar');
	await expect(screen.locator('.sp-title small')).toContainText('in 1 bar · out 1 bar');
	await page.waitForTimeout(SETTLED);
	// The grips: the peak at Attack, the end at Attack + a bar + Release, on a ruler of 9 bars
	// spaced by the square root (as the Envelope card spaces time): 1 bar a third of the way, 3
	// bars 58 %
	const box = (await screen.boundingBox())!;
	const grips = screen.locator('.sp-handle');
	await expect(grips).toHaveCount(2);
	const at = async (i: number) => { const g = (await grips.nth(i).boundingBox())!; return { x: g.x + g.width / 2, y: g.y + g.height / 2 }; };
	expect(((await at(0)).x - box.x) / box.width).toBeCloseTo(Math.sqrt(1 / 9), 2);
	expect(((await at(1)).x - box.x) / box.width).toBeCloseTo(Math.sqrt(3 / 9), 2);
	const drag = async (i: number, bars: number) => {
		const from = await at(i);
		await page.mouse.move(from.x, from.y);
		await page.mouse.down();
		await page.mouse.move(box.x + Math.sqrt(bars / 9) * box.width, from.y, { steps: 6 });
		await page.mouse.up();
		await page.waitForTimeout(SETTLED);
	};
	// Attack to 2 bars; then the end to 6 bars (2 + 1 + Release 3)
	await drag(0, 2);
	await expect(attack).toHaveAttribute('aria-valuetext', '2 bars');
	await expect(release).toHaveAttribute('aria-valuetext', '1 bar');
	await drag(1, 6);
	await expect(release).toHaveAttribute('aria-valuetext', '3 bars');
	await expect(screen.locator('.sp-title small')).toContainText('in 2 bars · out 3 bars');
	expect(((await at(1)).x - box.x) / box.width).toBeCloseTo(Math.sqrt(6 / 9), 2);
	const data = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	expect(data.drift.sound).toMatchObject({ attack: 2, release: 3 });
	// One undo step a drag
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(release).toHaveAttribute('aria-valuetext', '1 bar');
	await expect(attack).toHaveAttribute('aria-valuetext', '2 bars');
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(attack).toHaveAttribute('aria-valuetext', '1 bar');
	// A click away from the grips changes nothing and plays the bar's chord (stopped)
	await page.mouse.click(box.x + box.width * 0.85, box.y + box.height * 0.5);
	expect(await page.evaluate(() => (window as any).__peakOver(800) as Promise<number>)).toBeGreaterThan(0.02);
	await expect(attack).toHaveAttribute('aria-valuetext', '1 bar');
	await expect(release).toHaveAttribute('aria-valuetext', '1 bar');
	// and makes no undo step: Redo still brings both drags back
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(attack).toHaveAttribute('aria-valuetext', '2 bars');
	await expect(release).toHaveAttribute('aria-valuetext', '3 bars');
});

test('item 52: Drift\'s Chord keyboard lights and names the voiced notes (upright from 1200 px, across under it) and plays them; Pulse\'s screen draws its gate or duck over a bar', async ({ page }) => {
	await page.setViewportSize({ width: 1600, height: 1000 });
	await showKey(page, 'Drift').click();
	const chord = page.getByRole('group', { name: 'Drift chord' });
	await expect(chord.getByRole('button', { name: 'Nothing held in this bar' })).toBeVisible();
	await expect(chord.locator('.df-kname')).toHaveCount(0);
	const plates = page.getByRole('group', { name: /^Plates, bar / });
	for (const n of ['A', 'C', 'E']) await plates.getByRole('button', { name: new RegExp(`^${n} \\(`) }).click();
	// A minor, close: A3 C4 E4, lit and named, low to high
	const names = chord.locator('.df-kname.df-kup');
	await expect(names).toHaveText(['A3', 'C4', 'E4']);
	await expect(chord.locator('svg.df-kup rect[style]')).toHaveCount(3);
	await expect(chord.locator('.sp-title.df-kup')).toHaveText(/^ChordAmclose$/i);
	// Low root: A2 under it; an octave up, each an octave higher
	await chord.getByRole('radio', { name: 'Low root' }).click();
	await expect(names).toHaveText(['A2', 'A3', 'C4', 'E4']);
	await chord.getByRole('radio', { name: 'Octave up' }).click();
	await expect(names).toHaveText(['A3', 'A4', 'C5', 'E5']);
	await expect(chord.locator('.sp-title.df-kup small').nth(1)).toHaveText('low root · +1 oct');
	// Each name beside its key, none over another
	const tops = await names.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [r.top, r.bottom]));
	for (let i = 1; i < tops.length; i++) expect(tops[i][1]).toBeLessThanOrEqual(tops[i - 1][0] + 0.5);
	// The keyboard plays the chord (stopped)
	await chord.getByRole('button', { name: 'Hear Am', exact: true }).click();
	expect(await page.evaluate(() => (window as any).__peakOver(800) as Promise<number>)).toBeGreaterThan(0.02);
	// Under 1200 px, where the column is short: the keyboard across, the same names
	await page.setViewportSize({ width: 1024, height: 900 });
	await expect(names.first()).toBeHidden();
	await expect(chord.locator('.df-kname.df-kacross')).toHaveText(['A3', 'A4', 'C5', 'E5']);
	await expect(chord.locator('.df-kname.df-kacross').first()).toBeVisible();
	const lefts = await chord.locator('.df-kname.df-kacross').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => [r.left, r.right]));
	for (let i = 1; i < lefts.length; i++) expect(lefts[i][0]).toBeGreaterThanOrEqual(lefts[i - 1][1] - 0.5);
	await page.setViewportSize({ width: 1600, height: 1000 });

	// Pulse's screen: Off a flat line at the top; a 1/8 gate down and up 8 times; Duck at slot 1's
	// hits (every beat with nothing on it), its steps lit
	const pulse = page.getByRole('group', { name: /^Drift pulse/ });
	const line = pulse.locator('.df-pline'), read = pulse.locator('.df-pread');
	const ys = async () => [...new Set(((await line.getAttribute('d')) ?? '').match(/-?\d+(\.\d+)?/g)!.filter((_, i) => i % 2 === 1))];
	await expect(read).toHaveText('off: the chords held');
	expect(await ys()).toEqual(['6.0']);
	await expect(pulse.locator('.df-tick')).toHaveCount(16);
	await pulse.getByRole('radio', { name: /every 1\/8/ }).click();
	await expect(read).toHaveText('1/8 gate · 70%');
	expect((await ys()).length).toBe(2);
	expect(((await line.getAttribute('d'))!.match(/ L[\d.]+ 6\.0 L[\d.]+ (?!6\.0)/g) ?? []).length).toBe(8);
	await expect(pulse.locator('.df-tick.on')).toHaveCount(0);
	await pulse.getByRole('radio', { name: /^Pulse: Duck/ }).click();
	await expect(read).toHaveText('duck at slot 1 · 70%');
	await expect(pulse.locator('.df-tick.on')).toHaveCount(4);
	// Depth 0 is flat again
	const depth = page.getByRole('slider', { name: 'Pulse depth' });
	await depth.focus();
	await page.keyboard.press('Home');
	await expect(read).toHaveText('duck at slot 1 · 0%');
	expect(await ys()).toEqual(['6.0']);
});

test('Drift\'s Wave ↔ particle in the export: 0 a steady chord, Fine a steady shimmer, Drops in runs on the bars, about as loud; the stems still add up', async ({ page }) => {
	await setTempo(page, 120);
	const held = [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]];
	const render = async () => unzip((await exportAudio(page, { bars: 4, ending: 'Loop', mix: true, stems: false, machineStems: true, midi: false, oneShot: false, normalize: false })).bytes);
	const get = (files: Record<string, Buffer>, part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	// 10 ms windows over bars 2–4 (bar 1 fades in): how loud on average, and the share of them
	// under a tenth of that (the gaps between grains)
	const grains = (wav: Buffer) => {
		const rms: number[] = [];
		for (let t = 2; t < 7.99; t += 0.01) rms.push(wavWindow(wav, t, t + 0.01).rms);
		const mean = Math.sqrt(rms.reduce((a, x) => a + x * x, 0) / rms.length);
		return { mean, gaps: rms.filter((x) => x < mean * 0.1).length / rms.length, swing: Math.max(...rms) / mean };
	};
	const setup = (particle: number, grain: string, spin: object = {}) => (d: any) => {
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, spread: 0.5, drift: 0.3, cutoff: 3000, particle, grain }, spin);
		d.drift.pedals = 0;
	};
	await importDrift(page, 'Wave', held, setup(0, 'fine'));
	const wave = grains(get(await render(), 'mix'));
	await importDrift(page, 'Fine', held, setup(1, 'fine'));
	const fine = grains(get(await render(), 'mix'));
	await importDrift(page, 'Drops', held, setup(1, 'drops'));
	const dropsFiles = await render();
	const drops = grains(get(dropsFiles, 'mix'));
	// The plain chord is steady; Fine's grains, evenly spread (item 39), seldom leave a gap (about
	// 7 % of the windows; at random times this test asked for over 15 %); Drops come and go
	expect(wave.gaps).toBe(0);
	expect(wave.swing).toBeLessThan(2);
	expect(fine.gaps).toBeLessThan(0.1);
	expect(drops.gaps).toBeGreaterThan(fine.gaps + 0.2);
	expect(drops.swing).toBeGreaterThan(fine.swing);
	// Drops' runs (item 39): the energy in each bar's quarters. Spin over 2 bars (the default): a
	// run at bars 1 and 3, fast at first and slowing (each drop as loud), the ball at rest for the
	// run's last quarter of a bar
	const quarters = (wav: Buffer) => Array.from({ length: 16 }, (_, q) => wavWindow(wav, q * 0.5, q * 0.5 + 0.5).rms ** 2);
	const spin = quarters(get(dropsFiles, 'mix'));
	expect(spin[8]).toBeGreaterThan(2 * spin[13]); // bar 3's first quarter, bar 4's second
	expect(spin[15]).toBeLessThan(spin[8] / 10);
	expect(spin[7]).toBeLessThan(spin[8] / 10); // bar 2's last quarter: before bar 3's run
	// Rise over 1 bar: slow at first, then faster and louder into the next bar line
	await importDrift(page, 'Rise', held, setup(1, 'drops', { spinShape: 'rise', spinLength: 1 }));
	const rise = quarters(get(await render(), 'mix'));
	for (const bar of [1, 2, 3]) expect(rise[bar * 4 + 3], `bar ${bar + 1}`).toBeGreaterThan(3 * rise[bar * 4]);
	// About as loud on average (Fine as the plain chord, Drops about 4 dB under: its grains are capped at 3 times the level)
	for (const g of [fine, drops]) {
		expect(g.mean).toBeGreaterThan(wave.mean * 0.6);
		expect(g.mean).toBeLessThan(wave.mean * 1.7);
	}
	// The machine stems add up (Drift's is all of it)
	const d = wavSamples(get(dropsFiles, 'drift')).samples, m = wavSamples(get(dropsFiles, 'mix')).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(d[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
});

// Chop START (the plan's item 65)

test('Chop (item 65): a row in Song, picking no instrument; its toggle (counted), Cut and Fill lists, Every and Depth; saved, one undo step each; File → New turns it off', async ({ page }) => {
	const projectChop = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.chop;
	const row = page.getByRole('group', { name: 'Chop' });
	const toggle = row.getByRole('switch', { name: 'Chop' });
	// In a narrower window under Drift's row, over the patterns, its screen where the machines' steps
	// are; from 1200 px beside the machines' rows, level with the first, over the patterns still
	const boxes = async () => ({
		row: (await row.boundingBox())!, screen: (await row.locator('.cr-screen').boundingBox())!,
		synth: (await page.locator('.mr-row[data-machine="rhythm"]').boundingBox())!, drift: (await page.locator('.mr-row[data-machine="drift"]').boundingBox())!,
		steps: (await page.locator('.mr-row[data-machine="drift"] .mr-cells').boundingBox())!, patterns: (await page.getByRole('group', { name: 'Patterns' }).boundingBox())!,
	});
	await page.setViewportSize({ width: 1024, height: 1200 });
	const narrow = await boxes();
	expect(narrow.row.y).toBeGreaterThanOrEqual(narrow.drift.y + narrow.drift.height);
	expect(narrow.row.y + narrow.row.height).toBeLessThanOrEqual(narrow.patterns.y);
	expect(Math.abs(narrow.screen.x - narrow.steps.x)).toBeLessThan(3);
	expect(Math.abs(narrow.screen.x + narrow.screen.width - (narrow.steps.x + narrow.steps.width))).toBeLessThan(3);
	await page.setViewportSize({ width: 1600, height: 1200 });
	await openPart(page, 'Song');
	const wide = await boxes();
	expect(wide.row.x).toBeGreaterThan(wide.synth.x + wide.synth.width);
	expect(wide.row.y).toBeLessThan(wide.synth.y + wide.synth.height);
	expect(wide.row.y + wide.row.height).toBeLessThanOrEqual(wide.patterns.y);
	// The scope and the spectrogram side by side
	const [scope, spec] = await page.locator('.mr-monitor .mr-screen').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
	expect(Math.abs(scope.top - spec.top)).toBeLessThan(1);
	expect(spec.left).toBeGreaterThan(scope.right - 1);

	// Not a machine: a click on its screen picks none
	await expect(page.locator('.mr-row.is-chosen')).toHaveAttribute('data-machine', 'rhythm');
	await row.locator('.cr-screen').click();
	await expect(page.locator('.mr-row.is-chosen')).toHaveAttribute('data-machine', 'rhythm');
	await expect(toggle).toHaveAttribute('aria-checked', 'false');
	expect(await projectChop()).toEqual({ enabled: false, cut: '1/16', fill: 'roll', every: 4, depth: 1 });
	await page.waitForTimeout(SETTLED);

	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	expect(await counted()).not.toContain('tool/chop');
	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-checked', 'true');
	expect(await counted()).toContain('tool/chop');
	await page.waitForTimeout(SETTLED);
	// Cut: its window opens a list of seven (Skip and Spread since item 79, gentler than Scatter,
	// before it), each with its words; a pick closes it
	await row.getByRole('button', { name: 'Cut: 1/16' }).click();
	const cuts = page.getByRole('listbox', { name: 'Cut' });
	await expect(cuts.getByRole('option')).toHaveCount(7);
	// It opens down, or up when a low window ends too soon under it (item 83: Song is under the pads)
	const listAt = async () => { const b = (await cuts.boundingBox())!, k = (await row.getByRole('button', { name: 'Cut: 1/16' }).boundingBox())!; return { b, below: b.y > k.y }; };
	expect((await listAt()).below).toBe(true);
	await row.getByRole('button', { name: 'Cut: 1/16' }).click();
	await page.setViewportSize({ width: 1600, height: 760 });
	await row.getByRole('button', { name: 'Cut: 1/16' }).click();
	const up = await listAt();
	expect(up.below).toBe(false);
	expect(up.b.y).toBeGreaterThanOrEqual(0);
	expect(up.b.y + up.b.height).toBeLessThanOrEqual(760);
	await row.getByRole('button', { name: 'Cut: 1/16' }).click();
	await page.setViewportSize({ width: 1600, height: 1200 });
	await row.getByRole('button', { name: 'Cut: 1/16' }).click();
	await expect(cuts.getByRole('option', { name: /^Skip/ })).toContainText('a record catching');
	await expect(cuts.getByRole('option', { name: /^Spread/ })).toContainText('first 16th or 8th twice');
	await expect(cuts.getByRole('option', { selected: true })).toContainText('1/16');
	await expect(cuts.getByRole('option', { name: /^Trance/ })).toContainText('A trance gate');
	await cuts.getByRole('option', { name: /^Trance/ }).click();
	await expect(cuts).toBeHidden();
	await expect(row.getByRole('button', { name: 'Cut: Trance' })).toBeFocused();
	await page.waitForTimeout(SETTLED);
	// Fill: Esc closes its list; → on its window steps it
	await row.getByRole('button', { name: 'Fill: Roll' }).click();
	await expect(page.getByRole('listbox', { name: 'Fill' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('listbox', { name: 'Fill' })).toBeHidden();
	await page.keyboard.press('ArrowRight');
	await expect(row.getByRole('button', { name: 'Fill: Stop' })).toBeVisible();
	await page.waitForTimeout(SETTLED);
	// Every: 4, 8, At change (item 75), then round to 1; Shift+click back to At change and 8
	await row.getByRole('button', { name: 'Fill every 4 bars' }).click();
	await row.getByRole('button', { name: 'Fill every 8 bars' }).click();
	await row.getByRole('button', { name: 'Fill at each change' }).click();
	await row.getByRole('button', { name: 'Fill every bar' }).click({ modifiers: ['Shift'] });
	await row.getByRole('button', { name: 'Fill at each change' }).click({ modifiers: ['Shift'] });
	await expect(row.getByRole('button', { name: 'Fill every 8 bars' })).toBeVisible();
	await page.waitForTimeout(SETTLED);
	// Depth, a mini knob
	await row.getByRole('slider', { name: 'Chop depth' }).focus();
	for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowDown');
	await expect(row.getByRole('slider', { name: 'Chop depth' })).toHaveAttribute('aria-valuetext', '90%');
	await page.waitForTimeout(SETTLED);
	expect(await projectChop()).toEqual({ enabled: true, cut: 'trance', fill: 'stop', every: 8, depth: 0.9 });

	// One undo step each
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	await undo.click();
	await expect(row.getByRole('slider', { name: 'Chop depth' })).toHaveAttribute('aria-valuetext', '100%');
	await undo.click();
	await expect(row.getByRole('button', { name: 'Fill every 4 bars' })).toBeVisible();
	await undo.click();
	await expect(row.getByRole('button', { name: 'Fill: Roll' })).toBeVisible();
	await undo.click();
	await expect(row.getByRole('button', { name: 'Cut: 1/16' })).toBeVisible();
	await undo.click();
	await expect(toggle).toHaveAttribute('aria-checked', 'false');

	// A project with it on keeps it; File → New turns it off
	await importChanged(page, 'Chopped', (d) => { d.chop = { enabled: true, cut: 'scatter', fill: 'spin', every: 2, depth: 0.5 }; });
	await expect(toggle).toHaveAttribute('aria-checked', 'true');
	await expect(row.getByRole('button', { name: 'Cut: Scatter' })).toBeVisible();
	await expect(row.getByRole('button', { name: 'Fill: Spin' })).toBeVisible();
	await expect(row.getByRole('button', { name: 'Fill every 2 bars' })).toBeVisible();
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(toggle).toHaveAttribute('aria-checked', 'false');
	expect(await projectChop()).toEqual({ enabled: false, cut: '1/16', fill: 'roll', every: 4, depth: 1 });
});

test('Chop in the export (item 65): 1/16 halves every 16th, Depth mixes it back, Stop slows each bar\'s last beat to nothing; a machine at Pedals 0 or with its FX off is uncut; the stems add up', async ({ page }) => {
	await setTempo(page, 120); // a step is 0.125 s, a bar 2 s
	const held = [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]];
	// No other pedal, so the cut is all there is between the machines and the mix
	const plain = (d: any) => { for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = false; };
	// (each import starts from the project before it: Drift's FX back on)
	const chord = (d: any) => {
		plain(d);
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0.5, spread: 0, drift: 0, cutoff: 3000 });
		d.drift.pedals = 0;
		d.mixer.fx.drift = true;
	};
	const chop = (c: object) => ({ enabled: true, cut: '1/16', fill: 'off', every: 4, depth: 1, ...c });
	const render = async (machineStems = false) => (await exportAudio(page, { bars: 4, ending: 'Loop', mix: true, stems: false, machineStems, midi: false, oneShot: false, normalize: false })).bytes;
	// The open and the shut half of each 16th in bars 2 to 4
	const halves = (wav: Buffer) => Array.from({ length: 48 }, (_, i) => {
		const t = 2 + i * 0.125;
		return { open: wavWindow(wav, t + 0.008, t + 0.055).rms, shut: wavWindow(wav, t + 0.07, t + 0.12).rms };
	});

	// 1/16 at full Depth: each 16th sounds for its first half, then nothing
	await importDrift(page, 'Chop 1/16', held, (d) => { chord(d); d.chop = chop({}); });
	for (const [i, h] of halves(await render()).entries()) {
		expect(h.open, `16th ${i}`).toBeGreaterThan(0.02);
		expect(h.shut, `16th ${i}`).toBeLessThan(h.open * 0.02);
	}
	// At Depth 50 %, the shut half is half as loud
	await importDrift(page, 'Chop half', held, (d) => { chord(d); d.chop = chop({ depth: 0.5 }); });
	for (const [i, h] of halves(await render()).entries()) {
		expect(h.shut / h.open, `16th ${i}`).toBeGreaterThan(0.4);
		expect(h.shut / h.open, `16th ${i}`).toBeLessThan(0.6);
	}
	// Drift with its FX off: not cut
	await importDrift(page, 'Chop dry', held, (d) => { chord(d); d.chop = chop({}); d.mixer.fx.drift = false; });
	for (const [i, h] of halves(await render()).entries()) expect(h.shut / h.open, `16th ${i}`).toBeGreaterThan(0.8);

	// Stop every bar: the last beat slows (its pitch falls) and fades out by the bar line, and the
	// next bar comes back at once
	await importDrift(page, 'Chop stop', held, (d) => { chord(d); d.chop = chop({ cut: 'off', fill: 'stop', every: 1 }); });
	const stop = await render();
	const { rate, samples } = wavSamples(stop);
	const crossings = (from: number, to: number) => {
		let n = 0;
		for (let i = Math.round(from * rate) + 1; i < Math.round(to * rate); i++) if ((samples[i - 1] < 0) !== (samples[i] < 0)) n++;
		return n / (to - from);
	};
	for (const bar of [1, 2, 3]) {
		const t = bar * 2;
		const steady = wavWindow(stop, t + 0.5, t + 0.9).rms;
		expect(crossings(t + 1.8, t + 1.9), `bar ${bar + 1}`).toBeLessThan(crossings(t + 0.5, t + 0.9) * 0.5);
		expect(wavWindow(stop, t + 1.975, t + 1.995).rms, `bar ${bar + 1}`).toBeLessThan(steady * 0.3);
		if (bar < 3) expect(wavWindow(stop, t + 2.01, t + 2.1).rms, `bar ${bar + 2}`).toBeGreaterThan(steady * 0.7);
	}

	// Bass alone, a long note every beat: at Pedals 0 uncut, at Pedals 100 % cut; with Drift's chord
	// and a trance gate with a roll every bar, the machine stems add up to the mix
	const bass = (pedals: number) => (d: any) => {
		chord(d);
		d.bass.pedals = pedals;
		Object.assign(d.bass.sound, { wave: 'saw', sub: 0, cutoff: 600, resonance: 0, envAmount: 0, decayMs: 2000 });
		const on = [0, 4, 8, 12];
		Object.assign(d.bass.lane, {
			steps: Array.from({ length: 16 }, (_, i) => on.includes(i)), velocities: Array(16).fill(1), pitches: Array(16).fill(55),
			accents: Array(16).fill(false), slides: Array(16).fill(false), ties: Array(16).fill(false),
		});
	};
	await importDrift(page, 'Bass at 0', [], (d) => { bass(0)(d); d.chop = chop({}); });
	const firsts = (wav: Buffer) => halves(wav).filter((_, i) => i % 4 === 0);
	for (const [i, h] of firsts(await render()).entries()) expect(h.shut / h.open, `beat ${i}`).toBeGreaterThan(0.5);
	await importDrift(page, 'Bass at 1', [], (d) => { bass(1)(d); d.chop = chop({}); });
	for (const [i, h] of firsts(await render()).entries()) expect(h.shut, `beat ${i}`).toBeLessThan(h.open * 0.05);
	await importDrift(page, 'Chop stems', held, (d) => { bass(1)(d); d.chop = chop({ cut: 'trance', fill: 'roll', every: 1 }); });
	const files = unzip(await render(true));
	const f = (part: string) => wavSamples(files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!]).samples;
	const m = f('mix'), dr = f('drift'), b = f('bass');
	let worst = 0, loud = 0;
	for (let i = 0; i < m.length; i++) { worst = Math.max(worst, Math.abs(dr[i] + b[i] - m[i])); loud = Math.max(loud, Math.abs(m[i])); }
	expect(loud).toBeGreaterThan(0.05);
	expect(worst).toBeLessThan(1e-3);
});

test('Chop live (item 65): 1/16 on a held chord shuts half of every 16th while playing; off, it holds', async ({ page }) => {
	await setTempo(page, 60); // a 16th is 0.25 s: 125 ms open, 125 ms shut
	await importDrift(page, 'Chop live', [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]], (d) => {
		for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = false;
		Object.assign(d.drift.sound, { attack: 0.1, release: 0.25 });
		d.drift.pedals = 0;
		d.chop = { enabled: true, cut: '1/16', fill: 'off', every: 4, depth: 1 };
	});
	// The louder channel's peak every 15 ms for 2 s: near nothing a good part of the time, or never
	const quiet = async () => {
		const peaks = (await page.evaluate(() => (window as any).__channelPeaksOver(2000) as Promise<number[][]>)).map((p) => Math.max(...p));
		const loudest = Math.max(...peaks);
		expect(loudest).toBeGreaterThan(0.02);
		return peaks.filter((p) => p < loudest * 0.1).length / peaks.length;
	};
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(1500);
	expect(await quiet()).toBeGreaterThan(0.2);
	// Off while playing: the chord holds
	await openPart(page, 'Song');
	await page.getByRole('group', { name: 'Chop' }).getByRole('switch', { name: 'Chop' }).click();
	await page.waitForTimeout(300);
	const held = await quiet();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(held).toBeLessThan(0.03);
});

// Chop END

// The master switch (the plan's item 68) START

test('item 68: MASTER in the Effects card\'s header (counted), off to begin with: saved, one undo step; a sound preset leaves it; File → New and a project from before it have it off', async ({ page }) => {
	const sw = page.getByRole('switch', { name: 'Master', exact: true });
	await openPart(page, 'Pedals');
	await expect(page.locator('#effects-panel .pt-subheader').getByRole('switch', { name: 'Master', exact: true })).toBeVisible();
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.master;
	expect(await saved()).toEqual({ enabled: false });
	await page.waitForTimeout(SETTLED);
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	expect(await counted()).not.toContain('tool/master');
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	expect(await counted()).toContain('tool/master');
	await page.waitForTimeout(SETTLED);
	expect(await saved()).toEqual({ enabled: true });
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	// It's the song's, not the pedals': a Synth sound preset (which sets the pedals) leaves it on
	await openPart(page, 'Sound');
	await pick(soundsBox(page), 'Pizz');
	await openPart(page, 'Pedals');
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	// File → New: off
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	// A project saved with it on keeps it; a whole project saved before it has it off
	await importChanged(page, 'Mastered', (d) => { d.master = { enabled: true }; });
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	await importChanged(page, 'Before master', (d) => { delete d.master; });
	await expect(sw).toHaveAttribute('aria-checked', 'false');
});

test('item 68: MASTER makes a quiet song about twice as loud, exported and live, under the limiter; the stems of a loop still add up to its mix', async ({ page }) => {
	await turnOnPads(page, [0, 4, 8, 12]);
	// Quiet (Volume 0.15), so the compressor hardly works and +6 dB is most of what's heard
	await importChanged(page, 'Quiet', (d) => {
		d.transport.volume = 0.15;
		for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = false;
	});
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(4);
	const sw = page.getByRole('switch', { name: 'Master', exact: true });
	const mix = async () => wavWindow(await exportWav(page), 0, 2);
	const off = await mix();
	await openPart(page, 'Pedals');
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	const on = await mix();
	expect(off.peak).toBeGreaterThan(0.01);
	expect(on.rms / off.rms).toBeGreaterThan(1.5);
	expect(on.rms / off.rms).toBeLessThan(2.1);
	expect(on.peak).toBeLessThanOrEqual(0.8915);

	// A loop, at full volume with the pedals on: the effects stems add up to the mix
	await importChanged(page, 'Loud loop', (d) => {
		d.transport.volume = 1;
		d.fx.reverb.enabled = true;
		d.fx.delay.enabled = true;
		Object.assign(d.synth.noise, { enabled: true, amount: 0.5 });
	});
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	const zip = await exportAudio(page, { bars: 1, ending: 'Loop', mix: true, stems: true, machineStems: false, midi: false, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const names = Object.keys(files).filter((k) => k.endsWith('.wav'));
	const mixName = names.find((k) => k.endsWith('_mix.wav'))!;
	expect(names.length).toBeGreaterThan(3);
	for (const ch of [0, 1]) {
		const m = wavSamples(files[mixName], ch).samples;
		const stems = names.filter((k) => k !== mixName).map((k) => wavSamples(files[k], ch).samples);
		let worst = 0, loudest = 0;
		for (let i = 0; i < m.length; i++) {
			worst = Math.max(worst, Math.abs(stems.reduce((a, x) => a + x[i], 0) - m[i]));
			loudest = Math.max(loudest, Math.abs(m[i]));
		}
		expect(worst, `channel ${ch}`).toBeLessThan(1e-3);
		expect(loudest, `channel ${ch}`).toBeLessThanOrEqual(0.8915);
	}

	// Live: louder while on, back as it was once off
	await importChanged(page, 'Quiet live', (d) => {
		d.transport.volume = 0.15;
		for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = false;
		d.synth.noise.enabled = false;
		d.master = { enabled: false };
	});
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(500);
	const level = () => page.evaluate(() => (window as any).__peakOver(2100) as Promise<number>);
	const liveOff = await level();
	await sw.click();
	await page.waitForTimeout(400);
	const liveOn = await level();
	await sw.click();
	await page.waitForTimeout(400);
	const liveBack = await level();
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(liveOff).toBeGreaterThan(0.01);
	expect(liveOn / liveOff).toBeGreaterThan(1.5);
	expect(liveOn).toBeLessThanOrEqual(0.8915);
	expect(Math.abs(liveBack / liveOff - 1)).toBeLessThan(0.1);
});

// The master switch END

// Every on the pads, and Chop in the song START (item 75)

test("item 75: Every on a Synth and a Bass pad: its ⋮ menu's row (the screen names the bar), squares on the pad's foot, kept by its pattern, saved, one undo step; a project from before plays every bar", async ({ page }) => {
	const project = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	await turnOnPads(page, [0, 8]);
	await page.waitForTimeout(SETTLED);
	// Pad 9's ⋮: the drum step's seven keys (item 82's two last), Every bar lit
	await page.locator('.pad-settings-dot').nth(8).click();
	const every = page.locator('.pad-popover').getByRole('group', { name: 'Every', exact: true });
	await expect(every.getByRole('button')).toHaveCount(7);
	expect(await every.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0); // on one line
	await expect(every.getByRole('button', { name: 'Every bar' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.pad-popover .pp-every-read')).toHaveText('Every bar');
	expect(await counted()).not.toContain('tool/pad_every');
	await every.getByRole('button', { name: 'The 2nd bar of every 2' }).click();
	await expect(every.getByRole('button', { name: 'The 2nd bar of every 2' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('.pad-popover .pp-every-read')).toHaveText('Bar 2 of 2');
	expect(await counted()).toContain('tool/pad_every');
	await page.keyboard.press('Escape');
	// Two squares along the pad's foot, the 2nd lit; its wave raised over them; named
	const pad9 = pads(page).nth(8);
	await expect(pad9.locator('.ev-dots i')).toHaveCount(2);
	await expect(pad9.locator('.ev-dots i').nth(1)).toHaveClass(/lit/);
	await expect(pad9.locator('.wave-badge')).toHaveClass(/ev-raised/);
	await expect(pad9).toHaveAttribute('aria-label', /, bar 2 of 2$/);
	await expect(pads(page).nth(0).locator('.ev-dots')).toHaveCount(0);
	const pd = (await pad9.boundingBox())!, dots = (await pad9.locator('.ev-dots').boundingBox())!;
	const wave = (await pad9.locator('.wave-badge').boundingBox())!;
	expect(dots.y + dots.height).toBeGreaterThan(pd.y + pd.height - 10);
	expect(wave.y + wave.height).toBeLessThanOrEqual(dots.y + 1);
	await page.waitForTimeout(SETTLED);
	expect((await project()).instruments.find((i: any) => i.name === 'synth-voice').every[8]).toBe('2/2');

	// One undo step
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(pad9.locator('.ev-dots')).toHaveCount(0);
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(pad9.locator('.ev-dots i')).toHaveCount(2);

	// Bass's pad 13: the 4th bar of every 4, a turn before the loop repeats
	await showKey(page, 'Bass').click();
	await turnOnPads(page, [12]);
	await page.locator('.pad-settings-dot').nth(12).click();
	await page.locator('.pad-popover').getByRole('group', { name: 'Every', exact: true }).getByRole('button', { name: 'The 4th bar of every 4' }).click();
	await expect(page.locator('.pad-popover .pp-every-read')).toHaveText('Bar 4 of 4');
	await page.keyboard.press('Escape');
	await expect(pads(page).nth(12).locator('.ev-dots i')).toHaveCount(4);
	await expect(pads(page).nth(12).locator('.ev-dots i').nth(3)).toHaveClass(/lit/);
	await page.waitForTimeout(SETTLED);
	expect((await project()).bass.lane.every[12]).toBe('4/4');

	// Kept by its pattern: B has none, back to A has them
	await openPart(page, 'Song');
	await slotButton(page, 'B').click();
	await expect(pads(page).nth(12).locator('.ev-dots')).toHaveCount(0);
	await slotButton(page, 'A').click();
	await expect(pads(page).nth(12).locator('.ev-dots i')).toHaveCount(4);
	await showKey(page, 'Synth').click();
	await expect(pads(page).nth(8).locator('.ev-dots i')).toHaveCount(2);

	// A project saved before Every: every step every bar
	await importChanged(page, 'Before Every', (d) => {
		delete d.instruments.find((i: any) => i.name === 'synth-voice').every;
		delete d.bass.lane.every;
	});
	await expect(page.locator('.pad-row .ev-dots')).toHaveCount(0);
});

test('item 75: Every in the export, live and in the MIDI file: a Synth step on the 2nd bar of 2, a Bass step on the 4th of 4, bars counted from the first; the stems add up', async ({ page }) => {
	await setTempo(page, 120); // a step is 0.125 s, a bar 2 s
	await importBassMix(page, 'Every', (d) => {
		const lane = d.instruments.find((i: any) => i.name === 'synth-voice');
		lane.every = Array.from({ length: 16 }, (_, i) => (i === 8 ? '2/2' : 'all'));
		d.bass.lane.steps = Array.from({ length: 16 }, (_, i) => i === 0 || i === 12);
		d.bass.lane.every = Array.from({ length: 16 }, (_, i) => (i === 12 ? '4/4' : 'all'));
		d.fx.reverb.enabled = false;
	});
	const zip = await exportAudio(page, { bars: 4, ending: 'Loop', mix: true, stems: false, machineStems: true, midi: true, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const f = (part: string) => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	const midi = files[Object.keys(files).find((k) => k.endsWith('.mid'))!];
	// The MIDI file, in steps: the Synth's step 9 in bars 2 and 4; Bass's step 13 in bar 4
	expect(midiNoteOns(midi, 0x90).map(([, t]) => t / 120)).toEqual([0, 16, 24, 32, 48, 56]);
	expect(midiNoteOns(midi, 0x91).map(([, t]) => t / 120)).toEqual([0, 16, 32, 48, 60]);
	// The Synth's stem: step 9 (1 s into a bar) only in bars 2 and 4
	const synth = f('synth');
	const at9 = [0, 1, 2, 3].map((b) => wavWindow(synth, b * 2 + 1, b * 2 + 1.06).peak);
	expect(at9[1]).toBeGreaterThan(0.05);
	expect(at9[3]).toBeGreaterThan(0.05);
	expect(at9[0]).toBeLessThan(at9[1] * 0.25);
	expect(at9[2]).toBeLessThan(at9[3] * 0.25);
	// Bass's stem: step 13 (1.5 s into a bar) only in bar 4
	const bass = f('bass');
	const at13 = [0, 1, 2, 3].map((b) => wavWindow(bass, b * 2 + 1.5, b * 2 + 1.56).peak);
	expect(at13[3]).toBeGreaterThan(0.05);
	for (const b of [0, 1, 2]) expect(at13[b], `bar ${b + 1}`).toBeLessThan(at13[3] * 0.25);
	// The stems add up to the mix
	const m = wavSamples(f('mix')).samples, s1 = wavSamples(synth).samples, s2 = wavSamples(bass).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(s1[i] + s2[i] - m[i]));
	expect(worst).toBeLessThan(2e-3);

	// Live, bars counted from Play: notes on step 9 in bars 2 and 4, on step 13 in bar 4
	await setTempo(page, 300); // a step 0.05 s, a bar 0.8 s
	await page.evaluate(() => { (window as any).__starts.length = 0; });
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(3600); // four bars and a bit
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	const starts = await page.evaluate(() => ((window as any).__starts as { osc: boolean; when: number }[]).filter((s) => s.osc && s.when > 0).map((s) => s.when));
	const t0 = Math.min(...starts);
	const at = (bar: number, step: number) => starts.some((w) => Math.abs(w - t0 - (bar * 16 + step) * 0.05) < 0.002);
	expect([0, 1, 2, 3].map((b) => at(b, 0))).toEqual([true, true, true, true]);
	expect([0, 1, 2, 3].map((b) => at(b, 8))).toEqual([false, true, false, true]);
	expect([0, 1, 2, 3].map((b) => at(b, 12))).toEqual([false, false, false, true]);
});

test('item 75: Chop in the song: a third row on each chain cell marks it (counted), hidden on an empty cell, dim while Chop is off; Every\'s fifth step At change; saved, one undo step each; a new song and File → New clear the marks', async ({ page }) => {
	const project = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	const mark = (n: number) => chainLink(page, n).getByRole('button', { name: `Cell ${n}: Chop`, exact: true });
	await importChanged(page, 'Chop marks', (d) => {
		d.patterns.chain = [0, 0, 1, ...Array(13).fill(null)];
		d.patterns.chainRepeats = [2, 1, 1, ...Array(13).fill(1)];
		d.patterns.chainOn = true;
	});
	// A third row under ×N, on the filled cells only; dim while Chop is off
	await openPart(page, 'Song');
	await expect(mark(1)).toBeVisible();
	await expect(mark(4)).toBeHidden();
	const rep = (await chainRep(page, 1).boundingBox())!, row = (await mark(1).boundingBox())!;
	expect(row.y).toBeGreaterThanOrEqual(rep.y + rep.height - 1);
	await expect(mark(1)).toHaveClass(/idle/);
	await expect(mark(1)).toHaveAttribute('title', /Chop is off/);
	await page.getByRole('group', { name: 'Chop' }).getByRole('switch', { name: 'Chop' }).click();
	await expect(mark(1)).not.toHaveClass(/idle/);
	await page.waitForTimeout(SETTLED);

	// A click marks the cell (B's), counted; saved only once one is
	expect((await project()).patterns.chainChop).toBeUndefined();
	await expect(mark(3)).toHaveAttribute('aria-pressed', 'false');
	await mark(3).click();
	await expect(mark(3)).toHaveAttribute('aria-pressed', 'true');
	await expect(mark(3)).toHaveClass(/on/);
	await expect(mark(1)).toHaveAttribute('title', /no Chop here/);
	expect(await counted()).toContain('song/chop_mark');
	await page.waitForTimeout(SETTLED);
	expect((await project()).patterns.chainChop).toEqual([false, false, true, ...Array(13).fill(false)]);

	// Every: 4, 8, At change ("Chg" on its small cap), then round to 1
	const chop = page.getByRole('group', { name: 'Chop' });
	await chop.getByRole('button', { name: 'Fill every 4 bars' }).click();
	await chop.getByRole('button', { name: 'Fill every 8 bars' }).click();
	await expect(chop.getByRole('button', { name: 'Fill at each change' })).toContainText('Chg');
	await page.waitForTimeout(SETTLED);
	expect((await project()).chop.every).toBe('change');
	await chop.getByRole('button', { name: 'Fill at each change' }).click();
	await expect(chop.getByRole('button', { name: 'Fill every bar' })).toBeVisible();
	await page.waitForTimeout(SETTLED);
	await chop.getByRole('button', { name: 'Fill every bar' }).click({ modifiers: ['Shift'] });
	await expect(chop.getByRole('button', { name: 'Fill at each change' })).toBeVisible();
	await page.waitForTimeout(SETTLED);

	// One undo step each (clicks in quick succession are one)
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	await undo.click();
	await expect(chop.getByRole('button', { name: 'Fill every bar' })).toBeVisible();
	await undo.click();
	await expect(chop.getByRole('button', { name: 'Fill at each change' })).toBeVisible();
	await undo.click();
	await expect(chop.getByRole('button', { name: 'Fill every 4 bars' })).toBeVisible();
	await undo.click();
	await expect(mark(3)).toHaveAttribute('aria-pressed', 'false');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(mark(3)).toHaveAttribute('aria-pressed', 'true');

	// A cell emptied hides its mark (kept, as its ×N is); a new song clears them
	await chainCell(page, 3).click({ modifiers: ['Shift'] }); // B → A
	await chainCell(page, 3).click({ modifiers: ['Shift'] }); // A → empty
	await expect(mark(3)).toBeHidden();
	await chainCell(page, 3).click(); // empty → A
	await expect(mark(3)).toHaveAttribute('aria-pressed', 'true');
	await turnOnPads(page, [0, 4]);
	await page.locator('.mr-dice').click();
	await expect(page.locator('.mr-chain .mr-link-chop[aria-pressed="true"]')).toHaveCount(0);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(mark(3)).toHaveAttribute('aria-pressed', 'true');
	// File → New: none
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	expect((await project()).patterns.chainChop).toBeUndefined();
});

test('item 75: Chop in the song, exported and live: At change stops the last bar before another pattern and the song\'s last, not A×2 into A; marked cells alone; the stems add up', async ({ page }) => {
	await setTempo(page, 120); // a step is 0.125 s, a bar 2 s
	const held = [[0, 2, 4], [0, 2, 4], [0, 2, 4], [0, 2, 4]];
	// A held chord, no other pedal; the song A×2 A B (four bars)
	const song = (d: any, chop: object, marks: number[] = []) => {
		for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = false;
		Object.assign(d.drift.sound, { attack: 0.25, release: 0.25, wave: 0.5, spread: 0, drift: 0, cutoff: 3000 });
		d.drift.pedals = 0;
		d.mixer.fx.drift = true;
		d.patterns.chain = [0, 0, 1, ...Array(13).fill(null)];
		d.patterns.chainRepeats = [2, 1, 1, ...Array(13).fill(1)];
		d.patterns.chainOn = true;
		d.patterns.chainChop = Array.from({ length: 16 }, (_, i) => marks.includes(i));
		d.chop = { enabled: true, cut: 'off', fill: 'stop', every: 'change', depth: 1, ...chop };
	};
	const render = async (machineStems = false) => {
		const zip = await exportAudio(page, { ending: 'Loop', mix: true, stems: false, machineStems, midi: false, oneShot: false, normalize: false });
		expect(zip.name).toMatch(/_chain-4bars(_mix\.wav|\.zip)$/);
		return zip.name.endsWith('.zip') ? unzip(zip.bytes) : { [zip.name]: zip.bytes };
	};
	const mixOf = (files: Record<string, Buffer>, part = 'mix') => files[Object.keys(files).find((k) => k.endsWith(`_${part}.wav`))!];
	// Which bars end in a stop: the bar's last 20 ms silent, against its steady middle
	const stopped = (wav: Buffer) => [0, 1, 2, 3].map((b) => wavWindow(wav, b * 2 + 1.975, b * 2 + 1.995).rms < wavWindow(wav, b * 2 + 0.5, b * 2 + 0.9).rms * 0.3);

	// At change: bar 3 (A into B) and bar 4 (the song's last); not bar 2 (A×2 into A)
	await importDrift(page, 'Chop at change', held, (d) => song(d, {}));
	const changes = await render(true);
	expect(stopped(mixOf(changes))).toEqual([false, false, true, true]);
	const d = wavSamples(mixOf(changes, 'drift')).samples, m = wavSamples(mixOf(changes)).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(d[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
	// Only B marked: only its change
	await importDrift(page, 'Chop at B', held, (d) => song(d, {}, [2]));
	expect(stopped(mixOf(await render()))).toEqual([false, false, false, true]);
	// A stop every bar, only the single A cell marked: bar 3 alone
	await importDrift(page, 'Chop in A', held, (d) => song(d, { every: 1 }, [1]));
	expect(stopped(mixOf(await render()))).toEqual([false, false, true, false]);

	// Live, as exported: the stops (a tape stop's curve, a beat long) at the end of bars 3 and 4,
	// then 7 and 8 (round again)
	await importDrift(page, 'Chop live', held, (d) => song(d, {}));
	await setTempo(page, 300); // a step 0.05 s, a bar 0.8 s
	await page.evaluate(() => {
		const w = window as any;
		w.__curves = [];
		const orig = AudioParam.prototype.setValueCurveAtTime;
		AudioParam.prototype.setValueCurveAtTime = function (this: AudioParam, values: any, start: number, dur: number) {
			if (values.length === 256) w.__curves.push({ start, dur });
			return (orig as any).call(this, values, start, dur);
		};
		w.__starts.length = 0;
	});
	const live = async () => {
		await page.evaluate(() => { (window as any).__curves.length = 0; (window as any).__starts.length = 0; });
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.waitForTimeout(3500); // four bars and a bit
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		const { curves, starts } = await page.evaluate(() => ({
			curves: (window as any).__curves as { start: number; dur: number }[],
			starts: ((window as any).__starts as { osc: boolean; when: number }[]).filter((s) => s.osc && s.when > 0).map((s) => s.when),
		}));
		const t0 = Math.min(...starts);
		// The bars (from 0) whose last beat a stop starts on
		return [...new Set(curves.filter((c) => Math.abs(c.dur - 0.2) < 1e-6).map((c) => Math.round((c.start - t0 - 0.6) / 0.8)))].filter((b) => b < 4);
	};
	expect(await live()).toEqual([2, 3]);
	// B marked: its change alone
	await openPart(page, 'Song');
	await chainLink(page, 3).getByRole('button', { name: 'Cell 3: Chop', exact: true }).click();
	expect(await live()).toEqual([3]);
});

// Item 79: the song's crash, a cymbal mark on each chain cell beside Chop's (the maintainer's
// pick: the drop's cymbal lives on the song's cells, whatever the kit)
test('item 79: the crash marks beside Chop\'s on the chain\'s cells: counted, saved, one undo step; a marked cell starts with the Sizzle, its first bar only, exported (the MIDI file\'s note 57) and live; Drums muted, none', async ({ page }) => {
	const project = async () => { await page.waitForTimeout(SETTLED); return JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data; };
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	const crash = (n: number) => chainLink(page, n).getByRole('button', { name: `Cell ${n}: Crash`, exact: true });
	const chop = (n: number) => chainLink(page, n).getByRole('button', { name: `Cell ${n}: Chop`, exact: true });
	await setTempo(page, 120); // a bar 2 s
	// The song A×2 B (three bars), no drum steps: only the crash plays
	await importDrums(page, 'Crash marks', [[], [], [], []], (d) => {
		for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = false;
		d.patterns.chain = [0, 1, ...Array(14).fill(null)];
		d.patterns.chainRepeats = [2, 1, ...Array(14).fill(1)];
		d.patterns.chainOn = true;
	});
	// Beside Chop's mark, in its row; on the filled cells only
	await openPart(page, 'Song');
	await expect(crash(1)).toBeVisible();
	await expect(crash(3)).toBeHidden();
	const c = (await crash(1).boundingBox())!, m = (await chop(1).boundingBox())!;
	expect(Math.abs(c.y - m.y)).toBeLessThan(1);
	expect(c.x).toBeGreaterThanOrEqual(m.x + m.width - 1);
	expect(c.height).toBeGreaterThanOrEqual(7);

	// A click marks the cell, counted; saved only once one is; one undo step
	expect((await project()).patterns.chainCrash).toBeUndefined();
	await crash(1).click();
	await expect(crash(1)).toHaveAttribute('aria-pressed', 'true');
	await expect(crash(1)).toHaveAttribute('title', 'Cell 1: a crash on its beat 1');
	expect(await counted()).toContain('song/crash_mark');
	expect((await project()).patterns.chainCrash).toEqual([true, ...Array(15).fill(false)]);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(crash(1)).toHaveAttribute('aria-pressed', 'false');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(crash(1)).toHaveAttribute('aria-pressed', 'true');
	await crash(2).click();
	await page.waitForTimeout(SETTLED);

	// Exported: bar 1 (A's first) and bar 3 (B) start with it, bar 2 (A's second) doesn't; the
	// drums stem holds it; the MIDI file plays note 57 on those bars' step 1
	const files = unzip((await exportAudio(page, { ending: 'With tail', mix: true, stems: false, machineStems: true, midi: true, oneShot: false, normalize: false })).bytes);
	const file = (end: string) => files[Object.keys(files).find((k) => k.endsWith(end))!];
	const mix = file('_mix.wav');
	expect(wavWindow(mix, 0, 0.05).peak).toBeGreaterThan(0.1);
	expect(wavWindow(mix, 2.01, 2.06).peak).toBeLessThan(wavWindow(mix, 0, 0.05).peak * 0.2);
	expect(wavWindow(mix, 4, 4.05).peak).toBeGreaterThan(0.1);
	const d = wavSamples(file('_drums.wav')).samples, s = wavSamples(mix).samples;
	let worst = 0;
	for (let i = 0; i < s.length; i++) worst = Math.max(worst, Math.abs(d[i] - s[i]));
	expect(worst).toBeLessThan(1e-3);
	expect(midiNoteOns(new Uint8Array(file('.mid')), 0x99).map(([n, t]) => [n, t / 1920])).toEqual([[57, 0], [57, 2]]);

	// Live: the Sizzle (2.03 s) on bars 1 and 3, counted from Play (300 BPM: a bar 0.8 s)
	await page.evaluate(() => {
		const w = window as any;
		w.__drumHits = [];
		const orig = AudioBufferSourceNode.prototype.start;
		AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, when = 0, ...rest: any[]) {
			if (this.context instanceof AudioContext && this.buffer) w.__drumHits.push({ when, dur: this.buffer.duration });
			return (orig as any).call(this, when, ...rest);
		};
	});
	await setTempo(page, 300);
	const play = async () => {
		await page.evaluate(() => { (window as any).__drumHits = []; });
		await page.getByRole('button', { name: 'Play', exact: true }).click();
		await page.waitForTimeout(2100); // bars 1–3 and a bit
		await page.getByRole('button', { name: 'Stop', exact: true }).click();
		const hits = (await page.evaluate(() => (window as any).__drumHits as { when: number; dur: number }[])).filter((h) => Math.abs(h.dur - 2.032) < 0.01);
		return hits.map((h) => h.when - hits[0].when);
	};
	const live = await play();
	expect(live).toHaveLength(2);
	expect(live[1]).toBeCloseTo(1.6, 2);
	// Drums muted: none
	await page.locator('.ds-instruments').getByRole('switch', { name: 'Drums on' }).click();
	expect(await play()).toEqual([]);
});

// Item 79: the drop in Roll a song (the maintainer's pick by ear: the 808 drop under the Sizzle)
test('item 79: Roll a song in Club: after each build, F the drop (one long bass note, the beat half time), its cell marked with the crash; the build before it without its bass', async ({ page }) => {
	await page.addInitScript(() => { let s = 7979; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
	await page.goto('./');
	const saved = async () => { await page.waitForTimeout(SETTLED); return JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data; };
	await page.getByRole('button', { name: /^Style: / }).click();
	await page.getByRole('listbox', { name: 'Style' }).getByRole('option', { name: 'Club', exact: true }).click();
	await page.getByRole('button', { name: 'Roll a song', exact: true }).click();
	const d = await saved();
	await openPart(page, 'Song');
	const parts = d.patterns.songParts;
	expect(parts[5]).toMatchObject({ energy: 'drop' });
	expect(parts[3]).toMatchObject({ energy: 'build', thin: true });
	// F after the build, its cell marked; no other cell marked
	const cells: number[] = d.patterns.chain.flatMap((s: number | null, i: number) => (s == null ? [] : [i]));
	const at = cells.filter((i) => d.patterns.chain[i] === 5);
	expect(at.length).toBeGreaterThan(0);
	for (const i of at) expect(d.patterns.chain[cells[cells.indexOf(i) - 1]]).toBe(3);
	expect((d.patterns.chainCrash as boolean[]).flatMap((m, i) => (m ? [i] : []))).toEqual(at);
	await expect(chainLink(page, at[0] + 1).getByRole('button', { name: `Cell ${at[0] + 1}: Crash`, exact: true })).toHaveAttribute('aria-pressed', 'true');
	// F's die names its place (and rolls it as a drop again)
	await slotButton(page, 'F').click();
	await expect(page.locator('.ds-rail').getByRole('button', { name: 'Roll F again', exact: true })).toHaveAttribute('title', /^Roll F again: drop/);
});

// Every on the pads, and Chop in the song END

// The Full view, round 2 (item 71) START
// The maintainer's picks from the mockups: Play lit in the LEDs' green (1B); the instrument's name
// a heading in its colour with its picture, over the pads and over Sound, a line of its colour
// along both cards' tops (2B); the display in three columns, BAR · TIME · KEY (3A); the header
// steady, the presets in one place for all four (4C); ON / OFF by each treadle (5A)
test('item 71: Play lit; the instrument named in its colour over the pads and Sound; the presets in one place for all four; BAR · TIME · KEY on one line; ON / OFF by each treadle', async ({ page }) => {
	const machines = ['Synth', 'Bass', 'Drums', 'Drift'];
	const colours: Record<string, string> = { Synth: 'rgb(124, 200, 255)', Bass: 'rgb(255, 210, 87)', Drums: 'rgb(255, 143, 122)', Drift: 'rgb(111, 224, 180)' };
	// Play in the LEDs' colour
	const led = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--hw-led').trim());
	expect(led).not.toBe('');
	const play = page.locator('.ds-transport .tk-play');
	expect(await play.evaluate((e, led) => { const probe = document.createElement('i'); probe.style.color = led; document.body.append(probe); const c = getComputedStyle(probe).color; probe.remove(); return getComputedStyle(e).color === c; }, led)).toBe(true);
	for (const width of [1600, 1024]) {
		await page.setViewportSize({ width, height: 900 });
		const at = `${width} px`;
		const presetsAt: number[] = [];
		for (const machine of machines) {
			await showKey(page, machine).click();
			const head = page.locator('.step-card .ds-head');
			await expect(head.locator('b')).toHaveText(machine);
			// (from 1200 px its picture is on its key, beside the pads: item 83)
			await expect(width >= 1200 ? page.locator('.ik-key.on .ik-pic') : head.locator('.ds-head-pic')).toBeVisible();
			await expect(head, at).toHaveAccessibleName(`${machine} step sequencer`);
			expect(await head.locator('b').evaluate((e) => getComputedStyle(e).color), `${at} ${machine}`).toBe(colours[machine]);
			const shead = page.locator('.ds-shead');
			await expect(shead.locator('b')).toHaveText(machine);
			expect(await shead.locator('b').evaluate((e) => getComputedStyle(e).color), `${at} ${machine}`).toBe(colours[machine]);
			// "Step Sequencer · Synth" gone, and its Presets caption (the name says whose)
			await expect(page.locator('.step-card')).not.toContainText('Step Sequencer');
			await expect(page.locator('.step-sequencer-subheader .ps-cap')).toBeHidden();
			// The colour's line along the card's top
			expect(await page.locator('.ds-steps').evaluate((e) => getComputedStyle(e).boxShadow), `${at} ${machine}`).toContain(colours[machine]);
			const box = (await page.getByRole('group', { name: `Pattern presets · ${machine}`, exact: true }).boundingBox())!;
			presetsAt.push(Math.round(box.x));
		}
		// The presets don't move from one instrument to the next
		expect(new Set(presetsAt).size, `${at}: ${presetsAt}`).toBe(1);
		// Drums' Ghost beside Reset
		await showKey(page, 'Drums').click();
		const ghost = (await page.locator('.ghost-brush').boundingBox())!;
		const reset = (await page.locator('.steps-reset').boundingBox())!;
		expect(reset.x - (ghost.x + ghost.width), at).toBeLessThan(20);
		await showKey(page, 'Synth').click();
		// The display's headings on one line, its numbers on another
		const ys = (sel: string) => page.locator(`.ds-grid .sd ${sel}`).evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)));
		const heads = await ys('.sd-k');
		expect(heads, at).toHaveLength(3);
		expect(new Set(heads).size, `${at}: ${heads}`).toBe(1);
		await expect(page.locator('.ds-grid .sd .sd-k')).toHaveText(['Bar', 'Time', 'Key']);
	}
	// ON / OFF printed by each treadle, the deck's too
	await page.setViewportSize({ width: 1600, height: 900 });
	await openPart(page, 'Pedals');
	const words = await page.locator('.ds-grid .pedalboard .footswitch').evaluateAll((es) => es.map((e) => getComputedStyle(e, '::after').content));
	expect(words).toHaveLength(4);
	for (const w of words) expect(w).toMatch(/ON ?\/ ?OFF/);
	// The words take no clicks from the treadle
	await page.getByRole('button', { name: 'Delay pedal' }).click();
	await expect(page.getByRole('button', { name: 'Delay pedal' })).toHaveAttribute('aria-pressed', 'true');
});

// 7A: a pad's ⋮ out of sight until the pad is pointed at (a computer) or focused; 10B: on a narrow
// view the Accent, Slide and Noise rows under pads 1–8 and again under 9–16, named once
test('item 71: a pad\'s ⋮ shows on hover or focus; narrow, the rows under each eight pads', async ({ page }) => {
	const dot = page.locator('.ds-steps .pad-settings-dot').nth(2);
	await expect.poll(() => dot.evaluate((e) => getComputedStyle(e).opacity)).toBe('0');
	await pads(page).nth(2).hover();
	await expect.poll(() => dot.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
	await page.mouse.move(5, 5);
	await expect.poll(() => dot.evaluate((e) => getComputedStyle(e).opacity)).toBe('0');
	await pads(page).nth(2).focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowLeft');
	await expect.poll(() => dot.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
	// Still a click away: the pop-up opens
	await dot.click();
	await expect(page.getByRole('dialog', { name: /Step 3/ })).toBeVisible();
	await page.keyboard.press('Escape');

	// Wide: one set of rows, under all sixteen
	await expect(page.locator('.ds-steps .synth-strips')).toHaveCount(1);
	for (const [machine, sel] of [['Synth', '.synth-strips'], ['Bass', '.bp-strips']]) {
		await page.setViewportSize({ width: 390, height: 900 });
		await showKey(page, machine).click();
		const strips = page.locator(`.ds-steps ${sel}`);
		await expect(strips).toHaveCount(2);
		const r = await page.evaluate((sel) => {
			const box = (e: Element) => e.getBoundingClientRect();
			const cols = [...document.querySelectorAll('.ds-steps .pad-col')].filter((e) => (e as HTMLElement).offsetParent !== null);
			const [first, second] = [...document.querySelectorAll(`.ds-steps ${sel}`)];
			return {
				pad8: box(cols[7]).bottom, pad9: box(cols[8]).top, pad16: box(cols[15]).bottom,
				first: [box(first).top, box(first).bottom], second: box(second).top,
				keys: [first.querySelectorAll('.rs-row')[0].querySelectorAll('.rs-key').length, second.querySelectorAll('.rs-row')[0].querySelectorAll('.rs-key').length],
				names: [first.querySelectorAll('.rs-cap').length, second.querySelectorAll('.rs-cap').length],
				scrolls: document.documentElement.scrollWidth > innerWidth,
			};
		}, sel);
		expect(r.first[0], machine).toBeGreaterThan(r.pad8 - 1);
		expect(r.first[1], machine).toBeLessThan(r.pad9 + 1);
		expect(r.second, machine).toBeGreaterThan(r.pad16 - 1);
		expect(r.keys, machine).toEqual([8, 8]);
		expect(r.names[0], machine).toBeGreaterThan(0);
		expect(r.names[1], machine).toBe(0);
		expect(r.scrolls, machine).toBe(false);
		// Step 9's Accent is under pad 9, step 1's under pad 1
		await expect(strips.nth(1).getByRole('button', { name: 'Accent on step 9', exact: true })).toBeVisible();
		await expect(strips.nth(0).getByRole('button', { name: 'Accent on step 1', exact: true })).toBeVisible();
		await expect(strips.nth(0).getByRole('button', { name: 'Accent on step 9', exact: true })).toHaveCount(0);
		const accent9 = strips.nth(1).getByRole('button', { name: 'Accent on step 9', exact: true });
		const was = await accent9.getAttribute('aria-pressed');
		await accent9.click();
		await expect(accent9).not.toHaveAttribute('aria-pressed', was!);
		await page.setViewportSize({ width: 1600, height: 900 });
	}
});

// 6C: the Full view's one Simple view key in place of Simple | Full; the Simple view has no way
// out but its ☰ menu's Full view. Its FX page (the maintainer, after the picks): delay, overdrive
// and reverb across, the lo-fi deck as wide as the three under them, the group in the middle
test('item 71: the Simple view key and the way back; the Simple view\'s FX page, the lo-fi deck under the three pedals, in the middle', async ({ page }) => {
	await expect(page.getByRole('radiogroup', { name: 'View', exact: true })).toHaveCount(0);
	await page.setViewportSize({ width: 1180, height: 820 });
	await toSimpleView(page);
	await expect(page.locator('.phone-layout.pv')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Full', exact: true })).toHaveCount(0);
	await expect(page.getByRole('radio', { name: 'Full', exact: true })).toHaveCount(0);
	await page.getByRole('tab', { name: 'FX' }).click();
	const m = await page.evaluate(() => {
		const box = (e: Element) => e.getBoundingClientRect();
		const fx = document.querySelector('.pv-page.pv-fx')!;
		const kids = [...fx.children].map(box);
		const deck = fx.querySelector('.tape-pedal')!;
		return {
			page: box(fx), kids: kids.map((k) => ({ left: k.left, right: k.right, top: k.top, bottom: k.bottom, width: k.width, height: k.height })),
			deck: deck.classList.contains('is-deck'),
			scrolls: document.documentElement.scrollHeight > innerHeight + 1,
		};
	});
	expect(m.deck).toBe(true);
	expect(m.scrolls).toBe(false);
	const [delay, drive, reverb, lofi, foot] = m.kids;
	// Three across, the same size and the Full view's shape
	for (const k of [drive, reverb]) {
		expect(Math.abs(k.top - delay.top)).toBeLessThan(1);
		expect(Math.abs(k.width - delay.width)).toBeLessThan(1);
	}
	expect(delay.height / delay.width).toBeCloseTo(183 / 118, 1);
	expect(delay.width).toBeGreaterThan(200);
	// The deck under them, as wide as the three
	expect(lofi.top).toBeGreaterThan(delay.bottom);
	expect(Math.abs(lofi.left - delay.left)).toBeLessThan(1);
	expect(Math.abs(lofi.right - reverb.right)).toBeLessThan(1);
	expect(lofi.width).toBeGreaterThan(lofi.height * 4);
	// Under it, as wide, the ambient sounds and the Just A key (items 82 and 73)
	expect(foot.top).toBeGreaterThan(lofi.bottom);
	expect(Math.abs(foot.width - lofi.width)).toBeLessThan(1);
	// The group in the middle of the page
	const top = delay.top - m.page.top, bottom = m.page.bottom - foot.bottom;
	const left = delay.left - m.page.left, right = m.page.right - reverb.right;
	expect(Math.abs(top - bottom)).toBeLessThanOrEqual(2);
	expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
	expect(Math.min(top, left)).toBeGreaterThanOrEqual(11);
	// The deck's controls work
	await page.getByRole('button', { name: 'Lo-fi pedal' }).click();
	await expect(page.getByRole('button', { name: 'Lo-fi pedal' })).toHaveAttribute('aria-pressed', 'true');
	// Back through the ☰ menu
	await toFullView(page);
	await expect(page.locator('.ds-grid')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Simple view', exact: true })).toBeVisible();
});
// The Full view, round 2 (item 71) END

// The Simple view, round 2 (item 72) START
// The maintainer's picks of three mockups each: "1C 2A 3A 4A 5B 6B 7B 8A 9B" (docs/play-view.md,
// "The Simple view, round 2")
const simpleTempo = (page: Page) => page.locator('.pv-transport').getByRole('group', { name: 'Tempo' });

test('item 72: the ☰ menu a home screen of coloured icons, its ✕ where the ☰ was, at most 1100 px wide', async ({ page }) => {
	await page.setViewportSize({ width: 1080, height: 740 });
	await toSimpleView(page);
	const burger = (await page.getByRole('button', { name: 'Menu', exact: true }).boundingBox())!;
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	const menu = page.getByRole('dialog', { name: 'Menu' });
	const x = (await menu.getByRole('button', { name: 'Close menu' }).boundingBox())!;
	const name = (await menu.getByRole('textbox', { name: 'Project name' }).boundingBox())!;
	// The ✕ first, where the ☰ was; the name box and Save 44 px tall
	expect(x.x).toBeLessThan(name.x);
	expect(Math.abs(x.x + x.width / 2 - (burger.x + burger.width / 2))).toBeLessThan(24);
	expect(name.height).toBeGreaterThanOrEqual(44);
	expect((await menu.getByRole('button', { name: /^Save/ }).first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
	// Eight round icons, each a colour of its own, over their names
	const icons = menu.locator('.pc-pm-tiles .pc-pm-tile svg');
	await expect(icons).toHaveCount(8);
	const looks = await icons.evaluateAll((els) => els.map((e) => {
		const s = getComputedStyle(e);
		return { bg: s.backgroundColor, round: parseFloat(s.borderRadius) >= e.getBoundingClientRect().width / 2 - 1, w: e.getBoundingClientRect().width };
	}));
	expect(new Set(looks.map((l) => l.bg)).size).toBe(8);
	expect(looks.every((l) => l.round && l.w >= 60)).toBe(true);
	const tile = (await menu.getByRole('button', { name: 'New', exact: true }).boundingBox())!;
	const icon = (await icons.first().boundingBox())!;
	expect(icon.y).toBeLessThan(tile.y + tile.height / 2);
	// Wider than that, the icons and the saves at most 1100 px wide, in the middle (since item 77
	// the head is the top bar's, its ✕ exactly where the ☰ is: the next test)
	await page.setViewportSize({ width: 1366, height: 1024 });
	const box = (await menu.locator('.pc-pm-body').boundingBox())!;
	expect(box.width).toBeLessThanOrEqual(1100);
	expect(Math.abs(box.x + box.width / 2 - 683)).toBeLessThan(2);
	// Its ✕ closes it
	await menu.getByRole('button', { name: 'Close menu' }).click();
	await expect(menu).toBeHidden();
});

test('item 77: the ☰ menu is the app\'s frame, its ✕ exactly where the ☰ is; 40 saves scroll in it', async ({ page }) => {
	// 40 saves, Song 01 the newest, Song 40 the oldest (the list's last)
	await page.evaluate(() => new Promise<void>((resolve, reject) => {
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const tx = req.result.transaction('projects', 'readwrite');
			for (let i = 1; i <= 40; i++) {
				const name = `Song ${String(i).padStart(2, '0')}`;
				tx.objectStore('projects').put({ version: 2, projectId: `many-${i}`, meta: { name, createdAt: 1, updatedAt: Date.now() - i * 60000 }, data: {} });
			}
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
		};
		req.onerror = () => reject(req.error);
	}));
	await toSimpleView(page);
	const menu = page.getByRole('dialog', { name: 'Menu' });
	// Sideways and upright, a short screen, and past the frame's size cap (1440 × 960)
	for (const [w, h] of [[1024, 768], [1180, 820], [1366, 1024], [1600, 1000], [960, 600], [820, 1180]]) {
		await page.setViewportSize({ width: w, height: h });
		const at = `${w} × ${h}`;
		const burger = (await page.getByRole('button', { name: 'Menu', exact: true }).boundingBox())!;
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await expect(menu.getByRole('button', { name: 'Song 40', exact: false }).first()).toBeAttached();
		// The ✕ on the ☰ (it was 16 to 250 px in, at the 1100 px column's left)
		const x = (await menu.getByRole('button', { name: 'Close menu' }).boundingBox())!;
		for (const k of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(x[k] - burger[k]), `${at}: the ✕'s ${k}`).toBeLessThan(1);
		// The list ends on the screen and scrolls (it ran off the bottom in landscape, nothing to
		// scroll); scrolled to its end, the oldest save is on the screen; the page itself doesn't scroll
		const list = menu.locator('.pc-pm-list');
		const l = await list.evaluate((el) => ({ bottom: el.getBoundingClientRect().bottom, scrolls: el.scrollHeight > el.clientHeight + 1 }));
		expect(l.bottom, at).toBeLessThanOrEqual(h);
		expect(l.scrolls, at).toBe(true);
		await list.evaluate((el) => { el.scrollTop = el.scrollHeight; });
		const oldest = (await menu.locator('.pc-pm-pname', { hasText: 'Song 40' }).boundingBox())!;
		expect(oldest.y, at).toBeGreaterThanOrEqual(0);
		expect(oldest.y + oldest.height, at).toBeLessThanOrEqual(h);
		expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), at).toBe(true);
		// The ✕ closes it: a second tap where the ☰ was
		await page.mouse.click(burger.x + burger.width / 2, burger.y + burger.height / 2);
		await expect(menu, at).toBeHidden();
	}
});

test('item 77: the Scale list shows its eight scales with no scroll bars, a finger\'s size in the Simple view', async ({ page }) => {
	const list = page.getByRole('listbox', { name: 'Scale' });
	const look = () => list.evaluate((el) => {
		const item = el.querySelector('[role="option"]')!;
		return { fits: el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth, font: parseFloat(getComputedStyle(item).fontSize), row: item.getBoundingClientRect().height };
	});
	// The Simple view: the page's type (it was 10.9 px in a box a pixel short), rows 40 px tall
	await page.setViewportSize({ width: 1180, height: 820 });
	await toSimpleView(page);
	await page.getByRole('tab', { name: 'Key' }).click();
	for (const [w, h] of [[1180, 820], [1024, 768], [820, 1180]]) {
		await page.setViewportSize({ width: w, height: h });
		await page.locator('.pv').getByRole('button', { name: /^Scale:/ }).click();
		await expect(list.getByRole('option')).toHaveCount(8);
		const l = await look();
		expect(l.fits, `${w} × ${h}`).toBe(true);
		expect(l.font).toBeGreaterThanOrEqual(13);
		expect(l.row).toBeGreaterThanOrEqual(40);
		const box = (await list.boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(0);
		await list.getByRole('option', { name: 'Dorian' }).click();
		await expect(list).toBeHidden();
		await expect(page.locator('.pv').getByRole('button', { name: 'Scale: Dorian' })).toBeVisible();
		await page.locator('.pv').getByRole('button', { name: /^Scale:/ }).click();
		await list.getByRole('option', { name: 'Minor', exact: true }).click();
	}
});

// Item 78: `n` saves put straight into IndexedDB, Song 01 the newest (saved `t0` less a minute per
// place), those numbered in `starred` starred
async function seedSaves(page: Page, n: number, t0: number, starred: number[] = []) {
	await page.evaluate(([n, t0, starred]) => new Promise<void>((resolve, reject) => {
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const tx = req.result.transaction('projects', 'readwrite');
			for (let i = 1; i <= n; i++) {
				const meta: any = { name: `Song ${String(i).padStart(2, '0')}`, createdAt: 1, updatedAt: t0 - i * 60000 };
				if (starred.includes(i)) meta.starred = true;
				tx.objectStore('projects').put({ version: 2, projectId: `many-${i}`, meta, data: {} });
			}
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
		};
		req.onerror = () => reject(req.error);
	}), [n, t0, starred] as const);
}
const songs = (...n: number[]) => n.map((i) => `Song ${String(i).padStart(2, '0')}`);
const savedMeta = (page: Page, id: string) => page.evaluate((id) => new Promise<any>((resolve) => {
	const req = indexedDB.open('ewave-studio2-db');
	req.onsuccess = () => {
		const get = req.result.transaction('projects').objectStore('projects').get(id);
		get.onsuccess = () => resolve(get.result?.meta);
	};
}), id);

test('item 78: a ☆ on each save in File → Open, starred ones first, a Starred filter and a search box', async ({ page }) => {
	const t0 = Date.now();
	await seedSaves(page, 12, t0);
	const list = page.locator('.pc-open-submenu');
	const openList = async () => {
		await page.locator('body').click({ position: { x: 5, y: 5 } }); // any menu closed
		await page.getByRole('button', { name: 'File ▾' }).click();
		await page.getByRole('button', { name: 'Open ▸' }).hover();
		await expect(list).toBeVisible();
	};
	// The list is read again from storage each time it opens (refreshList()), so its names are
	// polled: read at once, they can be the list from before
	const names = async () => (await list.locator('.pc-title').allInnerTexts()).map((t) => t.trim());
	const star = (name: string) => list.getByRole('button', { name: `Star ${name}`, exact: true });
	const find = list.getByRole('searchbox', { name: 'Find a save' });
	const starred = list.getByRole('button', { name: '★ Starred' });

	await openList();
	await expect.poll(names).toEqual(songs(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12));
	// 12 saves: a search box (from 10); nothing starred: no Starred filter
	await expect(find).toBeVisible();
	await expect(starred).toHaveCount(0);

	// ☆ stars a save, lit, and it stays in its place until the list opens again
	await star('Song 07').click();
	await expect(star('Song 07')).toHaveAttribute('aria-pressed', 'true');
	await expect(star('Song 07')).toHaveText('★');
	await expect.poll(async () => (await names())[6]).toBe('Song 07');
	await star('Song 10').click();
	await expect(starred).toBeVisible();
	await openList();
	await expect.poll(names).toEqual(songs(7, 10, 1, 2, 3, 4, 5, 6, 8, 9, 11, 12));
	// Kept with the save, its date as it was (a star isn't a change)
	const meta = await savedMeta(page, 'many-7');
	expect(meta.starred).toBe(true);
	expect(meta.updatedAt).toBe(t0 - 7 * 60000);

	// Starred: only those
	await starred.click();
	await expect(starred).toHaveAttribute('aria-pressed', 'true');
	await expect.poll(names).toEqual(songs(7, 10));
	await starred.click();
	await expect.poll(names).toHaveLength(12);

	// The search box: every word typed, any case; a space typed there doesn't start Play
	await find.pressSequentially('SONG 1');
	await expect.poll(names).toEqual(songs(10, 1, 11, 12));
	await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveCount(0);
	await expect(list).toBeVisible(); // the mouse away, still open while typing
	await find.fill('no such song');
	await expect(list.locator('.pc-empty')).toHaveText('No saves match “no such song”.');
	// Enter opens the first save found
	await find.fill('12');
	await find.press('Enter');
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Song 12');
	await expect(list).toBeHidden();

	// The list opens again with nothing typed and no filter; a save starred keeps its star when
	// saved, and comes first as the newest starred
	await openList();
	await expect(find).toHaveValue('');
	await expect(starred).toHaveAttribute('aria-pressed', 'false');
	await star('Song 12').click();
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await setTempo(page, 101);
	await page.keyboard.press('Control+s');
	await expect(page.locator('.pc-primary')).toHaveText('Saved');
	await openList();
	await expect.poll(async () => (await names()).slice(0, 3)).toEqual(songs(12, 7, 10));
	expect((await savedMeta(page, 'many-12')).starred).toBe(true);

	// Unstarred, the save loses it; with the Starred filter on, the filter stays to be turned off
	await starred.click();
	for (const n of ['Song 12', 'Song 07', 'Song 10']) await star(n).click();
	await expect(list.locator('.pc-row')).toHaveCount(0);
	await expect(list.locator('.pc-empty')).toHaveText('No starred saves yet: ☆ stars one.');
	await starred.click();
	await expect.poll(names).toHaveLength(12);
	expect('starred' in (await savedMeta(page, 'many-7'))).toBe(false);
});

test('item 78: the Simple view\'s ☰ menu stars, filters and finds its saves, each a finger\'s size', async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 820 });
	await seedSaves(page, 12, Date.now(), [3]);
	await toSimpleView(page);
	const menu = page.getByRole('dialog', { name: 'Menu' });
	const open = async () => {
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await expect(menu).toBeVisible();
	};
	// Polled, as in the test before: the list is read again from storage each time the menu opens
	const names = async () => (await menu.locator('.pc-pm-pname span').allInnerTexts()).map((t) => t.trim());
	const star = (name: string) => menu.getByRole('button', { name: `Star ${name}`, exact: true });
	const find = menu.getByRole('searchbox', { name: 'Find a save' });
	const starred = menu.getByRole('button', { name: '★ Starred' });

	await open();
	await expect.poll(names).toEqual(songs(3, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12));
	await expect(star('Song 03')).toHaveText('★');
	// A finger's size: the ☆, the search box and the filter at least 44 px
	for (const el of [star('Song 05'), find, starred]) {
		const box = (await el.boundingBox())!;
		expect(box.height).toBeGreaterThanOrEqual(44);
		expect(box.width).toBeGreaterThanOrEqual(44);
	}
	// The search box and filter share a line with "Open", inside the list's column
	const bar = (await menu.locator('.pc-pm-capbar').boundingBox())!;
	const side = (await menu.locator('.pc-pm-side').boundingBox())!;
	expect(bar.x + bar.width).toBeLessThanOrEqual(side.x + side.width + 0.5);
	expect(bar.height).toBeLessThan(60);

	await star('Song 05').click();
	await expect.poll(async () => (await names())[4]).toBe('Song 05'); // in its place until the menu opens again
	await starred.click();
	await expect.poll(names).toEqual(songs(3, 5));
	await find.fill('song 5');
	await expect.poll(names).toEqual(songs(5));
	await find.fill('nothing');
	await expect(menu.locator('.pc-pm-empty')).toHaveText('No starred saves match “nothing”.');
	// Closed and opened again: nothing typed, no filter, the starred first
	await menu.getByRole('button', { name: 'Close menu' }).click();
	await open();
	await expect(find).toHaveValue('');
	await expect.poll(names).toEqual(songs(3, 5, 1, 2, 4, 6, 7, 8, 9, 10, 11, 12));
	// A tap on a name opens it
	await menu.getByRole('button', { name: /^Open Song 05,/ }).click();
	await expect(menu).toBeHidden();
	await page.getByRole('button', { name: 'Menu', exact: true }).click();
	await expect(menu.getByRole('textbox', { name: 'Project name' })).toHaveValue('Song 05');
});

// Item 81 (the maintainer's note 5: are the saves gone if I clear the browser, or change it?): the
// whole backup .zip, or several files, given to File → Import file
const saveRecords = (page: Page) => page.evaluate(() => new Promise<any[]>((resolve) => {
	const req = indexedDB.open('ewave-studio2-db');
	req.onsuccess = () => {
		const get = req.result.transaction('projects').objectStore('projects').getAll();
		get.onsuccess = () => { req.result.close(); resolve(get.result.filter((r: any) => r.meta.name && r.meta.name !== 'Untitled')); };
	};
}));
const deleteSaves = (page: Page, ids: string[]) => page.evaluate((ids) => new Promise<void>((resolve) => {
	const req = indexedDB.open('ewave-studio2-db');
	req.onsuccess = () => {
		const tx = req.result.transaction('projects', 'readwrite');
		for (const id of ids) tx.objectStore('projects').delete(id);
		tx.oncomplete = () => { req.result.close(); resolve(); };
	};
}), ids);
const savesList = (page: Page) => page.locator('.pc-open-submenu');
async function openSavesList(page: Page) {
	await page.locator('body').click({ position: { x: 5, y: 5 } }); // any menu closed
	await page.getByRole('button', { name: 'File ▾' }).click();
	await page.getByRole('button', { name: 'Open ▸' }).hover();
	await expect(savesList(page)).toBeVisible();
}

test('item 81: Import file brings a whole backup back: saves gone return with their dates and stars, those here stay as they are, the open project stays open', async ({ page }) => {
	const asked: string[] = [];
	page.on('dialog', (d) => { asked.push(d.message()); return d.accept(); });
	const t0 = Date.now();
	await seedSaves(page, 5, t0, [2, 4]);
	const before = await saveRecords(page);

	// The list says where the saves are, with Back up beside it
	await openSavesList(page);
	const keep = savesList(page).locator('.pc-keep');
	await expect(keep).toContainText('Saved in this browser only');
	const [download] = await Promise.all([page.waitForEvent('download'), keep.getByRole('button', { name: 'Back up all projects' }).click()]);
	const zip = readFileSync((await download.path())!);
	expect(Object.keys(unzip(zip))).toHaveLength(5);

	// The browser's data gone but for two, one of them changed since; and unsaved work open
	await deleteSaves(page, ['many-1', 'many-2', 'many-4']);
	await page.evaluate(() => new Promise<void>((resolve) => {
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const tx = req.result.transaction('projects', 'readwrite');
			tx.objectStore('projects').put({ version: 2, projectId: 'many-5', meta: { name: 'Song 05', createdAt: 1, updatedAt: 2 }, data: { transport: { tempo: 99 } } });
			tx.oncomplete = () => { req.result.close(); resolve(); };
		};
	}));
	await turnOnPads(page, [3]);
	await importFiles(page, { name: 'backup.zip', mimeType: 'application/zip', buffer: zip });

	// The list opens and says what came of it; nothing was asked, as nothing open was replaced
	const said = savesList(page).getByRole('status');
	await expect(said).toHaveText('3 saves added. 1 was here already. “Song 05” is here in another version, which was left alone.');
	expect(asked).toEqual([]);
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
	const names = (await savesList(page).locator('.pc-title').allInnerTexts()).map((t) => t.trim());
	expect(names).toEqual(songs(2, 4, 1, 3, 5));
	const after = await saveRecords(page);
	const byId = (list: any[], id: string) => list.find((r) => r.projectId === id);
	for (const id of ['many-1', 'many-2', 'many-3', 'many-4']) expect(byId(after, id)).toEqual(byId(before, id));
	expect(byId(after, 'many-5').data.transport.tempo).toBe(99);
	await expect.poll(() => page.evaluate(() => (window as any).__counted)).toContain('project/restore');

	// The list closed and opened again: said once
	await openSavesList(page);
	await expect(said).toHaveCount(0);
	// The same backup again: nothing twice
	await importFiles(page, { name: 'backup.zip', mimeType: 'application/zip', buffer: zip });
	await expect(said).toHaveText('4 saves were here already. “Song 05” is here in another version, which was left alone.');
	expect(await saveRecords(page)).toHaveLength(5);

	// Several files at once, as Safari unpacks a .zip; one that isn't a project is named
	await deleteSaves(page, ['many-1', 'many-2']);
	const files = Object.entries(unzip(zip)).map(([name, buffer]) => ({ name, mimeType: 'application/json', buffer }));
	await importFiles(page, [...files, { name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('[1]') }]);
	await expect(said).toContainText('2 saves added.');
	await expect(said).toContainText('“other.json” couldn\'t be read.');
	// A .zip with no projects in it says so, and changes nothing
	expect(asked).toEqual([]);
	await importFiles(page, { name: 'song.zip', mimeType: 'application/zip', buffer: Buffer.from('504b0506' + '00'.repeat(18), 'hex') });
	await expect.poll(() => asked).toEqual(['Import failed: there are no saved projects in that file.']);
	expect(await saveRecords(page)).toHaveLength(5);

	// One of the backup's files alone opens, as a save of its own, with its star
	await importFiles(page, files.find((f) => f.name === 'Song 02.json')!);
	expect(asked.pop()).toContain('Open “Song 02.json” anyway?');
	await expect(page.getByRole('textbox', { name: 'Project name' })).toHaveValue('Song 02');
	await expect.poll(async () => (await saveRecords(page)).filter((r) => r.meta.name === 'Song 02' && r.meta.starred).length).toBe(2);
});

test('item 81: one reminder to back up, at ten saves with none made; No thanks, or a backup, and it never comes again', async ({ page }) => {
	const name = page.getByRole('textbox', { name: 'Project name' });
	const save = async (n: string) => {
		await name.fill(n);
		await name.press('Enter');
		await page.locator('body').click({ position: { x: 5, y: 5 } });
		await page.keyboard.press('Control+s');
		await expect(page.locator('.pc-primary')).toHaveText('Saved');
	};
	const reminder = page.getByRole('status').filter({ hasText: 'in this browser only' });
	const kept = () => page.evaluate(() => localStorage.getItem('ewave-studio2:backup-reminder'));

	await seedSaves(page, 8, Date.now());
	await save('Nine');
	await page.waitForTimeout(300);
	await expect(reminder).toHaveCount(0); // nine saves
	await seedSaves(page, 9, Date.now());
	await save('Ten');
	await expect(reminder).toContainText('Your 10 saves are in this browser only: clearing its data deletes them.');
	await expect.poll(() => page.evaluate(() => (window as any).__counted)).toContain('project/backup_reminder');
	// It waits for an answer, out of the way of the File menu
	await page.getByRole('button', { name: 'File ▾' }).click();
	await expect(reminder).toHaveCount(0);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await reminder.getByRole('button', { name: 'No thanks' }).click();
	await expect(reminder).toHaveCount(0);
	expect(await kept()).toBe('no');
	await save('Eleven');
	await page.waitForTimeout(300);
	await expect(reminder).toHaveCount(0);

	// Another browser: its Back up makes the .zip, and settles it
	await page.evaluate(() => localStorage.removeItem('ewave-studio2:backup-reminder'));
	await save('Twelve');
	await expect(reminder).toContainText('Your 10 saves');
	// It goes with fewer than ten, and the next save that makes ten asks again
	await openSavesList(page);
	page.once('dialog', (d) => d.accept());
	await savesList(page).locator('.pc-row', { hasText: 'Song 09' }).getByRole('button', { name: 'Delete project' }).click();
	await expect(savesList(page).locator('.pc-row', { hasText: 'Song 09' })).toHaveCount(0);
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.getByRole('status').filter({ hasText: 'Deleted “Song 09”' }).getByRole('button', { name: 'Undo' }).click();
	await expect(page.locator('.pc-toast')).toHaveCount(0);
	await save('Twelve again');
	const [download] = await Promise.all([page.waitForEvent('download'), reminder.getByRole('button', { name: 'Back up' }).click()]);
	expect(Object.keys(unzip(readFileSync((await download.path())!)))).toHaveLength(10);
	await expect(reminder).toHaveCount(0);
	expect(await kept()).toBe('made');
	await save('Thirteen');
	await page.waitForTimeout(300);
	await expect(reminder).toHaveCount(0);
});

test('item 81: the Simple view\'s ☰ menu says where its saves are; the reminder takes the line\'s place; a backup comes back into its list', async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 820 });
	await seedSaves(page, 12, Date.now(), [3]);
	await toSimpleView(page);
	const menu = page.getByRole('dialog', { name: 'Menu' });
	const open = async () => {
		await page.getByRole('button', { name: 'Menu', exact: true }).click();
		await expect(menu).toBeVisible();
	};
	await open();
	const keep = menu.locator('.pc-pm-keep');
	await expect(keep).toContainText('Saved in this browser only');
	// In sight under a list that scrolls, each key a finger's size
	const inSight = async () => {
		const box = (await keep.boundingBox())!, side = (await menu.locator('.pc-pm-side').boundingBox())!, list = (await menu.locator('.pc-pm-list').boundingBox())!;
		expect(box.y).toBeGreaterThanOrEqual(list.y + list.height);
		expect(box.y + box.height).toBeLessThanOrEqual(side.y + side.height + 0.5);
		for (const b of await keep.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	};
	await inSight();

	await menu.getByRole('textbox', { name: 'Project name' }).fill('Mine');
	await menu.getByRole('textbox', { name: 'Project name' }).press('Enter');
	await menu.locator('.pc-pm-save').click();
	await expect(keep).toContainText('Your 13 saves are in this browser only: clearing its data deletes them.');
	await inSight();
	const [download] = await Promise.all([page.waitForEvent('download'), keep.getByRole('button', { name: 'Back up all projects' }).click()]);
	const zip = readFileSync((await download.path())!);
	await expect(menu).toBeHidden();

	await deleteSaves(page, ['many-3', 'many-7']);
	await open();
	await expect(keep).toContainText('Saved in this browser only');
	await expect(menu.locator('.pc-pm-proj')).toHaveCount(11);
	await importFiles(page, { name: 'backup.zip', mimeType: 'application/zip', buffer: zip });
	await expect(menu.getByRole('status')).toHaveText('2 saves added. 11 were here already.');
	await expect(menu.locator('.pc-pm-proj')).toHaveCount(13);
	await expect(menu.locator('.pc-pm-proj').first()).toContainText('Song 03');
});

// Item 84 (after the review of PR 206: songs that were saved where no list showed them, and work lost
// with its tab). The page's dialogs, answered in turn (none left: yes, a name as it's filled in)
function answerDialogs(page: Page) {
	const asked: string[] = [], answers: (string | boolean)[] = [];
	page.on('dialog', async (d) => {
		if (d.type() === 'beforeunload') return d.accept();
		asked.push(d.type() === 'prompt' ? `${d.message()} [${d.defaultValue()}]` : d.message());
		const a = answers.shift();
		await new Promise((r) => setTimeout(r, 100)); // (nobody answers at once, and Save counts on it)
		if (a === false) await d.dismiss();
		else await d.accept(typeof a === 'string' ? a : d.defaultValue());
	});
	return { asked, answers };
}
async function saveByKeys(page: Page) {
	await page.locator('body').click({ position: { x: 5, y: 5 } });
	await page.keyboard.press('Control+s');
}
const saveKey = (page: Page) => page.locator('.pc-primary');
const projectName = (page: Page) => page.getByRole('textbox', { name: 'Project name' });
const listedSaves = async (page: Page) => (await savesList(page).locator('.pc-title').allInnerTexts()).map((t) => t.trim());
const putSaves = (page: Page, rows: any[]) => page.evaluate((rows) => new Promise<void>((resolve, reject) => {
	const req = indexedDB.open('ewave-studio2-db');
	req.onsuccess = () => {
		const tx = req.result.transaction('projects', 'readwrite');
		for (const r of rows) tx.objectStore('projects').put({ version: 2, data: {}, ...r });
		tx.oncomplete = () => { req.result.close(); resolve(); };
		tx.onerror = () => reject(tx.error);
	};
}), rows);
// The safety copies (a database of their own)
const safetyCopies = (page: Page) => page.evaluate(() => new Promise<any[]>((resolve) => {
	const req = indexedDB.open('ewave-studio2-draft');
	req.onupgradeneeded = () => req.transaction!.abort(); // (none was ever made)
	req.onerror = () => resolve([]);
	req.onsuccess = () => {
		const get = req.result.transaction('drafts').objectStore('drafts').getAll();
		get.onsuccess = () => { req.result.close(); resolve(get.result); };
	};
}));
const leftOpen = (page: Page) => page.getByRole('region', { name: 'Unsaved work' });

test('item 84: a first Save asks for a name, with one filled in; a song saved before it asked is in the list again, and in the backup', async ({ page }) => {
	const { asked, answers } = answerDialogs(page);
	await turnOnPads(page, [0, 4]);
	// Cancelled: nothing saved, nothing renamed
	answers.push(false);
	await saveByKeys(page);
	await expect.poll(() => asked).toEqual(['Name your project: [My song 1]']);
	await expect(saveKey(page)).toHaveText('Save');
	await expect(projectName(page)).toHaveValue('Untitled');
	expect(await saveRecords(page)).toHaveLength(0);
	// OK is enough; from then on it just saves
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	await expect(projectName(page)).toHaveValue('My song 1');
	await turnOnPads(page, [8]);
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	expect(asked).toHaveLength(2);
	expect((await saveRecords(page)).map((r) => [r.meta.name, r.data.instruments[0].steps.filter(Boolean).length])).toEqual([['My song 1', 3]]);
	// A new project: the next number, or the name typed (one with only a name in the box isn't asked)
	await chooseFromFileMenu(page, 'New');
	await expect(projectName(page)).toHaveValue('');
	await turnOnPads(page, [2]);
	answers.push('Night bus');
	await saveByKeys(page);
	await expect(projectName(page)).toHaveValue('Night bus');
	expect(asked.pop()).toBe('Name your project: [My song 2]');

	// Until item 84 a first visit's project was saved as "Untitled", with no question, and no list
	// showed it. New projects nobody saved (their dates the same; or no name at all) still aren't there
	await putSaves(page, [
		{ projectId: 'hidden', meta: { name: 'Untitled', createdAt: 1000, updatedAt: 900_000 }, data: { transport: { tempo: 97 } } },
		{ projectId: 'never', meta: { name: 'Untitled', createdAt: 5000, updatedAt: 5000 } },
		{ projectId: 'twice', meta: { name: '', createdAt: 5000, updatedAt: 6000 } },
	]);
	await openSavesList(page);
	await expect.poll(() => listedSaves(page)).toEqual(['Night bus', 'My song 1', 'Untitled']);
	const [download] = await Promise.all([page.waitForEvent('download'), savesList(page).getByRole('button', { name: 'Back up all projects' }).click()]);
	expect(Object.keys(unzip(readFileSync((await download.path())!))).sort()).toEqual(['My song 1.json', 'Night bus.json', 'Untitled.json']);
	// It opens as it was, and Save goes on saving it
	await openSavesList(page);
	await savesList(page).locator('.pc-menu-item', { hasText: 'Untitled' }).click();
	await expect(page.getByRole('slider', { name: 'Tempo', exact: true })).toHaveAttribute('aria-valuenow', '97');
	await turnOnPads(page, [1]);
	const before = asked.length;
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	expect(asked).toHaveLength(before);
	expect((await savedMeta(page, 'hidden')).updatedAt).toBeGreaterThan(900_000);
});

test('item 84: a browser that shows no questions still saves, under the name Save would have proposed', async ({ page }) => {
	await page.evaluate(() => { window.prompt = () => null; });
	await turnOnPads(page, [0, 4]);
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	await expect(projectName(page)).toHaveValue('My song 1');
	expect((await saveRecords(page)).map((r) => r.meta.name)).toEqual(['My song 1']);
});

test('item 84: work that isn\'t saved comes back after a reload, marked as not saved; once it\'s saved or given up, it doesn\'t', async ({ page }) => {
	const { asked } = answerDialogs(page);
	const selected = page.locator('.pad-row .padTEST.selected');
	// Three pads, not saved: a copy is made by itself, and the reload opens it
	await turnOnPads(page, [0, 4, 8]);
	await expect.poll(async () => (await safetyCopies(page)).length).toBe(1);
	await page.reload();
	await expect(selected).toHaveCount(3);
	await expect(leftOpen(page)).toContainText('Your song is as you left it, not saved yet');
	await expect(saveKey(page)).toHaveText('Save');
	await expect(page.locator('.pc-dot')).toHaveClass(/\bunsaved\b/);
	await expect.poll(() => page.evaluate(() => (window as any).__counted)).toContain('project/unsaved_back');
	expect(await saveRecords(page)).toHaveLength(0); // it's no save: no list or backup has it
	// Again, untouched: still there
	await page.reload();
	await expect(selected).toHaveCount(3);
	// Save, in the note: it asks for a name, and the copy goes
	await leftOpen(page).getByRole('button', { name: 'Save' }).click();
	await expect(saveKey(page)).toHaveText('Saved');
	expect(asked).toEqual(['Name your project: [My song 1]']);
	await expect(leftOpen(page)).toHaveCount(0);
	await expect.poll(() => safetyCopies(page)).toEqual([]);
	await page.reload();
	await expect(projectName(page)).toHaveValue('My song 1');
	await expect(selected).toHaveCount(3);
	await expect(leftOpen(page)).toHaveCount(0);
	await expect(saveKey(page)).toHaveText('Saved');

	// A saved song changed: kept at once as the page is hidden (a phone's app switched), and named
	await turnOnPads(page, [12]);
	await page.evaluate(() => document.addEventListener('visibilitychange', () => { (window as any).__hiddenAt = Date.now(); }, { once: true, capture: true }));
	await setHidden(page, true);
	await expect.poll(async () => (await safetyCopies(page)).length).toBe(1);
	// (at once, not half a second after the change)
	expect((await safetyCopies(page))[0].at - await page.evaluate(() => (window as any).__hiddenAt)).toBeLessThan(200);
	await page.reload();
	await expect(selected).toHaveCount(4);
	await expect(leftOpen(page)).toContainText('My song 1 is as you left it, not saved yet');
	// Opened again from the list: as it was last saved, once that's agreed to
	await openSavesList(page);
	await savesList(page).locator('.pc-menu-item', { hasText: 'My song 1' }).click();
	await expect(selected).toHaveCount(3);
	expect(asked.pop()).toBe('“My song 1” has changes that aren\'t saved. Go back to “My song 1” as it was last saved anyway?');
	await expect(leftOpen(page)).toHaveCount(0);
	await expect.poll(() => safetyCopies(page)).toEqual([]);
	await page.reload();
	await expect(selected).toHaveCount(3);
	await expect(leftOpen(page)).toHaveCount(0);

	// Given up with File → New: gone; and an empty new project leaves no copy
	await turnOnPads(page, [13]);
	await expect.poll(async () => (await safetyCopies(page)).length).toBe(1);
	await chooseFromFileMenu(page, 'New');
	await expect(selected).toHaveCount(0);
	await expect.poll(() => safetyCopies(page)).toEqual([]);
	// The note goes once playing starts
	await turnOnPads(page, [0]);
	await expect.poll(async () => (await safetyCopies(page)).length).toBe(1);
	await page.reload();
	await expect(leftOpen(page)).toBeVisible();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(leftOpen(page)).toHaveCount(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
});

// (A fault the safety copy's start made likelier: two tests lost a key press now and then)
test('item 84: a change made just before a reload is kept too; a start that keeps closing asks before it tries again', async ({ page }) => {
	const { asked, answers } = answerDialogs(page);
	const pads = page.locator('.pad-row .padTEST'), selected = page.locator('.pad-row .padTEST.selected');
	await turnOnPads(page, [0]);
	await expect.poll(async () => (await safetyCopies(page)).length).toBe(1);
	// The page is gone at once: its copy has to be on its way by then
	for (const pad of [4, 8, 12]) {
		await page.evaluate((i) => {
			(window as any).__old = true;
			const p = document.querySelectorAll('.pad-row .padTEST')[i];
			for (const k of ['pointerdown', 'pointerup', 'click']) p.dispatchEvent(new PointerEvent(k, { bubbles: true, button: 0 }));
			setTimeout(() => location.reload());
		}, pad);
		await page.waitForFunction(() => !(window as any).__old);
		await expect(leftOpen(page)).toBeVisible();
		await expect(pads.nth(pad)).toHaveClass(/selected/);
	}
	await expect(selected).toHaveCount(4);
	// Someone reloading in a hurry isn't a start that failed
	for (let k = 0; k < 5; k++) {
		await page.reload();
		await expect(selected).toHaveCount(4);
	}
	expect(asked).toEqual([]);

	// Three starts in a row that never got as far as a copy of their own: it asks first
	const failed = () => page.evaluate(() => new Promise<void>((resolve) => {
		const put = IDBObjectStore.prototype.put;
		IDBObjectStore.prototype.put = () => { throw new Error('gone'); }; // (this page keeps nothing more)
		const req = indexedDB.open('ewave-studio2-draft');
		req.onsuccess = () => {
			const tx = req.result.transaction('drafts', 'readwrite'), store = tx.objectStore('drafts');
			const get = store.getAll();
			get.onsuccess = () => put.call(store, { ...get.result[0], tries: 3 });
			tx.oncomplete = () => { req.result.close(); resolve(); };
		};
	}));
	await failed();
	await page.reload();
	await expect(selected).toHaveCount(4);
	const ASK = 'The app has closed a few times while opening the song you hadn’t saved. Try it again? Cancel gives it up.';
	expect(asked).toEqual([ASK]);
	await failed();
	answers.push(false);
	await page.reload();
	await expect(page.locator('.pc-dot')).toHaveClass(/\bsaved\b/);
	await expect(selected).toHaveCount(0);
	expect(asked).toEqual([ASK, ASK]);
	await expect.poll(() => safetyCopies(page)).toEqual([]);
});

test('item 84: a rolled song that\'s saved stays saved while its patterns play, and once a change is undone; one Undo still takes the roll back', async ({ page }) => {
	// (Each pattern shown is written back with its fields in another order: 23 rolled songs in 24
	// lit the dot by playing, and playing was an undo step)
	await expect(projectName(page)).toBeEnabled(); // (the project is there)
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Roll a song', exact: true }).click();
	await expect(slotButton(page, 'B')).not.toHaveClass(/empty/);
	await page.waitForTimeout(SETTLED);
	takeTheName(page);
	await page.keyboard.press('Control+s');
	const dot = page.locator('.pc-dot');
	await expect(dot).toHaveClass(/\bsaved\b/);
	for (const s of 'EABCDFA') {
		await slotButton(page, s).click();
		await expect(slotButton(page, s)).toHaveAttribute('aria-pressed', 'true');
		await page.waitForTimeout(200); // (in the project after 100 ms still)
		await expect(dot).toHaveClass(/\bsaved\b/);
	}
	await page.waitForTimeout(SETTLED);
	// A change to it, undone: as saved again
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await tempo.press('ArrowUp');
	await tempo.blur();
	await expect(dot).not.toHaveClass(/\bsaved\b/);
	await page.waitForTimeout(SETTLED);
	await page.keyboard.press('Control+z');
	await expect(dot).toHaveClass(/\bsaved\b/);
	// One more takes the roll back
	await page.keyboard.press('Control+z');
	for (const s of 'ABCDEF') await expect(slotButton(page, s)).toHaveClass(/empty/);
	await expect(dot).not.toHaveClass(/\bsaved\b/);
});

test('item 84: a song rolled the moment a project opens can be undone: at the start, and after New', async ({ page }) => {
	// (A project's start was noted once nothing had moved for 0.4 s, so what was done before that
	// had no step and Undo stayed grey. The page itself clicks, so nothing is waited for)
	await page.addInitScript(() => {
		(window as any).__rollAtOnce = () => new Promise<void>((done) => {
			const id = setInterval(() => {
				if (document.querySelector<HTMLInputElement>('.pc-name')?.disabled !== false) return; // no project yet
				clearInterval(id);
				document.querySelector<HTMLElement>('.tk-song')!.click();
				done();
			}, 5);
		});
	});
	const undone = async (when: string) => {
		await expect(slotButton(page, 'B'), when).not.toHaveClass(/empty/);
		const undo = page.getByRole('button', { name: 'Undo', exact: true });
		await expect(undo, when).toBeEnabled();
		await page.waitForTimeout(SETTLED);
		await undo.click();
		for (const s of 'ABCDEF') await expect(slotButton(page, s), when).toHaveClass(/empty/);
		await expect(undo, when).toBeDisabled();
	};
	await page.reload({ waitUntil: 'commit' });
	await page.evaluate(() => (window as any).__rollAtOnce());
	await openPart(page, 'Song');
	await undone('at the start');
	await page.getByRole('button', { name: 'File ▾' }).click();
	await page.getByRole('menuitem', { name: 'New' }).evaluate((el: HTMLElement) => { el.click(); return (window as any).__rollAtOnce(); });
	await undone('after New');
});

test('item 84: what\'s changed while a new project is still being stored stays', async ({ page, context }) => {
	// Another page holds the saves' database, so the start's first write waits
	const holder = await context.newPage();
	await holder.goto('./manifest.json');
	await holder.evaluate(() => new Promise<void>((resolve) => {
		localStorage.removeItem('ewave-studio2:lastProjectId');
		const req = indexedDB.open('ewave-studio2-db');
		req.onsuccess = () => {
			const store = req.result.transaction('projects', 'readwrite').objectStore('projects');
			store.clear();
			const again = () => { if (!(window as any).__go) store.count().onsuccess = again; };
			again();
			resolve();
		};
	}));
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	const tempo = page.getByRole('slider', { name: 'Tempo', exact: true });
	await tempo.focus();
	for (let i = 1; i <= 60; i++) {
		if (i === 20) await holder.evaluate(() => { (window as any).__go = true; });
		await page.keyboard.press('ArrowUp');
	}
	await expect.poll(() => page.evaluate(() => localStorage.getItem('ewave-studio2:lastProjectId'))).toBeTruthy(); // stored
	await expect(tempo).toHaveAttribute('aria-valuenow', '180');
});

test('item 84: each tab keeps its own copy; a closed tab\'s opens in the next one, an open tab\'s in none', async ({ page, context }) => {
	await context.route(/gc\.zgo\.at|goatcounter\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
	await context.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
	const on = (p: Page) => p.locator('.pad-row .padTEST.selected');
	const tab = async () => {
		const p = await context.newPage();
		p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
		await p.goto('./');
		await expect(pads(p)).toHaveCount(16);
		return p;
	};
	await turnOnPads(page, [0, 4]);
	await expect.poll(async () => (await safetyCopies(page)).length).toBe(1);
	// A second tab beside it starts from what's saved
	const second = await tab();
	await expect(leftOpen(second)).toHaveCount(0);
	await expect(on(second)).toHaveCount(0);
	await turnOnPads(second, [1, 2, 3]);
	await expect.poll(async () => (await safetyCopies(second)).length).toBe(2);
	// The first one closed, by accident: the next tab opens what was in it
	await page.close();
	const third = await tab();
	await expect(on(third)).toHaveCount(2);
	await expect(leftOpen(third)).toBeVisible();
	expect(await safetyCopies(third)).toHaveLength(2);
	// A tab duplicated (it starts with the same id): the same work, then a copy of its own
	const [twin] = await Promise.all([third.waitForEvent('popup'), third.evaluate(() => { window.open('./'); })]);
	await expect(on(twin)).toHaveCount(2);
	await turnOnPads(twin, [15]);
	await expect.poll(async () => (await safetyCopies(twin)).map((d) => d.data.instruments[0].steps.filter(Boolean).length).sort()).toEqual([2, 3, 3]);
	expect(new Set((await safetyCopies(twin)).map((d) => d.tab)).size).toBe(3);
});

test('item 84: three albums over the list: a save\'s cover moves it, a key shows one album, its name can be changed; kept, and in the backup', async ({ page }) => {
	answerDialogs(page);
	const t0 = Date.now();
	await seedSaves(page, 6, t0, [3]);
	const list = savesList(page);
	const bar = list.getByRole('group', { name: 'Albums' });
	const cover = (save: string) => list.getByRole('button', { name: new RegExp(`^Album of ${save}:`) });
	const move = async (save: string, to: string) => {
		await cover(save).click();
		await list.getByRole('group', { name: `Album for ${save}` }).getByRole('button', { name: to, exact: true }).click();
	};
	await openSavesList(page);
	await expect(bar.getByRole('button')).toHaveCount(4);
	await expect(bar.getByRole('button', { name: 'All 6' })).toHaveAttribute('aria-pressed', 'true');
	await expect(bar.getByRole('button', { name: 'Album 1, no songs yet' })).toBeVisible();

	// The choices take the row's place; Escape leaves it as it was, the keyboard back on the cover
	await cover('Song 02').click();
	const choices = list.getByRole('group', { name: 'Album for Song 02' });
	await expect(choices.getByRole('button', { name: 'No album' })).toBeFocused();
	await expect(list.locator('.pc-menu-item', { hasText: 'Song 02' })).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expect(choices).toHaveCount(0);
	await expect(cover('Song 02')).toBeFocused();
	await expect(list).toBeVisible();

	await move('Song 02', 'Album 1');
	await move('Song 05', 'Album 1');
	await move('Song 03', 'Album 2');
	await expect(cover('Song 02')).toHaveAccessibleName('Album of Song 02: Album 1');
	expect(await listedSaves(page)).toEqual(songs(3, 1, 2, 4, 5, 6)); // each in its place
	const meta = await savedMeta(page, 'many-3');
	expect([meta.album, meta.starred, meta.updatedAt]).toEqual([2, true, t0 - 3 * 60000]); // no change to the song

	// One album: its saves, its name to change; one moved out stays in its place until the list opens again
	await bar.getByRole('button', { name: 'Album 1, 2 songs' }).click();
	expect(await listedSaves(page)).toEqual(songs(2, 5));
	const title = list.getByRole('textbox', { name: 'Album name' });
	await title.fill('  Night drives ');
	await title.press('Enter');
	await expect(title).toHaveValue('Night drives');
	await expect(bar.getByRole('button', { name: 'Night drives, 2 songs' })).toHaveAttribute('aria-pressed', 'true');
	await move('Song 05', 'No album');
	expect(await listedSaves(page)).toEqual(songs(2, 5));
	await expect(bar.getByRole('button', { name: 'Night drives, 1 song' })).toBeVisible();
	await bar.getByRole('button', { name: 'Album 3, no songs yet' }).click();
	await expect(list.locator('.pc-list .pc-empty')).toHaveText('No songs in “Album 3” yet. Under All, press the square beside a save to put it here.');
	await openSavesList(page); // (always on All)
	await expect(bar.getByRole('button', { name: 'All 6' })).toHaveAttribute('aria-pressed', 'true');

	// A Save keeps the album, and so does a reload
	await list.locator('.pc-menu-item', { hasText: 'Song 02' }).click();
	await expect(projectName(page)).toHaveValue('Song 02');
	await turnOnPads(page, [0]);
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	expect((await savedMeta(page, 'many-2')).album).toBe(1);
	await page.reload();
	await openSavesList(page);
	await expect(cover('Song 02')).toHaveAccessibleName('Album of Song 02: Night drives');

	// The backup has it, by name: another browser (its albums called otherwise) finds it, or a free one
	const [download] = await Promise.all([page.waitForEvent('download'), list.getByRole('button', { name: 'Back up all projects' }).click()]);
	const zip = readFileSync((await download.path())!);
	await deleteSaves(page, ['many-1', 'many-2', 'many-3', 'many-4', 'many-5', 'many-6']);
	await page.evaluate(() => localStorage.setItem('ewave-studio2:albums', JSON.stringify(['', '', 'night drives'])));
	await importFiles(page, { name: 'backup.zip', mimeType: 'application/zip', buffer: zip });
	await expect(list.getByRole('status')).toHaveText('6 saves added.');
	await expect(cover('Song 02')).toHaveAccessibleName('Album of Song 02: night drives');
	await expect(cover('Song 03')).toHaveAccessibleName('Album of Song 03: Album 2');
	await expect(cover('Song 05')).toHaveAccessibleName('Album of Song 05: none');
	const counted: string[] = await page.evaluate(() => (window as any).__counted);
	expect(counted).toContain('project/restore');
	for (const p of counted) expect(p).toMatch(/^(page |[a-z]+(\/[a-z_]+)?$)/); // (no names)
});

test('item 84: the Simple view\'s menu has the albums, a finger\'s size, and no Clear all saves; a dot on the ☰ while a song isn\'t saved', async ({ page }) => {
	answerDialogs(page);
	await page.setViewportSize({ width: 1024, height: 768 });
	await seedSaves(page, 12, Date.now(), [3]);
	await toSimpleView(page);
	const key = page.getByRole('button', { name: 'Menu', exact: true });
	const dot = page.locator('.pl-unsaved');
	const menu = page.getByRole('dialog', { name: 'Menu' });
	await expect(dot).toHaveCount(0);
	await page.locator('.pl-pad').nth(0).click();
	await expect(dot).toBeVisible();
	await expect(key).toHaveAccessibleDescription('This project isn’t saved yet');
	await key.click();
	await expect(menu.getByText('Clear all saves')).toHaveCount(0);
	const bar = menu.getByRole('group', { name: 'Albums' });
	await expect(bar.getByRole('button')).toHaveCount(4);
	for (const b of await bar.getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	// The keys stay in sight as the list scrolls
	const last = menu.locator('.pc-pm-proj').last();
	await last.scrollIntoViewIfNeeded();
	await expect(bar.getByRole('button', { name: 'All 12' })).toBeInViewport({ ratio: 1 });
	await menu.getByRole('button', { name: 'Album of Song 12: none' }).click();
	const choices = menu.getByRole('group', { name: 'Album for Song 12' });
	for (const b of await choices.getByRole('button').all()) expect((await b.boundingBox())!.width).toBeGreaterThanOrEqual(44);
	await choices.getByRole('button', { name: 'Album 2' }).click();
	await bar.getByRole('button', { name: 'Album 2, 1 song' }).click();
	await expect(menu.locator('.pc-pm-proj')).toHaveCount(1);
	await menu.locator('.pc-pm-proj').getByRole('button', { name: /^Open Song 12,/ }).click();
	await expect(menu).toBeHidden();
	await expect(dot).toHaveCount(0); // (saved, as it was opened)
});

test('item 84: Clear all saves makes a backup before it asks, and No keeps them', async ({ page }) => {
	const { asked, answers } = answerDialogs(page);
	await seedSaves(page, 3, Date.now());
	const clear = async () => {
		await openSavesList(page);
		const [download] = await Promise.all([page.waitForEvent('download'), savesList(page).getByRole('menuitem', { name: 'Clear all saves…' }).click()]);
		return Object.keys(unzip(readFileSync((await download.path())!)));
	};
	answers.push(false);
	expect(await clear()).toEqual(['Song 01.json', 'Song 02.json', 'Song 03.json']);
	await expect.poll(() => asked).toEqual(['A backup with your 3 saves was just downloaded. Delete them all from this browser? There is no undo.']);
	expect(await saveRecords(page)).toHaveLength(3);
	await clear();
	await expect.poll(async () => (await saveRecords(page)).length).toBe(0);
	await openSavesList(page);
	await expect(savesList(page).locator('.pc-empty')).toHaveText('No saved projects yet. Save keeps this one here.');
});

test('item 84: a save the browser can\'t keep says so in plain words and offers the song as a file; the next Save works', async ({ page }) => {
	const { asked, answers } = answerDialogs(page);
	// The browser's storage full, while `__full`
	await page.evaluate(() => {
		const put = IDBObjectStore.prototype.put;
		IDBObjectStore.prototype.put = function (...a: any) {
			if ((window as any).__full && this.name === 'projects') throw new DOMException('Full', 'QuotaExceededError');
			return put.apply(this, a);
		};
		(window as any).__full = true;
	});
	await turnOnPads(page, [0, 4]);
	answers.push('Night bus', true);
	const [download] = await Promise.all([page.waitForEvent('download'), saveByKeys(page)]);
	expect(asked).toEqual(['Name your project: [My song 1]',
		'This browser couldn’t save your project. Its storage may be full. Your music is still here. Download it as a file?']);
	const file = JSON.parse(readFileSync((await download.path())!, 'utf8'));
	expect([download.suggestedFilename(), file.meta.name, file.data.instruments[0].steps.filter(Boolean).length]).toEqual(['Night bus.json', 'Night bus', 2]);
	await expect(saveKey(page)).toHaveText('Save');
	await expect(projectName(page)).toHaveValue('Night bus'); // (the name isn't lost)
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(2);
	// Save as… too: the open project stays the one it was
	answers.push('Another', true);
	const [another] = await Promise.all([page.waitForEvent('download'), chooseFromFileMenu(page, 'Save as…')]);
	expect(another.suggestedFilename()).toBe('Another.json');
	await expect(projectName(page)).toHaveValue('Night bus');
	// Room again: Save just saves
	await page.evaluate(() => { (window as any).__full = false; });
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	expect(asked).toHaveLength(4);
	expect((await saveRecords(page)).map((r) => r.meta.name)).toEqual(['Night bus']);
});

// A copy of this version stays in people's browsers when the next one comes, and shares its saves
test('item 84: a browser whose storage never answers: the start, the list and Save say so, and the song goes into a file', async ({ page }) => {
	const { asked, answers } = answerDialogs(page);
	await turnOnPads(page, [0]);
	answers.push('Night bus');
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	// (as Safari's engine does until it's closed, once a first visit was left as its database was made)
	await page.addInitScript(() => {
		if (!sessionStorage.getItem('silent')) return;
		const open = IDBFactory.prototype.open;
		IDBFactory.prototype.open = function (...a: any) {
			const req = open.apply(this, a);
			for (const e of ['success', 'error', 'upgradeneeded', 'blocked']) req.addEventListener(e, (ev) => ev.stopImmediatePropagation());
			return req;
		};
	});
	await page.evaluate(() => sessionStorage.setItem('silent', '1'));
	asked.length = 0;
	await page.reload();
	await expect.poll(() => asked, { timeout: 15_000 }).toEqual([expect.stringContaining('Your saved projects can’t be read just now. Close the app and open it again, or restart the browser.')]);
	// It plays, and what's made can be kept
	await turnOnPads(page, [4, 8]);
	answers.push('Night bus 2', true);
	const [download] = await Promise.all([page.waitForEvent('download'), saveByKeys(page)]);
	expect(asked.slice(1)).toEqual(['Name your project: [My song 1]',
		'This browser couldn’t save your project: its storage isn’t answering. Closing the browser and opening it again should help. Your music is still here. Download it as a file?']);
	expect(download.suggestedFilename()).toBe('Night bus 2.json');
	await expect(saveKey(page)).toHaveText('Save');
	await openSavesList(page);
	await expect(savesList(page)).toContainText('This browser isn’t letting the app read your saves just now.');
	// The browser opened again: the last save is there
	await page.evaluate(() => sessionStorage.removeItem('silent'));
	await page.reload();
	await expect(projectName(page)).toHaveValue('Night bus');
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(1);
});

test('item 84: a newer version\'s saves are left alone, and the app says so and still plays', async ({ page }) => {
	const { asked, answers } = answerDialogs(page);
	await projectName(page).fill('Shared');
	await projectName(page).press('Enter');
	await turnOnPads(page, [0]);
	await saveByKeys(page);
	await expect(saveKey(page)).toHaveText('Saved');
	const id = (await page.evaluate(() => localStorage.getItem('ewave-studio2:lastProjectId')))!;

	// The same project saved since by a later version, in another tab: this one's Save doesn't write over it
	await putSaves(page, [
		{ version: 3, projectId: id, meta: { name: 'Shared', createdAt: 1, updatedAt: Date.now() }, data: { only: 'v3 knows' } },
		{ version: 3, projectId: 'later', meta: { name: 'From v3', createdAt: 1, updatedAt: 2 }, data: { only: 'v3 knows' } },
	]);
	await turnOnPads(page, [4]);
	answers.push(false);
	await saveByKeys(page);
	await expect.poll(() => asked).toEqual(['A newer version of the app keeps your saves now, so this one leaves them alone. Your music is still here. Download it as a file?']);
	expect((await saveRecords(page)).find((r) => r.projectId === id)).toMatchObject({ version: 3, data: { only: 'v3 knows' } });
	// Nor does it open one
	await openSavesList(page);
	await savesList(page).locator('.pc-menu-item', { hasText: 'From v3' }).click();
	const closeAndOpen = 'was made with a newer version of the app, so this one can\'t open it. Close the app and open it again to get the newest version.';
	await expect.poll(() => asked.slice(1)).toEqual(['“Shared” has changes that aren\'t saved. Open “From v3” anyway?', `"From v3" ${closeAndOpen} Your current project is unchanged.`]);
	await expect(page.locator('.pad-row .padTEST.selected')).toHaveCount(2);
	// Nor a file of its
	await importFiles(page, { name: 'v3.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 3, meta: { name: 'v3' }, data: {} })) });
	await expect.poll(() => asked.at(-1)).toBe(`“v3.json” ${closeAndOpen}`);

	// The whole database changed by a later version: this one lets go of it at once, starts without it,
	// says why, and remembers which project was open for the next start
	await page.evaluate(() => new Promise<void>((resolve, reject) => {
		const req = indexedDB.open('ewave-studio2-db', 2);
		req.onsuccess = () => { req.result.close(); resolve(); };
		req.onblocked = () => reject(new Error('blocked by the open app'));
		req.onerror = () => reject(req.error);
	}));
	await chooseFromFileMenu(page, 'New');
	await page.reload();
	await expect(pads(page)).toHaveCount(16);
	await expect.poll(() => asked.at(-1)).toBe(`Your list of saves ${closeAndOpen}`);
	expect(await page.evaluate(() => localStorage.getItem('ewave-studio2:lastProjectId'))).toBe(id);
	await turnOnPads(page, [0]);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect.poll(() => notesPlayed(page)).toBeGreaterThan(0);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await openSavesList(page);
	await expect(savesList(page).locator('.pc-empty')).toHaveText(`This list ${closeAndOpen}`);
});

// Item 80 (look A of three mockups, the maintainer's note 4): a jump from the display's strip. The
// part under the mouse lifts, named; a click asks for it: stopped, Play starts there; playing, the
// song goes there at the next bar line; clicked again, taken back. The keys: one Tab stop, the
// arrows along, Enter
test('item 80: a part of the display\'s strip clicked: stopped, Play starts there; playing, the song goes there at the next bar line; again, taken back; by the keys too', async ({ page }) => {
	await page.addInitScript(() => { let s = 8080; Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; });
	await page.goto('./');
	await page.getByRole('button', { name: 'Roll a song', exact: true }).click();
	const display = page.getByRole('group', { name: 'Where the song is' });
	const parts = display.getByRole('toolbar', { name: 'Jump in the song' }).getByRole('button');
	const n = await parts.count();
	expect(n).toBeGreaterThan(4);
	const barOf = async (i: number) => Number((await parts.nth(i).getAttribute('aria-label'))!.match(/bar (\d+)/)![1]);
	const barNum = display.locator('.sd-bar-num');
	// The mouse over a part: it lifts, its letter on it, and what a click does over it
	await parts.nth(3).hover();
	await expect(parts.nth(3)).toHaveClass(/lift/);
	await expect(parts.nth(3)).toHaveText(/^[A-F]$/);
	await expect(display.locator('.sd-tip')).toHaveText(new RegExp(`^Start at [A-F] · bar ${await barOf(3)}$`));
	// Stopped: marked next ("· next A" beside "of 56"); Play starts there
	await parts.nth(3).click();
	await expect(parts.nth(3)).toHaveAttribute('aria-pressed', 'true');
	await expect(parts.nth(3)).toHaveClass(/next/);
	await expect(display.locator('.sd-of')).toContainText('· next');
	expect(await page.evaluate(() => (window as any).__counted)).toContain('song/jump');
	await page.mouse.move(0, 0);
	await expect(display.locator('.sd-tip')).toHaveCount(0);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await expect(barNum).toHaveText(new RegExp(`^${await barOf(3)}\\.`));
	await expect(parts.nth(3)).toHaveClass(/now/);
	await expect(parts.nth(3)).toHaveAttribute('aria-pressed', 'false');
	// Playing: "Jump to"; at the next bar line, the song goes there and on from it
	await parts.nth(1).hover();
	await expect(display.locator('.sd-tip')).toHaveText(new RegExp(`^Jump to [A-F] · bar ${await barOf(1)}$`));
	await parts.nth(1).click();
	await expect(parts.nth(1)).toHaveAttribute('aria-pressed', 'true');
	await expect(parts.nth(1)).toHaveClass(/now/, { timeout: 8000 });
	await expect(barNum).toHaveText(new RegExp(`^${await barOf(1)}\\.`));
	await expect(parts.nth(1)).toHaveAttribute('aria-pressed', 'false');
	await expect(display.locator('.sd-of')).not.toContainText('next');
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// Clicked again: taken back
	await parts.nth(n - 1).click();
	await expect(display.locator('.sd-tip')).toHaveText('Take the jump back');
	await parts.nth(n - 1).click();
	await expect(parts.nth(n - 1)).toHaveAttribute('aria-pressed', 'false');
	await expect(display.locator('.sd-of')).not.toContainText('next');
	await page.mouse.move(0, 0);
	// By the keys: one stop for Tab (the first part, stopped), the arrows along, Enter picks
	expect(await parts.evaluateAll((els) => els.filter((e) => e.getAttribute('tabindex') === '0').length)).toBe(1);
	await parts.first().focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(parts.nth(2)).toBeFocused();
	await expect(display.locator('.sd-tip')).toHaveText(new RegExp(`^Start at [A-F] · bar ${await barOf(2)}$`));
	await page.keyboard.press('Enter');
	await expect(parts.nth(2)).toHaveAttribute('aria-pressed', 'true');
	await page.keyboard.press('End');
	await expect(parts.nth(n - 1)).toBeFocused();
	// Chain off: no strip, and the jump asked for is gone with it
	await openPart(page, 'Song');
	const chainKey = page.locator('.mr-chain').getByRole('switch', { name: 'Chain' });
	await chainKey.click();
	await expect(parts).toHaveCount(0);
	await chainKey.click();
	await expect(parts).toHaveCount(n);
	expect(await parts.evaluateAll((els) => els.filter((e) => e.getAttribute('aria-pressed') === 'true').length)).toBe(0);
});

test('item 72: no strip over Sound, the beats framed, Drums sideways in two lines of eight, each page ringed in its machine\'s colour', async ({ page }) => {
	await page.setViewportSize({ width: 1080, height: 740 });
	await toSimpleView(page);
	const machines = page.getByRole('radiogroup', { name: 'Instrument' });
	const frameRing = () => page.locator('.pv .pl-frame:visible').evaluate((e) => getComputedStyle(e).boxShadow);
	// No level strip in the Simple view (the rack's card has the LED and Level)
	for (const m of ['Synth', 'Bass', 'Drums', 'Drift']) {
		await machines.getByRole('radio', { name: m, exact: true }).click();
		await expect(page.locator('.pv .pl-strip')).toHaveCount(0);
	}
	// The beats (pads 1, 5, 9, 13) framed: their edge darker than the others'
	await machines.getByRole('radio', { name: 'Synth', exact: true }).click();
	const pads = page.locator('.pv .pl-pad');
	expect(await pads.evaluateAll((els) => els.map((e, i) => e.classList.contains('beat') ? i : -1).filter((i) => i >= 0))).toEqual([0, 4, 8, 12]);
	// Compared unlit, a beat and a pad beside it (a fresh project's pads may be on)
	const looks = await pads.evaluateAll((els) => els.map((e) => ({ beat: e.classList.contains('beat'), on: e.classList.contains('on'), shadow: getComputedStyle(e).boxShadow })));
	const off = looks.filter((l) => !l.on);
	const beatOff = off.find((l) => l.beat), plainOff = off.find((l) => !l.beat);
	if (beatOff && plainOff) expect(beatOff.shadow).not.toBe(plainOff.shadow);
	expect(looks.filter((l) => l.beat).every((l) => l.shadow.includes('inset'))).toBe(true);
	// The column: the steppers at the top, where the strip was
	const col = (await page.locator('.pv .pl-play').boundingBox())!;
	const sound = (await page.locator('.pv .pl-p-sound').boundingBox())!;
	expect(sound.y - col.y).toBeLessThan(24);
	// Each page ringed in its machine's colour; FX and Key their own
	const synthRing = await frameRing();
	await machines.getByRole('radio', { name: 'Bass', exact: true }).click();
	const bassRing = await frameRing();
	expect(bassRing).not.toBe(synthRing);
	await expect(page.locator('.pv .pl-pages')).toHaveAttribute('data-machine', 'bass');
	await page.getByRole('tab', { name: 'FX' }).click();
	const fxRing = await frameRing();
	expect(fxRing).not.toBe(bassRing);
	await page.getByRole('tab', { name: 'Key' }).click();
	expect(await frameRing()).not.toBe(fxRing);
	// The ring is outside the frame: nothing inside moved (the frame's padding is the tokens')
	expect(await page.locator('.pv .pl-frame:visible').evaluate((e) => getComputedStyle(e).paddingTop)).not.toBe('0px');

	// Drums sideways: each row's steps 1–8 over 9–16, numbered, the beats framed
	await page.getByRole('tab', { name: 'Pads' }).click();
	await machines.getByRole('radio', { name: 'Drums', exact: true }).click();
	const row = page.locator('.pv .pl-drow').first();
	const cells = row.locator('.pl-dcell');
	await expect(cells).toHaveCount(16);
	const c1 = (await cells.nth(0).boundingBox())!, c8 = (await cells.nth(7).boundingBox())!, c9 = (await cells.nth(8).boundingBox())!;
	expect(c9.y).toBeGreaterThan(c1.y + c1.height - 1);
	expect(Math.abs(c9.x - c1.x)).toBeLessThan(1);
	expect(c8.x).toBeGreaterThan(c1.x);
	expect(c1.width).toBeGreaterThanOrEqual(36);
	expect(c1.height).toBeGreaterThanOrEqual(44);
	await expect(cells.nth(8).locator('.pl-dnum')).toBeVisible();
	await expect(cells.nth(8).locator('.pl-dnum')).toHaveText('9');
	expect(await cells.evaluateAll((els) => els.map((e, i) => e.classList.contains('beat') ? i : -1).filter((i) => i >= 0))).toEqual([0, 4, 8, 12]);
	const head = (await row.locator('.pl-dhead').boundingBox())!;
	expect(head.x + head.width).toBeLessThanOrEqual(c1.x + 1);
	// A cell still turns its step on
	await cells.nth(9).click();
	await expect(cells.nth(9)).toHaveClass(/\bon\b/);
	// Upright: 16 in a row, as before
	await page.setViewportSize({ width: 810, height: 1080 });
	const u1 = (await cells.nth(0).boundingBox())!, u16 = (await cells.nth(15).boundingBox())!;
	expect(Math.abs(u16.y - u1.y)).toBeLessThan(1);
	expect(u16.x).toBeGreaterThan(u1.x);
});

test('item 72: Drift\'s Sound page side by side, without Tone and Level; its Simple pads without Strike', async ({ page }) => {
	await page.setViewportSize({ width: 1080, height: 740 });
	await toSimpleView(page);
	await page.getByRole('radiogroup', { name: 'Instrument' }).getByRole('radio', { name: 'Drift', exact: true }).click();
	// The Pads page: no Strike | Oct ↑ switch nor its keys (note 7)
	await expect(page.locator('.pv .pdr-plate')).toHaveCount(6);
	await expect(page.getByRole('radiogroup', { name: 'Drift rows' })).toHaveCount(0);
	await expect(page.locator('.pv .pdr-keys')).toHaveCount(0);
	// The Sound page: the screen beside the groups; Swarm, In bars, Mix (Reverb) and Chord
	await page.getByRole('tab', { name: 'Sound' }).click();
	const pg = page.locator('.pv-page.pv-drift');
	const screen = (await pg.locator('.df-screen').boundingBox())!;
	const knobs = (await pg.locator('.df-knobcard').boundingBox())!;
	expect(knobs.x).toBeGreaterThanOrEqual(screen.x + screen.width - 1);
	expect(screen.height).toBeGreaterThan(knobs.height * 0.6);
	for (const g of ['Drift swarm', 'Drift fades, in bars', 'Drift mix', 'Drift chord']) await expect(pg.getByRole('group', { name: g })).toBeVisible();
	await expect(pg.getByRole('group', { name: 'Drift tone' })).toHaveCount(0);
	await expect(pg.getByRole('slider', { name: 'Filter', exact: true })).toHaveCount(0);
	await expect(pg.getByRole('slider', { name: 'Level', exact: true })).toHaveCount(0);
	await expect(pg.getByRole('slider', { name: 'Reverb', exact: true })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
	// The Full view keeps them all
	await toFullView(page);
	await showKey(page, 'Drift').click();
	await expect(page.getByRole('region', { name: 'Drift Sound' }).getByRole('slider', { name: 'Drift filter' })).toBeVisible();
	await expect(page.getByRole('slider', { name: 'Drift level' })).toBeVisible();
});

test('item 72: the LFO\'s page says what it moves and shows it moving', async ({ page }) => {
	await page.setViewportSize({ width: 1080, height: 740 });
	await toSimpleView(page);
	for (const i of [0, 4, 8, 12]) await page.locator('.pv .pl-pad').nth(i).click();
	await page.getByRole('tab', { name: 'Mod' }).click();
	const lfo = page.locator('.pv-mod .module.mod');
	const box = page.locator('.pv-mod .lfo-moves');
	await expect(box).toBeVisible();
	await expect(box).toContainText('Moves');
	await expect(box.locator('.lm-name')).toHaveText('Filter');
	await expect(box).toContainText('Depth 0'); // a new project's LFO moves nothing yet
	await expect(box.locator('.swing')).toHaveCount(0);
	// Depth up: the swing drawn round the knob, the value in Hz
	await lfo.getByRole('slider', { name: 'Depth' }).focus();
	await page.keyboard.press('End');
	await page.keyboard.press('PageDown');
	await expect(box.locator('.swing')).toHaveCount(1);
	await expect(box.locator('.lm-val')).toContainText(/Cutoff [\d.]+ k?Hz/);
	// Playing, the dot rides the swing
	await page.locator('.pv-play').click();
	const dot = box.locator('.dot');
	const seen = new Set<string | null>();
	for (let t = 0; t < 1500; t += 60) {
		seen.add(await dot.getAttribute('cx'));
		await page.waitForTimeout(60);
	}
	expect(seen.size).toBeGreaterThan(3);
	await page.locator('.pv-play').click();
	// Another target: the box names it
	await lfo.getByRole('radio', { name: 'Pitch', exact: true }).click();
	await expect(box.locator('.lm-name')).toHaveText('Pitch');
	await lfo.getByRole('radio', { name: 'FM amount' }).click();
	await expect(box.locator('.lm-name')).toHaveText('FM');
	await expect(box).toContainText('FM off');
	// Switched off, it says so
	await lfo.getByRole('button', { name: 'LFO on' }).click();
	await expect(box).toContainText('LFO off');
	// Not in the Full view
	await toFullView(page);
	await expect(page.locator('.lfo-moves')).toHaveCount(0);
});

test('item 72: tempo held, dragged and the dial; swing in 5 % steps', async ({ page }) => {
	await page.setViewportSize({ width: 1080, height: 740 });
	await toSimpleView(page);
	const tempo = simpleTempo(page);
	const plus = tempo.getByRole('button', { name: 'Tempo +1' });
	const num = tempo.locator('.pv-tempo-num');
	await expect(num).toContainText('120');
	// A press steps once; held, it runs, faster the longer
	await plus.click();
	await expect(num).toContainText('121');
	const p = (await plus.boundingBox())!;
	await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2);
	await page.mouse.down();
	await page.waitForTimeout(1600);
	await page.mouse.up();
	const held = Number((await num.locator('b').textContent())!.trim());
	expect(held).toBeGreaterThan(121 + 10);
	await page.waitForTimeout(300);
	expect(Number((await num.locator('b').textContent())!.trim())).toBe(held); // stops when let go
	// From the keyboard: one step
	await tempo.getByRole('button', { name: 'Tempo −1' }).focus();
	await page.keyboard.press('Enter');
	await expect(num.locator('b')).toHaveText(String(held - 1));
	// The number dragged: up is faster, a BPM every 5 px
	const n = (await num.boundingBox())!;
	await page.mouse.move(n.x + n.width / 2, n.y + n.height / 2);
	await page.mouse.down();
	await page.mouse.move(n.x + n.width / 2, n.y + n.height / 2 - 30, { steps: 4 });
	await page.mouse.move(n.x + n.width / 2, n.y + n.height / 2 - 50, { steps: 4 });
	await page.mouse.up();
	await expect(num.locator('b')).toHaveText(String(held - 1 + 10));
	await expect(page.getByRole('dialog', { name: 'Tempo' })).toHaveCount(0); // a drag isn't a tap
	// Tapped, the dial: common tempos named for their styles
	await num.click();
	const dial = page.getByRole('dialog', { name: 'Tempo' });
	await expect(dial).toBeVisible();
	await expect(dial.locator('.td-mark')).toHaveCount(10);
	await dial.getByRole('button', { name: '140 BPM, Trap' }).click();
	await expect(num.locator('b')).toHaveText('140');
	await expect(dial.locator('.td-read')).toContainText('Trap');
	await expect(dial.getByRole('button', { name: '140 BPM, Trap' })).toHaveAttribute('aria-pressed', 'true');
	// A finger on the dial turns it: straight up is 120
	const face = (await dial.locator('.td-face').boundingBox())!;
	await page.mouse.click(face.x + face.width / 2, face.y + face.height * 0.2);
	await expect(num.locator('b')).toHaveText('120');
	// Tap: the Full view's TAP, counting down to four
	await dial.getByRole('button', { name: /^Tap tempo/ }).click();
	await expect(dial.getByRole('button', { name: /^Tap tempo/ })).toHaveAttribute('aria-label', 'Tap tempo: 3 more');
	// Esc closes it; the counter counts it opened
	await page.keyboard.press('Escape');
	await expect(dial).toHaveCount(0);
	expect(await page.evaluate(() => (window as any).__counted)).toContain('tool/tempo_dial');
	// Swing in 5 % steps, the triplet between 30 and 35
	const swing = page.locator('.pv-transport').getByRole('group', { name: 'Swing' });
	const more = swing.getByRole('button', { name: 'More swing' });
	const seen: string[] = [];
	for (let k = 0; k < 8; k++) {
		await more.click();
		seen.push((await swing.locator('b').textContent())!.trim());
	}
	expect(seen).toEqual(['5%', '10%', '15%', '20%', '25%', '30%', '33%', '35%']);
	await swing.getByRole('button', { name: 'Less swing' }).click();
	await expect(swing.locator('b')).toHaveText('33%');
	// The Full view's Swing knob says the same
	await toFullView(page);
	await expect(page.getByRole('slider', { name: 'Swing' }).first()).toHaveAttribute('aria-valuetext', /33%/);
});
// The Simple view, round 2 (item 72) END

// A pattern's own pedals and mix (item 73) START
// The maintainer's picks from the mockups: JUST B on the Effects card's header, a tag over the
// rail's mixer and a dot on the pattern's key (look B); the Simple view's key under the lo-fi
// deck (B); phone mode's SONG | JUST B on its FX page (A). Both engines switch at the bar line,
// the tails ringing on; Roll a song gives the intro, breakdown and build their own, or not.

test('item 73: JUST B on the Effects card (counted): B\'s own pedals and mix, a dot on its key, B ONLY over the mixer; A keeps the song\'s; saved, one undo step; File → New and a project from before have none', async ({ page }) => {
	const just = (n: string) => page.locator('#effects-panel .pt-subheader').getByRole('switch', { name: `Just pattern ${n}`, exact: true });
	const reverb = page.locator('.fx .reverb-pedal .footswitch');
	const marks = page.locator('.mr-own-mark');
	const tag = page.locator('.mr-own-tag');
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	await openPart(page, 'Pedals');
	await expect(just('A')).toHaveAttribute('aria-checked', 'false');
	await page.waitForTimeout(SETTLED); // the opened project becomes the starting point
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await openPart(page, 'Pedals');
	await expect(just('B')).toHaveAttribute('aria-checked', 'false');
	await expect(marks).toHaveCount(0);
	await page.waitForTimeout(SETTLED); // B showing, a step of its own
	await just('B').click();
	await expect(just('B')).toHaveAttribute('aria-checked', 'true');
	expect(await page.evaluate(() => (window as any).__counted)).toContain('song/own');
	await expect(marks).toHaveCount(1);
	await expect(tag).toHaveText('B only');
	// One undo step, and back
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(just('B')).toHaveAttribute('aria-checked', 'false');
	await expect(marks).toHaveCount(0);
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(just('B')).toHaveAttribute('aria-checked', 'true');
	// B's own reverb, and its own mix (the Synth through the pedals less)
	await reverb.click();
	await expect(reverb).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	let d = await saved();
	expect(d.patterns.own[1].pedals.reverb.enabled).toBe(true);
	expect(d.patterns.own[1].mix.rhythm).toBeTruthy();
	expect(d.fx.reverb.enabled).toBe(false); // the song's
	expect(d.patterns.own.filter(Boolean)).toHaveLength(1);
	// A plays the song's: no reverb, no tag, JUST A off; B its own again
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await expect(reverb).toHaveAttribute('aria-pressed', 'false');
	await openPart(page, 'Pedals');
	await expect(just('A')).toHaveAttribute('aria-checked', 'false');
	await expect(tag).toHaveCount(0);
	await expect(marks).toHaveCount(1);
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await expect(reverb).toHaveAttribute('aria-pressed', 'true');
	// Off: the song's again, kept nowhere
	await openPart(page, 'Pedals');
	await just('B').click();
	await expect(reverb).toHaveAttribute('aria-pressed', 'false');
	await expect(marks).toHaveCount(0);
	await page.waitForTimeout(SETTLED);
	d = await saved();
	expect(d.patterns.own).toBeUndefined();
	// A project from before the feature has none; one saved with it keeps it (A showing)
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await importChanged(page, 'With own', (x) => { x.patterns.own = [null, null, { pedals: { reverb: { enabled: true, mix: 0.4 } } }]; });
	await expect(marks).toHaveCount(1);
	await importChanged(page, 'Before own', (x) => { delete x.patterns.own; });
	await expect(marks).toHaveCount(0);
	// File → New: none
	await importChanged(page, 'With own again', (x) => { x.patterns.own = [{ mix: { drums: { level: 0.3 } } }]; });
	await openPart(page, 'Pedals');
	await expect(just('A')).toHaveAttribute('aria-checked', 'true');
	await chooseFromFileMenu(page, 'New');
	await expect(page.getByRole('menuitem', { name: 'New' })).toBeHidden();
	await expect(marks).toHaveCount(0);
	await expect(just('A')).toHaveAttribute('aria-checked', 'false');
});

// The Synth's sound named with the pedals of the pattern showing or the song's: a preset picked
// for the song stays named while a pattern with its own shows (a rolled song's intro playing
// made "Rolled" a "—")
test('item 73: a Synth sound picked for the song stays named while a pattern with pedals of its own shows', async ({ page }) => {
	const box = soundsBox(page);
	const name = (await listed(box))[1];
	await pick(box, name);
	await expect(shown(box)).toHaveText(name);
	await page.waitForTimeout(SETTLED);
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern B' }).click();
	await openPart(page, 'Pedals');
	await page.locator('#effects-panel .pt-subheader').getByRole('switch', { name: 'Just pattern B', exact: true }).click();
	await expect(page.locator('.mr-own-tag')).toHaveText('B only');
	// B's own reverb flipped, and settled into the project's copy (what the name is matched with)
	const reverb = page.locator('.fx .reverb-pedal .footswitch');
	const was = await reverb.getAttribute('aria-pressed');
	await reverb.click();
	await expect(reverb).not.toHaveAttribute('aria-pressed', was!);
	await page.waitForTimeout(SETTLED);
	await openPart(page, 'Sound');
	await expect(shown(box)).toHaveText(name);
	await openPart(page, 'Song');
	await page.getByRole('button', { name: 'Pattern A' }).click();
	await page.waitForTimeout(SETTLED);
	await openPart(page, 'Sound');
	await expect(shown(box)).toHaveText(name);
	// The song's pedals turned: no longer the preset
	await openPart(page, 'Pedals');
	await page.locator('.fx .delay-pedal .footswitch').click();
	await openPart(page, 'Sound');
	await expect(shown(box)).toHaveText('—');
});

test('item 73: the Simple view\'s Just A key under the lo-fi deck, in A\'s colour', async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 820 });
	await toSimpleView(page);
	await page.getByRole('tab', { name: 'FX' }).click();
	const key = page.getByRole('switch', { name: 'Just A', exact: true });
	await expect(key).toHaveAttribute('aria-checked', 'false');
	// Under the lo-fi deck, inside the page, overlapping nothing
	const k = (await key.boundingBox())!, deck = (await page.locator('.pl-fx .tape-pedal').boundingBox())!;
	const frame = (await page.locator('.pl-fxframe').boundingBox())!;
	expect(k.y).toBeGreaterThanOrEqual(deck.y + deck.height - 1);
	expect(k.y + k.height).toBeLessThanOrEqual(frame.y + frame.height);
	await key.click();
	await expect(key).toHaveAttribute('aria-checked', 'true');
	await page.waitForTimeout(SETTLED);
	const d = await exportFromMenu(page);
	expect(d.patterns.own[0]).toMatchObject({ pedals: expect.any(Object), mix: expect.any(Object) });
	// The Full view's switch says the same (the Effects card in sight from 1200 px)
	await toFullView(page);
	await page.setViewportSize({ width: 1600, height: 900 });
	await openPart(page, 'Pedals');
	await expect(page.getByRole('switch', { name: 'Just pattern A', exact: true })).toHaveAttribute('aria-checked', 'true');
});

// The song A B A at 120 BPM (a bar 2 s), pad 1 on beat 1 of each bar; B's own delay, long echoes
async function ownDelaySong(page: Page, id: string) {
	await setTempo(page, 120);
	await turnOnPads(page, [0]);
	await importChanged(page, id, (d) => {
		for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = false;
		const lane = d.instruments.find((i: any) => i.type === 'synth');
		d.patterns.slots = [null, { tracks: [{ machine: 'rhythm', steps: lane.steps, velocities: lane.velocities, pitches: lane.pitches }] }];
		d.patterns.chain = [0, 1, 0, ...Array(13).fill(null)];
		d.patterns.chainRepeats = Array(16).fill(1);
		d.patterns.chainOn = true;
		d.patterns.own = [null, { pedals: { delay: { enabled: true, sync: false, time: 0.5, feedback: 0.7, mix: 0.73, pingPong: false } } }];
	});
}

test('item 73: B\'s own delay in the export: A dry, B\'s echoes, which ring on into A; the stems add up', async ({ page }) => {
	await ownDelaySong(page, 'Own delay');
	const zip = await exportAudio(page, { ending: 'With tail', mix: true, stems: false, machineStems: true, midi: false, oneShot: false, normalize: false });
	const files = unzip(zip.bytes);
	const mix = files[Object.keys(files).find((k) => k.endsWith('_mix.wav'))!];
	const synth = files[Object.keys(files).find((k) => /_(synth|rhythm)\.wav$/i.test(k))!];
	const rms = (a: number, b: number) => wavWindow(mix, a, b).rms;
	// A: nothing once its note has ended; B: echoes; the next A: B's echoes still ringing
	expect(rms(0.8, 1.9)).toBeLessThan(1e-4);
	expect(rms(2.8, 3.9)).toBeGreaterThan(0.003);
	expect(rms(4.8, 5.9)).toBeGreaterThan(rms(0.8, 1.9) * 10 + 3e-4);
	const m = wavSamples(mix).samples, s = wavSamples(synth).samples;
	let worst = 0;
	for (let i = 0; i < m.length; i++) worst = Math.max(worst, Math.abs(s[i] - m[i]));
	expect(worst).toBeLessThan(1e-3);
});

test('item 73: live, B\'s own delay starts at B\'s bar line, not when the lane switches; leaving it, its echoes ring on', async ({ page }) => {
	await ownDelaySong(page, 'Own delay live');
	await page.evaluate(() => {
		const w = window as any;
		w.__sets = [];
		const ids = new Map<AudioParam, number>();
		const id = (p: AudioParam) => { if (!ids.has(p)) ids.set(p, ids.size); return ids.get(p)!; };
		const orig = AudioParam.prototype.setTargetAtTime;
		AudioParam.prototype.setTargetAtTime = function (this: AudioParam, v: number, t: number, tau: number) {
			w.__sets.push({ p: id(this), v, t, now: w.__ctx?.currentTime ?? 0 });
			return orig.call(this, v, t, tau);
		};
		w.__starts.length = 0;
	});
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	// What's heard: A once its note has ended (dry: nothing), then the next A, where B's echoes
	// ring on (before item 73 the delay going off cut them)
	const heard = await page.evaluate(async () => {
		const w = window as any;
		const wait = async (ok: () => boolean) => { while (!ok()) await new Promise((r) => setTimeout(r, 10)); };
		const notes = () => (w.__starts as { osc: boolean; when: number }[]).filter((x) => x.osc && x.when > 0).map((x) => x.when);
		await wait(() => notes().length > 0);
		const t0 = Math.min(...notes());
		await wait(() => w.__ctx.currentTime >= t0 + 0.7);
		const a = await w.__swingOver(1000);
		await wait(() => w.__ctx.currentTime >= t0 + 4.7);
		const tail = await w.__swingOver(600);
		return { a, tail };
	});
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	expect(heard.a).toBeLessThan(1e-4);
	expect(heard.tail).toBeGreaterThan(0.002);
	const { sets, starts } = await page.evaluate(() => ({
		sets: (window as any).__sets as { p: number; v: number; t: number; now: number }[],
		starts: ((window as any).__starts as { osc: boolean; when: number }[]).filter((s) => s.osc && s.when > 0).map((s) => s.when),
	}));
	const t0 = Math.min(...starts);
	// The send opens to MIX (0.73) on B's bar line, set ahead of it, and shuts on A's
	const open = sets.filter((x) => x.v === 0.73);
	expect(open.length).toBeGreaterThan(0);
	expect(Math.abs(open[0].t - (t0 + 2))).toBeLessThan(0.002);
	expect(open[0].now).toBeLessThan(open[0].t - 0.01);
	expect(sets.some((x) => x.p === open[0].p && x.v === 0 && Math.abs(x.t - (t0 + 4)) < 0.002)).toBe(true);
});
// A pattern's own pedals and mix (item 73) END

// Ambient sounds (item 82, part 2) START
// The maintainer: "make sure there is a level control … and that each sound can be turned on or off
// for a pattern"; the Full view's row over the pattern keys is look A of two mockups.
const AMBIENT = ['Rain', 'Waves', 'Crickets', 'Wind', 'Thunder'];
const ambientKey = (page: Page, sound: string, pattern: string) => page.locator('.amb-row').getByRole('button', { name: `${sound} in pattern ${pattern}`, exact: true });
/** Notes each ambient sound's loop (16 to 24 s) as it starts, in `__loops`: when, and when it was laid */
const watchLoops = (page: Page) => page.evaluate(() => {
	const w = window as any;
	w.__loops = [];
	const start = AudioBufferSourceNode.prototype.start;
	AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, when = 0, ...rest: any[]) {
		if (this.loop && this.buffer!.duration > 10 && this.context instanceof AudioContext) w.__loops.push({ when, now: this.context.currentTime });
		return (start as any).call(this, when, ...rest);
	};
});
const loopsStarted = (page: Page) => page.evaluate(() => (window as any).__loops.length as number);

test('item 82: a key for each ambient sound, on or off for the pattern showing (counted), and one Level; saved, undone, copied with the pattern; none in a project from before, nor after File → New', async ({ page }) => {
	const saved = async () => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
	await openPart(page, 'Song');
	for (const n of AMBIENT) await expect(ambientKey(page, n, 'A')).toHaveAttribute('aria-pressed', 'false');
	// Between Chop's row and the pattern keys
	const y = async (q: string) => (await page.locator(q).boundingBox())!.y;
	expect(await y('.amb-row')).toBeGreaterThan(await y('.chop-row'));
	expect(await y('.amb-row')).toBeLessThan(await y('.mr-slots'));
	let d = await saved();
	expect([d.patterns.ambience, d.ambience]).toEqual([undefined, undefined]);
	await page.waitForTimeout(SETTLED);
	await ambientKey(page, 'Rain', 'A').click();
	await ambientKey(page, 'Crickets', 'A').click();
	await expect(ambientKey(page, 'Rain', 'A')).toHaveAttribute('aria-pressed', 'true');
	expect(await page.evaluate(() => (window as any).__counted)).toContain('tool/ambience');
	await page.waitForTimeout(SETTLED);
	// B has none until it's given one
	await slotButton(page, 'B').click();
	for (const n of AMBIENT) await expect(ambientKey(page, n, 'B')).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(SETTLED);
	await ambientKey(page, 'Thunder', 'B').click();
	await page.waitForTimeout(SETTLED);
	await page.getByRole('button', { name: 'Undo', exact: true }).click();
	await expect(ambientKey(page, 'Thunder', 'B')).toHaveAttribute('aria-pressed', 'false');
	await page.getByRole('button', { name: 'Redo', exact: true }).click();
	await expect(ambientKey(page, 'Thunder', 'B')).toHaveAttribute('aria-pressed', 'true');
	// Level: half until it's turned
	const level = page.locator('.amb-row').getByRole('slider', { name: 'Ambience level' });
	await expect(level).toHaveAttribute('aria-valuetext', '50%');
	await level.focus();
	await page.keyboard.press('End');
	await expect(level).toHaveAttribute('aria-valuetext', '100%');
	await page.waitForTimeout(SETTLED);
	d = await saved();
	expect(d.patterns.ambience).toEqual([['rain', 'crickets'], ['thunder'], null, null, null, null]);
	expect(d.ambience).toEqual({ level: 1 });
	// Copied with its pattern
	await slotButton(page, 'A').click();
	await page.locator('.mr-copy').click();
	await slotButton(page, 'C').click();
	await page.waitForTimeout(SETTLED);
	expect((await saved()).patterns.ambience[2]).toEqual(['rain', 'crickets']);
	// A project from before has none; saved with one, it opens with it
	await importChanged(page, 'Before ambience', (x) => { delete x.patterns.ambience; delete x.ambience; });
	await expect(page.locator('.amb-key[aria-pressed="true"]')).toHaveCount(0);
	await expect(level).toHaveAttribute('aria-valuetext', '50%');
	await importChanged(page, 'With ambience', (x) => { x.patterns.ambience = [['wind', 'nonsense']]; x.ambience = { level: 0.2 }; });
	await slotButton(page, 'A').click();
	await expect(page.locator('.amb-key[aria-pressed="true"]')).toHaveCount(1);
	await expect(level).toHaveAttribute('aria-valuetext', '20%');
	await chooseFromFileMenu(page, 'New');
	await expect(page.locator('.amb-key[aria-pressed="true"]')).toHaveCount(0);
	await expect(level).toHaveAttribute('aria-valuetext', '50%');
});

test('item 82: live, a pattern\'s sound comes in at its bar line and goes out at the next pattern\'s; one switched on while playing comes in at once; Solo and Stop silence it; switched on while stopped, it\'s heard for two seconds', async ({ page }) => {
	await setTempo(page, 120);
	await importChanged(page, 'Ambience live', (d) => {
		d.patterns.chain = [0, 1, ...Array(14).fill(null)];
		d.patterns.chainOn = true;
		d.patterns.ambience = [null, ['rain']];
		d.ambience = { level: 1 };
	});
	await page.waitForTimeout(1500); // the rain is made
	await watchLoops(page);
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	// A silent (1 s of it), B's rain (its second second), then A silent again once it's faded
	const heard = await page.evaluate(async () => {
		const w = window as any;
		const until = async (ok: () => boolean) => { while (!ok()) await new Promise((r) => setTimeout(r, 10)); };
		const a = await w.__swingOver(1000);
		const rain = () => w.__loops[0];
		await until(rain);
		const { when, now } = rain();
		await until(() => w.__ctx.currentTime >= when + 0.8);
		const b = await w.__swingOver(900);
		await until(() => w.__ctx.currentTime >= when + 2.9);
		return { a, b, after: await w.__swingOver(700), when, ahead: when - now };
	});
	expect(heard.a).toBeLessThan(1e-3);
	expect(heard.b).toBeGreaterThan(0.02);
	expect(heard.after).toBeLessThan(1e-3);
	expect(heard.ahead).toBeGreaterThan(0.01); // laid ahead, at the bar line
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	// Switched on while playing, at once: A alone, over and over
	await openPart(page, 'Song');
	await page.getByRole('switch', { name: 'Chain', exact: true }).click();
	await slotButton(page, 'A').click();
	await page.getByRole('button', { name: 'Play', exact: true }).click();
	await page.waitForTimeout(700);
	const n = await loopsStarted(page);
	await ambientKey(page, 'Wind', 'A').click();
	await expect.poll(() => loopsStarted(page), { timeout: 5000 }).toBe(n + 1);
	await page.waitForTimeout(700);
	expect(await page.evaluate(() => (window as any).__swingOver(700))).toBeGreaterThan(0.01);
	// Bars go by, and it isn't started again
	await page.waitForTimeout(2200);
	expect(await loopsStarted(page)).toBe(n + 1);
	// An instrument soloed: only it is heard
	await rail(page).getByRole('switch', { name: 'Solo Bass', exact: true }).click();
	await page.waitForTimeout(300);
	expect(await page.evaluate(() => (window as any).__swingOver(400))).toBeLessThan(1e-3);
	await rail(page).getByRole('switch', { name: 'Solo Bass', exact: true }).click();
	await page.waitForTimeout(300);
	expect(await page.evaluate(() => (window as any).__swingOver(400))).toBeGreaterThan(0.01);
	await page.getByRole('button', { name: 'Stop', exact: true }).click();
	await page.waitForTimeout(500);
	expect(await page.evaluate(() => (window as any).__swingOver(300))).toBeLessThan(1e-3);
	// Stopped: a sound switched on is heard, and stops by itself
	await page.getByRole('button', { name: 'Rain in pattern A' }).click();
	await page.waitForTimeout(400);
	expect(await page.evaluate(() => (window as any).__swingOver(700))).toBeGreaterThan(0.02);
	await page.waitForTimeout(2300);
	expect(await page.evaluate(() => (window as any).__swingOver(300))).toBeLessThan(1e-3);
});

test('item 82: exported, the sound plays in its pattern\'s bars, round the pedals; a stem of its own, and the stems add up, a loop\'s too', async ({ page }) => {
	await setTempo(page, 120);
	await turnOnPads(page, [0]);
	const song = (own: any) => importChanged(page, 'Ambience export', (d) => {
		for (const p of ['delay', 'reverb', 'drive', 'tape']) d.fx[p].enabled = p === own;
		d.patterns.chain = [0, 1, 0, ...Array(13).fill(null)];
		d.patterns.chainOn = true;
		d.patterns.ambience = [null, ['waves']];
		d.ambience = { level: 1 };
	});
	const stems = async (ending: 'With tail' | 'Loop') => {
		const zip = await exportAudio(page, { ending, mix: true, stems: true, machineStems: true, midi: false, oneShot: false, normalize: false });
		const files = unzip(zip.bytes);
		const of = (end: RegExp) => files[Object.keys(files).find((k) => end.test(k))!];
		return { mix: of(/_mix\.wav$/i), ambience: of(/_ambience\.wav$/i), synth: of(/_(synth|rhythm)\.wav$/i), dry: of(/_dry\.wav$/i), reverb: of(/_reverb\.wav$/i), names: Object.keys(files) };
	};
	await song('reverb');
	const f = await stems('With tail');
	const rms = (w: Buffer, a: number, b: number) => wavWindow(w, a, b).rms;
	// B is bar 2 (2 s to 4 s): the waves come in there, and fade in A's first 0.6 s
	expect(rms(f.ambience, 0, 1.99)).toBeLessThan(1e-5);
	expect(rms(f.ambience, 2.7, 4)).toBeGreaterThan(0.005);
	expect(rms(f.ambience, 4.65, 6)).toBeLessThan(1e-5);
	const worst = (mix: Buffer, parts: Buffer[]) => {
		const m = wavSamples(mix).samples, p = parts.map((x) => wavSamples(x).samples);
		let w = 0;
		for (let i = 0; i < m.length; i++) w = Math.max(w, Math.abs(p.reduce((t, x) => t + x[i], 0) - m[i]));
		return w;
	};
	expect(worst(f.mix, [f.ambience, f.dry, f.reverb])).toBeLessThan(1e-3);
	expect(worst(f.mix, [f.ambience, f.synth])).toBeLessThan(1e-3);
	// A seamless loop of the waves all through: as loud at its seam as in it
	await importChanged(page, 'Ambience loop', (d) => { d.patterns.chainOn = false; d.patterns.ambience = [['rain']]; d.patterns.slots[0] = null; });
	const l = await stems('Loop');
	const loud = rms(l.ambience, 0.7, 1.3), seam = rms(l.ambience, 0, 0.5);
	expect(seam / loud).toBeGreaterThan(0.75);
	expect(seam / loud).toBeLessThan(1.35);
	// None on: no stem of them
	await importChanged(page, 'No ambience', (d) => { delete d.patterns.ambience; });
	expect((await stems('Loop')).names.some((n) => /_ambience\.wav$/i.test(n))).toBe(false);
});

test('item 82: the Simple view\'s FX page has them on a strip under the lo-fi deck, with Stairs; a phone hasn\'t', async ({ page }) => {
	await page.setViewportSize({ width: 1180, height: 820 });
	await toSimpleView(page);
	await page.getByRole('tab', { name: 'FX' }).click();
	const strip = page.locator('.pv-fx .ambs');
	const key = (n: string, p: string) => strip.getByRole('button', { name: `${n} in pattern ${p}`, exact: true });
	const level = strip.getByRole('slider', { name: 'Ambience level' });
	await expect(level).toHaveAttribute('aria-valuetext', '50%');
	await key('Waves', 'A').click();
	await expect(key('Waves', 'A')).toHaveAttribute('aria-pressed', 'true');
	const stairs = (await strip.locator('.pv-stairs').boundingBox())!;
	await page.mouse.click(stairs.x + stairs.width * 0.25, stairs.y + stairs.height / 2);
	await expect(level).toHaveAttribute('aria-valuetext', '30%');
	await page.waitForTimeout(SETTLED);
	const d = await exportFromMenu(page);
	expect(d.patterns.ambience[0]).toEqual(['waves']);
	expect(d.ambience.level).toBeCloseTo(0.3, 5);
	// At each tablet's size: every key a finger's, on the page, over nothing else
	for (const [width, height] of [[1180, 820], [1024, 768], [1024, 690], [960, 600], [810, 1080], [744, 1133], [600, 960]]) {
		await page.setViewportSize({ width, height });
		await page.waitForTimeout(150);
		const m = await page.evaluate(() => {
			const box = (e: Element) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
			const pg = document.querySelector('.pv-page.pv-fx')!;
			return {
				page: box(pg), deck: box(pg.querySelector('.tape-pedal.is-deck .panel-bottom')!), pedals: [...pg.children].slice(0, 3).map(box),
				reverb: box(pg.querySelector('.reverb-pedal')!), keys: [...pg.querySelectorAll('.ambs-key, .ambs .pv-stairs, .own-key')].map(box),
				scrolls: document.documentElement.scrollHeight > innerHeight + 1,
			};
		});
		const at = `${width} x ${height}`;
		expect(m.scrolls, at).toBe(false);
		expect(m.keys, at).toHaveLength(7);
		m.keys.forEach((k, i) => {
			expect(k.r - k.l, `${at}: key ${i} wide`).toBeGreaterThanOrEqual(43.5);
			expect(k.b - k.t, `${at}: key ${i} tall`).toBeGreaterThanOrEqual(35.5);
			expect(k.t, `${at}: key ${i} under the deck`).toBeGreaterThanOrEqual(m.deck.b - 3.5);
			expect(k.b, `${at}: key ${i} on the page`).toBeLessThanOrEqual(m.page.b);
			expect(k.r, `${at}: key ${i} on the page`).toBeLessThanOrEqual(m.page.r);
		});
		for (let i = 1; i < 6; i++) expect(m.keys[i].l, `${at}: key ${i}`).toBeGreaterThanOrEqual(m.keys[i - 1].r);
		for (const p of m.pedals) expect(m.deck.t, `${at}: the deck under the pedals`).toBeGreaterThanOrEqual(p.b);
	}
});

test('item 82: Roll a song puts an ambient sound under some songs of a style that has one, and takes it away in the next that hasn\'t', async ({ page }) => {
	await importChanged(page, 'Haunted', (d) => { d.patterns.style = 'horror'; });
	let some: any = null, none = false;
	for (let i = 0; i < 14 && !(some && none); i++) {
		await page.getByRole('button', { name: 'Roll a song', exact: true }).click();
		await page.waitForTimeout(SETTLED);
		const d = JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data.patterns;
		if (d.ambience) some ??= d; else none = true;
	}
	expect(some, 'a song with one').toBeTruthy();
	expect(none, 'and one without').toBe(true);
	// Where the song is quiet, its intro and breakdown, or in every pattern it made
	const has = some.songParts.map((p: any, i: number) => (p && some.ambience[i]?.length ? p.energy : null)).filter(Boolean);
	const made = some.songParts.filter(Boolean).length;
	expect(has.length).toBeGreaterThan(0);
	expect(has.length === made || has.every((e: string) => e === 'intro' || e === 'breakdown')).toBe(true);
});
// Ambient sounds (item 82, part 2) END

// THE FULL VIEW IN PIECES (item 83; docs/cables.md) START
// From 1200 px: four boxes under the pads, one part open, and on the backs the cables, each one of
// the front's own switches. "laid out like hardware" has where things sit

/** The open part's own back, or all four, once it has turned and its cables hang */
async function backShown(page: Page, view: 'part' | 'all') {
	await expect(page.locator('.ds-grid')).toHaveAttribute('data-cables', view);
	const back = page.locator(`.cb-${view}`);
	await expect(back.locator('.cb-cords:not(.cord-lights)')).toHaveClass(/\bup\b/); // (the lights have a layer of their own)
	await atRest(page);
	return back;
}
/** The fronts again, the turn over */
async function frontShown(page: Page) {
	await expect(page.locator('.ds-grid')).toHaveAttribute('data-cables', 'off');
	await expect(page.locator('.ds-grid')).not.toHaveAttribute('data-turning', '');
}
const partBox = (page: Page, part: Part) => page.getByRole('tablist', { name: 'Parts' }).getByRole('tab', { name: part });
const projectData = async (page: Page) => JSON.parse((await downloadFromFileMenu(page, 'Export file')).toString('utf8')).data;
/** The hole of a socket, or of a plug, by its id in src/lib/cables.ts */
const hole = async (back: Locator, id: string) => {
	const b = (await back.locator(`[data-jack="${id}"]`).boundingBox())!;
	return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
/** A plug taken from one place to another by hand */
async function dragPlug(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
	await page.mouse.move(from.x, from.y);
	await page.mouse.down();
	await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2 + 30, { steps: 4 });
	await page.mouse.move(to.x, to.y, { steps: 4 });
	await page.mouse.up();
}

test('item 83: a part\'s box, clicked again, turns it round to its back; another box shows that part\'s; All cables turns all four, a magnifier opens one\'s own back; counted, nothing of it saved', async ({ page }) => {
	const counted = (): Promise<string[]> => page.evaluate(() => (window as any).__counted);
	const plate = (part: Part, view: 'part' | 'all' = 'part') => page.locator(`.cb-${view}`).getByRole('group', { name: `The back of ${part}`, exact: true });
	await page.waitForTimeout(SETTLED);
	const before = await projectData(page);
	// Sound's open at first, on its front
	await expect(partBox(page, 'Sound')).toHaveAttribute('aria-selected', 'true');
	await expect(page.locator('.ds-sound')).toBeVisible();
	await expect(page.locator('.cb-plate:visible')).toHaveCount(0);

	// The key on the open box, or the box itself: round to the back, the front put away
	await page.getByRole('button', { name: 'See the back of Sound', exact: true }).click();
	await backShown(page, 'part');
	await expect(plate('Sound')).toBeVisible();
	await expect(page.locator('.ds-sound')).toHaveAttribute('inert', '');
	// Another box: that part's back, turned already
	await partBox(page, 'Pedals').click();
	await expect(plate('Pedals')).toBeVisible();
	await expect(plate('Sound')).toHaveCount(0);
	// The box once more: its front
	await partBox(page, 'Pedals').click();
	await expect(page.locator('.ds-grid')).toHaveAttribute('data-cables', 'off');
	await expect(plate('Pedals')).toBeHidden();
	await expect(page.locator('#effects-panel')).toBeVisible();
	await expect(page.locator('.ds-sound')).not.toHaveAttribute('inert', '');
	await expect(page.getByRole('button', { name: 'See the back of Pedals', exact: true })).toBeVisible();

	// All four at once, in the boxes' places: the pads and Play stay where they are
	const all = page.getByRole('button', { name: 'All cables', exact: true });
	const pad = await pads(page).first().boundingBox();
	await expect(all).toHaveAttribute('aria-pressed', 'false');
	await all.click();
	await backShown(page, 'all');
	await expect(all).toHaveAttribute('aria-pressed', 'true');
	const four = await Promise.all((['Song', 'Compose', 'Sound', 'Pedals'] as const).map(async (p) => (await plate(p, 'all').boundingBox())!));
	for (let i = 1; i < 4; i++) expect(four[i].x).toBeGreaterThan(four[i - 1].x + four[i - 1].width);
	expect(new Set(four.map((b) => [b.y, b.width, b.height].map(Math.round).join())).size, 'four alike, side by side').toBe(1);
	expect((await pads(page).first().boundingBox())!.x).toBe(pad!.x);
	await expect(page.locator('.parts-boxes')).toHaveAttribute('inert', '');
	// Again: back to the fronts
	await all.click();
	await expect(page.locator('.ds-grid')).toHaveAttribute('data-cables', 'off');
	await expect(page.locator('.cb-plate:visible')).toHaveCount(0);

	// A plate's magnifier: that part open, on its own back, the keyboard on the key that turns it
	await all.click();
	await backShown(page, 'all');
	await page.getByRole('button', { name: 'Song\'s own back', exact: true }).click();
	await backShown(page, 'part');
	await expect(plate('Song')).toBeVisible();
	await expect(partBox(page, 'Song')).toHaveAttribute('aria-selected', 'true');
	const front = page.getByRole('button', { name: 'See the front of Song', exact: true });
	await expect(front).toBeFocused();
	// From a part's own back All cables comes back to it
	await all.click();
	await backShown(page, 'all');
	await all.click();
	await backShown(page, 'part');
	await front.click();
	await expect(page.locator('.ds-rail')).toBeVisible();
	await expect(page.locator('.cb-plate:visible')).toHaveCount(0);

	expect(await counted()).toEqual(expect.arrayContaining(['cables/part', 'cables/all', 'part/song', 'part/pedals']));
	expect(await counted()).not.toContain('cables/patch');
	// Looking changes nothing
	await page.waitForTimeout(SETTLED);
	expect(await projectData(page)).toEqual(before);
	await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled();
});

test('item 83: a cable is the front\'s own switch: a socket clicked, a plug moved by hand; dropped anywhere else it hangs loose and it\'s off, clicked it\'s in again; an undo step each', async ({ page }) => {
	const lfo = async () => { const { enabled, target } = (await projectData(page)).synth.lfo; return { enabled, target }; };
	await importChanged(page, 'Cables', (d) => { Object.assign(d.synth.lfo, { enabled: true, target: 'filter' }); d.synth.noise.enabled = false; });
	await page.waitForTimeout(SETTLED);
	await partBox(page, 'Sound').click();
	const back = await backShown(page, 'part');
	const socket = (says: string) => back.getByRole('button', { name: says, exact: true });
	await expect(socket('The LFO moves Filter')).toHaveCount(0); // (Filter's own word for it)
	await expect(socket('The LFO moves the filter\'s cutoff')).toHaveAttribute('aria-pressed', 'true');
	await expect(socket('The LFO moves Pitch')).toHaveAttribute('aria-pressed', 'false');

	// A click: the cable goes there
	await socket('The LFO moves Pitch').click();
	await expect(socket('The LFO moves Pitch')).toHaveAttribute('aria-pressed', 'true');
	await expect(socket('The LFO moves the filter\'s cutoff')).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(SETTLED);
	expect(await lfo()).toEqual({ enabled: true, target: 'pitch' });

	// By hand, to another socket it fits
	await dragPlug(page, await hole(back, 'lfo-pitch'), await hole(back, 'lfo-amp'));
	await expect(socket('The LFO moves Level')).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	expect(await lfo()).toEqual({ enabled: true, target: 'amp' });

	// Dropped on the metal: it hangs, and the LFO is off
	const from = await hole(back, 'lfo-amp');
	await dragPlug(page, from, { x: from.x - 60, y: from.y + 150 });
	await expect(socket('The LFO is on')).toHaveAttribute('aria-pressed', 'false');
	await expect(socket('The LFO moves Level')).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(SETTLED);
	expect(await lfo()).toEqual({ enabled: false, target: 'amp' });
	// Noise's, clicked in; put back in its own socket nothing changes, in one it doesn't fit it's out
	await socket('Noise is on').click();
	await expect(socket('Noise is on')).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	const noise = await hole(back, 'end-noise');
	await dragPlug(page, noise, { x: noise.x + 12, y: noise.y + 10 });
	await page.waitForTimeout(500);
	await expect(socket('Noise is on')).toHaveAttribute('aria-pressed', 'true');
	await dragPlug(page, noise, await hole(back, 'env-out'));
	await expect(socket('Noise is on')).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(SETTLED);

	// The LFO's loose plug clicked where it hangs: in again
	const loose = back.locator('.cb-loose');
	const count = await loose.count(); // (FM's, Unison's and the LFO's)
	const at = await hole(back, 'lfo');
	const boxes = await Promise.all((await loose.all()).map(async (l) => (await l.boundingBox())!));
	const its = boxes.map((b, i) => ({ i, far: Math.abs(b.x + b.width / 2 - at.x) })).sort((p, q) => p.far - q.far)[0].i;
	await loose.nth(its).click();
	await expect(socket('The LFO moves Level')).toHaveAttribute('aria-pressed', 'true');
	await expect(loose).toHaveCount(count - 1);
	await page.waitForTimeout(SETTLED);
	expect(await lfo()).toEqual({ enabled: true, target: 'amp' });

	// The front says the same, and each was an undo step
	await page.getByRole('button', { name: 'See the front of Sound', exact: true }).click();
	await expect(page.locator('.ds-sound').getByRole('button', { name: 'LFO on' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: 'Toggle noise' })).toHaveAttribute('aria-pressed', 'false');
	const undo = page.getByRole('button', { name: 'Undo', exact: true });
	// The loose plug, Noise out and in, the LFO out, to Level, to Pitch
	for (let i = 0; i < 6; i++) await undo.click();
	await expect(undo).toBeDisabled();
	expect(await lfo()).toEqual({ enabled: true, target: 'filter' });
	expect(await page.evaluate(() => (window as any).__counted)).toContain('cables/patch');
});

test('item 83: all cables: an instrument pulled out is silent and hangs, put past the pedals it goes straight into the mix; the space bar plays; a light runs along what plays, and only that', async ({ page }) => {
	await importChanged(page, 'Heard', (d) => {
		d.instruments.find((i: any) => i.name === 'synth-voice').steps = Array.from({ length: 16 }, (_, i) => i % 2 === 0);
	});
	const swing = (ms = 500) => page.evaluate((t) => (window as any).__swingOver(t) as Promise<number>, ms);
	await page.getByRole('button', { name: 'All cables', exact: true }).click();
	const back = await backShown(page, 'all');
	const socket = (says: string) => back.getByRole('button', { name: says, exact: true });
	await expect(socket('Synth is plugged in')).toHaveAttribute('aria-pressed', 'true');
	await expect(socket('Synth goes through the pedals')).toHaveAttribute('aria-pressed', 'true');

	// Play from the keyboard, with the backs showing; a light on the Synth's cable, none on Bass's
	await page.keyboard.press('Space');
	await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
	const lit = (id: string) => back.locator(`[data-light="${id}"]`).evaluateAll((els) => els.some((e) => getComputedStyle(e).display !== 'none'));
	await expect.poll(() => lit('i-rhythm'), { intervals: [40] }).toBe(true);
	expect(await lit('i-bass')).toBe(false);
	await expect.poll(() => lit('out'), { intervals: [40] }).toBe(true);
	expect(await swing()).toBeGreaterThan(0.02);

	// Pulled out by hand: silent, its plug hanging
	const at = await hole(back, 'out-rhythm');
	await dragPlug(page, at, { x: at.x + 30, y: at.y + 190 });
	await expect(socket('Synth is plugged in')).toHaveAttribute('aria-pressed', 'false');
	await expect(page.locator('.ds-instruments').getByRole('switch', { name: 'Synth on' })).toHaveAttribute('aria-checked', 'false');
	await expect(back.locator('.cb-loose')).toHaveCount(1);
	await page.waitForTimeout(1500); // (the reverb's tail)
	expect(await swing()).toBeLessThan(0.01);
	expect(await lit('i-rhythm')).toBe(false);

	// Into the mix's own socket: heard again, past the pedals
	await socket('Synth goes past the pedals').click();
	await expect(socket('Synth is plugged in')).toHaveAttribute('aria-pressed', 'true');
	await expect(socket('Synth goes past the pedals')).toHaveAttribute('aria-pressed', 'true');
	await expect(socket('Synth goes through the pedals')).toHaveAttribute('aria-pressed', 'false');
	await expect(back.locator('.cb-loose')).toHaveCount(0);
	expect(await swing()).toBeGreaterThan(0.02);
	await page.keyboard.press('Space');
	await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
	await page.waitForTimeout(SETTLED);
	expect((await projectData(page)).mixer.fx.rhythm).toBe(false);
	// By hand back into the pedals
	await page.waitForTimeout(500);
	await dragPlug(page, await hole(back, 'mix-rhythm'), await hole(back, 'in-rhythm'));
	await expect(socket('Synth goes through the pedals')).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	expect((await projectData(page)).mixer.fx.rhythm).toBe(true);
});

test('item 83: each part\'s own back is that part\'s switches: Song\'s ambience and Chain (greyed until a cell is filled), Compose\'s key, tune and who it writes for, the pedals in the sound\'s order', async ({ page }) => {
	const socket = (says: string) => page.locator('.cb-part').getByRole('button', { name: says, exact: true });
	const pressed = (says: string, on: boolean) => expect(socket(says), says).toHaveAttribute('aria-pressed', String(on));
	await importChanged(page, 'Backs', (d) => { d.fx.reverb.enabled = true; d.fx.delay.enabled = d.fx.tape.enabled = false; });

	// Song: an ambient sound for the pattern showing; Chain does nothing without a filled cell, and says so
	await openPart(page, 'Song');
	await partBox(page, 'Song').click();
	let back = await backShown(page, 'part');
	await expect(socket('Chain is on')).toHaveCount(0);
	await expect(back.locator('.cb-jack.idle')).toHaveAttribute('title', 'Chain (fill a cell first)');
	await pressed('Crickets is on in A', false);
	await socket('Crickets is on in A').click();
	await pressed('Crickets is on in A', true);
	await socket('Chop is on').click();
	await pressed('Chop is on', true);
	await partBox(page, 'Song').click();
	await expect(page.locator('.ds-rail').getByRole('switch', { name: 'Chop', exact: true })).toHaveAttribute('aria-checked', 'true');
	await expect(page.locator('.ds-rail').getByRole('button', { name: /^Crickets/ })).toHaveAttribute('aria-pressed', 'true');
	await chainCell(page, 1).click();
	await partBox(page, 'Song').click();
	await backShown(page, 'part');
	const chainWas = await socket('Chain is on').getAttribute('aria-pressed');
	await socket('Chain is on').click();
	await pressed('Chain is on', chainWas !== 'true');

	// Compose: the key by a click; its plug, dropped on the metal, goes back in, as it's always in one
	await partBox(page, 'Compose').click();
	back = await backShown(page, 'part');
	await socket('The key is C').click();
	await pressed('The key is C', true);
	await expect(partBox(page, 'Compose')).toContainText('C');
	await page.waitForTimeout(500);
	const key = await hole(back, 'key-C');
	await dragPlug(page, key, { x: key.x + 40, y: key.y + 160 });
	await pressed('The key is C', true);
	await dragPlug(page, key, await hole(back, 'key-E'));
	await pressed('The key is E', true);
	await socket('It writes an arpeggio').click();
	await pressed('It writes an arpeggio', true);
	await pressed('It writes a melody', false);
	// It doesn't write for Drums, so its plug hangs loose; put in Bass, Bass comes on the pads
	await showKey(page, 'Drums').click();
	await pressed('It writes for Synth', false);
	await expect(back.locator('.cb-loose')).toHaveCount(1);
	await socket('It writes for Bass').click();
	await expect(page.locator('.step-card .ds-head b')).toHaveText('Bass');
	await expect(back.locator('.cb-loose')).toHaveCount(0);

	// The pedals: the one plug taken out of the reverb and put in the lo-fi, so one's off, the other on
	await partBox(page, 'Pedals').click();
	back = await backShown(page, 'part');
	await pressed('Reverb is on', true);
	await page.waitForTimeout(500);
	await dragPlug(page, await hole(back, 'reverb'), await hole(back, 'tape'));
	await pressed('Reverb is on', false);
	await pressed('Lo-fi is on', true);
	await socket('Delay is on').click();
	await pressed('Delay is on', true);
	await partBox(page, 'Pedals').click();
	await page.waitForTimeout(SETTLED);
	const { fx } = await projectData(page);
	expect([fx.delay.enabled, fx.reverb.enabled, fx.tape.enabled]).toEqual([true, false, true]);
});

test('item 83: the Sound back is the inside of the instrument on the pads: each has its own, and its switches are the front\'s', async ({ page }) => {
	const socket = (says: string) => page.locator('.cb-part').getByRole('button', { name: says, exact: true });
	const titles = () => page.locator('.cb-part .cb-title').allTextContents();
	await partBox(page, 'Sound').click();
	await backShown(page, 'part');
	expect(await titles()).toEqual(['LFO', 'FM', 'Unison', 'Waves', 'Filter', 'Envelope', 'Noise', 'Synth']);
	// Bass
	await showKey(page, 'Bass').click();
	await expect.poll(titles).toEqual(['Waves', 'Sub', 'Filter', 'Envelope', 'Bass']);
	await socket('Bass plays a square wave').click();
	await expect(socket('Bass plays a square wave')).toHaveAttribute('aria-pressed', 'true');
	await expect(socket('Bass plays a saw wave')).toHaveAttribute('aria-pressed', 'false');
	// Drums: a slot pulled out is muted, and Snap
	await showKey(page, 'Drums').click();
	await expect.poll(async () => (await titles()).length).toBe(5);
	const [first] = await titles();
	await socket(`${first} is plugged in`).click();
	await expect(socket(`${first} is plugged in`)).toHaveAttribute('aria-pressed', 'false');
	await socket(`Snap is on for ${first}`).click();
	await expect(socket(`Snap is on for ${first}`)).toHaveAttribute('aria-pressed', 'true');
	// Drift
	await showKey(page, 'Drift').click();
	await expect.poll(titles).toEqual(['Swarm', 'Filter', 'Pulse', 'Drift']);
	await socket('Drift pulses in 1/16').click();
	await expect(socket('Drift pulses in 1/16')).toHaveAttribute('aria-pressed', 'true');
	await expect(socket('Pulse is on')).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(SETTLED);
	const d = await projectData(page);
	expect([d.bass.sound.wave, d.drums.slots[0].muted, d.drums.slots[0].snap, d.drift.sound.pulseMode]).toEqual(['square', true, true, '1/16']);
});

test('item 83: a window under 1200 px, the Simple view and phone mode have the pieces but no boxes and no cables; a back showing as it narrows turns to its front', async ({ page }) => {
	await page.getByRole('button', { name: 'All cables', exact: true }).click();
	await backShown(page, 'all');
	for (const width of [1199, 820, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await expect(page.locator('.parts'), `${width} px`).toHaveCount(0);
		await expect(page.locator('.cb-plate:visible'), `${width} px`).toHaveCount(0);
		await expect(page.locator('.ds-tabs'), `${width} px`).toBeVisible();
		await expect(page.locator('.ds-sound'), `${width} px`).toBeVisible();
		await expect(page.locator('.ds-sound'), `${width} px`).not.toHaveAttribute('inert', '');
		// Separate pieces: some of the page between them
		const gaps = await page.evaluate(() => {
			const r = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
			const [transport, steps, rail, tabs] = ['.ds-transport', '.ds-steps', '.ds-rail', '.ds-tabs'].map(r);
			const under = [steps, rail].filter((b) => b.top >= transport.bottom - 1).map((b) => b.top - transport.bottom);
			return [Math.min(...under), tabs.top - Math.max(steps.bottom, rail.bottom)];
		});
		for (const g of gaps) expect(g, `${width} px: ${gaps}`).toBeGreaterThanOrEqual(16);
	}
	await page.setViewportSize({ width: 1600, height: 1200 });
	await expect(page.locator('.parts')).toBeVisible();
	await expect(page.locator('.ds-grid')).toHaveAttribute('data-cables', 'off');
	await expect(page.getByRole('button', { name: 'All cables', exact: true })).toHaveAttribute('aria-pressed', 'false');
	// The Simple view, from a back, and back to the Full view's fronts
	await partBox(page, 'Sound').click();
	await backShown(page, 'part');
	await page.getByRole('button', { name: 'Simple view', exact: true }).click();
	await expect(page.locator('.ds-grid')).toBeHidden();
	await expect(page.locator('.cb-plate:visible')).toHaveCount(0);
	await expect(page.locator('.parts')).toHaveCount(0);
});

test('item 83: a back opens in sight in a low window, the page moving just enough; with reduced motion the backs change at once, and no light runs', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	const inSight = async (sel: string) => {
		const b = (await page.locator(sel).boundingBox())!;
		return { top: b.y, bottom: b.y + b.height };
	};
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.getByRole('button', { name: 'All cables', exact: true }).click();
	await backShown(page, 'all');
	await expect.poll(async () => (await inSight('.cb-all')).bottom).toBeLessThanOrEqual(720);
	expect((await inSight('.parts-all')).top, 'its key still in sight').toBeGreaterThanOrEqual(0);
	await page.getByRole('button', { name: 'Pedals\'s own back', exact: true }).click();
	await backShown(page, 'part');
	await expect.poll(async () => (await inSight('.cb-part')).bottom).toBeLessThanOrEqual(720);
	expect((await inSight('.parts-boxes')).top).toBeGreaterThanOrEqual(0);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload();
	await pads(page).nth(0).waitFor();
	await page.getByRole('button', { name: 'All cables', exact: true }).click();
	const back = await backShown(page, 'all');
	expect(await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSTransition).transitionProperty === 'transform').length)).toBe(0);
	await page.keyboard.press('Space');
	const seen = await page.evaluate(() => new Promise<boolean>((done) => {
		let any = false;
		const id = setInterval(() => { any ||= [...document.querySelectorAll('.cb-all [data-light]')].some((e) => getComputedStyle(e).display !== 'none'); }, 30);
		setTimeout(() => { clearInterval(id); done(any); }, 1500);
	}));
	expect(seen).toBe(false);
	await expect(back.locator('.cb-cords .cord').first()).toBeAttached();
});

test('item 83: the boxes and the sockets from the keyboard: the arrows open the next part, Enter turns it round, Tab goes from socket to socket, each saying what it does', async ({ page }) => {
	await partBox(page, 'Sound').focus();
	await page.keyboard.press('ArrowRight');
	await expect(partBox(page, 'Pedals')).toBeFocused();
	await expect(page.locator('#effects-panel')).toBeVisible();
	await page.keyboard.press('ArrowRight');
	await expect(partBox(page, 'Song')).toBeFocused();
	await page.keyboard.press('End');
	await expect(partBox(page, 'Pedals')).toBeFocused();
	await page.keyboard.press('Enter');
	const back = await backShown(page, 'part');
	await expect(partBox(page, 'Pedals')).toBeFocused();
	// Tab: the key that turns it, All cables, then the back's own sockets in order
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'See the front of Pedals', exact: true })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.getByRole('button', { name: 'All cables', exact: true })).toBeFocused();
	await page.keyboard.press('Tab');
	const first = back.getByRole('button', { name: 'Synth is plugged in', exact: true });
	await expect(first).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(first).toHaveAttribute('aria-pressed', 'false');
	await expect(first).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(first).toHaveAttribute('aria-pressed', 'true');
	// Every socket that does something is a named button, once: a cable's two ends are one switch
	const names = await back.locator('button:not([tabindex="-1"])').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
	expect(names.every(Boolean)).toBe(true);
	expect(new Set(names).size).toBe(names.length);
});

test('item 83: no name runs over its key and no control out of its card, in any part, on any instrument, from 1200 px up', async ({ page }) => {
	const over = () => page.evaluate(() => {
		const seen = (e: Element) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
		const out: string[] = [];
		for (const key of document.querySelectorAll('.ds-grid button, .ds-grid [role=switch], .ds-grid [role=radio]')) {
			if (!seen(key)) continue;
			const box = key.getBoundingClientRect(), walk = document.createTreeWalker(key, NodeFilter.SHOW_TEXT);
			while (walk.nextNode()) {
				const words = walk.currentNode;
				if (!words.textContent!.trim() || !seen(words.parentElement!) || words.parentElement!.closest('.visually-hidden')) continue;
				const range = document.createRange();
				range.selectNodeContents(words);
				const r = range.getBoundingClientRect();
				if (r.width && (r.right > box.right + 0.6 || r.left < box.left - 0.6)) out.push(`"${words.textContent!.trim()}" over its key by ${Math.max(r.right - box.right, box.left - r.left).toFixed(1)} px`);
			}
		}
		for (const card of document.querySelectorAll('.ds-section .module, .bs-card, .df-card, .ds-slots, .ds-shelf, .machine-rail')) {
			if (!seen(card)) continue;
			const box = card.getBoundingClientRect();
			for (const e of card.querySelectorAll('button, .knob-wrapper, .sp-title, .sp-hint')) {
				const r = e.getBoundingClientRect();
				if (seen(e) && r.width && (r.right > box.right + 0.6 || r.left < box.left - 0.6)) out.push(`"${e.textContent!.trim().slice(0, 20)}" out of its card`);
			}
		}
		return out;
	});
	for (const width of [1600, 1280, 1200]) {
		await page.setViewportSize({ width, height: 900 });
		for (const name of ['Synth', 'Bass', 'Drums', 'Drift']) {
			await showKey(page, name).click();
			for (const part of name === 'Synth' ? (['Song', 'Compose', 'Sound', 'Pedals'] as const) : (['Compose', 'Sound'] as const)) {
				await openPart(page, part);
				expect(await over(), `${width} px, ${name}, ${part}`).toEqual([]);
			}
		}
	}
});
// THE FULL VIEW IN PIECES END
