// MOCKUP (item 50): ?mock50=a|b|c shows one of the three layouts for the dice and the presets.
// The code stays on the branch for the maintainer to try; the item's PR builds the one picked.
export const mock50 = (['a', 'b', 'c'] as const).find(
    (v) => typeof location !== 'undefined' && new URLSearchParams(location.search).get('mock50') === v,
) ?? null;
