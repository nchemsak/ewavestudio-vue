<!-- src/components/StylePicker.vue -->
<!-- The style (item 64; docs/patterns.md, "Styles"): a ▾ joined to the Roll a song key (B of the
     mockups, attached as the maintainer asked), opening the list: Any and the eleven styles of
     src/lib/styles/styles.ts. The key it sits in draws the rubber (TransportKeys.vue, the Simple
     view's in PhoneLayout.vue); this is the ▾ and its list. The list opens downwards, or upwards
     where there's no room below. A click elsewhere or Esc closes it; ↑ ↓ move through it (useLayer.ts).
     `list` says it's open, so what it sits in is lifted over the pads by a class (`list-open`), not by
     `:has()`, which Safari before 15.4 and Firefox before 121 don't know (item 88). In phone mode the style the
     song was rolled in says which kind, small at its row's end (`rolled`, item 92): the other two views say it
     beside the list, under KEY and on the key, so theirs doesn't (item 109, the maintainer's note 11 after PR 229). -->
<template>
    <div ref="root" class="sp" :class="{ up, big, start }">
        <button type="button" class="sp-btn" :aria-label="`Style: ${current.name}`" aria-haspopup="listbox"
            :aria-expanded="open ? 'true' : 'false'" :title="`Style: ${current.name}. Roll a song and every die roll in it`" @click="toggle">
            <svg class="sp-caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
        </button>
        <div v-if="open" ref="list" class="sp-list" role="listbox" aria-label="Style">
            <button v-for="s in all" :key="s.id" type="button" role="option" class="sp-item" :class="{ on: s.id === modelValue, rolled: kindIn(s.short) }"
                :aria-selected="s.id === modelValue ? 'true' : 'false'"
                :aria-description="kindIn(s.short) ? `The song was rolled as ${rolled!.kind}` : undefined" @click="choose(s.id)">{{ s.name }}<small v-if="kindIn(s.short)" class="sp-kind" aria-hidden="true">{{ rolled!.kind }}</small></button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { ANY_STYLE, STYLES, styleById } from '../lib/styles/styles';
import type { Rolled } from '../lib/styles/rolled';
import { useLayer } from '../composables/useLayer';
import { pageFloor } from '../lib/pageFloor';

const props = defineProps<{
    modelValue: string; // a style's id, or 'any'
    big?: boolean;      // the Simple view's larger type
    rolled?: Rolled | null; // what the song was rolled as, for phone mode's list
}>();
const emit = defineEmits<{ 'update:modelValue': [id: string]; list: [open: boolean] }>();

const all = [{ id: ANY_STYLE, name: 'Any style', short: '' }, ...STYLES.map((s) => ({ id: s.id, name: s.name, short: s.short }))];
// The song's style, one that left the list too (an old song in Beach): then none is lit in the list
const current = computed(() => styleById(props.modelValue) ?? all[0]!);

const kindIn = (short: string) => !!props.rolled && props.rolled.style === short;

const open = ref(false);
const up = ref(false);
// The list's left edge at the key's, where right-aligned it would start off the screen's left
// edge (item 74, note 11: the Play view on an iPad, its key near the left)
const start = ref(false);
const root = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
// About as tall as the list (12 rows): upwards when there's less room than that below
const LIST_PX = 330;
function toggle() {
    if (open.value) { close(); return; }
    const r = root.value?.getBoundingClientRect();
    const below = r ? pageFloor() - r.bottom : 0;
    up.value = !!r && below < LIST_PX && r.top > below;
    start.value = false;
    open.value = true;
    nextTick(() => { if ((list.value?.getBoundingClientRect().left ?? 0) < 8) start.value = true; });
}
function close() { open.value = false; }
function choose(id: string) {
    close();
    emit('update:modelValue', id);
}
function onDown(e: PointerEvent) {
    if (root.value && !root.value.contains(e.target as Node)) close();
}
watch(open, (on) => emit('list', on), { flush: 'sync' });
watch(open, (on) => (on ? document.addEventListener('pointerdown', onDown) : document.removeEventListener('pointerdown', onDown)));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDown));
useLayer(open, () => list.value, close, { list: true });
</script>

<style scoped>
/* The list is the presets' (an LCD; amber in Analog, paper in Sunrise) */
.sp {
    --lcd-bg: #0c1118;
    --lcd-ink: #cfe0ff;
    position: relative;
    display: flex;
    align-self: stretch;
}

.theme-analog .sp {
    --lcd-bg: #160f05;
    --lcd-ink: #ffcf8a;
}

.theme-sunrise .sp {
    --lcd-bg: var(--pt-panel, #fffaf0);
    --lcd-ink: var(--pt-text, #3b2a55);
}

/* The ▾: printed on the key's rubber, which the key around it draws */
.sp-btn {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    border-radius: inherit;
    background: none;
    color: inherit;
    cursor: pointer;
}

.sp-btn:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: -3px;
}

.sp-caret {
    width: 10px;
    height: 6px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 0 rgb(0 0 0 / .5));
}

.big .sp-caret {
    width: 13px;
    height: 8px;
    filter: none;
}

.sp-btn[aria-expanded="true"] .sp-caret {
    rotate: 180deg;
}

.sp-list {
    position: absolute;
    right: 0;
    top: calc(100% + 8px);
    z-index: 60;
    min-width: 210px;
    display: flex;
    flex-direction: column;
    padding: 4px;
    border-radius: 8px;
    background: var(--lcd-bg);
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / 0.6), 0 10px 24px rgb(0 0 0 / 0.6);
}

.start .sp-list {
    left: 0;
    right: auto;
}

.up .sp-list {
    top: auto;
    bottom: calc(100% + 8px);
}

.sp-item {
    padding: 5px 8px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--lcd-ink);
    font: 700 10.5px var(--pt-font);
    letter-spacing: .06em;
    text-transform: uppercase;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
}

.sp-item:hover { background: rgb(255 255 255 / .08); }
.sp-item.on { color: var(--hw-led, #5dffb0); }

.sp-item:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

/* The kind the song was rolled as, at its style's row's end (item 92) */
.sp-item.rolled { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; }
.sp-kind { font: 400 1em var(--pt-font); letter-spacing: .02em; text-transform: none; color: var(--hw-led, #5dffb0); }

/* The Simple view's: its own type, a little larger */
.big .sp-list { min-width: 250px; border-radius: 12px; padding: 6px; }
.big .sp-item { padding: 7px 10px; font: inherit; font-size: 15px; font-weight: 700; letter-spacing: .04em; }

.theme-sunrise .sp-list { box-shadow: 0 0 0 2px hsl(var(--pt-accent, 330) 70% 60% / .55), 0 10px 24px rgb(60 30 80 / .25); }
.theme-sunrise .sp-item:hover { background: rgb(60 30 80 / .07); }
</style>
