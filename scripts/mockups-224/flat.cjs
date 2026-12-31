// OUT=FOLDER node flat.cjs: the flat theme, dark and light, in the Full view's Song and Sound parts
const { start } = require('./lib.cjs'); const O = process.env.OUT || '.';
(async () => { const { b, open, roll } = await start();
	await Promise.all(['ink', 'paper'].flatMap((L) => ['Song', 'Sound'].map(async (part) => { const p = await open(1600, 1150, { dsf: +(process.env.DSF || 1), theme: ['ewave-studio2:theme', 'dark'] }); await p.evaluate(() => { document.documentElement.className = 'theme-dark'; });
		await roll(p, 'Underwater level'); await p.getByRole('tab', { name: new RegExp('^' + part) }).click(); await p.waitForTimeout(700);
		await p.addScriptTag({ path: __dirname + '/flat.js' }); await p.evaluate((l) => window.flatLook(l), L); await p.waitForTimeout(300); await p.screenshot({ path: `${O}/flat-${L}-${part.toLowerCase()}.png` }); })));
	await b.close(); })().catch((e) => { console.log(e.message.slice(0, 500)); process.exit(1); });
