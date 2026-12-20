// Item 72's mockups: every part for one look, theme and size.
// node shoot.cjs <look|now> <theme> <w> <h> <outdir> [port]
const { chromium } = require('playwright');
const [look, theme, W, H, OUT, PORT = '4174', ONLY = ''] = process.argv.slice(2);
const w = +W, h = +H;
const url = `http://localhost:${look === 'now' ? '4175' : PORT}/studio2/${look === 'now' ? '' : `?mock72=${look}`}`;
const seed = (theme) => {
  let x = 7;
  Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  localStorage.setItem('ewave-studio2:visited', '1'); localStorage.setItem('ewave-studio2:view', 'simple');
  localStorage.setItem('ewave-studio2:ui-theme-simple', theme);
};
const want = (k) => !ONLY || ONLY.split(',').includes(k);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(seed, theme);
  await p.goto(url); await p.waitForTimeout(1200);
  await p.getByRole('button', { name: /^Roll a song/ }).first().click();
  await p.waitForTimeout(3500);
  const t = `${look}-${theme}-${w}x${h}`;
  const pick = async (m) => { await p.locator('.pv-mpick').filter({ hasText: m }).click(); await p.waitForTimeout(250); };
  const tab = async (n) => { await p.locator('.pl-tab', { hasText: n }).first().click(); await p.waitForTimeout(300); };
  const snap = async (k) => { await p.mouse.move(1, h - 1); await p.screenshot({ path: `${OUT}/${t}-${k}.png` }); };
  if (want('synth')) { await pick('Synth'); await tab('Pads'); await snap('synth'); }
  if (want('bass')) { await pick('Bass'); await tab('Pads'); await snap('bass'); }
  if (want('drums')) { await pick('Drums'); await tab('Pads'); await snap('drums'); }
  if (want('drift')) { await pick('Drift'); await tab('Pads'); await snap('drift'); }
  if (want('driftsound')) { await pick('Drift'); await tab('Sound'); await snap('driftsound'); }
  if (want('driftmod')) { await pick('Drift'); await tab('Mod'); await snap('driftmod'); }
  if (want('synthsound')) { await pick('Synth'); await tab('Sound'); await snap('synthsound'); }
  if (want('basssound')) { await pick('Bass'); await tab('Sound'); await snap('basssound'); }
  if (want('fx')) { await pick('Synth'); await tab('FX'); await snap('fx'); }
  if (want('key')) { await pick('Synth'); await tab('Key'); await snap('key'); }
  if (want('mod')) {
    await pick('Synth'); await tab('Mod');
    // Depth up, then play: the LFO moves the filter
    const d = p.locator('.pv-mod [aria-label="Depth"], .pv-mod [role="slider"][aria-label*="Depth"]').first();
    await d.focus(); for (let i = 0; i < 40; i++) await p.keyboard.press('ArrowUp');
    await p.locator('.pv-play').click(); await p.waitForTimeout(1700);
    await snap('mod');
    await p.waitForTimeout(260); await snap('mod2');
    await p.locator('.pv-play').click(); await p.waitForTimeout(200);
  }
  if (want('tempo')) { await pick('Synth'); await tab('Pads'); await p.locator('.m72-tnum').click().catch(() => {}); await p.waitForTimeout(300); await snap('tempo'); await p.locator('.m72-tempo .pl-icon').click().catch(() => {}); await p.waitForTimeout(200); }
  if (want('menu')) { await p.getByRole('button', { name: 'Menu' }).first().click(); await p.waitForTimeout(400); await snap('menu'); }
  await b.close();
})();
