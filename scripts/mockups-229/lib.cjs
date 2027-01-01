const { chromium } = require('playwright');
exports.start = async (args = {}) => {
	const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'], ignoreDefaultArgs: args.bars ? ['--hide-scrollbars'] : [] });
	const open = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dsf ?? 1, hasTouch: !!o.touch, serviceWorkers: 'block' });
		const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)));
		await p.addInitScript(({ seed, theme }) => { try { localStorage.setItem('ewave-studio2:tour', 'done'); localStorage.setItem('ewave-studio2:visited', '1'); for (const k in theme ?? {}) localStorage.setItem('ewave-studio2:' + k, theme[k]); } catch (e) {} let s = seed; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, { seed: o.seed ?? 7, theme: o.theme });
		await p.goto(`http://localhost:${o.port ?? 4173}/studio2/${o.q ?? ''}`); await p.waitForTimeout(1200); if (o.simple) { await p.getByRole('button', { name: /Simple view/ }).first().click(); await p.waitForTimeout(700); } return p; };
	const roll = async (p, style) => { await p.getByRole('button', { name: /^Style: / }).first().click(); await p.getByRole('option', { name: style }).click(); await p.getByRole('button', { name: /^Roll a song/ }).first().click(); await p.waitForTimeout(800); };
	return { b, open, roll };
};
