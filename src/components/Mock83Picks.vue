<!-- src/components/Mock83Picks.vue
     Item 83's mockup F (no PR), the different approach: one part at a time, as Korg's Gadget shows
     one gadget under its song. The pads are the big thing, across the page, with the four
     instruments beside them; under them four small boxes, each with a live picture of its part
     (the song, the key, the sound, the pedals); and one cord, from the pads to the box whose part
     is open below. It's the LFO card's cable made big: a click on another box moves the plug over
     and opens that part. -->
<template>
    <div class="m83f-players" role="group" aria-label="Instruments">
        <div v-for="m in machines" :key="m.id" class="m83f-player" :data-machine="m.id" :class="{ on: m.id === chosen, off: m.muted }">
            <button type="button" class="m83f-pick" :aria-pressed="m.id === chosen" :title="`Show ${m.name} on the pads`" @click="emit('choose', m.id)">
                <MachinePicture :machine="(m.id as any)" class="m83f-pic" /><b>{{ m.name }}</b>
            </button>
            <button type="button" class="m83f-led" role="switch" :aria-checked="!m.muted" :aria-label="`${m.name} sounds`"
                :title="m.muted ? `Unmute ${m.name}` : `Mute ${m.name}`" @click="emit('mute', m.id)"></button>
            <LevelMeter class="m83f-meter" :read="() => level(m.id)" :active="active" :label="`${m.name}'s level`" />
        </div>
    </div>

    <div class="m83f-parts" role="tablist" aria-label="What's under the pads">
        <button v-for="p in parts" :key="p.id" type="button" role="tab" class="m83f-part" :class="{ on: p.id === open }" :aria-selected="p.id === open"
            :title="turnTo && p.id === open ? `Turn ${p.name} round to its ${turnTo}` : `Open ${p.name}`" @click="turnTo && p.id === open ? emit('turn') : emit('open', p.id)">
            <i class="m83f-jack" :data-part="p.id" aria-hidden="true"></i>
            <span class="m83f-screen" aria-hidden="true">
                <span v-if="p.id === 'song'" class="m83f-chain"><i v-for="(c, i) in cells" :key="i" :style="c.style" :class="{ now: c.now, empty: c.empty }">{{ c.name }}</i></span>
                <svg v-else-if="p.id === 'compose'" viewBox="0 0 98 40"><g v-for="(k, i) in whites" :key="`w${i}`"><rect :x="i * 14 + .5" y="0" width="13" height="40" rx="2" :class="k === root ? 'kr' : 'kw'" /></g><rect v-for="k in blacks" :key="`b${k.n}`" :x="k.x" y="0" width="8" height="25" rx="1.5" :class="k.n === root ? 'kr' : 'kb'" /></svg>
                <svg v-else-if="p.id === 'sound'" viewBox="0 0 120 40" preserveAspectRatio="none" :data-machine="chosen"><path ref="wave" class="m83f-wave" d="M0 20 H120" /></svg>
                <span v-else class="m83f-pedals"><i v-for="f in fx" :key="f.id" :class="[f.id, { lit: f.on }]"></i></span>
            </span>
            <!-- H: the open box is the key that turns its part round -->
            <span class="m83f-words"><b>{{ p.name }}</b><span v-if="turnTo && p.id === open" class="hw-cap hw-cap-sm m83f-turn"><svg viewBox="0 0 20 14" aria-hidden="true"><path d="M16.500 5.200C15.400 3.300 12.900 2 10 2 5.900 2 2.500 4.200 2.500 7S5.900 12 10 12c1.400 0 2.700-.3 3.800-.7" /><path d="M17.400 1.500v4h-4" /></svg>See the {{ turnTo }}</span><small v-else>{{ p.says }}</small></span>
        </button>
    </div>

    <svg ref="svg" class="m83-cords" :class="{ 'm83f-bare': bare }" :width="size.w" :height="size.h" aria-hidden="true">
        <g v-for="(c, i) in cords" :key="c.id">
            <Mock83Cord :d="paths[i] ?? ''" :r="backs[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
            <path v-for="k in 3" :key="k" class="m83-run" :data-light="c.id" :style="{ '--k': c.colour }" pathLength="100" />
        </g>
    </svg>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import LevelMeter from './LevelMeter.vue';
import MachinePicture from './MachinePicture.vue';
import Mock83Cord from './Mock83Cord.vue';
import { useMock83Cords } from '../composables/useMock83Cords';
import { everyViewFrame, wakeViews } from '../lib/viewClock';

const props = defineProps<{
    machines: { id: string; name: string; muted: boolean }[];
    chosen: string;
    open: string;
    level: (id: string) => number;
    active: () => boolean;
    /** The chain's cells: a pattern's number each, or null */
    chain: (number | null)[];
    slotNames: string[];
    slotStyle: (i: number | null) => any;
    cell: number;
    bars: number;
    root: string;
    scale: string;
    sound: string;
    fx: { id: string; name: string; on: boolean }[];
    step: number;
    playing: boolean;
    /** H: the side a click on the open box turns its part to */
    turnTo?: 'back' | 'front';
    /** G: the parts are turned round, so the cord's gone */
    bare?: boolean;
}>();
const emit = defineEmits<{ (e: 'choose', id: string): void; (e: 'mute', id: string): void; (e: 'open', part: string): void; (e: 'turn'): void }>();

const cells = computed(() => {
    const used = props.chain.some((c) => c != null);
    return Array.from({ length: 16 }, (_, i) => {
        const c = used ? props.chain[i] ?? null : i ? null : 0;
        return { name: c == null ? '' : props.slotNames[c], style: props.slotStyle(c), now: i === props.cell, empty: c == null };
    });
});
const parts = computed(() => {
    const on = props.fx.filter((f) => f.on).map((f) => f.name);
    return [
        { id: 'song', name: 'Song', says: props.bars ? `Mixer · ${props.bars} bars` : 'Mixer and patterns' },
        { id: 'compose', name: 'Compose', says: `${props.root} ${props.scale.replace(/^natural/, '').replace(/([A-Z])/g, ' $1').trim().toLowerCase()}` },
        { id: 'sound', name: 'Sound', says: `${props.machines.find((m) => m.id === props.chosen)?.name} · ${props.sound}` },
        { id: 'fx', name: 'Pedals', says: on.length ? `${on.join(', ')} on` : 'All off' },
    ];
});

// The picture on Compose's box: an octave, the key's note lit
const whites = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const blacks = [{ n: 'C#', x: 10 }, { n: 'Eb', x: 24 }, { n: 'F#', x: 52 }, { n: 'Ab', x: 66 }, { n: 'Bb', x: 80 }];

// Sound's: a wave as tall as the instrument is loud now
const wave = ref<SVGPathElement[] | null>(null);
let phase = 0, size0 = 0;
function draw(_now: number, dt: number) {
    const el = Array.isArray(wave.value) ? wave.value[0] : wave.value as unknown as SVGPathElement | null;
    const to = props.active() ? Math.min(1, props.level(props.chosen) * 1.25) : 0;
    size0 += (to - size0) * Math.min(1, dt / 90);
    phase += dt * .009;
    const a = 3 + size0 * 15;
    let d = '';
    for (let x = 0; x <= 120; x += 4) d += `${d ? 'L' : 'M'}${x} ${(20 - a * Math.sin(x / 9 + phase) * (.62 + .38 * Math.sin(x / 21 - phase * .6))).toFixed(1)}`;
    el?.setAttribute('d', d);
    return props.active() || size0 > .01;
}

// THE CORD START
const svg = ref<SVGSVGElement | null>(null);
const size = ref({ w: 0, h: 0 });
const { cords, paths, backs, plugs, set, run, push } = useMock83Cords(svg);
const S = .82, OUT = 30 * S;
function lay(move = false) {
    const grid = svg.value?.parentElement;
    const pads = grid?.querySelector('.ds-steps')?.getBoundingClientRect(), jack = grid?.querySelector(`.m83f-jack[data-part="${props.open}"]`)?.getBoundingClientRect();
    if (!grid || !pads || !jack || !jack.width) return set([]);
    const o = grid.getBoundingClientRect();
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const from = { x: o.width / 2, y: pads.bottom - o.top }, to = { x: jack.left + jack.width / 2 - o.left, y: jack.top - o.top };
    const far = Math.min(1, Math.abs(from.x - to.x) / 420);
    set([{
        id: 'open', colour: 'var(--hw-led)', width: 9.5,
        a: { x: from.x, y: from.y + OUT, dx: 0, dy: 1 }, b: { x: to.x, y: to.y - OUT, dx: 0, dy: -1 },
        hang: { reach: 24 + 22 * far, sagA: 6, sagB: 8 },
        plugs: [{ kind: 'side', x: from.x, y: from.y, turn: 90, size: S }, { kind: 'side', x: to.x, y: to.y, turn: 270, size: S }],
    }], move);
}
watch(() => props.open, () => nextTick(() => lay(true)));
watch(() => (props.playing ? props.step : -1), (s, was) => {
    if (s < 0) return;
    if (was === -1) push('open', 60, 60);
    if (s % 4 === 0) run('open');
    wakeViews();
});
// THE CORD END

let ro: ResizeObserver | null = null, stop: (() => void) | null = null;
onMounted(() => {
    lay();
    const grid = svg.value?.parentElement;
    if (grid) { ro = new ResizeObserver(() => lay()); ro.observe(grid); for (const e of Array.from(grid.children)) if (e !== svg.value) ro.observe(e); }
    stop = everyViewFrame(draw) as unknown as () => void;
});
onBeforeUnmount(() => { ro?.disconnect(); stop?.(); });
</script>

<style scoped>
.m83f-players, .m83f-parts { display: none; }

@media (min-width: 1200px) {
    /* The instruments, down the pads' left side: the pads' own piece goes on under them */
    .m83f-players {
        grid-area: players;
        align-self: stretch;
        display: grid;
        grid-template-rows: repeat(4, minmax(0, 1fr));
        gap: 8px;
        padding: 12px 6px 14px 14px;
    }
    .m83f-player {
        position: relative;
        border-radius: 12px;
        background: linear-gradient(var(--cap-hi, #3a2c62), var(--cap-lo, #2a1d4c));
        box-shadow: inset 0 1px 0 rgb(255 255 255 / .13), 0 2px 0 rgb(0 0 0 / .55), 0 3px 6px rgb(0 0 0 / .35);
    }
    .m83f-player.on {
        background: linear-gradient(color-mix(in oklab, var(--mc) 26%, #120a22), color-mix(in oklab, var(--mc) 14%, #120a22));
        box-shadow: inset 0 2px 6px rgb(0 0 0 / .6), inset 0 0 0 1.5px var(--mc), 0 0 16px color-mix(in oklab, var(--mc), transparent 72%);
    }
    .m83f-pick {
        display: grid;
        grid-template-columns: 62px 1fr;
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
    .m83f-pick:focus-visible, .m83f-part:focus-visible { outline: 2px solid hsl(var(--pt-accent) 82% 62%); outline-offset: 2px; }
    .m83f-pic { width: 62px; height: 42px; }
    .m83f-pick b { font: 700 16px/1 Cousine, ui-monospace, monospace; letter-spacing: .05em; color: color-mix(in oklab, var(--mc) 78%, white); }
    .m83f-player.off .m83f-pick { opacity: .45; }
    .m83f-led { position: absolute; top: 5px; right: 5px; width: 24px; height: 24px; padding: 0; border: 0; background: none; cursor: pointer; }
    .m83f-led::before {
        content: "";
        display: block;
        width: 11px;
        height: 11px;
        margin: auto;
        border-radius: 50%;
        background: var(--hw-led);
        box-shadow: 0 0 7px var(--hw-led);
    }
    .off .m83f-led::before { background: var(--hw-led-off, #2b3a33); box-shadow: inset 0 1px 2px rgb(0 0 0 / .6); }
    .m83f-meter { position: absolute; left: 81px; right: 12px; bottom: 10px; display: grid; grid-template-columns: repeat(8, 1fr); gap: 2px; width: auto; height: 6px; }

    /* The four boxes */
    .m83f-parts { grid-area: parts; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
    .m83f-part {
        position: relative;
        display: grid;
        grid-template-columns: 124px minmax(0, 1fr);
        align-items: center;
        gap: 14px;
        padding: 14px 16px 12px;
        border: 1px solid rgb(255 255 255 / .1);
        border-radius: 16px;
        background: var(--piece-body);
        box-shadow: inset 0 1px 0 var(--piece-hi), 0 2px 0 rgb(0 0 0 / .55), 0 10px 20px rgb(0 0 0 / .38);
        color: var(--pt-text);
        text-align: left;
        cursor: pointer;
    }
    .m83f-part:not(.on):hover { transform: translateY(-2px); }
    /* The open one joins its part below */
    .m83f-part.on { border-radius: 16px 16px 0 0; box-shadow: inset 0 1px 0 var(--piece-hi), 0 -2px 18px color-mix(in oklab, var(--hw-led), transparent 86%); }
    .m83f-part.on::after {
        content: "";
        position: absolute;
        left: -1px;
        right: -1px;
        top: 100%;
        height: 17px;
        border-inline: 1px solid rgb(255 255 255 / .1);
        background: var(--pt-surface-2);
        z-index: 1;
    }
    .m83f-words { display: grid; gap: 7px; min-width: 0; }
    .m83f-words b { font: 700 17px/1 Cousine, ui-monospace, monospace; letter-spacing: .1em; text-transform: uppercase; }
    .m83f-words small { font: 700 11px/1.25 Cousine, ui-monospace, monospace; opacity: .72; }
    .m83f-part.on b { color: var(--hw-led); text-shadow: 0 0 10px color-mix(in oklab, var(--hw-led), transparent 45%); }

    .m83f-turn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        justify-self: start;
        height: 25px;
        padding: 0 10px 0 8px;
        border-radius: 7px;
        font: 700 11.500px/1 Cousine, ui-monospace, monospace;
        white-space: nowrap;
    }
    .m83f-turn svg { width: 17px; height: 12px; }
    /* (a narrower box: the key keeps clear of its edge) */
    @media (max-width: 1320px) {
        .m83f-part { gap: 10px; padding-inline: 12px; }
        .m83f-turn { gap: 5px; padding: 0 8px 0 7px; font-size: 11px; }
    }
    .m83f-turn path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    /* (it's back once the boxes are) */
    .m83-cords { transition: opacity .15s .5s; }
    .m83-cords.m83f-bare { opacity: 0; transition: opacity .12s; }

    /* A socket on the box's top edge: its nut, seen from the side */
    .m83f-jack {
        position: absolute;
        left: 50%;
        top: -7px;
        width: 26px;
        height: 7px;
        margin-left: -13px;
        border-radius: 3px 3px 0 0;
        background: linear-gradient(90deg, #5d6270, #e6e9f0 40%, #9aa0ae 60%, #4b4f5c);
        box-shadow: 0 -1px 0 rgb(0 0 0 / .4);
    }

    .m83f-screen {
        display: grid;
        place-items: stretch;
        height: 54px;
        padding: 7px;
        border-radius: 8px;
        background: #0f141b;
        box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 10px rgb(0 0 0 / .6);
    }
    .m83f-screen svg { width: 100%; height: 40px; }
    .kw { fill: #e8e6ef; }
    .kb { fill: #0c0a12; stroke: #3a3644; }
    .kr { fill: var(--hw-led); }
    .m83f-wave { fill: none; stroke: var(--mc); stroke-width: 2.2; vector-effect: non-scaling-stroke; filter: drop-shadow(0 0 4px var(--mc)); }
    .m83f-chain { display: grid; grid-template-columns: repeat(8, 1fr); gap: 2px; }
    .m83f-chain i { display: grid; place-items: center; border-radius: 2.5px; font: 700 9px/1 Cousine, ui-monospace, monospace; color: rgb(0 0 0 / .8); background: color-mix(in oklab, var(--slot, #555), #0f141b 22%); }
    .m83f-chain i.empty { background: rgb(255 255 255 / .07); }
    .m83f-chain i.now { outline: 1.5px solid #fff; background: var(--slot); }
    .m83f-pedals { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .m83f-pedals i { position: relative; border-radius: 4px; background: var(--pc); opacity: .6; box-shadow: inset 0 -9px 0 rgb(0 0 0 / .28); }
    .m83f-pedals i::before { content: ""; position: absolute; top: 5px; left: 50%; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: #4a1016; }
    .m83f-pedals i.lit { opacity: 1; }
    .m83f-pedals i.lit::before { background: #ff4545; box-shadow: 0 0 6px 1px #ff4545; }
    .m83f-pedals .delay { --pc: #f2857c; }
    .m83f-pedals .drive { --pc: #ecc561; }
    .m83f-pedals .reverb { --pc: #b9a2e4; }
    .m83f-pedals .tape { --pc: #6cc9bd; }
}
</style>
