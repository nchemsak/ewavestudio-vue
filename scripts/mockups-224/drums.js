// The Simple view's Drums pads three ways, over the built app (window.drumLook('A'|'B'|'C')). --h: the drum's own hue
window.drumLook = (look) => {
  const C = '.pv .pl-drums .pl-drow', css = {
    // the unlit pads in a pale shade of their drum, the beats a shade deeper
    tint: `${C} .pl-dcell:not(.on){background:linear-gradient(#fff8,#fff0),hsl(var(--h) 62% 91%)!important;border-color:hsl(var(--h) 34% 68%)!important;box-shadow:0 3px 0 hsl(var(--h) 30% 70%)!important}
      ${C} .pl-dcell.beat:not(.on){background:linear-gradient(#fff6,#fff0),hsl(var(--h) 52% 82%)!important;border-color:hsl(var(--h) 36% 48%)!important;box-shadow:0 3px 0 hsl(var(--h) 34% 50%)!important}
      ${C} .pl-dcell .pl-dnum{color:hsl(var(--h) 45% 28%)!important}${C} .pl-dcell.on .pl-dnum{color:inherit!important}`,
    // A: each drum on a panel of its colour, a wider gap between, the unlit pads in a pale shade of it
    A: `.pv .pl-drums.pl-drums{gap:14px!important}${C}{background:hsl(var(--h) 70% 86%);border-radius:14px;padding:7px 7px 9px;box-shadow:inset 0 0 0 2px hsl(var(--h) 45% 66%)}
      ${C} .pl-dhead{background:transparent!important;border-color:transparent!important;box-shadow:none!important}${C} .pl-dname{font-size:19px!important;color:hsl(var(--h) 80% 24%)!important}
      ${C}.picked{box-shadow:inset 0 0 0 3px hsl(var(--h) 72% 40%)}`,
    // B: the name a solid block of the drum's colour, the pads tinted, a line's gap between
    B: `.pv .pl-drums.pl-drums{gap:20px!important}${C} .pl-dhead{background:hsl(var(--h) 66% 40%)!important;border:0!important;border-radius:12px!important;box-shadow:0 3px 0 hsl(var(--h) 66% 26%)!important}
      ${C} .pl-dname{font-size:19px!important;color:#fff!important}${C} .pl-dled i{background:#fff!important;box-shadow:0 0 0 3px #fff4!important}${C} .pl-dhead .pl-dlevel{--stair-on:#fff!important;--stair-off:#ffffff4d!important}
      ${C}.picked .pl-dhead{box-shadow:0 3px 0 hsl(var(--h) 66% 26%),0 0 0 3px #2b2541!important}`,
    // C: the drum picked is large, the other three are thin strips (a tap opens one)
    C: `.pv .pl-drums.pl-drums{gap:12px!important;grid-template-rows:none!important;display:flex!important;flex-direction:column}${C}{flex:1 1 0;background:hsl(var(--h) 70% 88%);border-radius:14px;padding:7px 7px 9px}
      ${C}:not(.picked){grid-template-columns:110px repeat(16,minmax(0,1fr))!important;grid-template-rows:minmax(0,1fr)!important;gap:3px!important}${C}:not(.picked) .pl-dhead{grid-row:1!important;grid-template-rows:1fr!important}
      ${C}:not(.picked) .pl-dlevel,${C}:not(.picked) .pl-dnum{display:none!important}${C}:not(.picked) .pl-dcell{border-radius:5px!important}
      ${C}.picked{flex:3.600 1 0;box-shadow:inset 0 0 0 3px hsl(var(--h) 72% 40%)}${C} .pl-dhead{background:transparent!important;border-color:transparent!important;box-shadow:none!important}${C} .pl-dname{font-size:18px!important;color:hsl(var(--h) 80% 24%)!important}`,
  };
  const s = document.getElementById('mk') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'mk' }));
  s.textContent = css.tint + css[look];
};
