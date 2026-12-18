// Item 71's mockups: tight photographs of the transport, the display and the rail at 1600 and
// 1024 px, for today and each look. node scripts/mock-full2/parts.cjs [looks] [port]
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
  for (const o of looks) for (const w of [1600, 1024]) {
    const p = await b.newPage({ viewport: { width: w, height: 1100 }, deviceScaleFactor: 2 });
    await p.addInitScript(seed);
    await p.goto(url(o)); await p.waitForTimeout(1000);
    await p.getByRole('button', { name: /^Roll a song/ }).first().click();
    await p.waitForTimeout(4500);
    await p.mouse.move(2, 2);
    await p.locator('.ds-transport').screenshot({ path: `${OUT}/${o}-transport-${w}.png` });
    await p.locator('.ds-rail').screenshot({ path: `${OUT}/${o}-rail-${w}.png` });
    await p.locator('.transport-display').screenshot({ path: `${OUT}/${o}-display-${w}.png` });
    await p.close();
  }
  await b.close();
})();
