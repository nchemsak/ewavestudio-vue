// shots.cjs WHAT...: the mockups' pictures. OUT=folder
const L = require('./lib.cjs'), fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '.'; const js = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8') + ';';
const part = async (o, key, n, size) => { const p = await o.open(1440, 1000, { seed: 3, dsf: size ?? 1.5 }); await o.roll(p, 'Club'); if (key) await p.locator(`.ik-pick[aria-label="Show ${key}"]`).click(); await p.locator('.parts-box').nth(n).click(); await p.waitForTimeout(900); return p; };
const shot = async (p, sel, f, pad = 0) => { const r = await p.locator(sel).first().boundingBox(); await p.mouse.move(2, 2); await p.screenshot({ path: `${OUT}/${f}.png`, fullPage: true, clip: { x: r.x - pad, y: r.y - pad + (await p.evaluate(() => scrollY)), width: r.width + pad * 2, height: r.height + pad * 2 } }); };
const DO = {
	async sound(o) { for (const k of ['now', 'A', 'B', 'C1', 'C2']) { const p = await part(o, '', 1); if (k !== 'now') { await p.evaluate(js('sound.js') + `sound('${k}')`); await p.waitForTimeout(500); if (k === 'A') await p.evaluate(() => document.querySelectorAll('.mk-uni .sp-key').forEach((b, i) => { b.replaceChildren(String(i + 2)); })); } await shot(p, '.ds-sound', 'sound-' + k); await p.close(); } },
};
module.exports = { DO, part, shot, js, OUT };
if (require.main === module) (async () => {
	for (const f of ['more.cjs']) if (fs.existsSync(path.join(__dirname, f))) Object.assign(DO, require('./' + f)(module.exports));
	const o = await L.start(); const want = process.argv.slice(2);
	await Promise.all(Object.keys(DO).filter((n) => !want.length || want.includes(n)).map((n) => DO[n](o).then(() => console.log(n, 'ok'), (e) => console.log(n, 'FAIL', e.message.split('\n').slice(0, 3).join(' ')))));
	await o.b.close();
})();
