// scripts/webkit-check.mjs
// The app in real WebKit, the engine of Safari and of every browser on an iPhone or iPad
// (Chrome included). The browser tests run in Chromium, which lets through things WebKit
// throws on: from PR 135 to PR 186 a stray quote in a template made an attribute named `"`,
// the first render threw, and iPhones and iPads showed only the background colour
// (docs/checks.md, "WebKit in a cloud session").
//
// WebKitGTK's MiniBrowser, driven over WebDriver, on Linux (a Claude cloud session included):
//   sudo apt-get install -y webkit2gtk-driver xvfb      (once; Ubuntu's mirrors)
//   npm run build && npm run preview                     (in one terminal)
//   node scripts/webkit-check.mjs                        (in another; about a minute)
//   node scripts/webkit-check.mjs 4174 --shots=<folder>  (another port; a screenshot of each)
//
// Each view opens as a first visit: the Full view at 1440 × 900, then the Simple view (the Play
// view, picked as a computer picks it) at 1180 × 820. Each must draw (its Play button showing),
// light the quick tour's steps, all ten cards, by Next (item 57: its ring round Play, the page dark round it),
// roll a song, play it (the display's bar moving; the Melody Maker's falling notes landing on the
// keys that light, item 99; the guitar helper turned on, its fingers on the neck, item 98) and stop, with nothing in the console's errors. The Full view's backs (a chunk of their own) are turned round as it plays: all four with
// their cables, a pedal's key clicked, an instrument unplugged, then the fronts again, and the drummer put on (item 106: its drums an MP3, decoded by the browser). Then a pad is changed and the page reloaded
// soon after: the song, which isn't saved, is there again (its safety copy), and in the Full view once more
// after a Save. A line of the app's letters must be as low as in Chromium (item 85). The page goes
// through a small proxy that puts an error catcher at the top of index.html (WebDriver has no way to
// run a script before the page's own); the service worker can't install through it (index.html no
// longer matches its checksum), so every load is the server's. WebKitGTK has no touch screen, so
// phone mode and a tablet's own pick of the Simple view aren't seen here. Exits 1 if anything fails.
import http from 'node:http';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const port = args.find((a) => /^\d+$/.test(a)) ?? '4173';
const shots = args.find((a) => a.startsWith('--shots='))?.slice(8);
const APP = `http://localhost:${port}`;

const BROWSERS = ['/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', '/usr/lib/x86_64-linux-gnu/webkitgtk-6.0/MiniBrowser',
	'/usr/lib/aarch64-linux-gnu/webkit2gtk-4.1/MiniBrowser', '/usr/lib/aarch64-linux-gnu/webkitgtk-6.0/MiniBrowser'];
const browser = BROWSERS.find(existsSync);
if (!browser || !existsSync('/usr/bin/WebKitWebDriver')) {
	console.error('No WebKitGTK here: sudo apt-get install -y webkit2gtk-driver xvfb');
	process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((resolve) => {
	const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => resolve(p)); });
});
const children = [];
const stop = () => { for (const c of children) c.kill(); };
process.on('exit', stop);

// The error catcher: errors, unhandled rejections and console.error, kept in window.__errs
const CATCH = `<script>window.__errs=[];addEventListener('error',function(e){__errs.push('error: '+(e.message||'')+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno+':'+e.colno+(e.target&&e.target.src?' (a script that failed to load: '+e.target.src+')':''))},true);addEventListener('unhandledrejection',function(e){__errs.push('rejection: '+String(e.reason&&e.reason.stack||e.reason).slice(0,300))});var ce=console.error;console.error=function(){__errs.push('console.error: '+[].map.call(arguments,function(a){return a&&a.stack?a.message+' | '+a.stack:String(a)}).join(' ').slice(0,500));ce.apply(console,arguments)};</script>`;

const proxyPort = await freePort();
const proxy = http.createServer((req, res) => {
	const up = http.request(APP + req.url, { method: req.method, headers: { ...req.headers, host: `localhost:${port}`, 'accept-encoding': 'identity' } }, (r) => {
		if (!(r.headers['content-type'] || '').includes('text/html')) { res.writeHead(r.statusCode, r.headers); r.pipe(res); return; }
		let body = '';
		r.setEncoding('utf8');
		r.on('data', (c) => (body += c));
		r.on('end', () => {
			const h = { ...r.headers };
			delete h['content-length'];
			res.writeHead(r.statusCode, h);
			res.end(body.replace('<head>', '<head>' + CATCH));
		});
	});
	up.on('error', (e) => { res.writeHead(502); res.end(String(e)); });
	req.pipe(up);
}).listen(proxyPort);
const PAGE = `http://localhost:${proxyPort}/studio2/`;

try {
	await fetch(APP + '/studio2/');
} catch {
	console.error(`Nothing at ${APP}/studio2/: npm run build && npm run preview first`);
	process.exit(2);
}

// A display for the browser's window, if there's none
const env = { ...process.env };
if (!env.DISPLAY) {
	env.DISPLAY = ':' + (90 + Math.floor(Math.random() * 9));
	children.push(spawn('Xvfb', [env.DISPLAY, '-screen', '0', '1600x1000x24'], { stdio: 'ignore' }));
	await sleep(800);
}
const wdPort = await freePort();
children.push(spawn('/usr/bin/WebKitWebDriver', [`--port=${wdPort}`], { env, stdio: 'ignore' }));
await sleep(800);

const WD = `http://localhost:${wdPort}`;
async function wd(method, path, body) {
	const r = await fetch(WD + path, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
	const j = await r.json();
	if (j.value && j.value.error) throw new Error(`${j.value.error}: ${j.value.message}`);
	return j.value;
}
const session = await wd('POST', '/session', { capabilities: { alwaysMatch: {
	unhandledPromptBehavior: 'ignore', // (Save's question stays until it's answered here)
	'webkitgtk:browserOptions': { binary: browser, args: ['--automation'] },
} } });
const id = session.sessionId;
const js = (script, a = []) => wd('POST', `/session/${id}/execute/sync`, { script, args: a });
async function click(selector) {
	const el = await js('const e = document.querySelector(arguments[0]); if (e) e.scrollIntoView({ block: "center", behavior: "instant" }); return e;', [selector]);
	if (!el) throw new Error(`no ${selector}`);
	// (at once: a smooth scroll, the page's own way, could start between the press and its release, which then
	// landed on a pad: "the backs didn't turn to their fronts", one run in four until item 117)
	// The page moves by itself to show a part or a back just opened, and a click that comes meanwhile
	// fails, or lands beside it with nothing said: so once it's still, and again if it wasn't hit
	for (let t = 1, why = 'the click landed beside it'; ; t++) {
		for (let at = '', now = null, n = 0; now !== at && n < 30; n++) {
			at = now;
			await sleep(150);
			now = await js('const r = arguments[0].getBoundingClientRect(); return [r.x, r.y, r.width].map(Math.round).join();', [el]);
		}
		// (as it goes down: a lit pad turns off as it's let go, and what was under the pointer goes with its light,
		// so WebKit sends no click; asked for that, the pad was pressed twice, off and on again)
		await js('window.__hit = false; arguments[0].addEventListener("pointerdown", () => { window.__hit = true; }, { once: true, capture: true });', [el]);
		try {
			await wd('POST', `/session/${id}/element/${Object.values(el)[0]}/click`, {});
			// (a question it opened, as Save does, is in the way of asking: then it was hit)
			if (await js('return window.__hit;').catch(() => true)) return;
		} catch (e) {
			if (/alert open/.test(e.message)) return; // (the question came before the click was done: hit)
			why = e.message;
		}
		if (t === 5) throw new Error(`${selector}: ${why}`);
	}
}
/** Opens a page ('url') or this one again ('refresh'). The browser asks whether to leave a song that
    isn't saved: yes */
async function go(how, body = {}) {
	await js('window.__old = true;');
	await wd('POST', `/session/${id}/${how}`, body);
	for (let t = 0; t < 50; t++) {
		const old = await js('return !!window.__old;').catch(() => null);
		if (old === false) return;
		if (old === null) await wd('POST', `/session/${id}/alert/accept`, {}).catch(() => { });
		await sleep(100);
	}
	throw new Error(`the page didn't ${how === 'url' ? 'open' : 'reload'}`);
}
async function shoot(name) {
	if (!shots) return;
	mkdirSync(shots, { recursive: true });
	const png = await wd('GET', `/session/${id}/screenshot`);
	writeFileSync(`${shots}/webkit-${name.replace(/\W+/g, '-').toLowerCase()}.png`, Buffer.from(png, 'base64'));
}
/** The Full view's backs (docs/cables.md), playing: what's wrong with them goes into `wrong` */
async function backs(wrong) {
	const look = () => js(`const b = document.querySelector('.cb'); if (!b) return null;
		const p = [...b.querySelectorAll('.cb-plate')].filter((e) => getComputedStyle(e).visibility === 'visible' && e.getBoundingClientRect().width > 0);
		return { plates: p.length, cords: [...b.querySelectorAll('.cord .cord-body')].filter((e) => (e.getAttribute('d') || '').includes('C')).length, label: b.querySelector('.cb-label')?.textContent.trim() ?? '' };`);
	/** The backs once they've turned and their cables hang, or as they are after 6 s */
	const turned = async (right) => {
		let seen = null;
		for (let t = 0; t < 40 && !(seen && right(seen)); t++) { await sleep(150); seen = await look(); }
		return right(seen ?? {}) ? null : JSON.stringify(seen);
	};
	await click('.parts-flip');
	const all = await turned((s) => s.plates === 4 && s.cords >= 11);
	if (all) wrong.push(`all four backs: ${all}`);
	const reverb = '.cb [aria-label="Reverb is on"]', drift = '.cb [aria-label="Drift is plugged in"]';
	const was = await js('return document.querySelector(arguments[0])?.getAttribute("aria-pressed")', [reverb]);
	await click(reverb);
	await sleep(500);
	if (await js('return document.querySelector(arguments[0])?.getAttribute("aria-pressed")', [reverb]) === was) wrong.push('a click on a pedal\'s key did nothing');
	// (the cables' light as notes pass, on a canvas: how much of it is lit now, in pixels; item 109)
	const light = () => js(`const c = document.querySelector('.cb-light'); if (!c?.width) return -1;
		const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
		for (let i = 3; i < d.length; i += 4) if (d[i] > 4) n++; return n;`);
	let lit = 0;
	for (let t = 0; t < 25 && lit < 1000; t++) { lit = Math.max(lit, await light()); await sleep(80); }
	if (lit < 1000) wrong.push(`no cable got lighter as the notes went through: ${lit}`);
	await click(drift);
	const out = await turned((s) => s.label === 'Drift is unplugged: silent');
	if (out) wrong.push(`Drift unplugged: ${out}`);
	await sleep(900);
	await shoot('Full view backs');
	await click(drift);
	await click('.parts-flip');
	if (await turned((s) => s.plates === 0)) wrong.push("the backs didn't turn to their fronts");
}
/** The drummer (item 106) put on while it plays: its recorded drums fetched, decoded (an MP3, by the browser's own decoder:
    each leaves another silence in front) and drawn on the slots' cards */
async function drummer(wrong) {
	await click('.ik-pick[aria-label="Show Drums"]');
	await click('#part-sound');
	await click('.ds-sound-head .pb-side:last-of-type');
	const look = () => js(`const c = document.querySelector('.dm'); return { note: c?.querySelector('.dm-note')?.textContent.trim() ?? '',
		reads: [...document.querySelectorAll('.ds-sound .dsl-read')].map((e) => e.textContent.trim()), hits: c?.querySelectorAll('.dm-screen rect[rx]').length ?? 0 };`);
	let seen = {};
	for (let t = 0; t < 60 && !(seen.note === 'Your beat, plus fills' && seen.hits && !seen.reads.length); t++) { await sleep(150); seen = await look(); }
	if (seen.note !== 'Your beat, plus fills' || seen.reads.length || !seen.hits) wrong.push(`the drummer: ${JSON.stringify(seen)}`);
	await shoot('Full view drummer');
	await click('.ik-pick[aria-label="Show Synth"]');
}
/** The Melody Maker's falling notes (item 99) while it plays: they come down, and land on the key that lights */
async function falling(wrong, name, open, back) {
	await click(open);
	await click('.mm-head-view .pt-seg-btn:last-child');
	const seen = new Set(), off = [];
	let dark = 0;
	for (let t = 0; t < 40; t++) {
		await sleep(100);
		const now = await js(`const c = [...document.querySelectorAll('.melody-maker')].find((e) => e.getClientRects().length), g = c?.querySelector('.mm-fall g'), key = c?.querySelector('.is-hit');
			if (!g) return null;
			const mid = (e) => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; };
			return { at: g.getAttribute('transform'), off: key ? Math.min(...[...c.querySelectorAll('.fall-note.is-playing')].map((n) => Math.abs(mid(n) - mid(key)))) : null,
				notes: c.querySelectorAll('.fall-note.is-playing').length };`);
		if (now) seen.add(now.at);
		if (now?.off != null) off.push(now.off);
		else if (now?.notes) dark++;
	}
	if (seen.size < 5) wrong.push(`the falling notes didn't fall (${seen.size} places)`);
	// (a rolled song's intro can be without the Synth: then no note plays, and no key has to light)
	if (dark) wrong.push(`${dark} times a note played and no key of the piano lit`);
	if (Math.max(0, ...off) > 3) wrong.push(`a note fell ${Math.round(Math.max(...off))} px off its key`);
	await shoot(`${name} falling notes`);
	await click(back);
}
/** The guitar helper (item 98), turned on as the song plays: its letters big, its neck along the sheet, each finger drawn
    on it; in the small views the beats counted down, in the Full view a small window, which the arrow keys move and make larger (item 116). Then Play
    along, its dots on the neck */
async function guitar(wrong, name, on) {
	for (const k of on) await click(k);
	const lit = new Set();
	let last = null, from = 0;
	// (Four seconds from the first lamp out: all 16 stay lit while a chord has over four bars left, as some rolled songs start with)
	for (let t = 0; t < 400 && t < from + 40; t++) {
		await sleep(100);
		if (last?.win) break; // (no lamps there)
		last = await js(`const s = document.querySelector('.gh-sheet'); if (!s) return null;
			const box = (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom].map(Math.round); };
			return { win: !!s.closest('.gh-win'), room: [innerWidth, innerHeight], sheet: box(s), neck: box(s.querySelector('.gn-svg')), board: box(s.querySelector('.gn-board')), letters: parseFloat(getComputedStyle(s.querySelector('.gh-now .gh-name')).fontSize),
				lit: s.querySelectorAll('.gh-lamps i.lit').length, name: s.querySelector('.gh-now').textContent.trim(),
				fingers: [...s.querySelectorAll('.gn-finger')].filter((f) => f.style.opacity === '1').map(box) };`);
		if (last) lit.add(`${last.name} ${last.lit}`);
		if (lit.size === 1) from = t;
	}
	if (!last) { wrong.push("the guitar helper didn't open"); return; }
	const { win, room, sheet, neck, board, letters, fingers } = last, wide = (b) => b[2] - b[0];
	if (letters < (win ? 34 : 60)) wrong.push(`the guitar helper's chord is ${letters} px tall`);
	if (wide(neck) < wide(sheet) * .9 || neck[3] - neck[1] < 130) wrong.push(`its neck is ${wide(neck)} px of ${wide(sheet)}, ${neck[3] - neck[1]} px tall`);
	if (!fingers.length || fingers.some((f) => f[0] < board[0] || f[2] > board[2] + 1 || f[1] < board[1] - 1 || f[3] > board[3] + 1)) wrong.push(`its fingers are off the neck: ${JSON.stringify(fingers)} on ${board}`);
	if (win) {
		const at = () => js(`const r = document.querySelector('.gh-win').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round);`), was = await at();
		if (was[0] < 7 || was[1] < 7 || was[0] + was[2] > room[0] - 7 || was[1] + was[3] > room[1] - 7 || was[2] > 460) wrong.push(`the guitar helper's window is at ${was}, in ${room}`);
		await js(`for (const [k, key] of [['.gh-grip', 'ArrowLeft'], ['.gh-size', 'ArrowDown']]) document.querySelector(k).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));`);
		await sleep(200);
		const is = await at();
		if (is[0] >= was[0] || is[3] <= was[3]) wrong.push(`the guitar helper's window stays at ${is}`);
	}
	if (!win && lit.size < 4) wrong.push(`its lamps didn't count down (${[...lit].join(', ')})`);
	await shoot(`${name} guitar helper`);
	await click('.gh-head .gh-sw .gh-key:last-child');
	await sleep(300);
	const dots = await js(`const n = document.querySelector('.gn-svg').getBoundingClientRect(); return [...document.querySelectorAll('.gn-note')].map((d) => d.getBoundingClientRect()).filter((d) => d.width > 5 && d.left >= n.left && d.right <= n.right && d.top >= n.top && d.bottom <= n.bottom).length;`);
	if (dots < 10) wrong.push(`Play along has ${dots} dots on the neck`);
	await shoot(`${name} play along`);
	await click('.gh-x');
}
/** The first visit's quick tour (item 57), by Next to its end: what's wrong with it goes into `wrong` */
async function tour(wrong, play, name) {
	const look = () => js(`const q = document.querySelector('.qt.on'); if (!q) return null;
		const box = (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom].map(Math.round); };
		return { title: q.querySelector('.qt-title').textContent, ring: box(q.querySelector('.qt-ring')), play: box([...document.querySelectorAll(arguments[0])].find((e) => e.getClientRects().length)),
			dark: getComputedStyle(q.querySelector('.qt-night')).backgroundImage.split('linear-gradient(').length - 1 };`, [play]);
	// (its last card's title goes by the first pattern that's free: B, in a new song)
	for (const [i, title] of ['Press Play', 'Tap a pad', 'Try the drums', 'Roll a song', 'Keep it', 'Four more?', 'Change the sound', 'Step on a pedal', 'Write a tune', 'Try pattern B'].entries()) {
		let seen = null;
		for (let t = 0; t < 40 && seen?.title !== title; t++) { await sleep(150); seen = await look(); }
		if (seen?.title !== title) { wrong.push(`the tour's step ${i + 1} is "${seen?.title ?? 'not lit'}", not "${title}"`); return; }
		if (seen.dark !== 2) wrong.push(`the tour's dark has ${seen.dark} washes, not 2`);
		if (i === 0 && !(seen.ring[0] <= seen.play[0] && seen.ring[1] <= seen.play[1] && seen.ring[2] >= seen.play[2] && seen.ring[3] >= seen.play[3])) wrong.push(`the tour's ring (${seen.ring}) isn't round Play (${seen.play})`);
		if (i < 2) { await sleep(500); await shoot(`${name} tour ${i + 1}`); }
		await click('.qt-next');
	}
	await sleep(700);
	if (await js('return !!document.querySelector(".qt")')) wrong.push("the tour didn't end");
}
/** The song that's open: which pads are on, and its tempo */
const song = () => js(`return [...document.querySelectorAll('[aria-label="Steps"] [aria-pressed]')].map((e) => (e.getAttribute('aria-pressed') === 'true' ? 'x' : '.')).join('')
	+ ' ' + (document.querySelector('.tempo-stepper .stepper-value, .pv-tempo-num b')?.textContent.trim() ?? 'no tempo')`);
const drawn = async (selector) => {
	for (let t = 0; t < 40; t++) {
		await sleep(250);
		if (await js('const b = document.querySelector(arguments[0]); return !!b && b.getBoundingClientRect().width > 0;', [selector])) return true;
	}
	return false;
};
/** The rolled song, a pad changed just before a reload (item 84): what's wrong with it after goes into
    `wrong`. `save`: then once more, saved */
async function kept(wrong, play, save) {
	await click('[aria-label="Steps"] [aria-pressed]');
	await sleep(900); // (its copy is made about 0.6 s after: WebKit drops what a page writes as it's left)
	const was = await song();
	/** Reloads, and waits for the song, or for 6 s */
	const reload = async (isBack) => {
		wrong.push(...await js('return window.__errs ?? []'));
		await go('refresh');
		await drawn(play);
		let seen = {};
		for (let t = 0; t < 40 && !isBack(seen); t++) {
			await sleep(150);
			seen = { song: await song(), left: await js('return !!document.querySelector("[aria-label=\\"Unsaved work\\"]")') };
		}
		return seen;
	};
	const back = await reload((s) => s.song === was && s.left);
	if (back.song !== was) wrong.push(`the song that wasn't saved came back as "${back.song}", not "${was}"`);
	else if (!back.left) wrong.push("no word that it isn't saved");
	if (!save) return;
	await click('.pc-file > .pc-btn');
	await click('.pc-menu-row[aria-keyshortcuts$="+S"]'); // (Save)
	let asked = null;
	for (let t = 0; t < 30 && asked === null; t++) {
		await sleep(100);
		asked = await wd('GET', `/session/${id}/alert/text`).catch(() => null);
	}
	if (asked === null) { wrong.push("Save didn't ask for a name"); return; }
	await wd('POST', `/session/${id}/alert/accept`, {});
	await sleep(800);
	const dot = await js('return document.querySelector(".pc-center .pc-dot").getAttribute("aria-label")');
	if (dot !== 'Saved') wrong.push(`Save asked "${asked}", and then the dot said "${dot}"`);
	const saved = await reload((s) => s.song === was);
	if (saved.song !== was) wrong.push(`the saved song came back as "${saved.song}", not "${was}"`);
	else if (saved.left) wrong.push('it still says the saved song is not saved');
}
const bar = () => js('return document.querySelector(".sd-bar-num")?.textContent.trim() ?? ""');
console.log(`WebKitGTK ${session.capabilities.browserVersion}, the build at ${APP}/studio2/`);

const VIEWS = [
	{ name: 'Full view', w: 1440, h: 900, storage: {}, song: 'button.tk-song', play: 'button.tk-play', key: '#part-compose', pads: '#part-sound', guitar: ['.sm-btn', '.sm-on', '.sm-btn', '.guitar-key'], more: async (wrong) => { await backs(wrong); await drummer(wrong); }, save: true },
	{ name: 'Simple view', w: 1180, h: 820, storage: { 'ewave-studio2:view': 'simple' }, song: 'button.pv-song', play: 'button.pv-play', key: '.pl-tabs [role="tab"]:nth-child(4)', pads: '.pl-tabs [role="tab"]', guitar: ['.pl-menukey', '.pc-pm-guitar'] },
];
let failed = false;
for (const v of VIEWS) {
	const problems = [];
	await wd('POST', `/session/${id}/window/rect`, { width: v.w, height: v.h });
	// A first visit: the storage cleared on a page of the app's that isn't the app
	await go('url', { url: PAGE + 'manifest.json' });
	await js('localStorage.clear(); const s = arguments[0]; for (const k in s) localStorage.setItem(k, s[k]);', [v.storage]);
	await go('url', { url: PAGE });
	const up = await drawn(v.play);
	const elements = await js('return document.querySelectorAll("#app *").length');
	if (!up) problems.push(`it didn't draw (${elements} elements in #app, no Play button)`);
	else {
		try {
			await sleep(1500);
			// (docs/conventions.md, "The type": Safari has no `ascent-override`, so the font files must say it)
			const line = await js(`const e = document.createElement('div');
				e.style.cssText = 'position:absolute;font:10px var(--pt-font)';
				e.textContent = 'Ag';
				document.querySelector('.ds-grid, .phone-layout').append(e);
				const h = e.offsetHeight;
				e.remove();
				return h;`);
			if (line !== 11) problems.push(`a line of 10 px letters is ${line} px tall, not 11`);
			await tour(problems, v.play, v.name);
			await click(v.song);
			await sleep(800);
			await click(v.play);
			await sleep(2500);
			const playing = await bar();
			await falling(problems, v.name, v.key, v.pads);
			await guitar(problems, v.name, v.guitar);
			if (v.more) await v.more(problems);
			await click(v.play);
			await sleep(500);
			if (!/^\d+\.\d+$/.test(playing) || playing === '1.1') problems.push(`the display's bar didn't move while playing ("${playing}")`);
			await shoot(v.name);
			await kept(problems, v.play, v.save);
		} catch (e) {
			problems.push(`a click failed: ${e.message.slice(0, 200)}`);
		}
	}
	const errs = await js('return window.__errs ?? ["the error catcher is missing"]');
	problems.push(...new Set(errs));
	if (problems.length) await shoot(`${v.name} at the end`);
	console.log(`${problems.length ? '✗' : '✓'} ${v.name} (${v.w} × ${v.h}): ${elements} elements${problems.map((p) => '\n    ' + p).join('')}`);
	failed ||= problems.length > 0;
}
await wd('DELETE', `/session/${id}`).catch(() => {});
proxy.close();
stop();
process.exit(failed ? 1 : 0);
