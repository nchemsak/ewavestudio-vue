<!-- Item 62's mockups (src/lib/mock62.ts), kept on the branch without a PR: the song on a phone and
     in the Simple view. kind: 'roll' (B's key in the scope's place), 'page' (A's Song page),
     'column' (B's row on the Pads page), 'strip' (C's strip along the bottom), 'box' (the Simple
     view's Song box). way: how a song is built where its cells show -->
<template>
    <div class="m62" :class="[`m62-${kind}`, `way${way}`, { pv: play }]">
        <!-- Roll a song, with its style's ▾ -->
        <div v-if="kind === 'roll' || kind === 'page' || kind === 'strip'" class="m62-songs">
            <button type="button" class="m62-rollkey" aria-label="Roll a song" @click="ctx.rollSong(); rolls++">
                <DiceFace :size="kind === 'roll' ? 20 : kind === 'strip' ? 26 : 40" :rolls="rolls" />
                <span class="m62-rw" aria-hidden="true"><template v-if="kind === 'roll'">Song</template><template v-else>Roll a song</template><b v-if="style && kind !== 'roll'">{{ style.short }}</b></span>
            </button>
            <StylePicker class="m62-style" :big="kind === 'page'" :model-value="ctx.songStyle" @update:model-value="ctx.chooseStyle" />
        </div>
        <p v-if="kind === 'page'" class="m62-tip">Every instrument, six patterns and a song from them, in one tap.</p>

        <!-- The six patterns, and Song: the whole song, or the pattern picked over and over -->
        <div v-if="kind !== 'roll' && kind !== 'box'" class="m62-pats" role="radiogroup" aria-label="Pattern">
            <button v-for="(n, i) in ctx.slotNames" :key="n" type="button" role="radio" class="m62-slot"
                :class="{ on: ctx.currentSlot === i, queued: ctx.queuedSlot === i, empty: !ctx.slots[i]?.filled }"
                :aria-checked="ctx.currentSlot === i ? 'true' : 'false'" :style="slotColour(Number(i))" :aria-label="`Pattern ${n}`"
                @click="ctx.chooseSlot(i)">{{ n }}</button>
        </div>
        <button v-if="kind !== 'roll'" type="button" class="m62-songkey" role="switch" :class="{ lit: ctx.chainOn }"
            :aria-checked="ctx.chainOn ? 'true' : 'false'" :disabled="!filled.length" @click="ctx.toggleChain()">
            <i aria-hidden="true"></i><span>Song<small>{{ bars }}</small></span>
        </button>

        <!-- C: the song as a bar, each pattern as long as it plays -->
        <button v-if="kind === 'strip'" type="button" class="m62-bar" aria-label="The song: tap to build it" @click="emit('open')">
            <i v-for="k in filled" :key="k" :class="{ now: k === ctx.chainPlaying }" :style="[slotColour(ctx.chain[k]), { flexGrow: ctx.chainRepeats[k] ?? 1 }]">{{ ctx.slotNames[ctx.chain[k]] }}</i>
            <em v-if="!filled.length">Roll a song, or tap to build one</em>
        </button>

        <!-- The song's 16 cells (A's page, the Simple view's box) -->
        <template v-if="kind === 'page' || kind === 'box' || kind === 'sheet'">
            <div class="m62-cells" :class="{ off: !ctx.chainOn }">
                <button v-for="(c, i) in ctx.chain" :key="i" type="button" class="m62-cell" :disabled="way === 3 && kind !== 'box'"
                    :class="{ now: i === ctx.chainPlaying, filled: c != null, brush: way === 2 && c === ctx.currentSlot }" :style="slotColour(c)"
                    :aria-label="cellLabel(+i)" @pointerdown="cellDown(+i)" @pointerup="cellUp" @pointerleave="cellUp" @click="cellClick(+i)" @contextmenu.prevent>
                    {{ c == null ? (way === 2 ? '+' : '') : ctx.slotNames[c] }}<sub v-if="c != null && (ctx.chainRepeats[i] ?? 1) > 1">×{{ ctx.chainRepeats[i] }}</sub>
                </button>
            </div>
            <p v-if="kind === 'sheet'" class="m62-howto">{{ howto }}</p>
            <div v-if="way === 3 && kind !== 'box'" class="m62-add">
                <button type="button" class="m62-plus" :style="slotColour(ctx.currentSlot)" :aria-label="`Add pattern ${ctx.slotNames[ctx.currentSlot]} to the song`" @click="addLast">+ {{ ctx.slotNames[ctx.currentSlot] }}</button>
                <button type="button" class="m62-back" aria-label="Take the last off" :disabled="!filled.length" @click="dropLast">⌫</button>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import DiceFace from './DiceFace.vue';
import StylePicker from './StylePicker.vue';
import { styleById } from '../lib/styles/styles';
import { slotColour, chainLength } from '../lib/patterns/slots';

const props = defineProps<{ ctx: any; kind: 'roll' | 'page' | 'column' | 'strip' | 'box' | 'sheet'; way?: number; play?: boolean }>();
const emit = defineEmits<{ open: [] }>();
const ctx = props.ctx;
const way = computed(() => props.way || 1);
const rolls = ref(0);
const style = computed(() => styleById(ctx.songStyle));
const filled = computed(() => (ctx.chain as (number | null)[]).map((c, i) => (c == null ? -1 : i)).filter((i) => i >= 0));
const bars = computed(() => {
    const n = chainLength(ctx.chain, ctx.chainRepeats);
    if (!n) return 'empty';
    return ctx.chainOn && ctx.songBarNow >= 0 ? `${ctx.songBarNow + 1}/${n}` : `${n} bars`;
});
const howto = computed(() => [
    '',
    'Tap a cell for its pattern: A, B … F, empty. Hold it for ×2, ×4, ×8.',
    `Tap a cell to put ${ctx.slotNames[ctx.currentSlot]} there (the pattern picked above), again to take it out. Hold it for ×2, ×4, ×8.`,
    `+ ${ctx.slotNames[ctx.currentSlot]} adds the pattern picked to the end (again: twice as long). ⌫ takes the last off.`,
][way.value]);
const cellLabel = (i: number) => {
    const c = ctx.chain[i];
    return c == null ? `Cell ${i + 1}: empty` : `Cell ${i + 1}: pattern ${ctx.slotNames[c]} ×${ctx.chainRepeats[i] ?? 1}`;
};

// A cell held: its ×N (×1 → ×2 → ×4 → ×8); tapped: way 1 steps its pattern, way 2 paints the
// pattern showing (or clears it, where it's there already)
let timer = 0;
let held = false;
function cellDown(i: number) {
    held = false;
    if (props.kind === 'box') return;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
        if (ctx.chain[i] == null) return;
        held = true;
        ctx.setChainRepeat(i, false);
    }, 450);
}
function cellUp() { clearTimeout(timer); }
function cellClick(i: number) {
    if (held) { held = false; return; }
    if (props.kind === 'box') { emit('open'); return; }
    if (way.value === 1) ctx.setChainCell(i, false);
    else if (way.value === 2) {
        const cells = [...ctx.chain];
        cells[i] = cells[i] === ctx.currentSlot ? null : ctx.currentSlot;
        ctx.setSong(cells, [...ctx.chainRepeats]);
    }
}
// Way 3: the pattern showing added after the last cell (the same pattern again doubles its ×N,
// to ×8); ⌫ takes the last cell off
function addLast() {
    const cells = [...ctx.chain];
    const reps = [...ctx.chainRepeats];
    const last = filled.value.at(-1) ?? -1;
    if (last >= 0 && cells[last] === ctx.currentSlot && reps[last] < 8) reps[last] *= 2;
    else if (last < 15) { cells[last + 1] = ctx.currentSlot; reps[last + 1] = 1; }
    ctx.setSong(cells, reps);
}
function dropLast() {
    const last = filled.value.at(-1);
    if (last == null) return;
    const cells = [...ctx.chain];
    const reps = [...ctx.chainRepeats];
    cells[last] = null;
    reps[last] = 1;
    ctx.setSong(cells, reps);
}
</script>

<style scoped>
.m62 {
    --m-key: rgba(255, 255, 255, .07);
    --m-well: var(--pt-inset, rgba(0, 0, 0, .25));
    --m-text: var(--pt-text, #fff);
    --m-muted: var(--pt-muted, #a99cc4);
    --m-accent: hsl(var(--pt-accent, 300) 78% 58%);
    --m-led: var(--hw-led, #5dffb0);
    font-family: Cousine, ui-monospace, monospace;
    color: var(--m-text);
}
.m62.pv {
    --m-key: var(--c-key);
    --m-well: var(--c-well);
    --m-text: var(--c-text);
    --m-muted: var(--c-muted);
    --m-accent: var(--c-accent);
    --m-led: var(--c-led);
}
button { font: inherit; color: inherit; border: 0; padding: 0; }
.m62-songs { display: flex; align-items: stretch; border-radius: 10px; background: var(--m-key); box-shadow: inset 0 0 0 2px var(--m-accent); }
.m62-rollkey { display: inline-flex; align-items: center; gap: 8px; padding: 0 8px; background: none; text-align: left; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
.m62-rw b { display: block; margin-top: 2px; font-size: .8em; color: var(--m-led); }
.m62-style { width: 26px; box-shadow: inset 1.5px 0 0 rgba(255, 255, 255, .14); }
.m62-slot { width: 34px; height: 34px; border-radius: 7px; font-weight: 700; font-size: 15px; background: color-mix(in oklch, var(--slot) 32%, var(--m-key)); box-shadow: 0 2px 0 rgba(0, 0, 0, .35); }
.m62-slot.empty { background: color-mix(in oklch, var(--slot) 10%, var(--m-key)); color: color-mix(in oklch, var(--m-text), transparent 45%); }
.m62-slot.on { background: var(--slot); color: var(--slot-ink); box-shadow: 0 2px 0 rgba(0, 0, 0, .35), 0 0 10px color-mix(in oklch, var(--slot), transparent 45%); }
.m62-slot.queued { box-shadow: inset 0 0 0 2px var(--m-led); }
.m62-pats { display: flex; gap: 4px; }
.m62-songkey { display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border-radius: 9px; background: var(--m-key); box-shadow: 0 2px 0 rgba(0, 0, 0, .35); font-weight: 700; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; }
.m62-songkey i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--hw-led-off, #2c3a33); }
.m62-songkey.lit i { background: var(--m-led); box-shadow: 0 0 6px var(--m-led); }
.m62-songkey span { display: grid; justify-items: start; line-height: 1.15; }
.m62-songkey small { font-size: 9px; letter-spacing: .02em; text-transform: none; color: var(--m-muted); font-weight: 400; }
.m62-songkey:disabled { opacity: .5; }
.m62-cells { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 4px; }
.m62-cell { display: flex; align-items: baseline; justify-content: center; border-radius: 6px; background: rgba(255, 255, 255, .05); font-weight: 700; font-size: 13px; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08); }
.m62-cell.filled { background: color-mix(in oklch, var(--slot) 34%, transparent); box-shadow: none; }
.m62-cell sub { font-size: 9px; vertical-align: baseline; opacity: .8; }
.m62-cells.off .m62-cell { opacity: .55; }
.m62-cell.now { background: var(--slot); color: var(--slot-ink); box-shadow: inset 0 0 0 2px var(--m-led); opacity: 1; }
.way2 .m62-cell:not(.filled) { color: var(--m-muted); font-weight: 400; }
.way2 .m62-cell.brush { box-shadow: inset 0 0 0 2px color-mix(in oklch, var(--slot), white 30%); }
.way3 .m62-cell:disabled { opacity: 1; cursor: default; }
.m62-add { display: flex; gap: 6px; }
.m62-plus { padding: 0 12px; border-radius: 8px; background: var(--slot); color: var(--slot-ink); font-weight: 700; font-size: 15px; box-shadow: 0 2px 0 rgba(0, 0, 0, .35); }
.m62-back { width: 40px; border-radius: 8px; background: var(--m-key); font-size: 16px; box-shadow: 0 2px 0 rgba(0, 0, 0, .35); }
.m62-back:disabled { opacity: .45; }

/* B's key in the scope's place: 70 × 30 */
.m62.m62-roll { display: flex; }
.m62.m62-roll .m62-songs { width: 70px; height: 30px; box-sizing: border-box; border-radius: 8px; }
.m62.m62-roll .m62-rollkey { flex: 1; gap: 4px; padding: 0 3px 0 5px; font-size: 9px; }
.m62.m62-roll .m62-style { width: 18px; }

/* B's row on the Pads page: the six patterns, then Song */
.m62.m62-column { display: flex; align-items: stretch; gap: 6px; min-width: 0; }
.m62.m62-column .m62-pats { flex: 1; min-width: 0; gap: 3px; padding: 3px; border-radius: 9px; background: var(--m-well); }
.m62.m62-column .m62-slot { flex: 1; min-width: 0; width: auto; height: auto; font-size: 13px; }
.m62.m62-column .m62-songkey { padding: 0 7px; font-size: 10px; }

/* C's strip along the bottom */
.m62.m62-strip { flex: none; display: flex; align-items: stretch; gap: 6px; height: 38px; }
.m62.m62-strip .m62-rollkey { font-size: 10px; gap: 5px; }
.m62.m62-strip .m62-pats { gap: 3px; padding: 2px; border-radius: 9px; background: var(--m-well); }
.m62.m62-strip .m62-slot { width: 30px; height: auto; font-size: 13px; }
.m62.m62-strip .m62-songkey { font-size: 10px; padding: 0 8px; }
.m62-bar { flex: 1; min-width: 0; display: flex; border: 0; cursor: pointer; gap: 2px; padding: 4px; border-radius: 9px; background: var(--m-well); }
.m62-bar i { flex: 1 1 0; min-width: 0; display: grid; place-items: center; overflow: hidden; border-radius: 4px; font: 700 10px Cousine, ui-monospace, monospace; font-style: normal; background: color-mix(in oklch, var(--slot) 40%, transparent); }
.m62-bar i.now { background: var(--slot); color: var(--slot-ink); box-shadow: inset 0 0 0 2px var(--m-led); }
.m62-bar em { align-self: center; font-size: 10px; font-style: normal; color: var(--m-muted); padding-left: 6px; }
@media (min-width: 700px) {
    .m62.m62-strip .m62-slot { width: 36px; }
    .m62.m62-strip .m62-rollkey { font-size: 11px; }
}
@media (max-width: 600px) {
    .m62.m62-strip .m62-rw { display: none; }
}

/* A's Song page: Roll a song on the left; the patterns, Song and the cells on the right */
.m62.m62-page { height: 100%; display: grid; grid-template-columns: minmax(150px, 34%) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto auto; grid-template-areas: "roll pats" "tip cells" "song cells" "song add"; gap: 8px 12px; }
.m62.m62-page:not(.way3) { grid-template-areas: "roll pats" "tip cells" "song cells" "song cells"; }
.m62.m62-page .m62-songs { grid-area: roll; height: 64px; }
.m62.m62-page .m62-rollkey { flex: 1; font-size: 12px; }
.m62.m62-page .m62-style { width: 34px; }
.m62.m62-page .m62-tip { grid-area: tip; margin: 0; font-size: 10px; line-height: 1.35; color: var(--m-muted); }
.m62.m62-page .m62-pats { grid-area: pats; align-self: center; }
.m62.m62-page .m62-slot { flex: 1; height: 44px; width: auto; font-size: 16px; }
.m62.m62-page .m62-songkey { grid-area: song; align-self: end; height: 52px; padding: 0 14px; font-size: 14px; }
.m62.m62-page .m62-songkey small { font-size: 11px; }
.m62.m62-page .m62-cells { grid-area: cells; grid-template-rows: repeat(2, minmax(0, 1fr)); }
.m62.m62-page .m62-add { grid-area: add; height: 40px; justify-content: flex-end; }
.m62.m62-page.way3 .m62-cells { grid-template-rows: repeat(2, minmax(0, 1fr)); }

.m62-grow { padding: 3px; gap: 3px; height: 44px; box-sizing: border-box; }
.m62-grow i { font-size: var(--fs-1, 11px); }
.m62-grow i sub { font-size: 8px; vertical-align: baseline; opacity: .8; }
.m62-grow.off i { opacity: .55; }

/* The Song sheet (the Simple view's box tapped, C's bar tapped): the patterns, the cells, Song */
.m62.m62-sheet { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto minmax(0, 1fr) auto; grid-template-areas: "pats song" "cells cells" "tip add"; gap: 10px; height: 100%; }
.m62.m62-sheet .m62-pats { grid-area: pats; }
.m62.m62-sheet .m62-slot { flex: 1; width: auto; height: 44px; font-size: 16px; }
.m62.m62-sheet .m62-songkey { grid-area: song; height: 44px; padding: 0 14px; font-size: 13px; }
.m62.m62-sheet .m62-cells { grid-area: cells; grid-template-rows: repeat(2, minmax(0, 1fr)); }
.m62.m62-sheet .m62-cell { font-size: 16px; }
.m62.m62-sheet .m62-add { grid-area: add; height: 44px; }
.m62.m62-sheet .m62-howto { grid-area: tip; align-self: center; margin: 0; font-size: 11px; color: var(--m-muted); }

/* The Simple view's Song box: Song, then the cells (way 3: + and ⌫ after them) */
.m62.m62-box { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--sp-2); height: var(--row); padding: 0 var(--sp-2); border-radius: var(--r-2); background: var(--c-well); }
.m62.m62-box .m62-songkey { flex: none; height: var(--touch); padding: 0 8px; font-size: var(--fs-1); border-radius: var(--r-1); background: var(--c-key); box-shadow: var(--e-1); }
.m62.m62-box .m62-cells { flex: 1; min-width: 0; gap: 3px; }
.m62.m62-box .m62-cell { height: 23px; font-size: var(--fs-1); border-radius: 4px; }
.m62.m62-box .m62-add { flex: none; height: var(--touch); gap: 4px; }
.m62.m62-box .m62-plus { padding: 0 8px; font-size: var(--fs-2); border-radius: var(--r-1); }
.m62.m62-box .m62-back { width: 36px; border-radius: var(--r-1); background: var(--c-key); }
</style>
