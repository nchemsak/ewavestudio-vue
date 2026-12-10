<!-- src/components/LevelMeter.vue -->
<!-- A machine's level as eight LEDs: the rail's meters (PR 116) and the Sound sections' and
     phone mode's (PR 118). It reads `read()` on the views' clock (30 times a second,
     src/lib/viewClock.ts; every frame until item 54) while `active()` and on screen, falling
     back smoothly. A component of its own, so a meter's change redraws only it. -->
<template>
    <span ref="el" class="lm" role="meter" :aria-label="label" aria-valuemin="0" aria-valuemax="8" :aria-valuenow="lit"><b
            v-for="n in 8" :key="n" :class="{ on: n <= lit, hot: n >= 7 }"></b></span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { meterLeds } from '../lib/meter';
import { everyViewFrame, fallAfter, watchOnScreen, type OnScreen } from '../lib/viewClock';

// What's left of the level each 1/60 s once it's gone: the LEDs fall back over about half a second
const FALL = 0.88;

const props = defineProps<{ read: () => number; active: () => boolean; label: string }>();
const el = ref<HTMLElement | null>(null);
const lit = ref(0);
let held = 0;
let screen: OnScreen | null = null;
let stop = () => { };
// False at rest (every LED out) or out of sight: the views' clock can stop
function tick(_now: number, dt: number) {
    if (screen && !screen.on()) return false;
    const active = props.active();
    held = Math.max(active ? props.read() : 0, held * fallAfter(FALL, dt));
    const n = meterLeds(held);
    if (n !== lit.value) lit.value = n;
    return active || n > 0;
}
onMounted(() => {
    if (el.value) screen = watchOnScreen(el.value);
    stop = everyViewFrame(tick);
});
onBeforeUnmount(() => { stop(); screen?.stop(); });
</script>

<style scoped>
.lm {
    display: inline-grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 1px;
    width: 40px;
    height: 10px;
    vertical-align: middle;
}

.lm b {
    border-radius: 1px;
    background: rgba(0, 0, 0, 0.5);
}

.lm b.on {
    background: #3ddc97;
    box-shadow: 0 0 3px #3ddc97;
}

.lm b.on.hot {
    background: #ffd166;
    box-shadow: 0 0 3px #ffd166;
}
</style>
