// The Simple view's Mod page three ways, drawn over the built app (window.modLook('A'|'B'|'C'))
window.modLook = (look) => {
  const W = { // what each does to a wave: a small picture, not a dial (viewBox 0 0 90 44)
    pitch: '<path d="M4 22c3-14 6-14 9 0s6 14 9 0 5-14 8 0 5 14 7 0 4-14 6 0 4 14 5.500 0 3.500-14 5 0 4 14 5.500 0 5-14 8 0 6 14 9 0 7-14 10 0"/><path class="a" d="M70 8l6-6 6 6M76 2v11M12 36l6 6 6-6M18 42V31"/>',
    filter: '<path d="M4 14h34c10 0 11-10 17-10s7 34 31 36"/><path class="a" d="M38 34h-14m5-5-5 5 5 5M62 34" /><path class="a dash" d="M4 14h12c8 0 9-10 15-10s7 34 26 36" />',
    pwm: '<path d="M4 38V8h20v30h8V8h14v30h14V8h8v30h18"/><path class="a" d="M10 22h8M37 22h5" />',
    amp: '<path d="M6 25v-6M14 31V13M22 37V7M30 40V4M38 37V7M46 31V13M54 25v-6M62 31V13M70 37V7M78 40V4M86 37V7"/>',
    fm: '<path d="M4 22c2-12 4-12 6 0s4 16 6 0 2-20 4 0 3 8 5 0 3-20 5 0 3 22 5 0 3-8 5 0 3 20 5 0 3-22 5 0 3 8 5 0 3-18 5 0 3 16 5 0 3-10 5 0 3 14 5 0 3-8 6 0"/>',
  };
  const NAME = { pitch: ['Pitch', 'slides up and down'], filter: ['Filter', 'darker, brighter'], pwm: ['Pulse', 'thinner, fatter'], amp: ['Level', 'louder, softer'], fm: ['FM', 'more metal'] };
  document.querySelectorAll('.lt-tile').forEach((t) => { const k = t.dataset.target; t.querySelector('svg').outerHTML = `<svg class="mv" viewBox="0 0 90 44" aria-hidden="true">${W[k]}</svg>`; const v = t.querySelector('.lt-val'); if (look === 'A') v.textContent = t.classList.contains('idle') ? v.textContent : NAME[k][1]; });
  const cap = document.querySelector('.lt-cap'); cap.textContent = look === 'C' ? 'Moves' : 'What it moves';
  const css = {
    all: `.lt .mv{fill:none;stroke:currentColor;stroke-width:3.200;stroke-linecap:round;stroke-linejoin:round;height:auto;width:100%;max-height:48px;opacity:.72}
      .lt .mv .a{stroke:var(--amb);stroke-width:2.800}.lt .mv .dash{stroke-dasharray:1 5.500;opacity:.75}.lt-tile.on .mv{opacity:1}
      .lt-tile.idle:not(.on)>*{opacity:.45}.lt-tile .lt-val{font-size:12px}
      .pv-mod .noise-ribbon{border-radius:14px 0 0 14px}`,
    // A: the same rows, evened out: the LFO shorter, Noise taller with the LFO's sizes
    A: `.pv-page.pv-mod{grid-template-rows:minmax(0,1.420fr) minmax(0,1fr)!important}
      .pv-page.pv-mod .lv-main{grid-template-rows:minmax(0,1fr) 116px!important}
      .lt{container:none!important}.lt-tile{grid-template-rows:auto 40px auto!important;padding:8px 10px!important;align-content:center;gap:5px!important}
      .pv-page.pv-mod .lfo-row{grid-template-columns:auto auto;align-items:center}.pv-mod .lv-side{width:112px}.pv-mod .lk-keys{grid-template-columns:1fr 1fr!important}
      .pv-mod .lv-side .pill-switch{min-width:0!important;padding-left:8px!important;padding-right:8px!important}`,
    // B: side by side, half each
    B: `.pv-page.pv-mod{grid-template-columns:minmax(0,1.060fr) minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr)!important}
      .pv-page.pv-mod .lv-main{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr) auto auto!important;grid-template-areas:"screen" "controls" "tiles"!important}
      .pv-page.pv-mod .lfo-row{display:flex!important;flex-flow:row nowrap!important;align-items:center;justify-content:center;gap:18px!important}.pv-mod .lv-side{width:168px}
      .lt{container:none!important}.lt-tiles{gap:6px!important}.lt-tile{grid-template-rows:auto 38px!important;align-content:center;gap:6px!important;padding:12px 6px!important}.lt-tile .lt-val{display:none}.lt-tile b{font-size:16px!important}`,
    x: `.lt-tiles{grid-template-columns:repeat(6,1fr)!important}.lt-tile{grid-column:span 2;grid-template-columns:52px 1fr;grid-template-rows:auto auto!important;justify-items:start!important;column-gap:10px!important;row-gap:0!important;padding:9px 12px!important}
      .lt-tile:nth-child(n+4){grid-column:span 3}.lt-tile .mv{grid-area:1/1/3/2}.lt-tile b{align-self:end;font-size:16px!important}.lt-tile .lt-val{align-self:start;font-size:11px!important;white-space:normal!important;text-align:left}
      .lt-tile:nth-child(-n+3){grid-template-columns:1fr!important;justify-items:center!important}.lt-tile:nth-child(-n+3) .mv{grid-area:auto;max-height:34px}.lt-tile:nth-child(-n+3) .lt-val{text-align:center}`,
    // C: the movers a switch under the wave (one row of plain keys); the LFO and Noise the same height
    C: `.pv-page.pv-mod{grid-template-rows:minmax(0,1fr) minmax(0,1fr)!important}
      .pv-page.pv-mod .lv-main{grid-template-rows:minmax(0,1fr) 56px!important}
      .lt{container:none!important;grid-template-columns:auto 1fr;grid-template-rows:1fr!important;align-items:center}.lt-tile{grid-template-columns:42px auto;grid-template-rows:1fr!important;justify-content:center;padding:0 14px!important;column-gap:8px!important;height:56px}
      .lt-tile .lt-val{display:none}.lt-cap{padding-right:6px}.lt-tile b{font-size:17px!important}
      .pv-page.pv-mod .lfo-row{grid-template-columns:auto auto;align-items:center}.pv-mod .lv-side{width:112px}`,
  };
  const noise = { // Noise the LFO's size: knobs as large, its six keys filling what's left
    A: `.pv-page.pv-mod .module.noise .knob-wrapper.knob-wrapper{width:88px!important;min-width:88px}.pv-mod .noise-main{display:grid!important;grid-template-columns:auto minmax(0,1fr);gap:22px!important;align-items:center;height:100%;padding:0 12px 0 0}
      .pv-mod .controls-row{gap:16px!important}`, };
  noise.C = noise.A;
  noise.B = `.pv-mod .module.noise .pt-card{padding:8px 12px!important;justify-content:flex-start!important}.pv-mod .module.noise .controls-row{height:120px;align-items:center}.pv-page.pv-mod .module.noise .knob-wrapper.knob-wrapper{width:88px!important;min-width:88px}.pv-mod .noise-main{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:6px!important;align-content:start}.pv-mod .controls-row{justify-content:center!important;gap:14px!important}`;
  const both = `.nscreen{border:1px solid #b9b3a8;border-radius:10px;background:#fffef9;overflow:hidden}.nscreen svg{display:block;width:100%;height:100%}.pv-mod .mask-col .nscreen{height:86px;margin-bottom:10px}${''}.pv-mod .noise-main>.nscreen{height:338px;width:100%}.pv-mod .mask-stack{display:grid!important;gap:10px!important;width:100%}.pv-mod .mask-col{width:100%!important;max-width:none!important;flex:1}.pv-mod .mask-col .pt-section-title{display:block!important;visibility:visible!important;font:700 12px var(--pt-font);letter-spacing:.1em;text-transform:uppercase;text-align:left;margin:0 0 8px;opacity:.8}
    .pv-mod .mask-col .pt-btn-group{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px!important;width:100%}.pv-mod .mask-col .pt-btn{min-height:${look === 'B' ? 44 : look === 'A' ? 46 : 58}px!important;font-size:15px!important;width:100%!important;max-width:none!important}`;
  // Noise's own screen: grain where a pad has noise, the sixteen pads along its foot
  const col = document.querySelector('.pv-mod .mask-col'), main = document.querySelector('.pv-mod .noise-main');
  if (col && look !== 'C') { const on = [2, 6, 10, 14], w = 480, h = look === 'B' ? 270 : 92; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; let d = '';
    for (const i of on) for (let k = 0; k < 150; k++) { const x = i * 30 + 3 + (rnd() ** 1.7) * 27, y = (h - 18) / 2, a = y * .86 * Math.exp(-(x - i * 30) / 15); d += `M${x.toFixed(1)} ${(y - a * rnd()).toFixed(1)}V${(y + a * rnd()).toFixed(1)}`; }
    const pads = Array.from({ length: 16 }, (_, i) => `<rect x="${i * 30 + 2}" y="${h - 14}" width="26" height="10" rx="2" fill="${on.includes(i) ? '#5b4a7d' : '#d9d6d2'}"/>`).join('');
    const scr = document.createElement('div'); scr.className = 'nscreen'; scr.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${[4, 8, 12].map((i) => `<path d="M${i * 30} 0V${h}" stroke="#e4dfd6"/>`).join('')}<path d="${d}" stroke="#5b4a7d" stroke-width="1.100" opacity=".85"/>${pads}</svg>`;
    if (look === 'B') main.prepend(scr); else col.prepend(scr); }
  const s = document.getElementById('mk') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'mk' }));
  s.textContent = css.all + css[look] + noise[look] + both;
};
