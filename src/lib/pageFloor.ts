// src/lib/pageFloor.ts
// Where the page's foot is, for what opens over it: the window's, or the top of the instruments' keys along
// it in a small window (item 112, DrumSequencer.vue's .ds-foot)
export const pageFloor = () => document.querySelector('.ds-foot')?.getBoundingClientRect().top ?? window.innerHeight;
