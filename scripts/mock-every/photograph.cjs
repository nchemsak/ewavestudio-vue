const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/s/094123320461/scratchpad/m75/raw';
const URL = 'http://localhost:4190/studio2/';
const looks = (process.argv[2] || 'a,b,c').split(',');
const widths = (process.argv[3] || '1600,1280,1024,820,390').split(',').map(Number);
const dsf = +(process.argv[4] || 2);
const seed = () => {
  let x = 7;
  Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'full');
};
(async () => {
  const b = await chromium.launch();
  for (const o of looks) for (const w of widths) {
    const p = await b.newPage({ viewport: { width: w, height: 1100 }, deviceScaleFactor: dsf });
    await p.addInitScript(seed);
    await p.goto(`${URL}?mock75=${o}`); await p.waitForTimeout(900);
    await p.getByRole('button', { name: /^Roll a song/ }).first().click();
    await p.waitForTimeout(4500); // the song note goes
    await p.locator('.cr-toggle').click(); // Chop on
    await p.mouse.move(2, 2);
    // the Synth's pads
    const card = p.locator('.pad-row').first();
    await card.scrollIntoViewIfNeeded();
    const m = await p.evaluate(() => {
      const bx = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)]; };
      return { rail: bx(document.querySelector('.machine-rail')), chain: bx(document.querySelector('.mr-chain')), cell: bx(document.querySelector('.mr-link')), steps: bx(document.querySelector('.pad-row')?.closest('section, .ds-card, .card') || null) };
    });
    console.log(o, w, JSON.stringify(m));
    const stepsCard = p.locator('.pad-row').first().locator('xpath=ancestor::*[contains(@class,"steps") or contains(@class,"seq")][1]');
    await p.locator('.ds-steps').screenshot({ path: `${OUT}/${o}-pads-${w}.png` });
    // the rail's Chop row, patterns and chain
    await p.locator('.chop-box').screenshot({ path: `${OUT}/${o}-choprow-${w}.png` }).catch(() => {});
    await p.locator('.mr-patterns').screenshot({ path: `${OUT}/${o}-chain-${w}.png` });
    if (w === 1600 || w === 1024) {
      // a pad's pop-up: the last lit pad (its Every 4/4)
      const lit = await p.$$eval('.pad-row .padTEST', (els) => els.map((e, i) => (e.classList.contains('selected') ? i : -1)).filter((i) => i >= 0));
      const i = lit[lit.length - 1];
      await p.locator('.pad-row .pad-col').nth(i).locator('.pad-settings-dot').click();
      await p.waitForTimeout(400);
      await p.locator('.pad-popover').screenshot({ path: `${OUT}/${o}-pop-${w}.png` });
      await p.keyboard.press('Escape');
      // Chop at change, and the marking state (a) or a hover (c)
      if (o === 'a') await p.locator('.m75-mark').click();
      const every = p.locator('.chop-row .cr-n');
      for (let k = 0; k < 5; k++) { const t = await every.getAttribute('aria-label'); if (/change/.test(t)) break; await every.click(); }
      if (o === 'c') await p.locator('.mr-link.filled').nth(1).hover();
      if (o === 'b') await p.locator('.m75-row:not([disabled])').nth(1).hover();
      await p.waitForTimeout(200);
      await p.locator('.chop-box').screenshot({ path: `${OUT}/${o}-chopchg-${w}.png` });
      await p.locator('.mr-patterns').screenshot({ path: `${OUT}/${o}-chainmark-${w}.png` });
      if (w === 1600) { await p.evaluate(() => scrollTo(0, 0)); await p.setViewportSize({ width: 1600, height: 620 }); await p.mouse.move(5, 5); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${o}-top-1600.png` }); await p.setViewportSize({ width: 1600, height: 1100 }); }
      // Bass's pads and a pad's pop-up
      await p.locator('.machine-rail').getByText('Bass', { exact: true }).first().click();
      await p.waitForTimeout(500);
      await p.locator('.ds-steps').screenshot({ path: `${OUT}/${o}-bass-${w}.png` });
      const blit = await p.$$eval('.bass-pads .padTEST', (els) => els.map((e, i) => (e.classList.contains('selected') ? i : -1)).filter((i) => i >= 0));
      if (blit.length) {
        await p.locator('.bass-pads .pad-col').nth(blit[blit.length - 1]).locator('.pad-settings-dot').click();
        await p.waitForTimeout(400);
        await p.locator('.pad-popover').screenshot({ path: `${OUT}/${o}-bpop-${w}.png` });
      }
    }
    await p.close();
  }
  await b.close();
})();
