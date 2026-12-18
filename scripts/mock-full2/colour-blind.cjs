// Item 71's mockups as colour blindness sees them (note 22): the top of the Full view at 1600 px,
// the pedals with two on, and the tabs at 1024 px, for today and each look, in Chrome's three
// emulated deficiencies. node scripts/mock-full2/colour-blind.cjs [looks] [port]
const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/094123320461/scratchpad/m71/raw';
const looks = (process.argv[2] || 'now,a,b,c').split(',');
const PORT = process.argv[3] || '4174';
const url = (o) => `http://localhost:${PORT}/studio2/${o === 'now' ? '' : `?mock71=${o}`}`;
const seed = () => {
  let x = 7;
  Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'full');
};
(async () => {
  const b = await chromium.launch();
  for (const o of looks) for (const cb of ['deuteranopia', 'protanopia', 'tritanopia']) {
    for (const w of [1600, 1024]) {
      const p = await b.newPage({ viewport: { width: w, height: 1100 }, deviceScaleFactor: 1 });
      const s = await p.context().newCDPSession(p);
      await s.send('Emulation.setEmulatedVisionDeficiency', { type: cb });
      await p.addInitScript(seed);
      await p.goto(url(o)); await p.waitForTimeout(1000);
      await p.getByRole('button', { name: /^Roll a song/ }).first().click();
      await p.waitForTimeout(4500);
      await p.mouse.move(2, 2);
      if (w === 1600) {
        const box = await p.evaluate(() => {
          const s = document.querySelector('.ds-steps').getBoundingClientRect();
          return { top: document.querySelector('.ds-transport').getBoundingClientRect().top + scrollY, bottom: s.bottom + scrollY };
        });
        await p.screenshot({ path: `${OUT}/${o}-cb-${cb}-top.png`, fullPage: true, clip: { x: 0, y: box.top - 8, width: w, height: box.bottom - box.top + 16 } });
        await p.getByRole('button', { name: 'Delay pedal' }).first().click();
        await p.getByRole('button', { name: 'Reverb pedal' }).first().click();
        await p.mouse.move(2, 2);
        await p.waitForTimeout(250);
        await p.locator('#effects-panel').screenshot({ path: `${OUT}/${o}-cb-${cb}-fx.png` });
      } else {
        const t = await p.evaluate(() => { const r = document.querySelector('.ds-tabs').getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
        await p.screenshot({ path: `${OUT}/${o}-cb-${cb}-tabs.png`, fullPage: true, clip: { x: 0, y: t.y - 6, width: w, height: t.h + 14 } });
      }
      await p.close();
    }
  }
  await b.close();
})();
