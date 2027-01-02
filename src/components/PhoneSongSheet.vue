<!-- src/components/PhoneSongSheet.vue -->
<!-- Phone mode's Song sheet (item 112; the maintainer's note 10 after PR 229): a smaller version of the
     Simple view's, opened from SONG beside A–F or from Edit. Along its head the patterns A–F: the one
     picked is the brush (useSongBrush.ts), what a tap on a cell puts there, and the pattern that Copy and
     the ambient sounds along the foot are about. Copy waits for another of those letters. The cells are
     in their patterns' colours, each ×N under its letter. Chop, the crash and the sweeps are left out:
     they still play. A chunk of its own. -->
<template>
    <div ref="sheet" class="ps" role="dialog" aria-modal="true" aria-label="Build the song">
        <div class="ps-head">
            <div class="ps-title"><b>Song</b><small>{{ length }}</small></div>
            <div class="ps-pats" role="radiogroup" :aria-label="copying ? `Copy ${name} to` : 'The pattern a tap puts in'">
                <button v-for="(n, i) in ctx.slotNames" :key="n" type="button" role="radio" class="ps-slot"
                    :class="{ on: brush === +i, empty: !ctx.slots[i]?.filled, waits: copying && brush !== +i }" :aria-checked="brush === +i ? 'true' : 'false'"
                    :style="slotColour(+i)" :aria-label="copying && brush !== +i ? `Copy ${name} to ${n}` : `Pattern ${n}`" @click="pick(+i)">{{ n }}</button>
            </div>
            <button type="button" class="ps-x" aria-label="Close" title="Close" @click="emit('close')">✕</button>
        </div>
        <div class="ps-cells">
            <button v-for="(c, i) in ctx.chain" :key="i" type="button" class="ps-cell" :aria-label="cellLabel(+i)"
                :class="{ now: +i === ctx.chainPlaying, filled: c != null }" :style="slotColour(c)"
                @pointerdown="cellDown(+i)" @pointerup="cellUp" @pointerleave="cellUp" @pointercancel="cellUp" @click="tap(+i)"
                @keydown.up.prevent="c != null && ctx.stepRepeat(+i)"
                @contextmenu.prevent>{{ c != null ? ctx.slotNames[c] : +i === firstEmpty ? '+' : '' }}<sub v-if="c != null && (ctx.chainRepeats[i] ?? 1) > 1">×{{ ctx.chainRepeats[i] }}</sub></button>
        </div>
        <p class="ps-how">{{ how }}</p>
        <div class="ps-foot">
            <button type="button" class="pt-btn ps-copy" :aria-pressed="copying ? 'true' : 'false'" :title="`Pattern ${name} into another one, over what it has`"
                @click="copying = !copying; copied = ''">{{ copying ? 'Cancel' : `Copy ${name} to…` }}</button>
            <div class="ps-amb" role="group" :aria-label="`Ambient sounds in pattern ${name}`">
                <span class="ps-word" aria-hidden="true">Ambience<br>in {{ name }}</span>
                <button v-for="s in ambientKeys(ctx.ambience)" :key="s" type="button" class="ps-key" :class="{ on: sounds.includes(s) }"
                    :aria-pressed="sounds.includes(s) ? 'true' : 'false'" :aria-label="`${AMBIENT_NAMES[s]} in pattern ${name}`" :title="AMBIENT_NAMES[s]"
                    @click="ctx.toggleAmbience(brush, s)"><svg viewBox="0 0 32 32" aria-hidden="true"><path :d="AMBIENCE_ICONS[s].line" /><path
                        v-if="AMBIENCE_ICONS[s].solid" :d="AMBIENCE_ICONS[s].solid" class="solid" /></svg></button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { slotColour } from '../lib/patterns/slots';
import { clockText, songSeconds } from '../lib/patterns/songClock';
import { AMBIENT_NAMES, ambientKeys } from '../lib/machines/ambience';
import { AMBIENCE_ICONS } from './ambienceIcons';
import { useLayer } from '../composables/useLayer';
import { useSongBrush } from '../composables/useSongBrush';
import { say } from '../lib/say';

const props = defineProps<{ ctx: any }>();
const emit = defineEmits<{ close: [] }>();
const ctx = props.ctx;
// It takes the keyboard, Esc closes it, and the focus goes back to what opened it (useLayer.ts)
const sheet = ref<HTMLElement | null>(null);
useLayer(() => true, () => sheet.value, () => emit('close'));

const { brush, cellLabel, cellDown, cellUp, cellTap } = useSongBrush(ctx);
brush.value = ctx.currentSlot; // the pattern showing, each time the sheet opens
const name = computed<string>(() => ctx.slotNames[brush.value]);
const sounds = computed(() => ctx.ambience[brush.value] ?? []);
const firstEmpty = computed(() => ctx.chain.indexOf(null));
const length = computed(() => (ctx.songBars ? `${ctx.songBars} bar${ctx.songBars > 1 ? 's' : ''} · ${clockText(songSeconds(ctx.songBars, ctx.tempo))}` : 'empty'));

// A song begun where there was none is what Play plays from then on: Loop | Song is under the sheet
function tap(i: number) {
    const first = !ctx.songBars;
    copied.value = '';
    cellTap(i);
    if (first) ctx.pickSong(true);
}

// Copy, pressed, waits for a letter; the copy is then the one picked. What plays doesn't change
const copying = ref(false);
const copied = ref('');
const how = computed(() => (copying.value ? `Now tap a letter above: it becomes the same as ${name.value}.` : copied.value
    || `Tap a cell to put ${name.value} there, again to take it out. Hold a cell for ×2, ×4, ×8.`));
function pick(i: number) {
    const from = brush.value;
    copied.value = '';
    if (copying.value && i !== from) {
        ctx.copySlot(from, i);
        copied.value = `${ctx.slotNames[i]} is now the same as ${ctx.slotNames[from]}.`;
        say(copied.value);
    }
    copying.value = false;
    brush.value = i;
}
</script>

<style scoped>
/* A sheet over the phone's page, as its others (PhoneLayout.vue's .pl-sheet); keys 40 px tall or more */
.ps {
    position: fixed;
    z-index: 61;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    box-sizing: border-box;
    width: min(780px, calc(100vw - 20px));
    height: min(350px, calc(100vh - 16px));
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto auto;
    gap: 7px;
    padding: 10px;
    border-radius: 14px;
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 40%);
    background: var(--pt-panel);
    box-shadow: 0 10px 30px rgb(0 0 0 / .55);
    color: var(--pt-text);
    font: 400 12px var(--pt-font);
}
.ps button { cursor: pointer; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: manipulation; }
.ps :is(button):focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; }
.ps-head { display: flex; align-items: center; gap: 12px; }
.ps-title { flex: none; min-width: 108px; display: grid; gap: 2px; }
.ps-title b { font: 700 15px/1.1 var(--pt-font); }
.ps-title small { font: 400 11px/1.2 var(--pt-font); color: var(--pt-muted); font-variant-numeric: tabular-nums; }
.ps-pats { flex: 1; min-width: 0; display: flex; gap: 6px; }
.ps-x { flex: none; width: 44px; height: 42px; border: 1px solid var(--pt-btn-border); border-radius: 10px; background: var(--pt-inset); color: var(--pt-text); font: 400 14px var(--pt-font); }

/* The letters, as the Pads page's (.pl-slot); the one picked ringed in its colour */
.ps-slot {
    flex: 1 1 0;
    min-width: 0;
    height: 42px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    color: var(--pt-text);
    font: 700 15px var(--pt-font);
    background: linear-gradient(color-mix(in oklab, var(--slot) 52%, var(--slot-wash)), color-mix(in oklab, var(--slot) 42%, var(--slot-wash-2)));
}
.ps-slot.empty { color: var(--pt-muted); background: linear-gradient(color-mix(in oklab, var(--slot) 18%, var(--slot-wash)), color-mix(in oklab, var(--slot) 12%, var(--slot-wash-2))); }
.theme-sunrise .ps-slot { background: color-mix(in oklab, var(--slot) 32%, #fff); }
.theme-sunrise .ps-slot.empty { background: color-mix(in oklab, var(--slot) 10%, #fff); }
.ps-slot.on,
.theme-sunrise .ps-slot.on { background: var(--slot); color: var(--slot-ink); box-shadow: 0 0 0 2px var(--pt-panel), 0 0 0 4px var(--slot); }
/* Copy waits for one of these */
.ps-slot.waits { box-shadow: inset 0 0 0 2px var(--hw-led); color: var(--pt-text); }

.ps-cells { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: 6px; min-height: 0; }
.ps-cell {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 3px;
    min-width: 0;
    padding: 0;
    border: 1px dashed color-mix(in oklab, var(--pt-text) 26%, transparent);
    border-radius: 9px;
    background: var(--pt-inset);
    color: var(--hw-led);
    font: 400 20px/1 var(--pt-font);
}
.ps-cell.filled { border: 0; background: var(--slot); color: var(--slot-ink); font-weight: 700; font-size: 18px; }
.ps-cell sub { position: static; font: 400 12px/1 var(--pt-font); vertical-align: baseline; }
/* The cell playing: ringed in the sheet's ink, as its colour is its pattern's already */
.ps-cell.now { box-shadow: 0 0 0 2px var(--pt-panel), 0 0 0 4px var(--pt-text); }
.ps-cell:active,
.ps-slot:active { translate: 0 1px; }
.ps-how { margin: 0; font-size: 11px; line-height: 1.25; color: var(--pt-muted); white-space: nowrap; }

.ps-foot { display: flex; align-items: stretch; gap: 12px; height: 40px; }
.ps-copy { flex: none; width: 104px; height: 40px; padding: 0; font-size: 12px; white-space: nowrap; }
.ps-amb { flex: 1; min-width: 0; display: flex; align-items: stretch; gap: 5px; }
.ps-word { flex: none; align-self: center; margin-right: 3px; font-size: 11px; line-height: 1.2; color: var(--pt-muted); }
.ps-key { flex: 1 1 0; min-width: 0; display: grid; place-items: center; padding: 0; border: 0; border-radius: 8px; background: var(--pt-inset); color: var(--pt-muted); }
.ps-key.on { color: var(--hw-led); box-shadow: inset 0 0 0 1.5px var(--hw-led); background: color-mix(in oklab, var(--hw-led) 16%, var(--pt-inset)); }
.ps-key svg { width: 25px; height: 25px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.ps-key .solid { fill: currentColor; stroke-width: 1; }
</style>
