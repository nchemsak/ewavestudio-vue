const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/094123320461/scratchpad/m70/raw';
const URL = 'http://localhost:4190/studio2/';
(async () => {
  const b = await chromium.launch();
  for (const o of ['a', 'b', 'c']) for (const cb of ['deuteranopia', 'protanopia', 'tritanopia']) {
    {
      const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
      const s = await p.context().newCDPSession(p);
      await s.send('Emulation.setEmulatedVisionDeficiency', { type: cb });
      await p.addInitScript(() => { localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'full'); });
      await p.goto(`${URL}?mock70=${o}`); await p.waitForTimeout(900);
      await p.getByRole('button', { name: /^Roll a song/ }).first().click().catch(() => {});
      await p.waitForTimeout(4500); // the song note goes, Pattern comes back
      await p.locator('.mr-patterns').screenshot({ path: `${OUT}/${o}-cb-${cb}-rail.png` });
      await p.locator('.sd').screenshot({ path: `${OUT}/${o}-cb-${cb}-sd.png` });
      await p.close();
    }
    {
      const ctx = await b.newContext({ viewport: { width: 1080, height: 740 }, hasTouch: true, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      const s = await ctx.newCDPSession(p);
      await s.send('Emulation.setEmulatedVisionDeficiency', { type: cb });
      await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
      await p.goto(`${URL}?mock70=${o}`); await p.waitForTimeout(900);
      await p.getByRole('button', { name: /^Roll a song/ }).first().click().catch(() => {});
      await p.waitForTimeout(1200);
      await p.locator('.pv-transport').screenshot({ path: `${OUT}/${o}-cb-${cb}-pv.png` });
      await ctx.close();
    }
  }
  // the 1600 full pages again with the song note gone
  for (const o of ['a', 'b', 'c']) {
    const p = await b.newPage({ viewport: { width: 1600, height: 620 }, deviceScaleFactor: 1 });
    await p.addInitScript(() => { localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'full'); });
    await p.goto(`${URL}?mock70=${o}`); await p.waitForTimeout(900);
    await p.getByRole('button', { name: /^Roll a song/ }).first().click().catch(() => {});
    await p.waitForTimeout(4500);
    await p.screenshot({ path: `${OUT}/${o}-top-1600.png` });
    await p.locator('.mr-patterns').screenshot({ path: `${OUT}/${o}-pat-1600.png`, scale: 'device' });
    await p.close();
  }
  await b.close();
})();
