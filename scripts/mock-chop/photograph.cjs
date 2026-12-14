const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/942938230362/scratchpad/m65/raw';
require('fs').mkdirSync(OUT, { recursive: true });
const CARD = { a: '.ds-transport', b: '#effects-panel', c: '.machine-rail', c1: '.machine-rail', c2: '.machine-rail' };
(async () => {
  const b = await chromium.launch();
  const shoot = async (o, w, sel, name, full) => {
    const h = w >= 1200 ? 1400 : w >= 720 ? 1100 : 900;
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: full ? 1 : 2 });
    await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
    await p.goto(`http://localhost:4190/studio2/${o ? `?mock65=${o}` : ''}`);
    await p.waitForTimeout(1200);
    if (sel === '#effects-panel' && w < 1200) { await p.click('#tab-fx'); await p.waitForTimeout(400); }
    if (full) await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
    else await p.locator(sel).first().screenshot({ path: `${OUT}/${name}.png` });
    await p.close();
  };
  for (const o of (process.argv[2] || 'a,b,c').split(',')) {
    await shoot(o, 1600, null, `${o}-full`, true);
    for (const w of [1600, 1280, 1024, 820, 390]) await shoot(o, w, CARD[o], `${o}-${w}`);
    if (o.length === 1) await shoot(null, 1600, CARD[o], `now-${o}`);
  }
  await b.close();
})();
