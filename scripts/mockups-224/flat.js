// A flat theme, drawn over the built app: every gradient becomes one colour, every shadow and glow goes, corners get
// small, greys snap to a few steps. window.flatLook('ink' | 'paper'): dark, or light (the greys turned over)
window.flatLook = (look) => {
  const paper = look === 'paper';
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true }), memo = {};
  const rgba = (c) => { if (memo[c]) return memo[c]; g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return (memo[c] = [d[0], d[1], d[2], d[3] / 255]); };
  const ACC = '#ff6a2b', violet = (c) => { const [h, s, , d] = hsl(c); return d > .3 && h > 262 && h < 300 && s > .5; };
  const hsl = ([r, G, b]) => { r /= 255; G /= 255; b /= 255; const x = Math.max(r, G, b), n = Math.min(r, G, b), l = (x + n) / 2, d = x - n; let h = 0; if (d) { h = x === r ? ((G - b) / d + 6) % 6 : x === G ? (b - r) / d + 2 : (r - G) / d + 4; } return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, d]; };
  const STEPS = paper ? [[.075, '#d6d8da'], [.115, '#e9eaeb'], [.16, '#f7f7f7'], [.24, '#ffffff'], [.42, '#d4d6d9'], [.62, '#9a9ea4']] : [[.075, '#101214'], [.115, '#181b1e'], [.16, '#1f2327'], [.24, '#2b3036'], [.42, '#3d444c'], [.62, '#6b747e']];
  const back = (c) => { const [r, G, b, a] = c; if (a < .02) return null; const [h, s, l, d] = hsl(c); if (d < .13) { if (a < .3) return paper ? `rgb(0 0 0 / ${a * .55})` : `rgb(255 255 255 / ${a * .6})`; for (const [t, v] of STEPS) if (l <= t) return v; return paper ? '#24282c' : '#e8eaec'; }
    if (l < .3 && a > .4) return paper ? `hsl(${h} 60% 84%)` : `hsl(${h} 45% 24%)`; return `hsl(${h} ${Math.min(90, s * 100)}% ${Math.round((paper ? Math.min(.56, l) : l) * 100)}% / ${a})`; };
  const ink = (c) => { const [h, s, l, d] = hsl(c); if (c[3] < .05) return null; if (d < .16) return paper ? (l > .8 ? '#1b1e21' : l > .45 ? '#565c63' : l > .2 ? '#7d838a' : '#ffffff') : (l > .8 ? '#f2f4f5' : l > .45 ? '#aab1b8' : null);
    return paper && l > .42 ? `hsl(${h} ${Math.min(85, s * 100)}% 31%)` : null; };
  const stops = (bi) => { const m = bi.match(/(rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})/gi); if (!m) return null; const cs = m.map(rgba).filter((c) => c[3] > .25); if (!cs.length) return null; return [0, 1, 2].map((k) => cs.reduce((s, c) => s + c[k], 0) / cs.length).concat(1); };
  const jobs = [], css = []; let n = 0;
  for (const e of document.querySelectorAll('body, body *')) {
    if (['SCRIPT', 'STYLE', 'CANVAS'].includes(e.tagName)) continue; const svg = e.namespaceURI.includes('svg'); if (svg && e.closest('[viewBox="0 0 120 80"], .mpic, [class*=logo], [class*=dice], [viewBox="0 0 98 40"], [class*=cord]')) continue;
    for (const ps of svg ? [''] : ['', '::before', '::after']) { const s = getComputedStyle(e, ps || undefined); if (ps && (s.content === 'none' || s.content === 'normal')) continue; const o = {};
      if (svg) { for (const k of ['fill', 'stroke']) if (s[k] && !/none|url/.test(s[k])) { const c = rgba(s[k]), v = hsl(c); if (paper && v[2] > .7 && c[3] > .05) o[k] = v[3] < .2 || v[1] < .3 ? '#565c63' : `hsl(${v[0]} 65% 45%)`; else if (paper && v[3] < .16 && v[2] > .5 && c[3] > .05) o[k] = '#565c63'; else if (paper && v[3] < .1 && v[2] < .25 && k === 'fill' && c[3] > .5) o[k] = '#d4d6d9'; } for (const k of ['fill', 'stroke']) if (s[k] && !/none|url/.test(s[k]) && violet(rgba(s[k])) ) o[k] = ACC; if (s.filter !== 'none') o.filter = 'none'; }
      else { const bi = s.backgroundImage, bc = rgba(s.backgroundColor); let c = null; if (/gradient/.test(bi)) { c = stops(bi) || bc; if (/repeating|dots/.test(bi)) c = bc; o['background-image'] = 'none'; } else c = bc; const chip = e.matches('.mr-slot, [class*=slot]') && !ps; let b = violet(c) && !chip ? ACC : back(c); if (chip && paper && hsl(c)[3] > .1) { const q = hsl(c); b = e.classList.contains('on') || e.getAttribute('aria-pressed') === 'true' ? `hsl(${q[0]} 88% 62%)` : `hsl(${q[0]} 68% 82%)`; } if (b) o['background-color'] = b;
        const t = ink(rgba(s.color)); if (t) o.color = t; if (b === ACC) o.color = '#1b1108'; else if (chip && paper) o.color = '#1b1e21';
        const ring = /inset 0px 0px 0px|(?:^|, )rgba?\([^)]*\) 0px 0px 0px [1-9]/.test(s.boxShadow); if (s.boxShadow !== 'none') o['box-shadow'] = 'none'; if (s.textShadow !== 'none') o['text-shadow'] = 'none'; if (/drop-shadow|blur/.test(s.filter)) o.filter = 'none';
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s[`border${side}Width`]) > 0) { const q = rgba(s[`border${side}Color`]), v = hsl(q); if (q[3] > .02 && v[3] < .16) o[`border-${side.toLowerCase()}-color`] = paper ? '#c9ccd0' : '#343a41'; }
        const rad = parseFloat(s.borderTopLeftRadius); if (rad > 3 && rad < 26 && !/%/.test(s.borderTopLeftRadius)) o['border-radius'] = (rad > 11 ? 5 : 3) + 'px'; }
      if (Object.keys(o).length) { if (ps) { e.dataset.fl ??= ++n; css.push(`[data-fl="${e.dataset.fl}"]${ps}{${Object.entries(o).map(([k, v]) => `${k}:${v}!important`).join(';')}}`); } else jobs.push([e, o]); } } }
  for (const [e, o] of jobs) for (const k in o) e.style.setProperty(k, o[k], 'important');
  if (paper) document.querySelectorAll('.mr canvas, [class*=scope] canvas, [class*=spec] canvas, [class*=monitor] canvas').forEach((c) => c.style.setProperty('filter', 'invert(1) hue-rotate(180deg) brightness(1.06)', 'important'));
  const s = document.head.appendChild(document.createElement('style')); s.textContent = css.join('\n') + `*{transition:none!important}.parts-sand,.cast,.cord-shine,.cord-soft,.cord-edge,.cord-gleam,.cord-grip{display:none!important}.cord-body{stroke:${ACC}!important}.cord-mould,.cord-metal{fill:${paper ? '#24282c' : '#e8eaec'}!important}body{background:${paper ? '#dfe1e3' : '#0b0d0e'}!important}`;
  document.body.style.setProperty('background', paper ? '#dfe1e3' : '#0b0d0e', 'important');
};
