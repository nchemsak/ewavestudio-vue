// Item 71's mockups (no PR): the Full view, round 2, three looks behind ?mock71=a|b|c, one way
// of each part in each look, so the maintainer can pick part by part. Only the look: every control
// keeps working as it does, and nothing is saved.
//   (2) Play easy to find: a, bigger; b, a glow of its own; c, a place of its own (first in the
//       transport card).
//   (5) The instruments as places: a, tabs over the pads; b, the one picked named big in its
//       colour over the pads and Sound; c, the rail's rows bigger, with their pictures.
//   (3) The display: a, three columns; b, two columns and the key on the headings' line; c, the
//       headings printed on the panel over the window.
//   (18) The Step Sequencer's header: a, shared after the presets, the instrument's own at the
//       right; b, shared by Reset, the instrument's own after the presets; c as a.
//   (8) The footswitches: a, ON / OFF printed over the treadle; b, the treadle says ON or BYPASS;
//       c, a hint while every pedal is off.
//   (9) Simple | Full: a, the Simple view's Full in its ☰ menu only; b, behind a gear in its top
//       bar; c, as a, and the Full view's Simple a key with a picture.
//   (note 5) a pad's ⋮: a, on hover only (as Drums'); b, on lit pads and on hover; c as a.
//   (note 14) the tabs under 1200 px: a, a switch, LEDs on top; b, caps with a picture, LED at
//       the left; c, one ribbon.
//   (note 15) the top at 1024 px: a, the rail wider, its rows on one line; b, the display on
//       top and the rail a little wider; c as a.
//   (note 24) a narrow Full view: a, pads 1–8 with their rows, then 9–16 with theirs, each named;
//       b, the same, the rows named once; c as a.
export type Mock71 = 'a' | 'b' | 'c';

export const mock71: Mock71 | null = (() => {
    try {
        const v = new URLSearchParams(location.search).get('mock71');
        return v === 'a' || v === 'b' || v === 'c' ? v : null;
    } catch {
        return null;
    }
})();

// The look on <html>, for the stylesheet (_mock71.scss)
if (mock71 && typeof document !== 'undefined') document.documentElement.classList.add('mock71', `mock71-${mock71}`);
