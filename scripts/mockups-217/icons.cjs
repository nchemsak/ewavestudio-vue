// Trial pictures for the Drums and Bass (viewBox 0 0 120 80, as MachinePicture.vue's)
const ink = '#2b2541';
const S = (body, o = {}) => `<svg class="mp tp" viewBox="0 0 120 80" aria-hidden="true"${o.attr ?? ''}><g fill="none" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const kit = (y = 58, r = 21.4) => `
 <g transform="rotate(-10 14 50)"><ellipse fill="#f0c04a" cx="16" cy="50" rx="18" ry="4.6"/><ellipse fill="#ffe08a" stroke-width="1" cx="16" cy="49" rx="5.4" ry="1.5"/></g>
 <g transform="rotate(10 106 50)"><ellipse fill="#f0c04a" cx="104" cy="50" rx="18" ry="4.6"/><ellipse fill="#ffe08a" stroke-width="1" cx="104" cy="49" rx="5.4" ry="1.5"/></g>
 <circle fill="#f3e7c4" cx="60" cy="${y}" r="${r}"/><circle fill="#fbf8ef" cx="60" cy="${y}" r="${r - 3.6}"/>
 <path stroke="#fff" stroke-width="2.6" d="M47 ${y - 8} A15.6 15.6 0 0 1 60 ${y - 15.4}"/>
 <path fill="#cfd5e2" d="M43 74.4 L39 79.4 H44.6 L47.4 76.6 Z M77 74.4 L81 79.4 H75.4 L72.6 76.6 Z"/>`;
const spark = (x, y, k = 1) => `<path fill="#ffd23c" stroke-width="1.2" d="M${x} ${y - 6 * k} L${x + 1.6 * k} ${y - 1.8 * k} L${x + 6 * k} ${y} L${x + 1.6 * k} ${y + 1.8 * k} L${x} ${y + 6 * k} L${x - 1.6 * k} ${y + 1.8 * k} L${x - 6 * k} ${y} L${x - 1.6 * k} ${y - 1.8 * k} Z"/>`;
const stick = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, l = Math.hypot(x2 - x1, y2 - y1); return `<rect fill="#efcb91" x="${x1}" y="${y1 - 1.8}" width="${l}" height="3.6" rx="1.8" transform="rotate(${a} ${x1} ${y1})"/>`; };

// A: the kid, headphones on, tongue out, leaning into a cymbal
exports.kid = S(`
 <g transform="rotate(-7 60 34)">
  <path fill="#e2483d" d="M46 37 C51 32 69 32 74 37 L88 26 L93.500 32.500 L78 47 L78 58 H42 L42 47 L25 41 L28.500 33 Z"/>
  <path stroke="#fff" stroke-width="2.4" d="M32 34.500 L29 41.500 M85.500 27.800 L91 34.400"/>
  <path fill="#ffcfa6" d="M50 21 C50 11 54 7 61 7 C68 7 72 11 72 21 C72 30 67 35 61 35 C55 35 50 30 50 21 Z"/>
  <path fill="#6b4226" d="M49.500 19 C46 8 52 0.500 61 1 C64 -2 69 1 67.500 3 C73 5 75 12 72.500 19 C71 15 69 12.500 66.500 11.500 C64 14 60 12 58.500 14 C55 12.500 51.500 15 49.500 19 Z"/>
  <path stroke-width="4.200" stroke="${ink}" d="M48.500 20 C46 -4.500 76 -4.500 73.500 20"/><path stroke-width="1.800" stroke="#ffd23c" d="M48.500 18 C47 -3 75 -3 73.500 18"/>
  <rect fill="#ffd23c" x="44.600" y="15.500" width="6.800" height="11.500" rx="3.200"/><rect fill="#ffd23c" x="70.600" y="15.500" width="6.800" height="11.500" rx="3.200"/>
  <path d="M54 20 C55.200 18.200 57.200 18.200 58.300 20 M64 20 C65.200 18.200 67.200 18.200 68.300 20"/>
  <path fill="#8e2230" d="M54.500 24.500 C58 23.600 64 23.600 67.500 24.500 C67.500 29.500 65 31.500 61 31.500 C57 31.500 54.500 29.500 54.500 24.500 Z"/>
  <path fill="#f28b8b" stroke-width="1.200" d="M59 28.500 C59 26.800 64.500 26.800 64.500 28.500 L64.200 33 C63.800 35.200 60 35.200 59.400 33 Z"/>
 </g>
 ${kit(59, 20.4)}
 ${stick(23, 30, 6, 44)}<circle fill="#ffcfa6" cx="24" cy="32" r="4.400"/>
 ${stick(91, 20, 108, 4)}<circle fill="#ffcfa6" cx="90.500" cy="20.500" r="4.400"/>
 ${spark(9, 38, .9)}<path stroke-width="1.800" d="M1.500 32 L4 34.500 M14 28.500 L13 32"/>`);

// B: hair flying, seen a little from the side, coming down on the snare
exports.hair = S(`
 <path fill="#f0c04a" d="M84 24 C92 19 110 20 117 27 C110 31 92 30 84 24 Z"/><path stroke-width="2" d="M101 27 L98 76"/>
 <path fill="#3d8be0" d="M34 40 C40 33 58 33 63 39 L79 31 L83 38.500 L66 52 L67 66 H34 L32 52 L20 40 L26 33 Z"/>
 <path fill="#ffcfa6" d="M37 24 C37 14 42 10 49 10 C57 10 61 15 61 24 C61 32 56 37 49 37 C42 37 37 32 37 24 Z"/>
 <path fill="#e0702c" d="M36 27 C31 24 25 26 21 22 C26 21 27 18 24 13 C29 15 31 13 30 7 C35 10 37 7 39 2 C41 6 45 5 48 1 C50 5 55 4 60 5 C57 7 60 10 64 11 C61 14 62 18 60 22 C57 17 52 18 49 15 C46 19 42 17 40 21 C39 23 38 25 36 27 Z"/>
 <path d="M44.500 24 L48.500 25.500 L44.500 27 M57.500 24 L54 25.500 L57.500 27"/>
 <path fill="#8e2230" d="M45 30 C48 28.600 54 28.600 56.500 30 C56.500 34 54 35.500 50.500 35.500 C47 35.500 45 34 45 30 Z"/><path fill="#fff" stroke-width="1" d="M46 30.200 C49 29.200 53 29.200 55.600 30.200 L55.300 31.600 H46.200 Z"/>
 <path fill="#e2483d" d="M56 58 H96 V72 C96 78 56 78 56 72 Z"/><ellipse fill="#fbf8ef" cx="76" cy="58" rx="20" ry="5.600"/><path stroke-width="1.300" d="M63 63.500 V76 M76 64.500 V77 M89 63.500 V76"/>
 ${stick(80, 35, 74, 57)}<circle fill="#ffcfa6" cx="80.500" cy="35" r="4.400"/>
 ${stick(20, 34, 8, 12)}<circle fill="#ffcfa6" cx="21" cy="36.500" r="4.400"/>
 ${spark(73, 56, 1.05)}<path stroke-width="1.800" d="M60 48 L63 51 M88 47 L85 51"/>`);

// C: an octopus with a stick in every hand
exports.octo = S(`
 <path fill="#8a5bd6" d="M44 40 C36 42 24 40 22 30 C21 25 15 27 17 32 C20 46 34 50 46 47 Z"/><path fill="#8a5bd6" d="M76 40 C84 42 96 40 98 30 C99 25 105 27 103 32 C100 46 86 50 74 47 Z"/>
 <path fill="#8a5bd6" d="M44 34 C36 32 35 22 38 15 C39.500 11 33.500 10.500 32.500 14.500 C29 26 34 40 46 42 Z"/><path fill="#8a5bd6" d="M76 34 C84 32 85 22 82 15 C80.500 11 86.500 10.500 87.500 14.500 C91 26 86 40 74 42 Z"/>
 <path fill="#9d6fe6" d="M42 30 C40 12 48 3 60 3 C72 3 80 12 78 30 C77.500 40 80 46 76 50 H44 C40 46 42.500 40 42 30 Z"/>
 <path stroke="#cdb0fb" stroke-width="2.600" d="M48 16 C50 10.500 53.500 8 58 7.400"/>
 <circle fill="#fff" cx="52.500" cy="21" r="5.400"/><circle fill="#fff" cx="67.500" cy="21" r="5.400"/><circle fill="${ink}" cx="53.800" cy="22" r="2"/><circle fill="${ink}" cx="66.200" cy="22" r="2"/>
 <path fill="#8e2230" d="M53 29.500 C57 28.400 63 28.400 67 29.500 C67 34.500 64 36.500 60 36.500 C56 36.500 53 34.500 53 29.500 Z"/><path fill="#f28b8b" stroke="none" d="M56 34.400 C57.500 32.400 62.500 32.400 64 34.400 C62.500 36 57.500 36 56 34.400 Z"/>
 ${kit(59, 20.4)}
 ${stick(20, 30, 4, 43)}${stick(100, 30, 116, 43)}${stick(36, 15, 22, 3)}${stick(84, 15, 98, 3)}
 <circle fill="#9d6fe6" cx="19" cy="30.500" r="4"/><circle fill="#9d6fe6" cx="101" cy="30.500" r="4"/><circle fill="#9d6fe6" cx="35.500" cy="14.500" r="4"/><circle fill="#9d6fe6" cx="84.500" cy="14.500" r="4"/>`);

// Wheels: a white wall and gold spokes
const wheel = (x, y, r = 10) => `<circle fill="${ink}" cx="${x}" cy="${y}" r="${r}"/><circle fill="#fff" stroke="none" cx="${x}" cy="${y}" r="${r * .72}"/><circle fill="#f4c430" stroke-width="1.200" cx="${x}" cy="${y}" r="${r * .52}"/><path stroke-width="1" d="M${x - r * .5} ${y} H${x + r * .5} M${x} ${y - r * .5} V${y + r * .5} M${x - r * .36} ${y - r * .36} L${x + r * .36} ${y + r * .36} M${x + r * .36} ${y - r * .36} L${x - r * .36} ${y + r * .36}"/>`;
const arcs = (x, y, dir, col = ink, n = 3) => Array.from({ length: n }, (_, i) => { const r = 5 + i * 5; return `<path stroke="${col}" stroke-width="2.600" d="M${x + dir * r * .5} ${y - r} A${r * 1.15} ${r * 1.15} 0 0 ${dir > 0 ? 1 : 0} ${x + dir * r * .5} ${y + r}"/>`; }).join('');

// A: a lowrider, its nose up on its hydraulics, the boot's speaker booming
exports.lowrider = S(`
 <ellipse fill="${ink}" opacity=".18" stroke="none" cx="66" cy="77" rx="48" ry="2.600"/>
 <g transform="translate(8.4 4.6) scale(.93)"><g transform="rotate(-16 38 66)">
  <path fill="#14121f" d="M88 58 L90 70 L98 70 L98 58 Z"/><path stroke="#cfd5e2" stroke-width="3" d="M94 56 V70"/>
  <path fill="#22b3ad" d="M16 58 L14.500 47.500 C14.500 43 18 41.600 23 41.400 L46 40.500 C51 32 56 29.500 63 29.500 L74 29.500 C81 29.500 85 33.500 89 40 L111 42 C117 42.800 120 46 120 51 L119.500 58 Z"/>
  <path fill="#f7f3e6" d="M46 40.500 C51 32 56 29.500 63 29.500 L74 29.500 C81 29.500 85 33.500 89 40 L84.500 40 C81.500 35.500 78.500 33.300 73.500 33.300 L64 33.300 C58.500 33.300 55 35.300 51.500 40.300 Z"/>
  <path fill="#bfe6f5" d="M53 40 C56 35.800 59 34.200 64 34.200 H67 V40 Z M70 40 V34.200 H73.500 C78 34.200 80.700 36.200 83 40 Z"/>
  <path fill="#8fe3da" stroke="none" d="M18 46 C19 44.200 21 43.700 24 43.500 L109 44 C113 44.400 115.500 45.400 116.500 47 Z"/>
  <path stroke="#f7f3e6" stroke-width="2.200" d="M17 50.500 H118.500"/>
  <rect fill="#e2483d" x="13.800" y="46.500" width="4.400" height="6" rx="1.200"/><circle fill="#fff3b0" cx="116.600" cy="49" r="2.800"/>
  <path stroke="#cfd5e2" stroke-width="3.200" d="M13 57.500 H26 M108 57.500 H121.500"/>
  <path fill="${ink}" d="M25.500 58 A12.500 12.500 0 0 1 50.500 58 Z M81.500 58 A12.500 12.500 0 0 1 106.500 58 Z"/>
  ${wheel(94, 67)}
 </g>
 ${wheel(38, 66)}</g>
 <path stroke-width="1.900" d="M98 61 C103 60.500 107 59 110 57 M100 67.500 C106 67 111 65 115 62.500"/>
 ${arcs(17, 45, -1, '#e2483d', 3)}`);

// B: the same car from behind, its boot open on two big speakers, one side jacked up
const cone = (x, y, r) => `<circle fill="#4a4560" cx="${x}" cy="${y}" r="${r}"/><circle fill="#8d88a5" stroke-width="1.200" cx="${x}" cy="${y}" r="${r * .74}"/><circle fill="#f4c430" stroke-width="1.200" cx="${x}" cy="${y}" r="${r * .34}"/><path stroke="#fff" stroke-width="1.400" opacity=".8" d="M${x - r * .56} ${y - r * .12} A${r * .58} ${r * .58} 0 0 1 ${x - r * .1} ${y - r * .56}"/>`;
exports.boot = S(`
 <ellipse fill="${ink}" opacity=".18" stroke="none" cx="60" cy="77.400" rx="42" ry="2.400"/>
 <g transform="rotate(-6 26 72)">
  <rect fill="${ink}" x="24" y="58" width="13" height="18" rx="3"/><path stroke="#cfd5e2" stroke-width="3" d="M88 60 V74"/><rect fill="${ink}" x="83" y="64" width="13" height="18" rx="3"/>
  <path fill="#17908b" d="M31 28 L37 10 C38 7 40 6 43 6 H77 C80 6 82 7 83 10 L89 28 Z"/><path fill="#8fe3da" stroke-width="1.200" d="M38.500 24 L42.500 11.500 H77.500 L81.500 24 Z"/><path stroke="#fff" stroke-width="2" opacity=".85" d="M46 21 L49.500 14.500 M52 21 L55.500 14.500"/>
  <path fill="#22b3ad" d="M20 36 C20 30 24 28 29 28 H91 C96 28 100 30 100 36 V58 C100 62 98 64 94 64 H26 C22 64 20 62 20 58 Z"/>
  <rect fill="#1f1b30" x="29" y="31.500" width="62" height="25" rx="4"/>
  ${cone(45, 44, 11.200)}${cone(75, 44, 11.200)}
  <rect fill="#e2483d" x="21.500" y="36" width="5.600" height="12" rx="2"/><rect fill="#e2483d" x="92.900" y="36" width="5.600" height="12" rx="2"/>
  <rect fill="#cfd5e2" x="17" y="58.500" width="86" height="6.600" rx="3.200"/><rect fill="#fff" x="50" y="57" width="20" height="8.600" rx="1.600"/><path stroke-width="1.700" d="M54 61.300 H66"/>
 </g>
 ${arcs(17, 38, -1, '#e2483d', 2)}${arcs(103, 31, 1, '#e2483d', 2)}`);

// C: a speaker that can't stand still
exports.speaker = S(`
 <ellipse fill="${ink}" opacity=".18" stroke="none" cx="60" cy="77.400" rx="24" ry="2.300"/>
 <g transform="rotate(-7 60 40)">
  <path stroke-width="4.600" d="M50 62 L46 71 M70 62 L77 68"/><path stroke="#f7f3e6" stroke-width="2" d="M50 62 L46 71 M70 62 L77 68"/>
  <path fill="#e2483d" d="M50 69 V75 H37.500 C37 71.500 40 70 44 69 Z M74 65.500 L80 71 C83 70 88 69 89 66 C86 63.500 82 63.500 79 61 Z"/>
  <rect fill="#7a4a2b" x="33" y="3" width="54" height="60" rx="7"/><rect fill="#2f2a3f" x="38" y="8" width="44" height="50" rx="4"/>
  <circle fill="#fff" cx="51" cy="17" r="5.200"/><circle fill="#fff" cx="69" cy="17" r="5.200"/><circle fill="${ink}" cx="52" cy="18" r="2"/><circle fill="${ink}" cx="68" cy="18" r="2"/>
  ${cone(60, 40, 16.500)}
 </g>
 ${arcs(26, 40, -1, '#e2483d', 3)}${arcs(94, 36, 1, '#e2483d', 3)}`);
