const { chromium } = require('playwright'); const D = process.env.OUT ?? ".";
exports.start = async () => { const b = await chromium.launch();
	return { b, open: async (w, h, m = '', dsf = 1, theme) => { const c = await b.newContext({ baseURL: 'http://localhost:4181/studio2/', viewport: { width: w, height: h }, deviceScaleFactor: dsf }); const p = await c.newPage(); p.setDefaultTimeout(9000);
		await p.addInitScript((t) => { localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:tour', 'done'); if (t) localStorage.setItem('ewave-studio2:theme', t); }, theme); await p.goto('./?m=' + m); await p.waitForSelector('.ds-grid, .pl', { timeout: 20000 }); await p.waitForTimeout(1300); return p; } }; };
