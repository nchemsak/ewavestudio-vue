// The app's logo (item 93): the sun going down into a wave, its light on the water. A disc of radius 29
// in a 64 x 64 box, shaded from the top down in three colours, with waves cut out of it: what's behind
// shows through, so it sits on any ground. AppLogo.vue draws it in the theme's own colours (--logo-1 to
// --logo-3, _themes.scss); scripts/render-icons.mjs makes the app's icons of it.

export type LogoWave = { d: string; width: number };

/** A line of `bends` half waves across the box, `height` px up and down round `y` */
const wave = (y: number, height: number, bends = 4, from = -6, to = 70): string => {
	const w = (to - from) / bends, n = (v: number) => +v.toFixed(2);
	let d = `M${from} ${y}`;
	for (let i = 0; i < bends; i++) {
		const x = from + i * w, bend = y + (i % 2 ? height : -height);
		d += ` C${n(x + w * 0.36)} ${n(bend)} ${n(x + w * 0.64)} ${n(bend)} ${n(x + w)} ${y}`;
	}
	return d;
};

/** The waves cut out of the sun, wider and flatter the nearer they are */
export const LOGO_WAVES: LogoWave[] = [
	{ d: wave(35, 5), width: 3.2 },
	{ d: wave(43.5, 4.4), width: 4.2 },
	{ d: wave(52.5, 3.8), width: 5.2 },
];

/** Two bolder ones, for a browser's tab: at 16 px three run together */
export const LOGO_WAVES_SMALL: LogoWave[] = [
	{ d: wave(36, 6.4), width: 5.4 },
	{ d: wave(50, 5.4), width: 7 },
];

/** Where the three colours sit, from the top down */
export const LOGO_STOPS = [0, 0.62, 1];

/** What the icons are drawn in: a sunset's gold, orange and pink, on Analog's brown */
export const ICON_SUN = ['#ffd76a', '#ff8a4c', '#e0457f'];
export const ICON_GROUND = ['#5a3a22', '#2c1c12', '#17100b'];

/** The mark as SVG, for a picture (the app itself uses AppLogo.vue) */
export const logoSvg = (id: string, colours: string[], waves = LOGO_WAVES): string =>
	`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${colours.map((c, i) => `<stop offset="${LOGO_STOPS[i]}" stop-color="${c}"/>`).join('')}</linearGradient>`
	+ `<mask id="${id}-m"><rect width="64" height="64" fill="#fff"/><g fill="none" stroke="#000">${waves.map((w) => `<path d="${w.d}" stroke-width="${w.width}"/>`).join('')}</g></mask></defs>`
	+ `<circle cx="32" cy="32" r="29" fill="url(#${id})" mask="url(#${id}-m)"/>`;
