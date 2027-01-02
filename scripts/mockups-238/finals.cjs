// The page's pictures: the three tabs front and back (1440 and 1280 px), the three telephones at rest and on, the Simple view's
const L = require('./shots.cjs'), S = process.env.OUT ?? ".";
(async () => { const X = await L.start();
	const seed = (p) => p.evaluate(() => { let x = 5; Math.random = () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; });
	const flip = async (k, w, h, name, scroll) => { const p = await X.open(w, h, `flip,cord,f2,${k}`, 2); await seed(p); await p.getByRole('button', { name: 'Roll a song', exact: true }).first().click(); await p.waitForTimeout(1500);
		await p.getByRole('tab', { name: /Pedals/ }).first().click(); await p.waitForTimeout(900); if (scroll) await p.evaluate((y) => scrollTo(0, y), scroll); await p.waitForTimeout(700); await p.screenshot({ path: `${S}/F-${name}.png` });
		await p.locator('.flip').click(); await p.mouse.move(5, 5); await p.waitForTimeout(1700); await p.screenshot({ path: `${S}/B-${name}.png` }); await p.close(); };
	const jobs = [() => flip('a1', 1440, 1000, 'A', 400), () => flip('b1', 1440, 1000, 'B', 400), () => flip('c1', 1440, 1000, 'C', 400), () => flip('a1', 1280, 720, 'small')];
	await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); })); await X.b.close(); })().catch((e) => { console.log(String(e).slice(0, 400)); process.exit(1); });
