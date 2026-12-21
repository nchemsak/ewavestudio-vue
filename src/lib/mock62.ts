// Item 62's mockups, kept on the branch without a PR: ?mock62=a1 … c3. The letter is where songs
// go on a phone (a: a Song page, b: on the Pads page, c: a strip along the bottom), the digit how
// a song is built where its cells show (1: tap a cell, 2: a brush, 3: add to the end)
const q = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('mock62') ?? '';
export const mock62Place = (/[abc]/.exec(q)?.[0] ?? '') as '' | 'a' | 'b' | 'c';
export const mock62Way = Number(/[123]/.exec(q)?.[0] ?? (q ? 1 : 0)) as 0 | 1 | 2 | 3;
