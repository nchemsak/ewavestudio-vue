// The Simple view's FX page with the ambient sounds under the lo-fi deck: node simple.cjs OUT
const { chromium } = require('playwright');
const OUT = process.argv[2];
const L = '#241f3a';
const C = (fill) => `<path d="M12 29h26a8.500 8.500 0 0 0 1.500-16.900A13 13 0 0 0 14.500 11 9.200 9.200 0 0 0 12 29z" fill="${fill}" stroke="${L}" stroke-width="2.400"/>`;
const PIC = {
  Rain: `${C('#dbe9f7')}<g stroke="#2f8be0" stroke-width="3.600" stroke-linecap="round"><path d="M17 34l-2.500 7M26 34l-2.500 7M35 34l-2.500 7"/></g>`,
  Waves: `<path d="M3 40V27c5-9 11-9 15.500-1.500C22 31 27 31 30 25c3.500-6.500 10-8 17-1v16z" fill="#4aa8ee" stroke="${L}" stroke-width="2.400" stroke-linejoin="round"/><path d="M8 34c4-4 7-4 11 0s7 4 11 0 7-4 11 0" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><path d="M37 13a6 6 0 1 1-.1 0z" fill="#ffd257" stroke="${L}" stroke-width="2.200"/>`,
  Crickets: `<path d="M4 41c12-5 30-5 42 0" fill="none" stroke="#4f9e54" stroke-width="4" stroke-linecap="round"/><path d="M19 29L12 12 5 37" fill="none" stroke="${L}" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"/><path d="M9 32c5-8 17-10 25-5 3.600 2.500 2.800 7-1 7.800-8 1.700-17 1-24-2.800z" fill="#7ccf62" stroke="${L}" stroke-width="2.400"/><circle cx="36" cy="26.500" r="5" fill="#7ccf62" stroke="${L}" stroke-width="2.400"/><circle cx="37.500" cy="25.500" r="1.500" fill="${L}"/><path d="M37 21.500c1.500-6 5-9 10-9M39 22.500c2.500-3 5-4 8-3.500M25 35l-2 6M32 35l2.500 6" fill="none" stroke="${L}" stroke-width="2.400" stroke-linecap="round"/>`,
  Wind: `<g fill="none" stroke-linecap="round"><g stroke="${L}" stroke-width="7.400"><path d="M6 18h23a6 6 0 1 0-6-6M6 27h34a6 6 0 1 1-6 6M6 36h15"/></g><g stroke="#bfe3ee" stroke-width="3.400"><path d="M6 18h23a6 6 0 1 0-6-6M6 27h34a6 6 0 1 1-6 6M6 36h15"/></g></g>`,
  Thunder: `${C('#8a90b8')}<path d="M27 21l-9 12.500h6.500L21 45l13-15h-7l4-9z" fill="#ffd23c" stroke="${L}" stroke-width="2.200" stroke-linejoin="round"/>`,
};
(async () => {
  const b = await chromium.launch();
  for (const [n, w, h] of [['simple-1180', 1180, 820], ['simple-810', 810, 1080], ['simple-1024', 1024, 768]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 2 }); const p = await c.newPage();
    await p.addInitScript(() => localStorage.setItem('ewave-studio2:visited', '1'));
    await p.goto('http://localhost:4173/studio2/'); await p.waitForTimeout(500);
    await p.getByRole('button', { name: /^Roll a song/ }).first().click(); await p.waitForTimeout(600);
    await p.getByRole('tab', { name: /FX/ }).first().click(); await p.waitForTimeout(300);
    await p.evaluate((PIC) => {
      const st = document.createElement('style');
      st.textContent = `
      .pv-page.pv-fx.pv-own { --pv-deck-h: 116px !important; --pv-edge: 12px !important; --pv-gap: 14px !important; padding-bottom: 146px !important; }
      .own-pv { display: flex !important; flex-direction: column; align-items: center; justify-content: flex-end; gap: 10px; }
      .am { display: flex; align-items: stretch; height: 88px; border-radius: 14px; overflow: hidden; background: linear-gradient(#c3e6fb, #93caf0); box-shadow: 0 6px 14px rgb(40 60 90 / .25); }
      .am-side { width: 112px; background: linear-gradient(#3d6f96, #2c5676); color: #eef8ff; display: flex; align-items: center; justify-content: center; font-size: 1.02rem; }
      .am-mid { flex: 1; display: flex; align-items: center; gap: 12px; padding: 0 16px; }
      .am-t { position: relative; flex: 1 1 0; max-width: 92px; height: 66px; border-radius: 14px; background: #fff; box-shadow: 0 4px 0 #a9bccf; display: flex; align-items: center; justify-content: center; }
      .am-t svg { width: 48px; height: 48px; opacity: .55; filter: saturate(.55); }
      .am-t.on { background: #fff7d8; box-shadow: inset 0 0 0 3px #0f8a5b, 0 1px 0 #a9bccf; transform: translateY(3px); }
      .am-t.on svg { opacity: 1; filter: none; }
      .am-t.on::after { content: ''; position: absolute; right: 7px; top: 7px; width: 9px; height: 9px; border-radius: 50%; background: #0f8a5b; }
      .am-st { width: 142px; flex: none; height: 44px; display: flex; align-items: flex-end; gap: 4px; margin-left: 6px; }
      .am-st i { flex: 1; border-radius: 4px 4px 2px 2px; background: rgb(44 86 118 / .22); }
      .am-st i.lit { background: #2c6fa8; }`;
      document.head.appendChild(st);
      const own = document.querySelector('.own-pv'); const deck = document.querySelector('.pv-fx > :last-child');
      const s = document.createElement('div'); s.className = 'am';
      s.innerHTML = `<span class="am-side">ambience</span><span class="am-mid">${Object.entries(PIC).map(([k, v]) => `<span class="am-t ${['Rain', 'Crickets'].includes(k) ? 'on' : ''}" title="${k}"><svg viewBox="0 0 50 50">${v}</svg></span>`).join('')}<span class="am-st">${Array.from({ length: 10 }, (_, i) => `<i class="${i < 4 ? 'lit' : ''}" style="height:${28 + i * 8}%"></i>`).join('')}</span></span>`;
      own.prepend(s); requestAnimationFrame(() => { s.style.width = deck.getBoundingClientRect().width + 'px'; });
    }, PIC);
    await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/${n}.png` }); await c.close();
  }
  await b.close();
})();
