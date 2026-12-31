// build-plugins/flatTheme.js
// The flat theme (item 103: solid colours, thin lines, small corners, nothing raised or glowing), written
// from the app's own rules as they're built, `npm run dev` included. After every rule with a shadow, a
// gradient or a round corner comes its flat twin, for <html class="theme-flat"> alone:
// - a shadow keeps only what says something: a ring round what's chosen, picked, queued or focused, a
//   coloured stripe down or along an edge. A lift, a lip, a shine or a glow goes;
// - a gradient that shades a surface is the colour half way between its ends; a white or black shine is
//   gone; one that draws a picture (hard edges: a grid, a screw, a level) or fades a colour out stays;
// - a corner over 3 px is 3 px, over 11 px 5 px; a circle and a pill stay round.
// The twin weighs what its rule does (`:where` weighs nothing) and stands right after it, so a rule that
// wins over it still wins. The theme's colours are in _themes.scss and _hardware.scss, what's its own in
// _flat.scss. A rule with the comment "flat: keep" gets no twin. Tested in src/lib/flatTheme.test.ts.

/** `value`'s parts, split at `sep` outside brackets */
export function split(value, sep = ',') {
    const out = [];
    let depth = 0, part = '';
    for (const ch of value) {
        if (ch === '(') depth++;
        if (ch === ')') depth--;
        if (ch === sep && !depth) { out.push(part.trim()); part = ''; } else part += ch;
    }
    out.push(part.trim());
    return out.filter(Boolean);
}

const LENGTH = /^(-?[\d.]+(px|rem|em|%)?|0|(calc|min|max|clamp)\(.*\)|var\(--(cap-travel|qt-soft)\))$/;
/** White, black or nothing at all, see-through: a shine or a shade, not a colour */
const isShade = (c) => /^(transparent|rgba?\(\s*(0[\s,]+0[\s,]+0|255[\s,]+255[\s,]+255)\s*[,/]\s*[\d.]+%?\s*\)|#(000|fff)[0-9a-f]|#(000000|ffffff)[0-9a-f]{2}|rgb\((0 0 0|255 255 255)\)|oklch\((0|100)% 0 0( \/ [\d.]+)?\))$/i.test(c.trim());

/** A box-shadow without its depth and glow */
export function flatShadow(value) {
    if (!/\d/.test(value)) return value;
    const kept = split(value).filter((layer) => {
        if (/^var\(/.test(layer)) return true; // (a named one: _flat.scss says what it is)
        const words = split(layer, ' '), inset = words.includes('inset');
        const at = words.filter((w) => LENGTH.test(w)).map((w) => (/^-?[\d.]/.test(w) ? parseFloat(w) : 2));
        const colour = words.filter((w) => w !== 'inset' && !LENGTH.test(w)).join(' ');
        const [x = 0, y = 0, blur = 0] = at;
        if (blur) return false;
        if (!x && !y) return true;                  // a ring
        return inset && !isShade(colour);           // a stripe in a colour along an edge
    });
    return kept.join(', ') || 'none';
}

/** A gradient's stops: each [its colour, where], without its direction or shape */
function stops(gradient) {
    const args = split(gradient.slice(gradient.indexOf('(') + 1, gradient.lastIndexOf(')')));
    if (/^(to |-?[\d.]+(deg|turn|rad)|circle|ellipse|at |closest|farthest|-?[\d.]+(px|%)? )/.test(args[0]) || /\bat\b/.test(args[0])) args.shift();
    return args.map((a) => { const w = split(a, ' '); const at = w.filter((x) => LENGTH.test(x)); return { colour: w.filter((x) => !LENGTH.test(x)).join(' '), at }; });
}

/** One layer of a background, flat: a string, or '' for one that goes */
function flatLayer(layer) {
    const m = layer.match(/^((repeating-)?(linear|radial|conic)-gradient\()/);
    if (!m) return layer;
    let depth = 0, end = 0;
    for (let i = 0; i < layer.length; i++) { if (layer[i] === '(') depth++; if (layer[i] === ')' && !--depth) { end = i + 1; break; } }
    const gradient = layer.slice(0, end), rest = layer.slice(end), s = stops(gradient);
    const px = /px/.test(gradient.replace(/^[^,]*at[^,]*,/, ''));
    if (s.every((x) => isShade(x.colour)) && (m[2] || !px)) return ''; // (with px and no repeat: a grid's lines)
    if (m[2] || m[3] === 'conic') return layer;
    const hard = px || s.some((x, i) => x.at.length > 1 || (i && x.at[0] !== undefined && x.at[0] === s[i - 1].at.at(-1)) || (i === s.length - 1 && x.at[0] === '0'));
    if (hard || s.some((x) => x.colour === 'transparent' || /\/\s*[\d.]*\s*\)|\/\s*0?\.\d+\)|transparent (?!0%)\d/.test(x.colour) && !/\/\s*0?\.9\d*\)/.test(x.colour))) return layer;
    const [a, b] = [s[0].colour, s.at(-1).colour], flat = a === b ? a : `color-mix(in oklab, ${a}, ${b})`;
    return `linear-gradient(${flat} 0 0)${rest}`;
}

/** A background without its shading */
export function flatBackground(value) {
    if (!/gradient\(/.test(value)) return value;
    const kept = split(value).map(flatLayer).filter(Boolean);
    return kept.join(', ') || 'none';
}

/** A corner, small */
export const flatRadius = (value) => value.replace(/(^|[\s(])(-?[\d.]+)(px|rem)/g, (all, before, n, unit) => {
    const size = parseFloat(n) * (unit === 'rem' ? 16 : 1);
    return size <= 3 || size > 26 ? all : `${before}${size > 11 ? 5 : 3}px`;
});

/** A filter without its drop-shadows (a 1 px one is a line round something: it stays) */
export const flatFilter = (value) => split(value, ' ').filter((f) => !/^drop-shadow/.test(f) || /^drop-shadow\(0(px)? 0(px)? 1px/.test(f)).join(' ') || 'none';

const FLAT = {
    'box-shadow': flatShadow, 'text-shadow': (v) => (/^(none|0 0 #0000)$/.test(v) ? v : 'none'), filter: flatFilter,
    background: flatBackground, 'background-image': flatBackground,
};
const flatten = (prop, value) => (FLAT[prop] ? FLAT[prop](value) : /^border(-\w+)*-radius$/.test(prop) ? flatRadius(value) : value);

/** `selector`, only under the flat theme, weighing no more: before a pseudo-element, which must come last,
    inside a scoped style's :deep() too */
export function underFlat(selector) {
    const deep = selector.match(/^(.*?:deep\()(.*)\)$/s);
    if (deep) return `${deep[1]}${split(deep[2]).map(underFlat).join(', ')})`;
    const pseudo = selector.match(/(::?(before|after)|::[\w-]+(\([^)]*\))?)$/);
    const at = pseudo ? selector.length - pseudo[0].length : selector.length;
    return `${selector.slice(0, at)}:where(.theme-flat *)${selector.slice(at)}`;
}

/** Another theme's own rule (`html:not(.theme-sunrise)` is everyone's) */
const othersOwn = (selector) => /\.theme-(?!flat)/.test(selector.replace(/:not\([^)]*\)/g, ''));

export function flatTheme() {
    return {
        postcssPlugin: 'flat-theme',
        OnceExit(root) {
            root.walkRules((rule) => {
                if (/keyframes$/.test(rule.parent?.name ?? '') || /\.theme-flat/.test(rule.selector)) return;
                if (rule.some((n) => n.type === 'comment' && /flat: keep/.test(n.text))) return;
                const selectors = rule.selectors.filter((s) => !othersOwn(s) && !/^(:root|html|\*)$/.test(s));
                // (one a later line of the rule sets again says nothing; one set in part again, `background`
                // before `background-size`, takes those lines along)
                const all = rule.nodes.filter((n) => n.type === 'decl'), decls = [];
                all.forEach((d, i) => {
                    const value = flatten(d.prop, d.value), later = all.slice(i + 1);
                    const again = later.some((l) => l.prop === d.prop || (l.prop === 'background' && d.prop === 'background-image'));
                    const part = !again && decls.some((x) => d.prop.startsWith(`${x.prop}-`) || (x.prop === 'border-radius' && /^border-.*-radius$/.test(d.prop)));
                    if (!again && value !== d.value || part) decls.push(d.clone({ value }));
                });
                if (!selectors.length || !decls.length) return;
                const twin = rule.clone({ nodes: [], selector: selectors.map(underFlat).join(', ') });
                twin.append(decls);
                rule.after(twin);
            });
        },
    };
}
flatTheme.postcss = true;
