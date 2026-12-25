// src/lib/mock57.ts
// Item 57's mockups, on the branch only: ?mock57=a|b|c (or after the # in the page's own copy)
export type Look57 = 'a' | 'b' | 'c';
const asked = typeof location === 'undefined' ? '' : `${location.search}&${location.hash.slice(1)}`;
export const mock57 = (/[?&]mock57=([abc])/.exec(asked)?.[1] ?? '') as Look57 | '';
/** For its photographs: the step it opens on (&step=3) */
export const step57 = Number(/[?&]step=([1-5])/.exec(asked)?.[1] ?? 1) - 1;
/** For its clips: the time between the steps, as a part of the real one (&rest=0.6) */
export const rest57 = Number(/[?&]rest=([\d.]+)/.exec(asked)?.[1] ?? 1);
