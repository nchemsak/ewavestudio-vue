// src/lib/say.ts
// What just happened, in words, for someone who can't see it (item 86): a screen reader reads out
// the one line App.vue keeps for it, in every view, once it has finished what it's saying. It's for
// what a press changes somewhere else on the page (a song rolled, another sound, a save), not for
// what the control itself says (a switch's on and off, a knob's number).
import { ref } from 'vue';

export const said = ref('');
let timer: ReturnType<typeof setTimeout> | undefined;

export function say(text: string) {
	// Emptied first, so the same words twice are read twice; and gone again after a while, so nobody
	// comes across an old one at the end of the page
	said.value = '';
	clearTimeout(timer);
	if (!text) return;
	timer = setTimeout(() => {
		said.value = text;
		timer = setTimeout(() => { said.value = ''; }, 6000);
	}, 60);
}
