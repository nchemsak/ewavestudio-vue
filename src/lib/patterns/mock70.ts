// Item 70's mockups (no PR): six patterns, A–F, a colour each, three looks behind ?mock70=a|b|c.
// Only the look: the app still has four slots. The rail, the display and the Simple view show
// six keys and a made-up song (E the intro, F empty), and keys E and F do nothing.

export const mock70: string | null = (() => {
    try {
        const v = new URLSearchParams(location.search).get('mock70');
        return v && /^[abc]$/.test(v) ? v : null;
    } catch {
        return null;
    }
})();

export const MOCK_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

// The six colours, as far from each other as six can be, at different lightness so they still
// differ for colour-blind eyes; bright on the dark themes, deeper on Sunrise's paper
const HUES = [30, 78, 130, 200, 270, 322];
const DARK_L = [0.72, 0.84, 0.87, 0.80, 0.68, 0.74];
const LIGHT_L = [0.60, 0.70, 0.68, 0.64, 0.54, 0.60];
const CHROMA = [0.17, 0.15, 0.18, 0.12, 0.16, 0.17];

export function slotStyle(i: number | null | undefined): Record<string, string> | undefined {
    if (i == null || i < 0) return undefined;
    return {
        '--slot-dk': `oklch(${DARK_L[i]} ${CHROMA[i]} ${HUES[i]})`,
        '--slot-lt': `oklch(${LIGHT_L[i]} ${CHROMA[i]} ${HUES[i]})`,
    };
}

// The made-up song: E the intro, then A, B, A, C, ... (F not used, so it shows as empty)
export const MOCK_CHAIN: (number | null)[] = [4, 0, 1, 0, 2, 0, 1, 3, 0, 1, 2, 0, 3, null, null, null];
export const MOCK_REPEATS = [2, 4, 4, 4, 4, 4, 4, 2, 4, 2, 4, 4, 2, 1, 1, 1];
// Playing: the fifth cell (C), its third bar, beat 3
export const MOCK_PLAYING = 4;
export const MOCK_SONG_BAR = MOCK_REPEATS.slice(0, MOCK_PLAYING).reduce((t, r) => t + r, 0) + 2;
export const MOCK_SONG_BARS = MOCK_CHAIN.reduce<number>((t, c, i) => t + (c == null ? 0 : MOCK_REPEATS[i]), 0);

// The song's parts, for the display's strip (option B): each cell's share of the song
export const MOCK_STRIP = MOCK_CHAIN.map((c, i) => ({ slot: c, bars: c == null ? 0 : MOCK_REPEATS[i], now: i === MOCK_PLAYING }))
    .filter((p) => p.slot != null);

// Which slots have notes: A–D as the app says, E yes, F no
export function mockSlots(real: { name: string; filled: boolean }[]) {
    return MOCK_NAMES.map((name, i) => ({ name, filled: i < real.length ? real[i].filled : i === 4 }));
}
