<!-- src/components/Mock83Lid.vue
     Item 83's mockup C (no PR): a lid over a piece (Sound, Compose), a roll-top of slats. It names
     what's inside, with an LED lit by what's switched on, and a click anywhere on it opens it. -->
<template>
    <button type="button" class="m83-lid" :class="roll ? `is-${roll}` : ''" aria-expanded="false" :aria-controls="controls" :aria-label="`Open ${name}`" @click="emit('open')">
        <span class="m83-lid-row">
            <span class="m83-lid-in">
                <span v-for="t in inside" :key="t.label" class="m83-lid-t"><i v-if="t.on !== undefined" :class="{ lit: t.on }"></i>{{ t.label }}</span>
            </span>
            <span class="m83-lid-open">Open <svg viewBox="0 0 12 8" width="11" height="8" aria-hidden="true"><path d="M1.5 1.5 L6 6 L10.5 1.5" /></svg></span>
        </span>
        <span class="m83-lid-grip" aria-hidden="true"></span>
    </button>
</template>

<script setup lang="ts">
defineProps<{ name: string; controls: string; inside: { label: string; on?: boolean }[]; roll?: '' | 'up' | 'down' }>();
const emit = defineEmits<{ (e: 'open'): void }>();
</script>

<style scoped>
/* Slats 15 px apart, in the piece's own colours, darker: a roll-top that fills any height */
.m83-lid {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 60px;
    padding: 0 12px;
    border: 0;
    border-radius: 10px;
    background:
        repeating-linear-gradient(180deg, rgb(255 255 255 / .1) 0 1px, rgb(255 255 255 / .035) 1px 7px, transparent 7px 13px, rgb(0 0 0 / .5) 13px 15px),
        linear-gradient(180deg, var(--cap-lo), color-mix(in oklab, var(--cap-lo), black 28%));
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .09), inset 0 3px 6px rgb(0 0 0 / .55), 0 1px 0 rgb(255 255 255 / .08);
    color: var(--cap-ink);
    font: 700 10px Cousine, ui-monospace, monospace;
    letter-spacing: .09em;
    text-transform: uppercase;
    cursor: pointer;
    transition: filter .15s;
}

.m83-lid:hover { filter: brightness(1.18); }
.m83-lid:focus-visible { outline: 2px solid var(--hw-led); outline-offset: 2px; }

.m83-lid-row {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 45px;
}

/* On its way up or down it's over the cards: rolled from its foot, its slats going with it */
.m83-lid.is-up,
.m83-lid.is-down {
    position: absolute;
    z-index: 4;
    inset: 44px 10px 10px;
    pointer-events: none;
    animation: m83-roll .32s cubic-bezier(.4, .1, .3, 1) both;
}
.m83-lid.is-down { animation-direction: reverse; animation-timing-function: cubic-bezier(.6, 0, .7, .8); }
@keyframes m83-roll {
    from { clip-path: inset(0 0 0 0 round 10px); }
    to { clip-path: inset(0 0 100% 0 round 10px); }
}

/* What's inside, printed on a plate over the slats */
.m83-lid-in {
    flex: 0 1 auto;
    display: flex;
    flex-wrap: wrap;
    gap: 2px 15px;
    padding: 6px 12px;
    border-radius: 6px;
    background: color-mix(in oklab, var(--cap-lo), black 42%);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), 0 1px 3px rgb(0 0 0 / .5);
    text-align: left;
}

.m83-lid-t { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; opacity: .88; }
.m83-lid-t i { width: 6px; height: 6px; border-radius: 50%; background: var(--hw-led-off); }
.m83-lid-t i.lit { background: var(--hw-led); box-shadow: 0 0 6px var(--hw-led); }

.m83-lid-open {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 12px;
    border-radius: 7px;
    background: linear-gradient(var(--cap-hi), var(--cap-lo));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .16), 0 2px 0 var(--cap-edge), 0 4px 6px rgb(0 0 0 / .35);
    font-size: 11px;
}

.m83-lid-open path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

/* The grip along its foot */
.m83-lid-grip {
    position: absolute;
    left: 50%;
    bottom: 5px;
    width: 74px;
    height: 5px;
    margin-left: -37px;
    border-radius: 3px;
    background: linear-gradient(#c5cad6, #6e7484);
    box-shadow: 0 1px 2px rgb(0 0 0 / .7);
}
</style>
