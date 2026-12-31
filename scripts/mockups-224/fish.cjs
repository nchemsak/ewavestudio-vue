// Five trial pictures for Bass: a bass, the fish (note 1 after PR 224). viewBox 0 0 120 80, as MachinePicture.vue's
const ink = '#2b2541';
const S = (body) => `<svg class="mp tp" viewBox="0 0 120 80" aria-hidden="true"><g fill="none" style="stroke:${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const G = { back: '#4f9a4a', belly: '#fbf1da', band: '#23563a', fin: '#f0a53a', mouth: '#8e2230', tongue: '#f28b8b' };
const boom = (x, y, n = 3, k = 1) => Array.from({ length: n }, (_, i) => { const r = (5 + i * 5) * k; return `<path style="stroke:#e2483d" stroke-width="2.6" d="M${x - r * .5} ${y - r} A${r * 1.15} ${r * 1.15} 0 0 0 ${x - r * .5} ${y + r}"/>`; }).join('');
const eye = (x, y, r = 4.2, look = -1) => `<circle fill="#fff" cx="${x}" cy="${y}" r="${r}"/><circle fill="${ink}" stroke="none" cx="${x + look * r * .3}" cy="${y + .3}" r="${r * .5}"/>`;
const note = (x, y, k = 1, c = '#3d8be0') => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse fill="${c}" cx="0" cy="0" rx="3.4" ry="2.6" transform="rotate(-20)"/><path stroke-width="2" d="M3 -1 V-12 L9 -9.500 V-6.500"/></g>`;

// The fish seen from its left, `open`: how far its mouth is (0 to 1)
const fish = ({ open = 1, back = G.back, face = '', body = '' } = {}) => {
	const uy = 36 - 5 * open, ly = 42 + 11 * open, corner = 24 + 8 * open;
	return `
 <path fill="${G.fin}" d="M97 36 C104 32 109 26 114 22 C112 32 110.500 37 110.500 40 C110.500 45 112 50 115 58 C109 54 104 48 97 44 Z"/><path stroke-width="1.100" d="M103 36 L109 31 M103 40 H109 M103 44 L109 49"/>
 <path fill="${G.fin}" d="M42 20 L45 7.500 L50 13 L54 5.500 L58.500 12 L63 6.500 L66.500 13.500 L71 10 L72.500 20 Z"/><path stroke-width="1.100" d="M47 18 L49.500 12.500 M55.500 17 L57.500 11.500 M64 17.500 L66 13.500"/>
 <path fill="${G.fin}" d="M75 21 C78 13 85 12 88 15 C87 20 88.500 25 91 31 Z"/>
 <path fill="${G.fin}" d="M70 57 C73 64 80 67 85 64 C84.500 59 86.500 55 89 50 Z"/>
 <path fill="${back}" d="M${17 - open} ${uy} C22 27 34 18 55 17 C76 17 86 30 99 36 V44 C88 48 80 60 58 62 C42 63 ${26 + 2 * open} 60 ${18} ${ly} C${20 + 2 * open} ${ly - 3} ${corner - 3} ${44 + 2 * open} ${corner} 42 C${corner - 4} ${40 - open} 22 ${uy + 2.500} ${17 - open} ${uy} Z"/>
 <path fill="${G.belly}" stroke="none" d="M19 ${ly + .4} C27 60 42 62 58 61 C76 59.500 84 50 94 44.500 C80 47 72 50 58 50 C44 50 38 47 ${corner} 43 C${corner - 2} 46 ${21 + 2 * open} ${ly - 2} 19 ${ly + .4} Z"/>
 <path fill="${G.band}" stroke="none" d="M45 38 C50 35.500 53 40 58 37.500 C64 35 66 40.500 72 38 C78 36 80 40 86 38.500 C91 37.500 95 38.500 98.500 39 V41.500 C94 42.500 90 42 86 43 C80 44.500 78 42 72 44 C66 45.800 63 42 58 44 C53 46 50 42.500 45 44 Z"/>
 ${body}
 <path fill="${G.fin}" d="M47 48 C54 46.500 60 49 62.500 53 C58 56.500 51 56 47.500 53.500 Z"/><path stroke-width="1.100" d="M52 50 L58 52.500"/>
 <path d="M42 25 C46.500 32 46.500 46 40 55"/>
 <path fill="${back}" d="M${17 - open} ${uy} C22 27 34 18 55 17 C76 17 86 30 99 36 V44 C88 48 80 60 58 62 C42 63 ${26 + 2 * open} 60 ${18} ${ly} C${20 + 2 * open} ${ly - 3} ${corner - 3} ${44 + 2 * open} ${corner} 42 C${corner - 4} ${40 - open} 22 ${uy + 2.500} ${17 - open} ${uy} Z" fill-opacity="0"/>
 ${face}`;
};
const inside = `<path fill="${G.mouth}" d="M16 31 C22 34 28 38 32 42 C27 45 22 50 18 53 C13 46 12.500 38 16 31 Z"/><path fill="${G.tongue}" stroke-width="1.100" d="M18.200 50.500 C19 46 23 43.800 27.500 44.500 C24 47 21 50 18.200 50.500 Z"/>`;

// A: just a bass, its mouth wide open, booming
exports.boom = S(`${boom(17, 42.5, 3, .95)}<g transform="translate(10 4) scale(.92)">${inside}${fish({ face: eye(33, 30.500) })}</g>`);

// B: headphones on, eyes shut, in the music
exports.phones = S(`${note(13, 23, 1)}${note(5, 45, .8, '#e2483d')}<g transform="translate(8 4.500) scale(.94)">${fish({ open: .22, face: `<path stroke-width="1.900" d="M23.500 33 C25 35.400 28.200 35.400 30 33"/>` })}
 <path stroke-width="7" d="M38.500 32 C37 24 38.500 18 44 15.500"/><path style="stroke:#e2483d" stroke-width="3.800" d="M38.500 32 C37 24 38.500 18 44 15.500"/><rect fill="#e2483d" x="32.500" y="27" width="13" height="18" rx="6"/><rect fill="#ffb3a8" stroke-width="1.100" x="35.800" y="30.400" width="6.400" height="11.200" rx="3"/></g>`);

// C: the bass plays the bass, stood up on its tail
exports.player = S(`<g transform="translate(13 .5) scale(.98)"><ellipse fill="${ink}" stroke="none" opacity=".18" cx="58" cy="77.500" rx="30" ry="2.400"/>
 <path fill="${G.fin}" d="M50 66 C42 68 37 73 33 78 C43 78.500 50 77.500 55 74.500 C60 77.500 68 78.500 78 78 C73 73 67 68 60 66 Z"/>
 <path fill="${G.fin}" d="M70 22 L80 20.500 L77.500 27 L85 28 L80.500 34 L87 37 L81 41.500 L85 46.500 L74 48 Z"/>
 <path fill="${G.back}" d="M39 24 C38 10 47 3 57 3.500 C68 4 75 13 75.500 29 C76 46 69 58 61.500 68 H49 C42 58 38 42 39 24 Z"/>
 <path fill="${G.belly}" stroke="none" d="M40 33 C48 36.500 55 36 60 33 C62.500 45 59 57 55.500 67.300 H49.500 C43 57 40.500 45 40 33 Z"/>
 <path fill="${G.mouth}" d="M38.500 23 C45 20.500 57 21 62 24.500 C61.500 32.500 54 36.500 47 35.800 C41 35 38 29.500 38.500 23 Z"/><path fill="${G.tongue}" stroke-width="1.100" d="M45 34.800 C46 30.500 54 29.500 57 32.300 C54 35 49.500 36 45 34.800 Z"/>
 ${eye(46, 14.500, 4.600, -.6)}${eye(59.500, 14.500, 4.600, -.6)}
 <path d="M68 20 C71.500 27 71.500 36 68 44"/>
 <g transform="rotate(-24 56 53)"><rect fill="#6b4226" x="4" y="50.500" width="46" height="5" rx="1"/><path fill="#6b4226" d="M4 49 L-6 46.500 L-7.500 56 L4 57 Z"/><path stroke-width="1.100" d="M12 50.500 V55.500 M19 50.500 V55.500 M26 50.500 V55.500 M33 50.500 V55.500"/>
  <path fill="#e2483d" d="M46 45 C51 41.500 54 47 59 45.500 C67 42.500 78 45 78 54 C78 63 67 64.500 60 61 C55 59.500 51 64.500 45.500 61 C42.500 58 43 48 46 45 Z"/><rect fill="#f3e7c4" stroke-width="1.100" x="55" y="50" width="4.500" height="7.500" rx="1"/><path style="stroke:#f7f3e6" stroke-width="1.100" d="M-3 51.800 H69 M-3 54 H69"/><rect fill="#cfd5e2" stroke-width="1.100" x="67.500" y="49.500" width="4" height="7.500" rx="1"/></g>
 <path fill="${G.fin}" d="M69 44 C75 48 74 57 66 61.500 C62 60.500 60.500 57 62.500 53.500 Z"/><path fill="${G.fin}" d="M41 46 C34 47 27 53 25.500 60.500 C30 63.500 36 61.500 38.500 57 Z"/>
 </g>${note(105, 26, 1)}${note(109, 47, .8, '#e2483d')}`);

// D: a speaker for a belly
exports.speaker = S(`${boom(18, 42.5, 3, .95)}<g transform="translate(10 4) scale(.92)">${inside}${fish({ face: eye(32, 30, 4.4), body: '' })}
 <circle fill="${ink}" cx="63" cy="40" r="17.500"/><circle fill="#d5d9e4" cx="63" cy="40" r="15"/><circle fill="#2f3550" cx="63" cy="40" r="11.600"/><circle fill="#454d70" stroke-width="1.100" cx="63" cy="40" r="7.600"/><circle fill="#f4c430" cx="63" cy="40" r="3.800"/><path stroke="#fff" stroke-width="1.800" d="M55.500 35 A9 9 0 0 1 62 31"/></g>`);

// E: the singing kind that hangs on a wall
exports.plaque = S(`<path fill="#9a6236" d="M22 12 C40 6 80 6 98 12 C108 18 112 30 112 41 C112 52 108 64 98 70 C80 76 40 76 22 70 C12 64 8 52 8 41 C8 30 12 18 22 12 Z"/><path style="stroke:#c78e55" stroke-width="2.200" d="M25 16.500 C42 11 78 11 95 16.500 C103 21.500 107 31 107 41 C107 51 103 60.500 95 65.500 C78 71 42 71 25 65.500 C17 60.500 13 51 13 41 C13 31 17 21.500 25 16.500 Z"/>
 <g transform="translate(14 7.500) scale(.79)">${inside}${fish({ face: eye(33, 30.500, 4.600) })}</g>${note(104, 15, 1.05, '#ffd23c')}${note(17, 21, .9, '#ffd23c')}<rect fill="#f4c430" stroke-width="1.200" x="50" y="63" width="22" height="5.500" rx="1.200"/>`);
