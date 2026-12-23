// Mockups of the ambient sounds' place, drawn onto the built app (no app code): node mock.cjs OUT
const { chromium } = require('playwright');
const OUT = process.argv[2];
const CLOUD = 'M9 18.5h14a4.8 4.8 0 0 0 .5-9.6A7 7 0 0 0 10 8a5.3 5.3 0 0 0-1 10.5z';
const ICON = {
  rain: `<path d="${CLOUD}"/><path d="M11 22l-1.6 4.5M16.4 22l-1.6 4.5M21.8 22l-1.6 4.5"/>`,
  waves: '<path d="M2.5 12c2.6-4 5.4-4 8 0s5.4 4 8 0 5.4-4 8 0"/><path d="M2.5 18.500c2.600-4 5.400-4 8 0s5.400 4 8 0 5.400-4 8 0"/><path d="M2.500 25c2.600-4 5.400-4 8 0s5.400 4 8 0 5.400-4 8 0"/>',
  crickets: '<path d="M4.500 19.500C9 15.500 17 14.500 21.500 17c1.600.9 1.700 3.300 0 4.200-4.500 1.600-12 1.300-17-1.700z" fill="currentColor" stroke-width="1"/><path d="M13.500 18.500L8 8.500 2.500 25.500"/><circle cx="24" cy="17.600" r="2.500" fill="currentColor" stroke-width="1"/><path d="M24.500 15c.6-4 2.600-6.500 5.500-7.500M12.500 21.500L11 26M18 21.500l1.800 4.500" stroke-width="1.600"/>',
  wind: '<path d="M3 12h15.500a3.700 3.700 0 1 0-3.700-3.700M3 17h22a3.700 3.700 0 1 1-3.700 3.700M3 22h10.500a3 3 0 1 1-3 3"/>',
  thunder: `<path d="${CLOUD}"/><path d="M17.500 14l-5 7.500h4l-2 7 7-9h-4.200l2.200-5.500z" class="bolt"/>`,
};
const NAMES = { rain: 'Rain', waves: 'Waves', crickets: 'Crickets', wind: 'Wind', thunder: 'Thunder' };
const ON = ['rain', 'crickets'];
const svg = (k) => `<svg viewBox="0 0 32 32" aria-hidden="true">${ICON[k]}</svg>`;

(async () => {
  const b = await chromium.launch();
  const open = async (w, h, dark = true, touch = false, extra = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, deviceScaleFactor: 2, ...extra });
    const p = await c.newPage();
    await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
    await p.goto('http://localhost:4173/studio2/'); await p.waitForTimeout(500);
    return p;
  };
  // A pattern's own song on the page, so the slots are filled
  const full = async (p, way) => {
    await p.evaluate(({ way, ICON, NAMES, ON }) => {
      const svg = (k) => `<svg viewBox="0 0 32 32">${ICON[k]}</svg>`;
      const st = document.createElement('style');
      st.textContent = `
      .am svg { width: 23px; height: 23px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
      .am .bolt { fill: currentColor; stroke-width: 1; stroke: none; }
      .am-key { position: relative; flex: 1 1 0; min-width: 0; height: 32px; display: flex; align-items: center; justify-content: center; color: #cfc2ff; padding: 0; opacity: .62; }
      .am-key.on { color: var(--hw-led, #5dffb0); opacity: 1; }
      .am-row { display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-radius: 6px; background: rgb(0 0 0 / .22); margin-top: 6px; height: 44px; box-sizing: border-box; }
      .am-cap { width: 76px; white-space: nowrap; flex: none; font-size: .56rem; letter-spacing: .1em; text-transform: uppercase; font-weight: 700; line-height: 1.25; }
      .am-cap small { display: block; font-weight: 400; letter-spacing: .03em; text-transform: none; opacity: .65; font-size: .56rem; }
      .am-cap b { color: #ff7a63; }
      .am-level { width: 44px; flex: none; text-align: center; }
      .am-level > span { display: block; font-size: .44rem; letter-spacing: .08em; text-transform: uppercase; opacity: .7; }
      .am-strip { display: flex; align-items: stretch; margin-top: 12px; border-radius: 8px; overflow: hidden; background: linear-gradient(#a9d6f5, #7bb6e6); height: 58px; box-shadow: 0 6px 14px rgb(0 0 0 / .4); color: #16324a; position: relative; }
      .am-strip .am-side { width: 68px; background: linear-gradient(#2d5876, #234660); color: #e8f4ff; display: flex; align-items: center; justify-content: center; font-size: .74rem; letter-spacing: .03em; }
      .am-strip .am-mid { flex: 1; display: flex; align-items: center; gap: 7px; padding: 0 12px; }
      .am-strip .am-key { border: 0; height: 38px; border-radius: 6px; background: #234660; color: #b8d6ec; opacity: 1; box-shadow: 0 2px 0 #16324a, inset 0 1px 0 rgb(255 255 255 / .15); }
      .am-strip .am-key.on { background: #14283a; color: #5dffb0; box-shadow: inset 0 2px 5px rgb(0 0 0 / .7), 0 0 8px rgb(93 255 176 / .35); }
      .am-strip .am-level { width: 60px; color: #16324a; font-weight: 700; }
      .am-strip .am-level > span { opacity: 1; font-size: .52rem; margin-top: 1px; }`;
      document.head.appendChild(st);
      const keys = (cls) => Object.keys(ICON).map((k) => `<button type="button" class="${cls} am-key ${ON.includes(k) ? 'on hw-down' : ''}" title="${NAMES[k]}">${svg(k)}</button>`).join('');
      const knob = (from) => { const e = from.cloneNode(true); e.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); return e; };
      if (way === 'A') {
        const chop = document.querySelector('.machine-rail .chop-box');
        const row = document.createElement('div'); row.className = 'am am-row';
        row.innerHTML = `<span class="am-cap">Ambience<small>in pattern <b>A</b></small></span>${keys('hw-cap hw-cap-sm')}<span class="am-level"><span>Level</span></span>`;
        const depth = document.querySelector('.machine-rail .mr-row .mr-level');
        const k = knob(depth); row.querySelector('.am-level').appendChild(k);
        chop.after(row);
      } else {
        const deck = [...document.querySelectorAll('.tape-pedal')].find((e) => e.getBoundingClientRect().height > 0);
        const s = document.createElement('div'); s.className = 'am am-strip';
        s.innerHTML = `<span class="am-side">ambience</span><span class="am-mid">${keys('')}<span class="am-level"></span></span>`;
        s.querySelector('.am-level').innerHTML = '<svg viewBox="0 0 40 34" style="width:42px;height:36px;display:block;margin:0 auto"><path d="M9.400 30.600a15 15 0 1 1 21.200 0" stroke="#5e86a5" stroke-width="2.600"/><path d="M9.400 30.600a15 15 0 0 1 3.500-24" stroke="#16324a" stroke-width="2.600"/><circle cx="20" cy="20" r="10.500" fill="#173850" stroke="none"/><path d="M15.500 13.500l-2.500-3.500" stroke="#e8f4ff" stroke-width="2.200"/></svg><span>Level</span>';
        let host = deck; while (host.parentElement && !host.parentElement.classList.contains('pedalboard')) host = host.parentElement;
        host.appendChild(s);
      }
    }, { way, ICON, NAMES, ON });
    await p.waitForTimeout(300);
  };
  for (const [w, h] of [[1600, 1480]]) for (const way of ['A', 'B']) {
    const p = await open(w, h);
    await p.locator('.ds-rail').getByRole('button', { name: 'Roll a song', exact: true }).click(); await p.mouse.move(5, 5); await p.waitForTimeout(5200);
    if (way === 'A') await p.addStyleTag({ content: '.ds-grid { --steps-h: 371px !important; }' });
    await full(p, way);
    await p.screenshot({ path: `${OUT}/full-${way}-${w}.png` });
    console.log(way, w, await p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x, r.y, r.width, r.height, document.documentElement.scrollHeight]; }, way === 'A' ? '.am-row' : '.am-strip'));
    if (process.env.ONE) break;
    await p.context().close();
  }
  await b.close();
})();
