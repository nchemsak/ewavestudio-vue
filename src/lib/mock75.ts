// Item 75's mockups (no PR): Every on the Synth's and Bass's pads, and Chop in the song, three
// looks behind ?mock75=a|b|c. Only the look: nothing here is played or saved. The pads' Every
// and the chain's Chop marks live in this module while the page is open, and Chop's fifth Every
// step ("at each change") only shows.
//   Every on the pads: a, as a drum step (squares along the pad's foot); b, on its top, where ×N
//   is; c, under the pad, with its note's name.
//   Chop in the song: a, a Chop key beside Chain (pressed, a click on a cell marks it); b, a
//   third row on each cell; c, a ✂ in each cell's corner.
import { reactive } from 'vue';

export type MockEvery = 'all' | '1/2' | '2/2' | '1/4' | '4/4';

export const mock75: 'a' | 'b' | 'c' | null = (() => {
    try {
        const v = new URLSearchParams(location.search).get('mock75');
        return v === 'a' || v === 'b' || v === 'c' ? v : null;
    } catch {
        return null;
    }
})();

/** Each pad's Every, by machine and pad ("synth-4"); a pad not in it plays every bar */
export const mockEvery = reactive<Record<string, MockEvery>>({});

/** Which bar of 2 or 4 the pad plays on, as the squares draw it (null: every bar) */
export function everyDots(e: MockEvery | undefined): boolean[] | null {
    if (!e || e === 'all') return null;
    const [k, of] = e.split('/').map(Number);
    return Array.from({ length: of! }, (_, m) => m === k! - 1);
}

/** A few lit pads get an Every, so the photographs show some (the 2nd lit, the middle, the last) */
export function seedEvery(name: string, steps: readonly boolean[]) {
    if (Object.keys(mockEvery).some((k) => k.startsWith(`${name}-`))) return;
    const lit = steps.flatMap((on, i) => (on ? [i] : []));
    if (lit.length < 3) return;
    const pick: [number, MockEvery][] = [[lit[1]!, '2/2'], [lit[Math.floor(lit.length / 2)]!, '1/4'], [lit[lit.length - 1]!, '4/4']];
    for (const [i, e] of pick) mockEvery[`${name}-${i}`] = e;
}

/** The chain's cells marked for Chop, and the Chop key's state (look a) */
export const mockChop = reactive<{ marks: boolean[]; marking: boolean; seeded: boolean; changeEvery: boolean }>({
    marks: Array(16).fill(false),
    marking: false,
    seeded: false,
    changeEvery: false,
});

/** Two cells marked once the chain has a song: the third filled and the last */
export function seedChop(chain: readonly (number | null)[]) {
    if (mockChop.seeded) return;
    const filled = chain.flatMap((c, i) => (c == null ? [] : [i]));
    if (filled.length < 3) return;
    mockChop.marks[filled[2]!] = true;
    mockChop.marks[filled[filled.length - 1]!] = true;
    mockChop.seeded = true;
}
