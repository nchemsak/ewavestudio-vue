const fs = require('fs'), out = (process.env.OUT ?? '.') + '/'; const { start } = require('./lib.cjs');
(async () => { const { b, open, roll } = await start(); const js = fs.readFileSync(__dirname + '/simple.js', 'utf8');
 const pick = async (p, m, page) => { await p.locator(`.mp[data-machine="${m}"]`).first().click(); await p.waitForTimeout(200); await p.getByRole('tab', { name: page }).click(); await p.waitForTimeout(400); };
 await Promise.all([
  (async () => { const p = await open(1194, 834, { touch: true, dsf: 2 }); await roll(p, /Trap/); await p.addScriptTag({ content: js });
	for (const [m, f] of [['rhythm', 'synth'], ['bass', 'bass'], ['drums', 'drums'], ['drums', 'drumsB']]) { await p.evaluate(() => { MS.clear(); document.querySelectorAll('.pl-macros,.pl-wavecol').forEach((e) => { e.style.visibility = ''; }); }); await pick(p, m, 'Pads'); await p.screenshot({ path: out + `Tpads-${f}.png` }); await p.evaluate((f) => MS[f](), f); await p.waitForTimeout(80); await p.screenshot({ path: out + `Mpads-${f}.png` }); }
	await p.evaluate(() => MS.clear()); await pick(p, 'rhythm', 'FX'); await p.evaluate(() => MS.fx()); await p.waitForTimeout(80); await p.screenshot({ path: out + 'Mfx.png' }); })(),
  (async () => { const p = await open(1440, 900, { simple: true, dsf: 2 }); await roll(p, /Trap/); await p.addScriptTag({ content: js });
	await pick(p, 'rhythm', 'Mod'); await p.screenshot({ path: out + 'Tmod.png' }); for (const k of ['A', 'B']) { await p.evaluate((k) => { MS.clear(); MS.mod(k); }, k); await p.waitForTimeout(80); await p.screenshot({ path: out + `Mmod-${k}.png` }); }
	await p.evaluate(() => MS.clear()); await pick(p, 'drift', 'Mod'); await p.screenshot({ path: out + 'Tmod-drift.png' }); 
	await p.evaluate(() => MS.drift()); await p.waitForTimeout(80); await p.screenshot({ path: out + 'Mmod-drift.png' }); })(),
 ]); await b.close(); })().catch((e) => { console.log(e.message); process.exit(1); });
