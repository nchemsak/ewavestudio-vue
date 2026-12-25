// node shots.cjs PORT OUT "look:view:step[:theme] ..." [scale] : one picture each, opened at that step (playing from step 2 on)
const { open, close } = require('./h.cjs'); const fs = require('fs');
const [,, port, out, list, scale = '1'] = process.argv; fs.mkdirSync(out, { recursive: true });
const PLAY = '.ds-transport .tk-play, .pv-play, .pl-go';
(async () => { const jobs = list.split(' ').map((j) => j.split(':')); const N = 3;
  const one = async ([look, v, step, theme]) => { try {
    const p = await open(+port, v, { query: `?mock57=${look}&step=${step}`, scale: +scale, theme }); p.on('pageerror', (e) => console.log('ERR', look, v, step, e.message));
    if (theme) { await p.evaluate((t) => { for (const c of [...document.documentElement.classList]) if (/^theme-/.test(c)) document.documentElement.classList.remove(c); document.documentElement.classList.add(`theme-${t}`); }, theme); }
    if (+step > 1) await p.locator(PLAY).filter({ visible: true }).first().click();
    if (+step === 4) await p.locator('.ik-key[data-machine="drums"] .ik-pick, .mr-row[data-machine="drums"] .mr-name, .pv-mcard[data-machine="drums"] .pv-mpick, .pl-mkey[data-machine="drums"]').filter({ visible: true }).first().click();
    if (+step === 5) await p.locator('.tk-song, .pv-song, .pl-song').filter({ visible: true }).first().click();
    await p.waitForSelector('.qt.on', { state: 'attached', timeout: 8000 }); await p.waitForTimeout(+step > 3 ? 2600 : 1700);
    await p.screenshot({ path: `${out}/${look}-${v}-${step}${theme ? `-${theme}` : ''}.png` }); await p.context().close();
  } catch (e) { console.log('FAIL', look, v, step, e.message.split('\n')[0]); } };
  await Promise.all([...Array(N)].map(async () => { while (jobs.length) await one(jobs.shift()); })); await close(); console.log('done'); process.exit(0); })();
