<!-- src/components/PedalPatterns.vue -->
<!-- The Pedals part's header (item 102, look B of two mockups; the maintainer's note 5 after PR 224: "I
     need to be able to flip back and forth to see the difference in the ones where there is a
     difference"). The patterns A–F, from 1200 px, where the rail with its own is another part (Song): a
     key shows its pattern and plays it, as the rail's does, with a dot while it has pedals of its own.
     Then SONG | JUST B (SONG'S until item 109): whose pedals and mix the pattern showing plays. What's B's own is kept while it
     plays the song's (a small ring on its key), so the two can be told apart by ear, back and forth.
     On the Simple view's FX page (`simple`, item 120) the switch alone, in that view's look: Pedals for
     Whole song | Just B (a key at the page's foot until then, item 73). -->
<template>
    <div v-if="keys" class="pp-keys" role="group" aria-label="Patterns, from the pedals">
        <span class="pp-cap" aria-hidden="true">Pattern</span>
        <span v-for="(s, i) in slots" :key="s.name" class="pp-key" :style="slotColour(i)">
            <button type="button" class="hw-cap hw-cap-sm pp-slot" :class="{ 'hw-down': i === current, 'is-queued': i === queued, empty: !s.filled }"
                :aria-pressed="i === current ? 'true' : 'false'" :aria-label="`Pattern ${s.name}`" :aria-description="says(i)" :title="tip(i)"
                @click="emit('pick', i, $event.shiftKey)">{{ s.name }}</button>
            <i v-if="own[i] || kept[i]" class="pp-mark" :class="{ kept: !own[i] }" aria-hidden="true"></i>
        </span>
    </div>
    <div ref="root" class="pp-whose" :class="{ simple }" role="radiogroup" aria-label="These pedals play in" :style="slotColour(current)" @keydown="onKey">
        <span v-if="simple" class="pp-for" aria-hidden="true">Pedals for</span>
        <button v-for="(just, i) in [false, true]" :key="i" type="button" role="radio" class="pp-side" :class="[simple ? '' : 'hw-cap hw-cap-sm hw-led-left', { 'hw-down': just === !!own[current], just }]"
            :aria-checked="just === !!own[current] ? 'true' : 'false'" :tabindex="just === !!own[current] ? 0 : -1" :title="just ? justTip : songTip"
            @click="emit('just', just)">{{ just ? `Just ${name}` : simple ? 'Whole song' : 'Song' }}</button>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { arrowTo } from '../lib/press';
import { slotColour } from '../lib/patterns/slots';

const props = defineProps<{
    keys: boolean;                               // the patterns' keys too
    slots: { name: string; filled: boolean }[];
    current: number;
    queued: number | null;                       // the pattern waiting for the next bar
    own: boolean[];                              // which play their own pedals and mix
    kept: boolean[];                             // which have one that's put aside
    differ: string[];                            // the pedals that aren't as the song's: "Delay"
    simple?: boolean;                            // the Simple view's switch
}>();
const emit = defineEmits<{ pick: [slot: number, now: boolean]; just: [on: boolean] }>();

const name = computed(() => props.slots[props.current]?.name);
const says = (i: number) => (props.own[i] ? 'Its own pedals and mix' : props.kept[i] ? 'Plays the song’s pedals; its own are kept' : undefined);
const tip = (i: number) => (i === props.queued ? `Pattern ${props.slots[i].name}: next bar (Shift+click: now)`
    : `Pattern ${props.slots[i].name}${props.slots[i].filled ? '' : ' (empty)'}${says(i) ? `. ${says(i)}` : ''}`);
const songTip = computed(() => `Pattern ${name.value} plays the song’s pedals and mix${props.own[props.current] ? '; its own are kept' : ''}`);
const justTip = computed(() => `Pattern ${name.value}’s own pedals and mix${props.differ.length ? `. Not as the song’s: ${props.differ.join(', ')}`
    : props.kept[props.current] ? ', as you left them' : ': they start as the song’s'}`);

// A radio group: one stop for Tab, the arrows to the other side
const root = ref<HTMLElement | null>(null);
function onKey(e: KeyboardEvent) {
    const to = arrowTo(e, props.own[props.current] ? 1 : 0, 0, 1);
    if (to == null) return;
    e.preventDefault();
    e.stopPropagation();
    emit('just', to === 1);
    nextTick(() => root.value?.querySelectorAll<HTMLElement>('.pp-side')[to]?.focus());
}
</script>

<style scoped>
.pp-keys {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-right: 14px;
}

.pp-cap {
    margin-right: 4px;
    font: 700 11px var(--pt-font);
    letter-spacing: .09em;
    text-transform: uppercase;
    opacity: .8;
}

.pp-key {
    position: relative;
    display: inline-flex;
}

/* As the rail's (MachineRail.vue): in the pattern's colour, the one showing down and lit */
.pp-slot {
    min-width: 32px;
    height: 26px;
    padding: 0;
    font: 700 12px var(--pt-font);
    color: var(--slot);
}

.pp-slot.empty:not(.hw-down) {
    opacity: .6;
}

.pp-slot.hw-down {
    color: var(--slot-ink);
    background: var(--slot);
}

.pp-slot.is-queued {
    animation: pp-wait .5s ease-in-out infinite alternate;
}

@keyframes pp-wait {
    to { box-shadow: 0 0 0 2px var(--slot); }
}

@media (prefers-reduced-motion: reduce) {
    .pp-slot.is-queued {
        animation: none;
        box-shadow: 0 0 0 2px var(--slot);
    }
}

/* A pattern with its own: a dot; put aside for the song's: a ring */
.pp-mark {
    position: absolute;
    top: -3px;
    left: -3px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--slot);
    box-shadow: 0 0 0 2px var(--pt-panel, #1d1b18);
    pointer-events: none;
}

.pp-mark.kept {
    background: var(--pt-panel, #1d1b18);
    border: 2px solid var(--slot);
}

.pp-whose {
    display: flex;
    gap: 3px;
    margin-right: 6px;
    padding: 2px;
    border-radius: 8px;
    background: var(--pt-inset, rgb(0 0 0 / .35));
}

.pp-side {
    --hw-led-size: 5px;
    height: 22px;
    padding: 0 8px 0 6px;
    border-radius: 6px;
    font: 600 11px var(--pt-font);
    letter-spacing: .04em;
    text-transform: uppercase;
}

.pp-side.just {
    --hw-led: var(--slot);
}

/* The Simple view's, as its other switches (--c-*, --touch: .pv's, PhoneLayout.vue) */
.pp-whose.simple {
    justify-self: end;
    align-items: center;
    gap: 4px;
    height: var(--touch);
    margin: 0;
    padding: 4px;
    border-radius: var(--r-2);
    background: var(--c-well);
}

.pp-for {
    margin: 0 12px 0 10px;
    font-size: var(--fs-2);
    color: var(--c-muted);
}

.simple .pp-side {
    height: 100%;
    padding: 0 18px;
    border: 0;
    border-radius: calc(var(--r-2) - 3px);
    background: var(--c-key);
    box-shadow: var(--e-1);
    color: var(--c-muted);
    font: 700 14px var(--pt-font);
    letter-spacing: .02em;
    text-transform: none;
    cursor: pointer;
}

.simple .pp-side.hw-down {
    color: var(--c-led);
    background: color-mix(in oklab, var(--c-led) 22%, var(--c-panel));
    box-shadow: inset 0 0 0 1.5px var(--c-led);
}

.theme-sunrise .simple .pp-side.hw-down {
    color: #fff;
    background: var(--c-led);
    box-shadow: none;
}

.simple .pp-side:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}

@media (forced-colors: active) {
    .simple .pp-side.hw-down {
        outline: 2px solid Highlight;
        outline-offset: -2px;
    }
}
</style>
