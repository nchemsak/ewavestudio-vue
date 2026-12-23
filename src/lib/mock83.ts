// Item 83's mockups (no PR): the Full view in pieces, three looks behind ?mock83=a|b|c, for the
// maintainer to pick from. Only the look: every control keeps its place in its piece and works as it
// does, and nothing is saved.
//   a: separate pieces with gaps between them (the song's rail, the pads, Sound, Compose, the top bar).
//   b: a, with patch cables between the pieces (Mock83Cables.vue), lit by what passes along them.
//   c: b, with a lid over Sound and over Compose (&lids=open starts with both open).
import { storageKey } from './storage/namespace';

export type Mock83 = 'a' | 'b' | 'c';

const query = (() => {
    try {
        const q = new URLSearchParams(location.search);
        // (the pick page's live copy passes them after a #)
        return q.has('mock83') ? q : new URLSearchParams(location.hash.slice(1));
    } catch { return new URLSearchParams(); }
})();

export const mock83: Mock83 | null = (() => {
    const v = query.get('mock83');
    return v === 'a' || v === 'b' || v === 'c' ? v : null;
})();

/** c: which lids start open: none, 'open' (both), 'sound' or 'compose' */
export const mock83Lids = query.get('lids');

/** Roll a song as the page opens (the pick page's live copy) */
export const mock83Roll1 = query.has('roll');

// The mockups are the Full view's, wherever they're tried (a tablet opens in the Simple view)
if (mock83) { try { localStorage.setItem(storageKey('view'), 'full'); } catch { /* no storage: it opens as it does */ } }

// The look on <html>, for the stylesheet (_mock83.scss)
if (mock83 && typeof document !== 'undefined') document.documentElement.classList.add('mock83', `mock83-${mock83}`);
