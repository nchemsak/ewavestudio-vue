// Item 72's mockups as colour blindness sees them (note 22): the Synth's pads, Drift's plates and
// the Drums' pads, in Sunrise at 1080 x 740, Chrome's three emulated deficiencies.
const { chromium } = require('playwright');
const OUT = process.argv[3] || 'cb';
const looks = (process.argv[2] || 'now,a,b,c').split(',');
const url = (o) => `http://localhost:${o === 'now' ? 4175 : 4174}/studio2/${o === 'now' ? '' : `?mock72=${o}`}`;
const seed = () => {
  let x = 7;
  Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'simple');
  localStorage.setItem('ewave-studio2:ui-theme-simple', 'sunrise');
};
(async () => {
  const b = await chromium.launch();
  await Promise.all(looks.map(async (o) => {
    for (const cb of ['none', 'deuteranopia', 'protanopia', 'tritanopia']) {
      const p = await b.newPage({ viewport: { width: 1080, height: 740 }, deviceScaleFactor: 1, hasTouch: true });
      const s = await p.context().newCDPSession(p);
      if (cb !== 'none') await s.send('Emulation.setEmulatedVisionDeficiency', { type: cb });
      await p.addInitScript(seed);
      await p.goto(url(o)); await p.waitForTimeout(1200);
      await p.getByRole('button', { name: /^Roll a song/ }).first().click();
      await p.waitForTimeout(3500);
      const pick = async (m) => { await p.locator('.pv-mpick').filter({ hasText: m }).click(); await p.waitForTimeout(300); };
      for (const m of ['Synth', 'Drift', 'Drums']) {
        await pick(m); await p.mouse.move(1, 739);
        await p.screenshot({ path: `${OUT}/${o}-${cb}-${m.toLowerCase()}.png` });
      }
      await p.close();
    }
  }));
  await b.close();
})();
