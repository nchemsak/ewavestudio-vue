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
// roll a song, play it (the display's bar moving) and stop, with nothing in the console's
// errors. The Full view's backs (a chunk of their own) are turned round as it plays: all four with
// their cables, a socket clicked, then a part's own back. The page goes through a small proxy that puts an error catcher at the top of
// index.html (WebDriver has no way to run a script before the page's own); the service worker
// can't install through it (index.html no longer matches its checksum), so every load is the
// server's. WebKitGTK has no touch screen, so phone mode and a tablet's own pick of the Simple
// view aren't seen here. Exits 1 if anything fails.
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
const session = await wd('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: browser, args: ['--automation'] } } } });
const id = session.sessionId;
const js = (script, a = []) => wd('POST', `/session/${id}/execute/sync`, { script, args: a });
async function click(selector) {
	const el = await js('const e = document.querySelector(arguments[0]); if (e) e.scrollIntoView({ block: "center" }); return e;', [selector]);
	if (!el) throw new Error(`no ${selector}`);
	for (let t = 1; ; t++) {
		await sleep(200);
		try {
			return await wd('POST', `/session/${id}/element/${Object.values(el)[0]}/click`, {});
		} catch (e) {
			// (the page moves by itself to show a part or a back just opened, and a click can come meanwhile)
			if (t === 5) throw new Error(`${selector}: ${e.message}`);
		}
	}
}
async function shoot(name) {
	if (!shots) return;
	mkdirSync(shots, { recursive: true });
	const png = await wd('GET', `/session/${id}/screenshot`);
	writeFileSync(`${shots}/webkit-${name.replace(/\W+/g, '-').toLowerCase()}.png`, Buffer.from(png, 'base64'));
}
/** The Full view's backs (docs/cables.md): what's wrong with them, playing */
async function backs() {
	const wrong = [];
	const look = (view) => js(`const b = document.querySelector('.cb-' + arguments[0]); if (!b) return null;
		const p = [...b.querySelectorAll('.cb-plate')].filter((e) => getComputedStyle(e).visibility === 'visible' && e.getBoundingClientRect().width > 0);
		return { plates: p.length, cords: [...b.querySelectorAll('.cord-body')].filter((e) => (e.getAttribute('d') || '').includes('C')).length };`, [view]);
	/** The backs once they've turned and their cables hang, or as they are after 6 s */
	const turned = async (view, right) => {
		let seen = null;
		for (let t = 0; t < 40 && !(seen && right(seen)); t++) { await sleep(150); seen = await look(view); }
		return right(seen ?? {}) ? null : JSON.stringify(seen);
	};
	await click('.parts-all');
	const all = await turned('all', (s) => s.plates === 4 && s.cords >= 6);
	if (all) wrong.push(`all four backs: ${all}`);
	const reverb = '.cb-all [aria-label="Reverb is on"]';
	const was = await js('return document.querySelector(arguments[0])?.getAttribute("aria-pressed")', [reverb]);
	await click(reverb);
	await sleep(500);
	if (await js('return document.querySelector(arguments[0])?.getAttribute("aria-pressed")', [reverb]) === was) wrong.push('a click on a socket did nothing');
	let lit = false;
	for (let t = 0; t < 40 && !lit; t++) {
		lit = await js('return [...document.querySelectorAll(".cb-all .cord-light")].some((e) => getComputedStyle(e).display !== "none")');
		if (!lit) await sleep(40);
	}
	if (!lit) wrong.push('no light ran along a cable');
	await shoot('Full view backs');
	await click('.cb-all .is-sound .cb-zoom');
	const part = await turned('part', (s) => s.plates === 1 && s.cords >= 3);
	if (part) wrong.push(`Sound's own back: ${part}`);
	await shoot('Full view Sound back');
	await click('.parts-turn');
	if (await turned('part', (s) => s.plates === 0)) wrong.push("Sound's back didn't turn to its front");
	return wrong;
}
const bar = () => js('return document.querySelector(".sd-bar-num")?.textContent.trim() ?? ""');
console.log(`WebKitGTK ${session.capabilities.browserVersion}, the build at ${APP}/studio2/`);

const VIEWS = [
	{ name: 'Full view', w: 1440, h: 900, storage: {}, song: 'button.tk-song', play: 'button.tk-play', more: backs },
	{ name: 'Simple view', w: 1180, h: 820, storage: { 'ewave-studio2:view': 'simple' }, song: 'button.pv-song', play: 'button.pv-play' },
];
let failed = false;
for (const v of VIEWS) {
	const problems = [];
	await wd('POST', `/session/${id}/window/rect`, { width: v.w, height: v.h });
	// A first visit: the storage cleared on a page of the app's that isn't the app
	await wd('POST', `/session/${id}/url`, { url: PAGE + 'manifest.json' });
	await js('localStorage.clear(); const s = arguments[0]; for (const k in s) localStorage.setItem(k, s[k]);', [v.storage]);
	await wd('POST', `/session/${id}/url`, { url: PAGE });
	let drawn = false;
	for (let t = 0; t < 40 && !drawn; t++) {
		await sleep(250);
		drawn = await js('const b = document.querySelector(arguments[0]); return !!b && b.getBoundingClientRect().width > 0;', [v.play]);
	}
	const elements = await js('return document.querySelectorAll("#app *").length');
	if (!drawn) problems.push(`it didn't draw (${elements} elements in #app, no Play button)`);
	else {
		try {
			await sleep(1500);
			await click(v.song);
			await sleep(800);
			await click(v.play);
			await sleep(2500);
			const playing = await bar();
			if (v.more) problems.push(...await v.more());
			await click(v.play);
			await sleep(500);
			if (!/^\d+\.\d+$/.test(playing) || playing === '1.1') problems.push(`the display's bar didn't move while playing ("${playing}")`);
		} catch (e) {
			problems.push(`a click failed: ${e.message.slice(0, 200)}`);
		}
	}
	const errs = await js('return window.__errs ?? ["the error catcher is missing"]');
	problems.push(...new Set(errs));
	await shoot(v.name);
	console.log(`${problems.length ? '✗' : '✓'} ${v.name} (${v.w} × ${v.h}): ${elements} elements${problems.map((p) => '\n    ' + p).join('')}`);
	failed ||= problems.length > 0;
}
await wd('DELETE', `/session/${id}`).catch(() => {});
proxy.close();
stop();
process.exit(failed ? 1 : 0);
