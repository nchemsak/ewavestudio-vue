(async () => {
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const key = $('button[aria-label="The song\'s crash"]'); key.click(); await new Promise((r) => setTimeout(r, 600));
const win = $('.ck-win'), k2 = key.cloneNode(true); k2.innerHTML = '<svg viewBox="0 0 26 16" style="width:24px;height:15px"><path d="M2 14 L24 14 L24 2 Z" fill="currentColor"/></svg>'; key.parentElement.style.display = 'inline-flex'; key.after(k2); k2.style.marginLeft = '8px'; key.classList.remove('hw-down', 'on', 'open'); k2.classList.add('hw-down'); k2.style.color = 'var(--hw-led)';
$('.ck-title', win).textContent = 'Sweep'; $('.ck-where', win).textContent = 'Into 1 cell of the song';
const s = all('.ck-sound', win), third = s[1].cloneNode(true); s[1].after(third);
const P = ['M3 15 L57 15 L57 2 Z', 'M3 16 C30 16 44 10 57 2', 'M3 3 L57 3 L57 15 C50 15 30 14 3 3 Z']; [...s, third].forEach((b, i) => { b.lastChild.textContent = ['Wind', 'Climb', 'Thin'][i]; const p = $('path', b); p.setAttribute('d', P[i]); if (i === 1) { p.style.fill = 'none'; p.style.stroke = 'currentColor'; p.style.strokeWidth = 2.5; } });
all('.ck-word', win)[1].textContent = 'Length'; all('.ck-value', win)[1].textContent = '4 bars'; all('.ck-value', win)[0].textContent = '100%'; win.style.width = '480px';
const h = $('.ck-sounds', win); h.style.cssText = 'display:grid;grid-template-columns:repeat(3,92px);gap:8px'; all('.ck-sound', win).forEach((b) => { b.style.width = '92px'; $('svg', b).style.width = '56px'; }); win.style.width = '500px';
all('.mr-link').forEach((c, i) => { if (i === 3) { const m = document.createElement('span'); m.innerHTML = '<svg viewBox="0 0 26 16" style="width:15px;height:10px;display:block"><path d="M2 14 L24 14 L24 2 Z" fill="#fff"/></svg>'; m.style.cssText = 'position:absolute;left:4px;bottom:3px'; c.style.position = 'relative'; c.append(m); } });
return s.length + ' ' + all('.mr-link').length;
})()
