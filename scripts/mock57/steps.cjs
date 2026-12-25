// node steps.cjs PORT OUT looks views [scale] : each look's five steps, done for real, in each view
const { open, close } = require('./h.cjs'); const fs = require('fs');
const [,, port, out, looks, views, scale = '1', theme = ''] = process.argv; fs.mkdirSync(out, { recursive: true });
const CTRL = { full: ['.ds-transport .tk-play', 'PAD', '.ik-key[data-machine="drums"] .ik-pick, .mr-row[data-machine="drums"] button:not([role="switch"])', '.ds-transport .tk-song'],
  simple: ['.pv-play', 'PAD', '.pv-mcard[data-machine="drums"] .pv-mpick', '.pv-song'], phone: ['.pl-go', 'PAD', '.pl-mkey[data-machine="drums"]', '.pl-song'] };
(async () => {
  const jobs = []; for (const look of looks) for (const v of views.split(',')) jobs.push([look, v]);
  await Promise.all(jobs.map(async ([look, v]) => { try {
    const kind = /phone|small/.test(v) ? 'phone' : /simple|upright|desk/.test(v) ? 'simple' : 'full';
    const p = await open(+port, v, { query: `?mock57=${look}`, scale: +scale, theme: theme || undefined });
    p.on('pageerror', (e) => console.log('ERR', look, v, e.message));
    for (let i = 0; i < 5; i++) {
      await p.waitForFunction((i) => document.querySelector('.qt.on') && document.querySelectorAll('.qt-dots i')[i]?.classList.contains('now'), i, { timeout: 15000 });
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${out}/${look}-${v}-${i + 1}.png` });
      if (i === 4) break;
      const q = CTRL[kind][i];
      if (q === 'PAD') { const r = await p.evaluate(() => { const r = document.querySelector('.qt-ring')?.getBoundingClientRect(); const P = [...document.querySelectorAll('.padTEST, .pl-pad')].filter((e) => e.getClientRects().length && e.getAttribute('aria-pressed') !== 'true')
            .filter((e) => { const i = [...document.querySelectorAll('.padTEST, .pl-pad')].filter((e) => e.getClientRects().length).indexOf(e); return i > 1; })[0]; const b = r && r.width < 300 ? r : P.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); await p.mouse.click(...r); }
      else await p.locator(q).filter({ visible: true }).first().click();
    }
    await p.context().close();
  } catch (e) { console.log('FAIL', look, v, e.message.split('\n')[0]); } }));
  await close(); console.log('done'); process.exit(0);
})();
