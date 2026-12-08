// MOCKUP (item 51): ?mock51=a|b|c shows one of the Play view's layouts at any size (tablets and
// the desktop's Simple). The code stays on the branch for the maintainer to try; the item's PRs
// build the one picked.
import { ref } from 'vue';

export const mock51 = (['a', 'b', 'c'] as const).find(
    (v) => typeof location !== 'undefined' && new URLSearchParams(location.search).get('mock51') === v,
) ?? null;

// Simple | Full: Full shows the desktop's layout (with the switch in its top bar), for this visit
export const mockFull = ref(false);
