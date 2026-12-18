// Item 71's mockups: photographs of today ("now") and looks a, b and c, part by part, at the five
// widths. node scripts/mock-full2/photograph.cjs [looks] [port] (a build served by vite preview)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/094123320461/scratchpad/m71/raw';
fs.mkdirSync(OUT, { recursive: true });
const looks = (process.argv[2] || 'now,a,b,c').split(',');
const PORT = process.argv[3] || '4174';
const url = (o) => `http://localhost:${PORT}/studio2/${o === 'now' ? '' : `?mock71=${o}`}`;
const seed = (view) => {
  let x = 7;
  Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', view);
};
const shot = (loc, path) => loc.screenshot({ path }).catch((e) => console.log('miss', path, e.message.split('\n')[0]));

async function rolled(b, o, w, h, view = 'full') {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', o, w, e.message));
  await p.addInitScript(seed, view);
  await p.goto(url(o)); await p.waitForTimeout(1000);
  await p.getByRole('button', { name: /^Roll a song/ }).first().click();
  await p.waitForTimeout(4500);
  await p.mouse.move(2, 2);
  return p;
}

(async () => {
  const b = await chromium.launch();
  for (const o of looks) {
    // The top of the Full view at each width: the transport, the rail, the Step Sequencer
    for (const w of [1600, 1280, 1024, 820, 390]) {
      const p = await rolled(b, o, w, 1100);
      const box = await p.evaluate(() => {
        const s = document.querySelector('.ds-steps').getBoundingClientRect();
        const t = document.querySelector('.ds-topbar').getBoundingClientRect();
        return { top: t.top + scrollY, bottom: s.bottom + scrollY };
      });
      await p.screenshot({ path: `${OUT}/${o}-top-${w}.png`, fullPage: true, clip: { x: 0, y: box.top - 8, width: w, height: box.bottom - box.top + 16 } });
      // The tabs under 1200 px, with what's over and under them
      if (w < 1200) {
        const t = await p.evaluate(() => { const r = document.querySelector('.ds-tabs').getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
        await p.screenshot({ path: `${OUT}/${o}-tabs-${w}.png`, fullPage: true, clip: { x: 0, y: t.y - 40, width: w, height: t.h + 90 } });
      }
      if (w === 1600 || w === 1024) {
        // Each instrument's Step Sequencer (its header steady) and, at 1600, Sound's heading
        for (const m of ['Synth', 'Bass', 'Drums', 'Drift']) {
          await p.locator('.machine-rail .mr-name').filter({ hasText: m }).first().click();
          await p.waitForTimeout(350);
          await p.mouse.move(2, 2);
          await shot(p.locator('.ds-steps'), `${OUT}/${o}-steps-${m}-${w}.png`);
          if (w === 1600) await shot(p.locator('.ds-sound-head'), `${OUT}/${o}-shead-${m}.png`);
        }
        await p.locator('.machine-rail .mr-name').filter({ hasText: 'Synth' }).first().click();
        await p.waitForTimeout(300);
      }
      if (w === 1600) {
        // A pad's ⋮: the pointer on pad 6 (not lit) and none
        await p.locator('.ds-steps .pad-col').nth(5).hover();
        await p.waitForTimeout(250);
        await shot(p.locator('.ds-steps .pad-row'), `${OUT}/${o}-dots-hover.png`);
        await p.mouse.move(2, 2);
        await p.waitForTimeout(250);
        await shot(p.locator('.ds-steps .pad-row'), `${OUT}/${o}-dots-rest.png`);
        // The pedals: all off, then the delay and the reverb on
        const fx = p.locator('#effects-panel');
        await fx.scrollIntoViewIfNeeded();
        await shot(fx, `${OUT}/${o}-fx-off.png`);
        await p.getByRole('button', { name: 'Delay pedal' }).first().click();
        await p.getByRole('button', { name: 'Reverb pedal' }).first().click();
        await p.mouse.move(2, 2);
        await p.waitForTimeout(300);
        await shot(fx, `${OUT}/${o}-fx-on.png`);
        // Playing: Play down (Stop)
        await p.evaluate(() => scrollTo(0, 0));
        await p.locator('[aria-label="Play"]:visible').first().click();
        await p.waitForTimeout(1200);
        await p.mouse.move(2, 2);
        const r = await p.evaluate(() => { const a = document.querySelector('.ds-transport').getBoundingClientRect(); const c = document.querySelector('.ds-rail').getBoundingClientRect(); return { y: a.top, b: c.bottom }; });
        await p.screenshot({ path: `${OUT}/${o}-playing-1600.png`, clip: { x: 0, y: r.y - 8, width: 1600, height: r.b - r.y + 16 } });
        await p.locator('[aria-label="Stop"]:visible').first().click();
        // The top bar's right end (Simple | Full)
        await shot(p.locator('.ds-topbar'), `${OUT}/${o}-topbar-1600.png`);
      }
      if (w === 1024) {
        // The Effects tab: all off, then the delay and the reverb on
        await p.locator('#tab-fx').click();
        await p.waitForTimeout(300);
        await shot(p.locator('#effects-panel'), `${OUT}/${o}-fxtab-off-1024.png`);
      }
      if (w === 390) {
        // The narrow pads: the Synth's and Bass's
        await shot(p.locator('.ds-steps'), `${OUT}/${o}-narrow-Synth.png`);
        await p.locator('.machine-rail .mr-name').filter({ hasText: 'Bass' }).first().click();
        await p.waitForTimeout(350);
        await shot(p.locator('.ds-steps'), `${OUT}/${o}-narrow-Bass.png`);
      }
      await p.close();
    }
    // The Simple view on a tablet held sideways: its top bar, the FX page, the ☰ menu or the gear
    {
      const p = await b.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
      p.on('pageerror', (e) => console.log('ERR', o, 'simple', e.message));
      await p.addInitScript(seed, 'simple');
      await p.goto(url(o)); await p.waitForTimeout(1200);
      await p.screenshot({ path: `${OUT}/${o}-simple-pads.png` });
      await p.getByRole('tab', { name: /FX/ }).first().click();
      await p.waitForTimeout(400);
      await p.screenshot({ path: `${OUT}/${o}-simple-fx-off.png` });
      await p.getByRole('button', { name: 'Delay pedal' }).first().click();
      await p.getByRole('button', { name: 'Reverb pedal' }).first().click();
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${OUT}/${o}-simple-fx-on.png` });
      if (o === 'b') {
        await p.locator('.m71-gear').click();
        await p.waitForTimeout(300);
        await p.screenshot({ path: `${OUT}/${o}-simple-gear.png`, clip: { x: 580, y: 0, width: 600, height: 260 } });
      } else {
        await p.getByRole('button', { name: 'Menu' }).first().click();
        await p.waitForTimeout(400);
        await p.screenshot({ path: `${OUT}/${o}-simple-menu.png` });
      }
      await p.close();
    }
  }
  await b.close();
})();
