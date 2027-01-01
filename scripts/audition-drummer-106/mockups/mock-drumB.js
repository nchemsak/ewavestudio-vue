(() => {
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const kit = $('.ds-kit'), first = kit.children[0], hues = [222, 140, 75, 8, 20, 190]; const g = all('.ds-group')[1];
const chipD = all('.ds-chip path').map((p) => p.getAttribute('d')); all('.dsl-screen path').forEach((p, i) => p.setAttribute('d', chipD[[0, 4, 12, 14][i]]));
all('.dsl-read').forEach((e, i) => { e.textContent = ['BY HAND · 8 KICKS', 'BY HAND · 21 SNARES', 'KIT · 180 MS', 'BY HAND · 28 HATS'][i]; });
all('.dsl-val').forEach((v, i) => { v.firstChild.textContent = ['Real kick', 'Real snare', 'Shaker', 'Real hats'][i]; });
all('.ds-chip').forEach((c) => c.classList.remove('used'));
const caps = all('.ds-cap'), chips = all('.ds-chips')[1]; caps[1].textContent = 'Played by hand'; chips.style.cssText = 'display:grid;grid-template-columns:repeat(4,86px);gap:6px;align-items:center'; const made = ['Real kick', 'Real snare', 'Side stick', 'Real hats', 'Real ride', 'Real toms'].map((n, i) => { const c = all('.ds-chip')[[0, 4, 7, 13, 15, 9][i]].cloneNode(true); c.lastChild.textContent = n; c.classList.remove('row-start', 'pair-start', 'used'); c.style.gridColumn = 'auto'; if ([0, 1, 3].includes(i)) c.classList.add('used'); return c; }); chips.innerHTML = '';
made.slice(0, 3).forEach((c) => chips.append(c)); const k = all('.dsl-knobs')[0].children[2].cloneNode(true); $('i', k).textContent = 'Busy'; $('b', k).textContent = '60%'; k.style.gridRow = 'span 2'; chips.append(k); made.slice(3).forEach((c) => chips.append(c));
return 'ok';
})()
