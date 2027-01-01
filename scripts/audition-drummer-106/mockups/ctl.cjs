// node ctl.cjs "Drums:sound[:mock],..." : photographs a part of the Full view, with a mockup's script run over it
const { chromium } = require('playwright'), fs = require('fs'), E = process.env; setTimeout(() => { console.log('TIME'); process.exit(1); }, 55000);
(async () => { const b = await chromium.launch(); await Promise.all(process.argv[2].split(',').map(async (j) => { const [m, k, mock] = j.split(':');
	const p = await (await b.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: +(E.D || 1), serviceWorkers: 'block' })).newPage(); p.setDefaultTimeout(6000); p.on('pageerror', (e) => console.log('ERR', e.message));
	await p.addInitScript(() => { localStorage.setItem('ewave-studio2:ui-theme', 'analog'); localStorage.setItem('ewave-studio2:tour', 'done'); localStorage.setItem('ewave-studio2:visited', '1'); });
	await p.goto('http://localhost:4192/studio2/'); await p.waitForTimeout(1300);
	await p.locator('input[type="file"][accept*="json"]').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: fs.readFileSync(E.P) }); await p.waitForTimeout(1200);
	await p.locator('.ik-pick', { hasText: m }).first().click().catch((e) => console.log(e.message.split('\n')[0]));
	await p.getByRole('tablist', { name: 'Parts' }).getByRole('tab').filter({ hasText: { sound: /sound/i, effects: /pedals/i, song: /song/i }[k] }).first().click(); await p.waitForTimeout(900);
	if (mock) { console.log(await p.evaluate(fs.readFileSync(`${__dirname}/mock-${mock}.js`, 'utf8'))); await p.waitForTimeout(500); }
	await p.screenshot({ path: `${__dirname}/c-${mock || m + '-' + k}.png`, clip: E.C ? Object.fromEntries(E.C.split(',').map((v, i) => [['x', 'y', 'width', 'height'][i], +v])) : undefined });
})); await b.close(); process.exit(0); })();
