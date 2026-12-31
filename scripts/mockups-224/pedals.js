// The Pedals part with the patterns in its header (window.pedalLook('A'|'B', showing, own)); B: Song's | Just B, and a tab
// on each pedal that isn't as the song's
window.pedalLook = (look, now = 1, own = [1, 3], diff = ['reverb', 'delay']) => {
  const N = 'ABCDEF', tools = [...document.querySelectorAll('.pt-header-tools')].find((t) => t.querySelector('.own-pill')), pill = tools.querySelector('.own-pill');
  const s = document.head.appendChild(document.createElement('style'));
  s.textContent = `.mk-pats{display:flex;align-items:center;gap:6px;margin-right:14px}.mk-pats>span{font:700 11px var(--pt-font);letter-spacing:.09em;opacity:.8;margin-right:5px}
    .mk-p{position:relative;width:30px;height:24px;border:0;border-radius:6px;font:800 12px var(--pt-font);color:#fff;background:linear-gradient(color-mix(in oklab,var(--c),#000 42%),color-mix(in oklab,var(--c),#000 56%));box-shadow:0 2px 0 #0009,inset 0 1px 0 #ffffff26}
    .mk-p.on{background:linear-gradient(var(--c),color-mix(in oklab,var(--c),#000 14%));color:#17140f;box-shadow:0 1px 0 #0009,0 0 12px color-mix(in oklab,var(--c),transparent 45%)}
    .mk-p.own::after{content:"";position:absolute;top:-4px;left:-4px;width:9px;height:9px;border-radius:50%;background:var(--c);box-shadow:0 0 0 2px #1d1b18}
    .mk-seg{display:flex;padding:2px;gap:2px;border-radius:8px;background:#0b0a08;margin-right:12px}.mk-seg b{padding:4px 10px;border-radius:6px;font:700 11px var(--pt-font);letter-spacing:.04em;color:#b9ad97}.mk-seg b.on{background:color-mix(in oklab,var(--c),#000 60%);color:var(--c);box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--c),#000 25%)}
    .mk-tag{position:absolute;left:50%;transform:translateX(-50%);bottom:-31px;height:22px;padding:4px 10px;border-radius:6px;white-space:nowrap;background:var(--c);color:#17140f;font:800 11px var(--pt-font);z-index:0}`;
  const w = document.createElement('div'); w.className = 'mk-pats'; w.innerHTML = '<span>PATTERN</span>' + [...N].map((n, i) => `<button class="mk-p${i === now ? ' on' : ''}${own.includes(i) ? ' own' : ''}" style="--c:var(--slot-${i})">${n}</button>`).join(''); tools.prepend(w); tools.style.display = 'flex'; tools.style.alignItems = 'center';
  if (look === 'B') { const g = document.createElement('div'); g.className = 'mk-seg'; g.style.setProperty('--c', `var(--slot-${now})`); const o = own.includes(now); g.innerHTML = `<b class="${o ? '' : 'on'}">SONG'S</b><b class="${o ? 'on' : ''}">JUST ${N[now]}</b>`; pill.replaceWith(g);
    if (o) for (const d of diff) { const e = document.querySelector('.' + d + '-pedal')?.closest('.knob-group'); if (e) { e.style.position = 'relative'; e.style.overflow = 'visible'; e.insertAdjacentHTML('beforeend', `<span class="mk-tag" style="--c:var(--slot-${now})">not the song's</span>`); } } }
};
