const L = require('../mockups-233/lib.cjs'), S = process.env.OUT ?? '.';
(async () => { const X = await L.start(); const which = (process.argv[2] ?? '-,t1,t2,t3').split(','), sizes = (process.argv[3] ?? '820x1180').split(',').map((x) => x.split('x').map(Number));
	await Promise.all(which.flatMap((m) => sizes.map(async ([w, h]) => { const p = await X.open(w, h, { port: 4181, q: `?m=${m}`, dsf: 2 }); await p.waitForTimeout(1500); await X.roll(p, 'Club'); await p.mouse.move(0, 0);
		const b = await p.evaluate(() => { const r = (s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && { x: b.left, y: b.top, width: b.width, height: b.height }; }; return { t: r('.ds-transport'), r: r('.ds-rail'), s: r('.ds-steps') }; }); console.log(m, w, JSON.stringify(b));
		await p.screenshot({ path: `${S}/tab-${m}-${w}.png`, clip: { x: 0, y: 0, width: w, height: Math.min(h, b.s.y + 330) } }); })));
	await X.b.close(); })();
