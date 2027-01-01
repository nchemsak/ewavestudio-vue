(async () => {
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
$('button[aria-label="The song\'s crash"]').click(); await new Promise((r) => setTimeout(r, 600)); const win = $('.ck-win');
$('.ck-title', win).textContent = 'Crash'; const row = document.createElement('div'); row.style.cssText = 'grid-column:1/-1;flex-basis:100%;display:flex;align-items:center;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid #0006';
const proto = all('.ck-sound', win); row.innerHTML = '<span style="font-size:11px;letter-spacing:.06em;opacity:.8;margin-right:2px">Into it</span>';
['None', 'Wind', 'Climb', 'Thin'].forEach((n, i) => { const b = proto[i === 1 ? 0 : 1].cloneNode(true); $('svg', b).remove(); b.lastChild.textContent = n; b.style.cssText = 'min-height:30px;height:30px;padding:4px 10px;flex:1'; row.append(b); });
win.append(row); return getComputedStyle(win).display;
})()
