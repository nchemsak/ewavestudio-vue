// Item 80's mockups (no PR): the Simple view's level faders and jumps in the song, three looks
// behind ?mock80=a|b|c, one way of each part in each look, so the maintainer can pick part by part.
// Only the look: the faders are the same slider under a new face (it still sets the level, and
// MIDI learn is the rail's), and a jump is only shown (marked as the next, never played).
//   (note 1) The rack cards' level: a, Stairs (bars rising, lit in the instrument's colour up to
//        the level); b, a big fader (a grip cap, the track filled in its colour, notches);
//        c, a speaker whose waves fill as the level goes up.
//   (note 4) The Full view's jump, from the display's song strip: a, the strip lifts under the
//        mouse, its part named, a click marks it next; b, a ribbon of lettered parts under the
//        numbers; c, the display's foot a seek bar, a ghost head where the click would land.
//   (note 4) The Simple view's jump, in the Song sheet: a, a ▶ on each cell; b, a Build | Jump
//        switch, the cells then play keys; c, the song as one strip over the cells, a tap jumps.
export type Mock80 = 'a' | 'b' | 'c';

export const mock80: Mock80 | null = (() => {
    try {
        const v = new URLSearchParams(location.search).get('mock80');
        return v === 'a' || v === 'b' || v === 'c' ? v : null;
    } catch {
        return null;
    }
})();

// The look on <html>, for the stylesheet (_mock80.scss)
if (mock80 && typeof document !== 'undefined') document.documentElement.classList.add('mock80', `mock80-${mock80}`);

// Stairs: ten steps, each lit from its level
export const STAIRS = 10;
