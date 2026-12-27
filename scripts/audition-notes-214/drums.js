// Four Drums pictures to choose from: a shouting drummer, both sticks up. 120 x 80, ink outlines, as MachinePicture.vue's
const kit = (o = {}) => `
 <path class="l2" d="M17 30 V70 M17 60 L8 77 M17 60 L26 77 M103 27 V70 M103 60 L94 77 M103 60 L112 77"/>
 <g transform="rotate(-7 17 29)"><ellipse class="brass" cx="17" cy="29" rx="16.5" ry="4"/><ellipse class="brass2" cx="17" cy="28" rx="5" ry="1.4"/></g>
 <g transform="rotate(10 103 26)"><ellipse class="brass" cx="103" cy="26" rx="16.5" ry="4"/><ellipse class="brass2" cx="103" cy="25" rx="5" ry="1.4"/></g>
 <path class="cream" d="M20 45 V67 C20 70.5 41 70.5 41 67 V45 Z"/><path class="chr" d="M18.8 43.5 V47.5 C18.8 51.5 42.2 51.5 42.2 47.5 V43.5 Z"/><ellipse class="w" cx="30.5" cy="43.8" rx="11.7" ry="3.6"/>
 <path class="gold" d="M80 45 V53 C80 56.5 102 56.5 102 53 V45 Z"/><path class="chr" d="M78.8 43 V46.6 C78.8 50.4 103.2 50.4 103.2 46.6 V43 Z"/><ellipse class="w" cx="91" cy="43.4" rx="12.2" ry="3.6"/>
 <circle class="cream" cx="60" cy="54" r="24"/><circle class="head" cx="60" cy="54" r="20.4"/>${o.face ?? '<circle class="k" cx="52.4" cy="62.4" r="4.6"/><path class="sh" d="M45 45 A18 18 0 0 1 60 36.4"/>'}
 <path class="chr" d="M40.6 73 L36.5 78.4 H42 L45 75.4 Z M79.4 73 L83.5 78.4 H78 L75 75.4 Z"/>`;
const kid = `
 <path class="shirt" d="M50 25.5 C54 23.4 66 23.4 70 25.5 L78 18.6 L82.6 23.4 L72 33.6 L72.6 44 H47.4 L48 33.6 L37.4 23.4 L42 18.6 Z"/>
 <path class="band" d="M39.2 21.2 L43.8 25.8 M80.8 21.2 L76.2 25.8 M48 36 H72"/>
 <path class="skin" d="M42 18.6 L38.6 9.6 C37.8 7 41.6 5.4 43.2 7.8 L47.2 15.6 C47 18 45 20.6 42.6 22 Z"/>
 <path class="skin" d="M78 18.6 L81.4 9.6 C82.2 7 78.4 5.4 76.8 7.8 L72.8 15.6 C73 18 75 20.6 77.4 22 Z"/>
 <circle class="skin" cx="49.6" cy="16.4" r="2.2"/><circle class="skin" cx="70.4" cy="16.4" r="2.2"/>
 <path class="skin" d="M50 15 C50 7 54 4.4 60 4.4 C66 4.4 70 7 70 15 C70 22 66 26.4 60 26.4 C54 26.4 50 22 50 15 Z"/>
 <path class="hair" d="M49.6 14 C48.6 5 53.6 1.4 60 1.4 C66.4 1.4 71.4 5 70.4 14 C68.6 11.4 67.6 9 66 7.8 C62 9.2 57 9 54.6 7.8 C52.6 9.4 51.2 11.4 49.6 14 Z"/>
 <path class="l3" d="M53 14.2 L56.8 15.6 L53.2 16.8 M67 14.2 L63.2 15.6 L66.8 16.8"/>
 <path class="mouth" d="M55.6 18.6 C57.6 17.8 62.4 17.8 64.4 18.6 C64.8 22.4 62.8 24.4 60 24.4 C57.2 24.4 55.2 22.4 55.6 18.6 Z"/><path class="tongue" d="M57.6 23 C58.6 21.6 61.4 21.6 62.4 23 C61.4 24.2 58.6 24.2 57.6 23 Z"/>
 <g transform="rotate(-24 40.6 7.4)"><rect class="stick" x="28" y="6" width="26" height="2.9" rx="1.4"/></g><g transform="rotate(24 79.4 7.4)"><rect class="stick" x="66" y="6" width="26" height="2.9" rx="1.4"/></g>
 <circle class="skin" cx="40.8" cy="7.6" r="3.1"/><circle class="skin" cx="79.2" cy="7.6" r="3.1"/>`;
const css = `.dp *{stroke:#2b2541;stroke-width:1.5px;stroke-linejoin:round;stroke-linecap:round}
.dp .cream{fill:#f3e7c4}.dp .head{fill:#fbf8ef}.dp .w{fill:#fff}.dp .k{fill:#2b2541}.dp .chr{fill:#cfd5e2}.dp .gold{fill:#e9b44a}.dp .brass{fill:#f0c04a}.dp .brass2{fill:#ffe08a;stroke-width:1px}
.dp .shirt{fill:#27304a}.dp .band{fill:none;stroke:#f4c430;stroke-width:2.2px}.dp .skin{fill:#ffcfa6}.dp .hair{fill:#6b4226}.dp .mouth{fill:#8e2230}.dp .tongue{fill:#f28b8b;stroke:none}.dp .stick{fill:#efcb91}
.dp .l2{fill:none;stroke:#aab3c6;stroke-width:2.4px}.dp .l3{fill:none;stroke-width:1.5px}.dp .sh{fill:none;stroke:#fff;stroke-width:2.6px}.dp .sun{fill:#ffcf3f}.dp .ray{fill:#ff9d3c;stroke:none}.dp .red{fill:#e4483c}`;
const wrap = (id, body) => `<svg class="mp dp" data-pic="${id}" viewBox="0 0 120 80" style="overflow:visible;display:block">${body}</svg>`;
// A: the little drummer behind the whole kit. B: closer, only the drummer and the big drum. C: a die-cut sticker. D: the kit alone
const A = wrap('A', kid + kit());
const big = (inner) => `
 <circle class="cream" cx="60" cy="64" r="33"/><circle class="head" cx="60" cy="64" r="28"/>${inner}`;
const B = wrap('B', `<g transform="translate(60 1) scale(1.3) translate(-60 -1.4)">${kid}</g>
 <g transform="rotate(-10 14 50)"><ellipse class="brass" cx="16" cy="50" rx="18" ry="4.6"/><ellipse class="brass2" cx="16" cy="49" rx="5.4" ry="1.5"/></g><g transform="rotate(10 106 50)"><ellipse class="brass" cx="104" cy="50" rx="18" ry="4.6"/><ellipse class="brass2" cx="104" cy="49" rx="5.4" ry="1.5"/></g>
 <circle class="cream" cx="60" cy="58" r="21.4"/><circle class="head" cx="60" cy="58" r="17.8"/><circle class="k" cx="53.4" cy="64.6" r="3.8"/><path class="sh" d="M47 50 A15.6 15.6 0 0 1 60 42.6"/>
 <path class="chr" d="M43 74.4 L39 79.4 H44.6 L47.4 76.6 Z M77 74.4 L81 79.4 H75.4 L72.6 76.6 Z"/>`);
const rays = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, b = a + Math.PI / 16, r = 60, p = (t) => `${60 + r * Math.cos(t)} ${40 + r * Math.sin(t)}`; return `<path class="ray" d="M60 40 L${p(a)} L${p(b)} Z"/>`; }).join('');
const C = wrap('C', `<defs><clipPath id="cc"><circle cx="60" cy="40" r="38"/></clipPath></defs><circle cx="60" cy="40" r="42" style="fill:#fff;stroke:#2b2541;stroke-width:1.2px"/><g clip-path="url(#cc)"><circle class="sun" cx="60" cy="40" r="38" style="stroke:none"/>${rays}
 <g transform="translate(60 44) scale(.8) translate(-60 -43)">${kid + kit()}</g></g><circle cx="60" cy="40" r="38" style="fill:none"/>`);
const D = wrap('D', kit({ face: '<path class="red" d="M60 38 L64.6 49 L76.4 49.8 L67.4 57.4 L70.2 69 L60 62.6 L49.8 69 L52.6 57.4 L43.6 49.8 L55.4 49 Z"/>' }) + `<g transform="translate(0 6)"><g transform="rotate(38 60 20)"><rect class="stick" x="38" y="16.4" width="46" height="3.6" rx="1.8"/><ellipse class="stick" cx="37" cy="18.2" rx="3.4" ry="2.6"/></g><g transform="rotate(-38 60 20)"><rect class="stick" x="36" y="16.4" width="46" height="3.6" rx="1.8"/><ellipse class="stick" cx="83" cy="18.2" rx="3.4" ry="2.6"/></g></g>`);
if (typeof module !== 'undefined') module.exports = { A, B, C, D, css };
