// Item 83's mockups (no PR): the Full view in pieces, behind ?mock83=a|b|c|d|e|f|g|h, for the
// maintainer to pick from. Only the look: every control keeps its place in its piece and works as it
// does, and nothing is saved.
//   a: separate pieces with gaps between them (the song's rail, the pads, Sound, Compose, the top bar).
//   b: a, with patch cables between the pieces (Mock83Cables.vue), lit by what passes along them.
//   c: b, with a lid over Sound and over Compose (&lids=open starts with both open).
// The second round, after the maintainer's "I think I like A the most… I liked the idea of cables, but
// I don't like your implementation": all three on a's pieces, the cables in the LFO card's look.
//   d: cables that hang at the sides of the pieces (Mock83Sides.vue).
//   e: the front as a; a key turns the pieces round, the cables on their backs (Mock83Back.vue).
//   f: the pads on top, and one cable that picks the part shown under them (Mock83Picks.vue).
// The third, after "I really like both E and F… Is there anyway to incorporate a patch on the back along
// with how F works and is laid out?": f's front, and e's cables behind it (Mock83Wires.vue).
//   g: one key turns all four parts round at once, every cable in sight.
//   h: the open part turns round by itself, its own back the page's width.
import { storageKey } from './storage/namespace';

export type Mock83 = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h';

const query = (() => {
    try {
        const q = new URLSearchParams(location.search);
        // (the pick page's live copy passes them after a #)
        return q.has('mock83') ? q : new URLSearchParams(location.hash.slice(1));
    } catch { return new URLSearchParams(); }
})();

export const mock83: Mock83 | null = (() => {
    const v = query.get('mock83');
    return v && 'abcdefgh'.includes(v) && v.length === 1 ? v as Mock83 : null;
})();

/** f's front: f itself, and the two with cables behind it */
export const mock83Front = mock83 === 'f' || mock83 === 'g' || mock83 === 'h';

/** c: which lids start open: none, 'open' (both), 'sound' or 'compose' */
export const mock83Lids = query.get('lids');

/** e, g, h: starts turned round (?back); f, g, h: the part open at first (?open=song|compose|sound|fx) */
export const mock83Back = query.has('back');
export const mock83Open = ['song', 'compose', 'sound', 'fx'].includes(query.get('open') ?? '') ? query.get('open')! : 'sound';

/** Roll a song as the page opens (the pick page's live copy) */
export const mock83Roll1 = query.has('roll');

// The mockups are the Full view's, wherever they're tried (a tablet opens in the Simple view)
if (mock83) { try { localStorage.setItem(storageKey('view'), 'full'); } catch { /* no storage: it opens as it does */ } }

// The look on <html>, for the stylesheet (_mock83.scss)
if (mock83 && typeof document !== 'undefined') document.documentElement.classList.add('mock83', `mock83-${mock83}`, ...(mock83Front ? ['mock83-f'] : []));
