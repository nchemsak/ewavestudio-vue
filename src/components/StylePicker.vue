<!-- src/components/StylePicker.vue -->
<!-- The style (item 64; docs/patterns.md, "Styles"): a ▾ joined to the Roll a song key (B of the
     mockups, attached as the maintainer asked), opening the list: Any and the eleven styles of
     src/lib/styles/styles.ts. The key it sits in draws the rubber (TransportKeys.vue, the Simple
     view's in PhoneLayout.vue); this is the ▾ and its list. The list opens downwards, or upwards
     where there's no room below. A click elsewhere or Esc closes it; ↑ ↓ move through it. -->
<template>
    <div ref="root" class="sp" :class="{ up, big, start }">
        <button ref="btn" type="button" class="sp-btn" :aria-label="`Style: ${current.name}`" aria-haspopup="listbox"
            :aria-expanded="open ? 'true' : 'false'" :title="`Style: ${current.name}. Roll a song and every die roll in it`" @click="toggle">
            <svg class="sp-caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
        </button>
        <div v-if="open" ref="list" class="sp-list" role="listbox" aria-label="Style" @keydown="onListKey">
            <button v-for="s in all" :key="s.id" type="button" role="option" class="sp-item" :class="{ on: s.id === modelValue }"
                :aria-selected="s.id === modelValue ? 'true' : 'false'" @click="choose(s.id)">{{ s.name }}</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { ANY_STYLE, STYLES, styleById } from '../lib/styles/styles';

const props = defineProps<{
    modelValue: string; // a style's id, or 'any'
    big?: boolean;      // the Simple view's larger type
}>();
const emit = defineEmits<{ 'update:modelValue': [id: string] }>();

const all = [{ id: ANY_STYLE, name: 'Any style' }, ...STYLES.map((s) => ({ id: s.id, name: s.name }))];
// The song's style, one that left the list too (an old song in Beach): then none is lit in the list
const current = computed(() => styleById(props.modelValue) ?? all[0]!);

const open = ref(false);
const up = ref(false);
// The list's left edge at the key's, where right-aligned it would start off the screen's left
// edge (item 74, note 11: the Play view on an iPad, its key near the left)
const start = ref(false);
const root = ref<HTMLElement | null>(null);
const btn = ref<HTMLButtonElement | null>(null);
const list = ref<HTMLElement | null>(null);
// About as tall as the list (12 rows): upwards when there's less room than that below
const LIST_PX = 330;
function toggle() {
    if (open.value) { close(); return; }
    const r = root.value?.getBoundingClientRect();
    up.value = !!r && window.innerHeight - r.bottom < LIST_PX && r.top > window.innerHeight - r.bottom;
    start.value = false;
    open.value = true;
    nextTick(() => {
        if ((list.value?.getBoundingClientRect().left ?? 0) < 8) start.value = true;
        const items = [...(list.value?.querySelectorAll<HTMLElement>('.sp-item') ?? [])];
        (items.find((b) => b.classList.contains('on')) ?? items[0])?.focus({ preventScroll: true });
    });
}
function close(refocus = false) {
    if (!open.value) return;
    open.value = false;
    if (refocus) btn.value?.focus({ preventScroll: true });
}
function choose(id: string) {
    close(true);
    emit('update:modelValue', id);
}
function onListKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...(list.value?.querySelectorAll<HTMLElement>('.sp-item') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
}
function onDown(e: PointerEvent) {
    if (root.value && !root.value.contains(e.target as Node)) close();
}
function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.stopPropagation(); close(true); }
}
watch(open, (on) => {
    if (on) {
        document.addEventListener('pointerdown', onDown);
        window.addEventListener('keydown', onKey, true);
    } else {
        document.removeEventListener('pointerdown', onDown);
        window.removeEventListener('keydown', onKey, true);
    }
});
onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onDown);
    window.removeEventListener('keydown', onKey, true);
});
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
    outline: 2px solid var(--pt-accent-color, #ff4fd8);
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
    outline: 2px solid hsl(var(--pt-accent) 80% 62%);
    outline-offset: 1px;
}

/* The Simple view's: its own type, a little larger */
.big .sp-list { min-width: 250px; border-radius: 12px; padding: 6px; }
.big .sp-item { padding: 7px 10px; font: inherit; font-size: 15px; font-weight: 700; letter-spacing: .04em; }

.theme-sunrise .sp-list { box-shadow: 0 0 0 2px hsl(var(--pt-accent, 330) 70% 60% / .55), 0 10px 24px rgb(60 30 80 / .25); }
.theme-sunrise .sp-item:hover { background: rgb(60 30 80 / .07); }
</style>
