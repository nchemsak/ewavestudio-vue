const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/094123320461/scratchpad/m75/raw';
const seed = () => {
  let x = 7;
  Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'full');
};
(async () => {
  const b = await chromium.launch();
  for (const o of ['a', 'b', 'c']) for (const cb of ['deuteranopia', 'protanopia', 'tritanopia']) {
    const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
    const s = await p.context().newCDPSession(p);
    await s.send('Emulation.setEmulatedVisionDeficiency', { type: cb });
    await p.addInitScript(seed);
    await p.goto(`http://localhost:4190/studio2/?mock75=${o}`); await p.waitForTimeout(900);
    await p.getByRole('button', { name: /^Roll a song/ }).first().click();
    await p.waitForTimeout(4500);
    await p.locator('.cr-toggle').click();
    await p.mouse.move(2, 2);
    await p.waitForTimeout(200);
    await p.locator('.ds-steps').screenshot({ path: `${OUT}/${o}-cb-${cb}-pads.png` });
    await p.locator('.mr-patterns').screenshot({ path: `${OUT}/${o}-cb-${cb}-chain.png` });
    await p.close();
  }
  await b.close();
})();
