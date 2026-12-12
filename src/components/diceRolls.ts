// Roll a song's count (item 59): DrumSequencer.vue provides it and adds one at each Roll a song,
// and every die that Roll a song rolls (the preset steppers', the Song dice, the Play view's
// Sound and Pattern dice) tumbles with it, so the roll is seen where it lands. A die rolls when
// `rolls` changes too, as before (DiceFace.vue's `song`).
import type { InjectionKey, Ref } from 'vue';

export const SONG_ROLLS: InjectionKey<Ref<number>> = Symbol('song-rolls');
