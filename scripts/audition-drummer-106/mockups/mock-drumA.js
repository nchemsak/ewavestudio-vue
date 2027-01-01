(() => {
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const head = $('.ds-sound-head'), shelf = $('.ds-shelf');
const cap = (t, on) => `<button type="button" class="hw-cap hw-cap-sm ${on ? 'hw-down' : ''}" style="display:inline-flex;align-items:center;gap:7px;padding:5px 12px;font-size:12px;font-weight:700;${on ? 'color:var(--hw-led)' : ''}"><span class="hw-led" style="width:6px;height:6px;border-radius:50%;background:${on ? 'var(--hw-led)' : '#4a463f'};${on ? 'box-shadow:0 0 6px var(--hw-led)' : ''}"></span>${t}</button>`;
head.insertAdjacentHTML('beforeend', `<span style="margin-left:34px;display:inline-flex;align-items:center;gap:8px"><span style="font-size:10px;letter-spacing:.09em;opacity:.75">PLAYED BY</span>${cap('Machine', 0)}${cap('Drummer', 1)}</span>`);
const chipD = all('.ds-chip path').map((p) => p.getAttribute('d')); all('.dsl-screen path').forEach((p, i) => p.setAttribute('d', chipD[[0, 4, 12, 14][i]]));
all('.dsl-read').forEach((e, i) => { e.textContent = ['DRUMMER · 8 KICKS', 'DRUMMER · 21 SNARES', 'KIT · 180 MS', 'DRUMMER · 28 HATS'][i]; });
const val = all('.dsl-val'); val.forEach((v, i) => { v.firstChild.textContent = ['Kick', 'Snare', 'Shaker', 'Hat and ride'][i]; });
const k = all('.dsl-knobs')[0].children; const knob = (src, name, v) => { const c = src.cloneNode(true); $('i', c).textContent = name; $('b', c).textContent = v; c.style.minWidth = '74px'; return c; };
shelf.innerHTML = `<div style="display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:20px;align-items:center;width:100%;grid-column:1/-1">
<img style="height:112px;width:auto;justify-self:center" alt="">
<div><div style="display:flex;gap:12px;align-items:baseline;margin-bottom:8px"><h3 class="pt-title" style="margin:0">Drummer</h3><span style="font-size:11.5px;opacity:.75">Plays your pattern, and adds to it. The pads stay as you set them.</span></div>
<div style="background:#150d03;border-radius:6px;padding:10px 12px;box-shadow:inset 0 1px 4px #000"><svg viewBox="0 0 640 72" style="width:100%;height:78px;display:block">${[['KICK', 12, '#5b8cff', [0, 10], [2, 11]], ['SNARE', 36, '#4ade80', [4, 12], [3, 7, 9, 15]], ['HATS', 60, '#ff6b57', [0, 2, 4, 6, 8, 10, 12, 14], [13]]].map(([n, y, c, a, b]) => `<text x="0" y="${y + 4}" font-size="10" fill="#c9a35c" font-family="inherit">${n}</text>` + Array.from({ length: 16 }, (_, i) => { const x = 62 + i * 36; return a.includes(i) ? `<rect x="${x}" y="${y - 8}" width="28" height="16" rx="3" fill="${c}"/>` : b.includes(i) ? `<rect x="${x + 6}" y="${y - 4}" width="16" height="8" rx="3" fill="none" stroke="${c}" stroke-width="1.6"/>` : `<rect x="${x + 12}" y="${y - 1}" width="4" height="2" fill="#4a3a1c"/>`; }).join('')).join('')}</svg></div></div><div class="kn" style="display:flex;gap:14px;padding-right:8px"></div></div>`;
const pic = $('.ik-pick.on img, .ik-pick[aria-pressed=true] img') || all('.ik-pick').find((b) => /Drums/.test(b.textContent)).querySelector('img,svg'); const im = $('img', shelf);
if (pic && pic.tagName.toLowerCase() === 'img') im.src = pic.src; else if (pic) { const c = pic.cloneNode(true); c.style.cssText = 'height:112px;width:110px'; im.replaceWith(c); }
const box = $('.kn', shelf); [[k[2], 'Busy', '60%'], [k[1], 'Room', '45%'], [k[1], 'Grit', '30%'], [k[0], 'Behind', '4 ms']].forEach((a) => box.append(knob(...a)));
return shelf.className;
})()
