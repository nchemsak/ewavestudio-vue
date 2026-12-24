<!-- src/components/InstrumentKeys.vue -->
<!-- The four instruments, down the pads' left side in the Full view from 1200 px (the plan's item
     83, look F of its mockups): a key each, its picture (MachinePicture.vue), its name in its
     colour, its LED (a click mutes it) and its level as it plays. They're the machine rail's names
     and LEDs again, in sight whichever part is open under the pads: the rail's rows, with each
     instrument's knobs, FX, Solo and steps, are in the Song part (docs/rail.md). -->
<template>
    <div class="ik" role="group" aria-label="Instruments">
        <div v-for="m in machines" :key="m.id" class="ik-key" :data-machine="m.id"
            :class="{ on: m.id === chosen, muted: m.muted, quiet: m.muted || m.soloedOut }">
            <button type="button" class="ik-pick" :aria-pressed="m.id === chosen ? 'true' : 'false'" :aria-label="`Show ${m.name}`"
                :title="`Show ${m.name} on the pads`" @click="emit('choose', m.id)">
                <MachinePicture :machine="m.id" class="ik-pic" /><b>{{ m.name }}</b>
            </button>
            <button type="button" class="ik-led" role="switch" :aria-checked="!m.muted" :aria-label="`${m.name} on`"
                :title="m.muted ? `Unmute ${m.name}` : `Mute ${m.name}`" @click="emit('toggle-mute', m.id)"></button>
            <LevelMeter class="ik-meter" :read="() => meter(m.id)" :active="active" :label="`${m.name} level meter`" />
        </div>
    </div>
</template>

<script setup lang="ts">
import LevelMeter from './LevelMeter.vue';
import MachinePicture from './MachinePicture.vue';

defineProps<{
    machines: { id: string; name: string; muted: boolean; soloedOut?: boolean }[];
    chosen: string;                 // the one on the pads
    meter: (id: string) => number;  // an instrument's level now
    active: () => boolean;          // whether anything sounds
}>();
const emit = defineEmits<{ (e: 'choose', id: string): void; (e: 'toggle-mute', id: string): void }>();
</script>

<style scoped>
.ik {
    display: grid;
    grid-template-rows: repeat(4, minmax(0, 1fr));
    gap: 8px;
    padding: 12px 6px 14px 14px;
}

.ik-key {
    position: relative;
    border-radius: 12px;
    background: linear-gradient(var(--cap-hi, #3a2c62), var(--cap-lo, #2a1d4c));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .13), 0 2px 0 rgb(0 0 0 / .55), 0 3px 6px rgb(0 0 0 / .35);
}

/* The one on the pads: down, ringed in its colour */
.ik-key.on {
    background: linear-gradient(color-mix(in oklab, var(--mc) 26%, #120a22), color-mix(in oklab, var(--mc) 14%, #120a22));
    box-shadow: inset 0 2px 6px rgb(0 0 0 / .6), inset 0 0 0 1.5px var(--mc), 0 0 16px color-mix(in oklab, var(--mc), transparent 72%);
}

.ik-pick {
    display: grid;
    grid-template-columns: 62px minmax(0, 1fr);
    align-items: center;
    gap: 9px;
    width: 100%;
    height: 100%;
    padding: 0 10px 10px;
    border: 0;
    border-radius: 12px;
    background: none;
    text-align: left;
    cursor: pointer;
}

.ik-pick:focus-visible,
.ik-led:focus-visible {
    outline: 2px solid hsl(var(--pt-accent) 82% 62%);
    outline-offset: 2px;
}

.ik-pic {
    width: 62px;
    height: 42px;
}

.ik-pick b {
    font: 700 16px/1 Cousine, ui-monospace, monospace;
    letter-spacing: .05em;
    color: color-mix(in oklab, var(--mc) 78%, white);
}

/* Muted, or silenced by another's Solo */
.ik-key.quiet .ik-pick {
    opacity: .45;
}

/* The LED: an 11 px light on a 24 px button */
.ik-led {
    position: absolute;
    top: 5px;
    right: 5px;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
}

.ik-led::before {
    content: "";
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: var(--hw-led, #7dffb0);
    box-shadow: 0 0 7px var(--hw-led, #7dffb0);
}

.ik-key.muted .ik-led::before {
    background: var(--hw-led-off, #2b3a33);
    box-shadow: inset 0 1px 2px rgb(0 0 0 / .6);
}

.ik-key .ik-meter {
    position: absolute;
    left: 81px;
    right: 12px;
    bottom: 10px;
    display: grid;
    gap: 2px;
    width: auto;
    height: 6px;
}
</style>
