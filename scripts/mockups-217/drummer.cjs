// The Drums' picture, today's drummer with natural sleeves and cymbal stands: three variations, in the
// picture's own frame (viewBox 0 -2 120 84). An arm is a thick line with an outline (limb()), so a sleeve and
// the arm in it bend together. `node drummer.cjs OUT.html` writes a sheet of them at the sizes they're used at.
const INK = '#2b2541', SKIN = '#ffcfa6';
/** A thick line with an outline: an arm, a sleeve, a stand's pole */
const limb = (d, w, fill, sw = 1.6, cap = 'round') => `<path d="${d}" style="fill:none;stroke:${INK};stroke-width:${w + 2 * sw};stroke-linecap:${cap}"/><path d="${d}" style="fill:none;stroke:${fill};stroke-width:${w};stroke-linecap:${cap}"/>`;
const both = (f) => f(1) + f(-1);
/** x, `s` 1 the left side (as seen), -1 the right */
const X = (s, x) => 60 - s * x;

const face = `<path class="skin" d="M50 15 C50 7 54 4.4 60 4.4 C66 4.4 70 7 70 15 C70 22 66 26.4 60 26.4 C54 26.4 50 22 50 15 Z" style="fill:${SKIN}"/>
<circle cx="49.6" cy="16.4" r="2.2" style="fill:${SKIN}"/><circle cx="70.4" cy="16.4" r="2.2" style="fill:${SKIN}"/>
<path d="M50 15 C50 7 54 4.4 60 4.4 C66 4.4 70 7 70 15 C70 22 66 26.4 60 26.4 C54 26.4 50 22 50 15 Z" style="fill:${SKIN}"/>
<path d="M49.6 14 C48.6 5 53.6 1.4 60 1.4 C66.4 1.4 71.4 5 70.4 14 C68.6 11.4 67.6 9 66 7.8 C62 9.2 57 9 54.6 7.8 C52.6 9.4 51.2 11.4 49.6 14 Z" style="fill:#6b4226"/>
<path d="M53 14.2 L56.8 15.6 L53.2 16.8 M67 14.2 L63.2 15.6 L66.8 16.8" style="fill:none"/>
<path d="M55.6 18.6 C57.6 17.8 62.4 17.8 64.4 18.6 C64.8 22.4 62.8 24.4 60 24.4 C57.2 24.4 55.2 22.4 55.6 18.6 Z" style="fill:#8e2230"/>
<path d="M57.6 23 C58.6 21.6 61.4 21.6 62.4 23 C61.4 24.2 58.6 24.2 57.6 23 Z" style="fill:#f28b8b;stroke:none"/>`;
const stick = (s, x, y, a, len = 26) => `<g transform="rotate(${s * a} ${X(s, x)} ${y})"><rect x="${X(s, x) - len / 2}" y="${y - 1.45}" width="${len}" height="2.9" rx="1.4" style="fill:#efcb91"/></g>`;
const hand = (s, x, y) => `<circle cx="${X(s, x)}" cy="${y}" r="3.2" style="fill:${SKIN}"/>`;
/** The kick, as today's */
const kick = `<circle cx="60" cy="58" r="21.4" style="fill:#f3e7c4"/><circle cx="60" cy="58" r="17.8" style="fill:#fbf8ef"/><circle cx="53.4" cy="64.6" r="3.8" style="fill:${INK}"/>
<path d="M47 50 A15.6 15.6 0 0 1 60 42.6" style="fill:none;stroke:#fff;stroke-width:2.6"/><path d="M43 74.4 L39 79.4 H44.6 L47.4 76.6 Z M77 74.4 L81 79.4 H75.4 L72.6 76.6 Z" style="fill:#cfd5e2"/>`;
/** A cymbal at x, y from the middle, tilted, on a stand: a pole, three legs, its wing nut */
const cymbal = (s, x, y, tilt, { rx = 18, foot = x, spread = 8, boom = false } = {}) => {
	const cx = X(s, x), fx = X(s, foot), chrome = '#cfd5e2';
	const pole = boom ? `M${cx} ${y} L${fx} ${y + 11} L${fx} 78` : `M${cx} ${y} L${fx} 78`;
	return limb(`M${fx} 71 L${fx - spread} 79 M${fx} 71 L${fx + spread} 79`, 1.5, chrome, 1.1) + limb(pole, 1.8, chrome, 1.2)
		+ (boom ? `<circle cx="${fx}" cy="${y + 11}" r="2.2" style="fill:${chrome};stroke-width:1.2px"/>` : '')
		+ `<g transform="rotate(${-s * tilt} ${cx} ${y})"><ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="4.6" style="fill:#f0c04a"/><path d="M${cx - 5} ${y - 1.2} C${cx - 3.4} ${y - 5.4} ${cx + 3.4} ${y - 5.4} ${cx + 5} ${y - 1.2} C${cx + 2.6} ${y + .3} ${cx - 2.6} ${y + .3} ${cx - 5} ${y - 1.2} Z" style="fill:#ffe08a;stroke-width:1.1px"/><path d="M${cx} ${y - 4.4} V${y - 7}" style="fill:none;stroke-width:2.2px"/></g>`;
};
const drummer = (inside) => `<g transform="translate(60 1) scale(1.3) translate(-60 -1.4)">${inside}</g>`;

/** 1: a T-shirt. Upper arms out from the shoulders, short sleeves with a hem, bare forearms up */
function tee() {
	const navy = '#2f3d63';
	return cymbalPair(tee.kit) + drummer(
		both((s) => limb(`M${X(s, 10)} 29 L${X(s, 22)} 24.6 L${X(s, 20.4)} 8.6`, 4.6, SKIN))
		+ `<path d="M51.6 26.6 C55 24.6 65 24.6 68.4 26.6 C71 27.4 72.4 29 72.4 31.4 L72.6 46 H47.4 L47.6 31.4 C47.6 29 49 27.4 51.6 26.6 Z" style="fill:${navy}"/>`
		// The sleeve: over the shoulder, its hem square to the arm
		+ both((s) => `<path d="M${X(s, 8)} 28 L${X(s, 12)} 24.4 L${X(s, 16.6)} 22.4 L${X(s, 19.4)} 30 L${X(s, 11.6)} 33.6 Z" style="fill:${navy};stroke:none"/><path d="M${X(s, 11.4)} 24.7 L${X(s, 16.6)} 22.4 L${X(s, 19.4)} 30 L${X(s, 12)} 33.4" style="fill:none"/><path d="M${X(s, 16.2)} 24.4 L${X(s, 17.9)} 29" style="fill:none;stroke:#f4c430;stroke-width:1.5px"/>`)
		+ `<path d="M54.6 25.6 C56.4 29 63.6 29 65.4 25.6" style="fill:${SKIN}"/>` + face
		+ both((s) => stick(s, 20.4, 7.4, -24) + hand(s, 20.4, 7.6))) + kick;
}
tee.kit = [44, 50, 10, { foot: 44, spread: 8 }];

/** 1b: the T-shirt again, the arms shorter and straight up, thrown in the air (the maintainer's change to
 * A: "shorter and sticking straight up in excitement ... more than bent at the elbow"). `lean` how far out
 * the hands are from the shoulders, `up` how high they reach */
function cheer({ lean = 2.6, up = 10.4, tilt = -34, out = 15.6 } = {}) {
	const navy = '#2f3d63', sh = [out, 28.4], hd = [sh[0] + lean, up];
	// Along the arm, `t` 0 the shoulder, 1 the hand, `w` across it
	const len = Math.hypot(hd[0] - sh[0], hd[1] - sh[1]), dx = (hd[0] - sh[0]) / len, dy = (hd[1] - sh[1]) / len;
	const at = (s, along, w) => `${X(s, sh[0] + dx * along - dy * w).toFixed(2)} ${(sh[1] + dy * along + dx * w).toFixed(2)}`;
	return cymbalPair(tee.kit) + drummer(
		both((s) => limb(`M${at(s, 2, 0)} L${X(s, hd[0])} ${hd[1]}`, 4.8, SKIN))
		+ `<path d="M51.6 26.6 C55 24.6 65 24.6 68.4 26.6 L72.6 46 H47.4 Z" style="fill:${navy};stroke:none"/>`
		// The sleeve and the shoulder are one piece, its hem square to the arm
		+ both((s) => `<path d="M${X(s, 6.5)} 26 L${X(s, 9)} 25.4 L${at(s, 7.6, -4.1)} L${at(s, 7.6, 4.1)} L${at(s, -1, 4.1)} C${X(s, 18.4)} 34 ${X(s, 14)} 35 ${X(s, 13)} 46 L${X(s, 5)} 46 Z" style="fill:${navy};stroke:none"/>
<path d="M${X(s, 6.5)} 26 L${X(s, 9)} 25.4 L${at(s, 7.6, -4.1)} L${at(s, 7.6, 4.1)} L${at(s, -1, 4.1)} C${X(s, 18.4)} 34 ${X(s, 14)} 35 ${X(s, 13)} 46" style="fill:none"/>
<path d="M${at(s, 5.5, -2.5)} L${at(s, 5.5, 2.5)}" style="fill:none;stroke:#f4c430;stroke-width:1.5px"/>`)
		+ `<path d="M54.6 25.6 C56.4 29 63.6 29 65.4 25.6" style="fill:${SKIN}"/>` + face
		+ both((s) => stick(s, hd[0], hd[1] - .2, tilt) + hand(s, hd[0], hd[1]))) + kick;
}

/** 2: a baseball shirt, its sleeves to the elbows in red */
function baseball() {
	const cream = '#fbf1da', red = '#d9443a';
	return cymbalPair(baseball.kit) + drummer(
		both((s) => limb(`M${X(s, 22.4)} 24.4 L${X(s, 20.2)} 8.6`, 4.4, SKIN) + limb(`M${X(s, 9)} 29.6 L${X(s, 22.2)} 24.8 L${X(s, 21.2)} 16.8`, 6.4, red, 1.6, 'butt')
			+ `<path d="M${X(s, 25.2)} 16.4 L${X(s, 17.2)} 17.2" style="fill:none"/>`)
		+ `<path d="M52 26.4 C55 24.6 65 24.6 68 26.4 C70 28 71.6 31 72 35 L72.6 46 H47.4 L48 35 C48.4 31 50 28 52 26.4 Z" style="fill:${cream}"/>`
		+ `<path d="M54.4 25.6 C56.2 29.4 63.8 29.4 65.6 25.6" style="fill:${SKIN};stroke:${INK}"/>` + face
		+ both((s) => stick(s, 20.2, 7.4, -24) + hand(s, 20.2, 7.6))) + kick;
}
baseball.kit = [45, 47, 14, { foot: 50, spread: 7, boom: true }];

/** 3: a tank top, bare arms, the cymbals higher on tall stands */
function tank() {
	const teal = '#17908b';
	return cymbalPair(tank.kit) + drummer(
		both((s) => limb(`M${X(s, 9)} 29.4 L${X(s, 20.6)} 25.8 L${X(s, 19.4)} 8.6`, 5, SKIN))
		+ `<path d="M50 28.6 C53 26 67 26 70 28.6 L72.4 46 H47.6 Z" style="fill:${SKIN};stroke:none"/>`
		+ `<path d="M53.2 25.6 C53.8 31.4 66.2 31.4 66.8 25.6 L69.8 26.6 C69.6 31 70.6 33 72.4 34.4 L72.6 46 H47.4 L47.6 34.4 C49.4 33 50.4 31 50.2 26.6 Z" style="fill:${teal}"/>` + face
		+ both((s) => stick(s, 19.4, 7.4, -24) + hand(s, 19.4, 7.6))) + kick;
}
tank.kit = [46, 44, 14, { foot: 46, spread: 8 }];
const cymbalPair = ([x, y, tilt, more]) => both((s) => cymbal(s, x, y, tilt, more));

const svg = (inside, w) => `<svg class="mp" viewBox="0 -2 120 84" width="${w}" height="${(w * 84) / 120}">${inside}</svg>`;
const CSS = `.mp{--ink:${INK};overflow:visible;display:block}.mp *{stroke:${INK};stroke-width:1.6px;stroke-linejoin:round;stroke-linecap:round}`;
const LIST = [['A', 'T-shirt', tee], ['A2', 'T-shirt, arms up', cheer], ['A3', 'arms up and out', () => cheer({ lean: 6.6, up: 11.4, tilt: -44, out: 14.6 })], ['B', 'Baseball shirt', baseball], ['C', 'Tank top', tank]];
module.exports = { svg, CSS, LIST };

if (require.main === module) {
	// Today's, from the app's own file
	const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/components/MachinePicture.vue'), 'utf8');
	const now = src.slice(src.indexOf("machine === 'drums'\">") + 20, src.indexOf('<!-- Drift:')).replace(/<\/g>\s*$/, '');
	const nowCss = src.slice(src.indexOf('.mp .k {'), src.indexOf('</style>')).replace(/\.mp /g, '.now ');
	const cell = (n, inside) => `<div class="c"><b>${n}</b><div class="big">${inside(300)}</div><div class="s"><span class="sal">${inside(104)}</span><span class="dk">${inside(58)}</span><span class="dk">${inside(34)}</span></div></div>`;
	require('fs').writeFileSync(process.argv[2], `<!DOCTYPE html><meta charset="utf-8"><style>${CSS}${nowCss}body{margin:16px;font:14px sans-serif;display:flex;gap:16px;width:1400px}.c{flex:1}.big{background:#ffccc0;border-radius:16px;padding:14px;display:grid;place-items:center}.s{display:flex;gap:10px;margin-top:8px;align-items:center}.sal{background:#ffccc0;padding:10px;border-radius:12px}.dk .mp,.dk .now{filter:drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff)}.dk .now .mp{filter:none}.dk{background:#35332e;padding:8px;border-radius:10px}</style>${cell('Today', (w) => `<div class="now">${svg(now, w)}</div>`)}${LIST.map(([k, n, f]) => cell(`${k}: ${n}`, (w) => svg(f(), w))).join('')}`);
}
