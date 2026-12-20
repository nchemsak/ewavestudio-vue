// Item 72's mockups (no PR): the Simple view, round 2, three looks behind ?mock72=a|b|c, one way
// of each part in each look, so the maintainer can pick part by part. Only the look: every
// control keeps working as it does, and nothing is saved.
//   (6a) The ☰ menu: a, tiles capped, big icons; b, a drawer from the left; c, round icons.
//        In all three its × where the ☰ was.
//   (6b, 6c) Sunrise's contrast: a, ink (deeper lines, solid lit faces, nothing faded);
//        b, tinted screens; c, night screens (dark windows in the paper).
//   (6b) Drift's Sound page: a, a row of six under the screen; b, the screen beside its
//        controls; c, four big knobs and the voicing.
//   (6d, 6g) The pages' backgrounds: a, a wash of the instrument's colour; b, a frame in it;
//        c, the page in its colour, the groups on white. FX and Key their own in each.
//   (6e) What the LFO moves: a, a target box with its knob; b, on the screen (a fader at its
//        edge); c, the target's own small screen.
//   (6f, note 10) Drums' pads: a, two lines a slot (1–8 over 9–16); b, one drum at a time,
//        four by four; c, 16 across the whole width, the column under them.
//   (note 8) The level strip gone: a, nothing in its place; b, the instrument named; c, its
//        meter alone.
//   (note 17) Tempo's number tapped: a, tempo keys with styles; b, a dial; c, a ruler.
//   (note 19) Pads 1, 5, 9 and 13: a, a darker frame; b, a bold number; c, a beat number
//        beside each row.
//   (note 7) Drift's Pads page without Strike and Oct ↑ (all three).
export type Mock72 = 'a' | 'b' | 'c';

export const mock72: Mock72 | null = (() => {
    try {
        const v = new URLSearchParams(location.search).get('mock72');
        return v === 'a' || v === 'b' || v === 'c' ? v : null;
    } catch {
        return null;
    }
})();

// The look on <html>, for the stylesheet (_mock72.scss)
if (mock72 && typeof document !== 'undefined') document.documentElement.classList.add('mock72', `mock72-${mock72}`);

// A tempo's common names (note 17's list)
export const MOCK_TEMPOS: { bpm: number; name: string }[] = [
    { bpm: 70, name: 'Ambient' },
    { bpm: 85, name: 'Lo-fi' },
    { bpm: 90, name: 'Hip-hop' },
    { bpm: 100, name: 'Pop' },
    { bpm: 110, name: 'Disco' },
    { bpm: 120, name: 'House' },
    { bpm: 128, name: 'Club' },
    { bpm: 140, name: 'Trap' },
    { bpm: 160, name: 'Footwork' },
    { bpm: 174, name: 'Drum & bass' },
];
