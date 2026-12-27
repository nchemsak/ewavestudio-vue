const out = (process.env.OUT ?? '.') + '/'; const { start } = require('./lib.cjs'); const A = require('./icons.cjs');
(async () => { const { b, open, roll } = await start(); const names = Object.keys(A.default ?? A.icons ?? A); console.log(names.join()); const G = A.icons ?? A;
 const p = await open(1194, 834, { touch: true, dsf: 2 }); const q = await open(1440, 1160, { dsf: 2 });
 const set = (pg, sel, html) => pg.evaluate(([sel, html]) => { document.querySelectorAll(sel).forEach((e) => { e.dataset.was ??= e.innerHTML; e.innerHTML = html ? html.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') : e.dataset.was; }); }, [sel, html]);
 const S = async (name, d, bs) => { await set(p, '.mp[data-machine="drums"]', d); await set(p, '.mp[data-machine="bass"]', bs); await set(q, '.mp[data-machine="drums"], svg.mp[data-m="drums"]', d); await set(q, '.mp[data-machine="bass"]', bs); await p.waitForTimeout(60);
	for (const m of ['bass', 'drums']) { const c = await p.locator(`.mp[data-machine="${m}"]`).first().evaluate((e) => { let n = e; while (n && n.getBoundingClientRect().height < 120) n = n.parentElement; const r = n.getBoundingClientRect(); return { x: r.x - 3, y: r.y - 3, width: r.width + 6, height: r.height + 6 }; }); await p.screenshot({ path: out + `ic-${name}-${m}.png`, clip: c }); }
	await q.screenshot({ path: out + `ic-${name}-full.png`, clip: { x: 62, y: 236, width: 236, height: 326 } }); };
 await S('now', null, null); await S('1', G.kid, G.lowrider); await S('2', G.hair, G.boot); await S('3', G.octo, G.speaker);
 await b.close(); })().catch((e) => { console.log(e.message); process.exit(1); });
