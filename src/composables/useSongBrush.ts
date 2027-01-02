// src/composables/useSongBrush.ts
// Building a song with a brush (item 62; B of three mockups), for the two Song sheets: the Simple
// view's (PhoneLayout.vue) and the phone's (PhoneSongSheet.vue, item 112). A pattern is picked (the
// brush: what plays doesn't change), then a cell tapped puts it there, or empties the cell where it's
// there already. Held (HOLD_MS, as a pad), a cell steps its ×N, and the tap that ends the hold does
// nothing. `ctx` is DrumSequencer's (its PHONE section).
import { ref } from 'vue';

const HOLD_MS = 400;

export function useSongBrush(ctx: any) {
	const brush = ref(0);
	const cellLabel = (i: number) => {
		const c = ctx.chain[i];
		return c == null ? `Cell ${i + 1}: empty` : `Cell ${i + 1}: pattern ${ctx.slotNames[c]}${(ctx.chainRepeats[i] ?? 1) > 1 ? ` ×${ctx.chainRepeats[i]}` : ''}`;
	};
	let timer: ReturnType<typeof setTimeout> | null = null;
	let held = false;
	function cellUp() {
		if (timer) clearTimeout(timer);
		timer = null;
	}
	function cellDown(i: number) {
		held = false;
		cellUp();
		timer = setTimeout(() => {
			timer = null;
			if (ctx.chain[i] == null) return;
			held = true;
			ctx.stepRepeat(i);
		}, HOLD_MS);
	}
	function cellTap(i: number) {
		if (held) { held = false; return; }
		ctx.paintCell(i, ctx.chain[i] === brush.value ? null : brush.value);
	}
	return { brush, cellLabel, cellDown, cellUp, cellTap };
}
