const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/094123320461/scratchpad/m70/raw';
const URL = 'http://localhost:4190/studio2/';
const opts = (process.argv[2] || 'a,b,c').split(',');
const only = process.argv[3] || 'all';
(async () => {
  const b = await chromium.launch();
  for (const o of opts) {
    if (only === 'all' || only === 'full') for (const w of [1600, 1280, 1024, 820, 390]) {
      const p = await b.newPage({ viewport: { width: w, height: 1000 }, deviceScaleFactor: 2 });
      await p.addInitScript(() => { localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'full'); });
      await p.goto(`${URL}?mock70=${o}`); await p.waitForTimeout(900);
      await p.getByRole('button', { name: /^Roll a song/ }).first().click().catch(() => {});
      await p.waitForTimeout(1200);
      const r = await p.evaluate(() => {
        const s = document.querySelector('.mr-slots'); const keys = [...document.querySelectorAll('.mr-slot')].map((k) => Math.round(k.getBoundingClientRect().width));
        const sr = s.getBoundingClientRect(); const last = document.querySelector('.mr-dice').getBoundingClientRect();
        return { slotsW: Math.round(sr.width), overflow: Math.round(last.right - sr.right + 8), keys, rail: Math.round(document.querySelector('.machine-rail').getBoundingClientRect().height) };
      });
      console.log(o, w, JSON.stringify(r));
      await p.locator('.mr-patterns').screenshot({ path: `${OUT}/${o}-pat-${w}.png` });
      await p.locator('.sd').screenshot({ path: `${OUT}/${o}-sd-${w}.png` });
      if (w === 1600) { await p.setViewportSize({ width: 1600, height: 620 }); await p.screenshot({ path: `${OUT}/${o}-top-1600.png` }); }
      await p.close();
    }
    if (only === 'all' || only === 'simple') for (const theme of ['sunrise', 'synthwave']) for (const [w, h] of [[1180, 820], [1080, 740], [810, 1080]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      await p.addInitScript((t) => { localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:ui-theme-simple', t); }, theme);
      await p.goto(`${URL}?mock70=${o}`); await p.waitForTimeout(900);
      await p.getByRole('button', { name: /^Roll a song/ }).first().click().catch(() => {});
      await p.waitForTimeout(1200);
      const r = await p.evaluate(() => { const bx = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }; return { transport: bx('.pv-transport'), slots: bx('.pv-slots'), slot: bx('.pv-slot'), chain: bx('.pv-chain'), cell: bx('.pv-cells i') }; });
      console.log('simple', o, theme, w, h, JSON.stringify(r));
      await p.locator('.pv-transport').screenshot({ path: `${OUT}/${o}-pv-${theme}-${w}x${h}.png` });
      if (w === 1180) await p.screenshot({ path: `${OUT}/${o}-pvfull-${theme}.png` });
      await ctx.close();
    }
  }
  await b.close();
})();
