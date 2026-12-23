<!-- src/components/Mock83Back.vue
     Item 83's mockup E (no PR): the backs of A's pieces, as a rack of gear has (Reason's rack is
     turned round with a key). The front is A, with no cable on it; the top bar's Cables key turns
     the pieces round, one after the other, and the cords swing into place. They're real: an
     instrument's plug goes into the pedals or straight into the mix (its FX key), the LFO's into
     what it moves, the pads' into the instrument they play. A click on a socket brings its plug.
     Each back lies over its front's own place in the grid, so nothing moves. -->
<template>
    <template v-if="used">
        <section v-for="p in PLATES" :key="p.id" class="m83b" :class="`m83b-${p.id}`" :style="{ '--i': p.i }" :inert="!open" :aria-label="`${p.name}, the back`">
            <i v-for="k in 4" :key="k" class="m83b-screw" aria-hidden="true"></i>
            <span class="m83b-name" aria-hidden="true">{{ p.name }}</span>
            <i class="m83b-vents" aria-hidden="true"></i>

            <template v-if="p.id === 'pads'">
                <div class="m83b-bay m83b-plays">
                    <span class="m83b-title">The pads play</span>
                    <span class="m83b-jack is-end"><i data-jack="notes-out"></i>Pads</span>
                    <button v-for="m in machines" :key="m.id" type="button" class="m83b-jack" :data-machine="m.id" :class="{ on: m.id === chosen }"
                        :aria-pressed="m.id === chosen" @click="emit('choose', m.id)"><i :data-jack="`plays-${m.id}`"></i><MachinePicture :machine="(m.id as any)" />{{ m.name }}</button>
                </div>
                <span class="m83b-plate" aria-hidden="true"><b>Ephemeral Wave Studio 2</b>Made in a browser. No batteries needed.</span>
                <i class="m83b-slots" aria-hidden="true"></i>
            </template>

            <template v-else-if="p.id === 'song'">
                <div class="m83b-bay m83b-outs">
                    <span class="m83b-title">Instruments</span>
                    <span v-for="m in machines" :key="m.id" class="m83b-jack is-end" :data-machine="m.id"><i :data-jack="`out-${m.id}`"></i>{{ m.name }}</span>
                </div>
                <div class="m83b-bay m83b-mix">
                    <span class="m83b-title">Straight to the mix</span>
                    <button v-for="m in machines" :key="m.id" type="button" class="m83b-jack" :data-machine="m.id" :class="{ on: !m.fx }"
                        :aria-pressed="!m.fx" :aria-label="`${m.name} straight to the mix`" @click="m.fx && emit('fx', m.id)"><i :data-jack="`mix-${m.id}`"></i>{{ m.name }}</button>
                </div>
                <div class="m83b-bay m83b-ends">
                    <span class="m83b-jack is-end"><i data-jack="tune-in"></i>Tunes</span>
                    <span class="m83b-jack is-end"><i data-jack="pedals-back"></i>Pedals</span>
                    <span class="m83b-jack is-end"><i data-jack="speakers"></i>Speakers</span>
                </div>
            </template>

            <template v-else-if="p.id === 'sound'">
                <div class="m83b-bay m83b-lfo">
                    <span class="m83b-title">The LFO moves</span>
                    <span class="m83b-jack is-end on"><i data-jack="lfo-out"></i>LFO</span>
                    <button v-for="t in LFO" :key="t.id" type="button" class="m83b-jack" :class="{ on: t.id === lfo }"
                        :aria-pressed="t.id === lfo" @click="emit('lfo', t.id)"><i :data-jack="`lfo-${t.id}`"></i>{{ t.name }}</button>
                </div>
                <div class="m83b-bay m83b-pedals">
                    <span class="m83b-title">Into the pedals</span>
                    <button v-for="m in machines" :key="m.id" type="button" class="m83b-jack" :data-machine="m.id" :class="{ on: m.fx }"
                        :aria-pressed="m.fx" :aria-label="`${m.name} into the pedals`" @click="!m.fx && emit('fx', m.id)"><i :data-jack="`pedals-${m.id}`"></i>{{ m.name }}</button>
                    <span class="m83b-jack is-end"><i data-jack="pedals-out"></i>Out</span>
                </div>
                <i class="m83b-slots" aria-hidden="true"></i>
                <i class="m83b-fan" aria-hidden="true"></i>
            </template>

            <template v-else>
                <div class="m83b-bay m83b-tunes">
                    <span class="m83b-jack is-end"><i data-jack="tune-out"></i>Tunes</span>
                </div>
                <img class="m83b-sticker" :src="logo" alt="" />
                <i class="m83b-slots" aria-hidden="true"></i>
            </template>
        </section>
        <svg ref="root" class="m83-cords m83b-cords" :class="{ up: corded }" :width="size.w" :height="size.h" aria-hidden="true">
            <g v-for="(c, i) in cords" :key="c.id">
                <Mock83Cord :d="paths[i] ?? ''" :r="backs[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
                <path v-for="k in 3" :key="k" class="m83-run" :data-light="c.id" :style="{ '--k': c.colour }" pathLength="100" />
            </g>
        </svg>
    </template>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import logo from '../assets/eWaveLogo.webp';
import MachinePicture from './MachinePicture.vue';
import Mock83Cord, { type CordPlug } from './Mock83Cord.vue';
import { useMock83Cords, type CordSpec } from '../composables/useMock83Cords';
import type { Hang } from '../lib/mock83Cord';

const props = defineProps<{
    open: boolean;
    machines: { id: string; name: string; fx: boolean }[];
    chosen: string;
    lfo: string;
    lfoOn: boolean;
    /** 0–15, the step playing */
    step: number;
    playing: boolean;
    /** Whether an instrument plays at a step */
    hits: (step: number, id?: string) => boolean;
}>();
const emit = defineEmits<{ (e: 'fx', id: string): void; (e: 'choose', id: string): void; (e: 'lfo', id: string): void }>();

const PLATES = [{ id: 'pads', name: 'Pads', i: 0 }, { id: 'song', name: 'Song', i: 1 }, { id: 'sound', name: 'Sound', i: 2 }, { id: 'compose', name: 'Compose', i: 3 }];
const LFO = [{ id: 'pitch', name: 'Pitch' }, { id: 'filter', name: 'Filter' }, { id: 'pwm', name: 'Pulse' }, { id: 'amp', name: 'Level' }, { id: 'fm', name: 'FM' }];
const FRONTS = '.ds-transport, .ds-steps, .ds-rail, .ds-sound, .ds-compose';

const used = ref(false), corded = ref(false);
const root = ref<SVGSVGElement | null>(null);
const size = ref({ w: 0, h: 0 });
const { cords, paths, backs, plugs, set, run, push } = useMock83Cords(root);

function lay(move = false) {
    const grid = root.value?.parentElement;
    if (!grid || !corded.value) return;
    const o = grid.getBoundingClientRect();
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const at = (id: string) => { const r = grid.querySelector(`[data-jack="${id}"]`)?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top } : null; };
    const list: CordSpec[] = [];
    const cord = (id: string, colour: string, from: string | { x: number; y: number } | null, to: string | { x: number; y: number } | null, hang: Hang, width = 9) => {
        const a = typeof from === 'string' ? at(from) : from, b = typeof to === 'string' ? at(to) : to;
        if (!a || !b) return;
        const plug = (p: { x: number; y: number }): CordPlug => ({ kind: 'front', x: p.x, y: p.y, size: 1.15 });
        list.push({ id, colour, width, a: { ...a, dx: 0, dy: 0 }, b: { ...b, dx: 0, dy: 0 }, hang, plugs: typeof to === 'string' ? [plug(a), plug(b)] : [plug(a)] });
    };
    const COLOURS: Record<string, string> = { rhythm: '#7cc8ff', bass: '#ffd257', drums: '#ff8f7a', drift: '#6fe0b4' };
    cord('tunes', 'hsl(var(--pt-accent) 82% 62%)', 'tune-out', 'tune-in', { sagA: 90, sagB: 150 });
    cord('plays', COLOURS[props.chosen], 'notes-out', `plays-${props.chosen}`, { sagA: 128 });
    const speakers = at('speakers');
    cord('speakers', '#4a4658', speakers, speakers && { x: innerWidth - o.left + 30, y: speakers.y + 118 }, { sagA: 150, sagB: 0 }, 13);
    cord('wet', '#d9c8ff', 'pedals-out', 'pedals-back', { sagA: 210, sagB: 330 });
    props.machines.forEach((m, i) => cord(`i-${m.id}`, COLOURS[m.id], `out-${m.id}`, m.fx ? `pedals-${m.id}` : `mix-${m.id}`,
        m.fx ? { sagA: 640 - i * 12, sagB: 330 - i * 34 } : { sagA: 190, sagB: 96 }));
    cord('lfo', props.lfoOn ? 'var(--lfo-mod, #ffc53d)' : '#8a7a52', 'lfo-out', `lfo-${props.lfo}`, { sagA: 118 });
    set(list, move);
}

let turns = 0;
watch(() => props.open, async (open) => {
    if (open) used.value = true;
    await nextTick();
    const grid = document.querySelector<HTMLElement>('.ds-grid');
    if (!grid) return;
    const turn = ++turns;
    grid.querySelectorAll<HTMLElement>(FRONTS).forEach((e) => { e.inert = open; });
    if (!open) corded.value = false;
    // (a frame, so a back drawn for the first time starts turned away)
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    grid.classList.toggle('m83-turned', open);
    if (!open) return;
    // The cords swing in once every piece has turned
    await Promise.allSettled(Array.from(grid.children).flatMap((e) => e.getAnimations()).filter((a) => (a as CSSTransition).transitionProperty === 'transform').map((a) => a.finished));
    if (turn !== turns) return;
    corded.value = true;
    await nextTick();
    lay();
    cords.value.forEach((c, i) => push(c.id, (i % 2 ? 1 : -1) * 150, 190));
});
watch(() => [props.chosen, props.lfo, props.lfoOn, props.machines.map((m) => m.fx).join()], () => lay(true));

watch(() => (props.playing && props.open ? props.step : -1), (s) => {
    if (s < 0) return;
    for (const m of props.machines) if (props.hits(s, m.id)) {
        run(`i-${m.id}`);
        if (m.fx) run('wet', 300);
        if (m.id === props.chosen) run('plays');
    }
});
const onSize = () => lay();
onMounted(() => addEventListener('resize', onSize));
onBeforeUnmount(() => { turns++; removeEventListener('resize', onSize); });
</script>

<style scoped>
.m83b {
    --plate: #2a2c36;
    position: absolute;
    inset: 0;
    z-index: 4;
    padding: 46px 22px 20px;
    border-radius: var(--piece-r);
    border: 1px solid rgb(255 255 255 / .12);
    background:
        repeating-linear-gradient(90deg, rgb(255 255 255 / .014) 0 1px, transparent 1px 3px),
        linear-gradient(165deg, color-mix(in oklab, var(--plate), white 9%), var(--plate) 45%, color-mix(in oklab, var(--plate), black 28%));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .16), 0 2px 0 rgb(0 0 0 / .55), 0 12px 24px rgb(0 0 0 / .42);
    color: #e9e7f2;
    backface-visibility: hidden;
}
.m83b-pads { grid-area: 1 / 1 / 3 / 2; }
.m83b-song { grid-area: rail; }
.m83b-sound { grid-area: sound; }
.m83b-compose { grid-area: compose; }

.m83b-screw {
    position: absolute;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: linear-gradient(35deg, transparent 44%, #14151b 44% 56%, transparent 56%), radial-gradient(circle at 35% 30%, #c9ccd6, #777b89 70%);
    box-shadow: 0 1px 2px rgb(0 0 0 / .7);
}
.m83b-screw:nth-of-type(1) { top: 13px; left: 13px; }
.m83b-screw:nth-of-type(2) { top: 13px; right: 13px; transform: rotate(50deg); }
.m83b-screw:nth-of-type(3) { bottom: 13px; left: 13px; transform: rotate(110deg); }
.m83b-screw:nth-of-type(4) { bottom: 13px; right: 13px; transform: rotate(20deg); }

.m83b-name {
    position: absolute;
    top: 13px;
    left: 40px;
    font: 700 15px/1 Cousine, ui-monospace, monospace;
    letter-spacing: .22em;
    text-transform: uppercase;
    color: rgb(255 255 255 / .62);
}
.m83b-vents {
    position: absolute;
    right: 42px;
    top: 15px;
    width: 148px;
    height: 12px;
    background: repeating-linear-gradient(90deg, #0b0c11 0 5px, transparent 5px 11px);
    border-radius: 3px;
    opacity: .85;
}

/* A bay: sockets in a recess, as the LFO card's */
.m83b-bay {
    position: absolute;
    display: flex;
    justify-content: space-between;
    padding: 30px 14px 10px;
    border-radius: 12px;
    background: linear-gradient(180deg, rgb(0 0 0 / .38), rgb(0 0 0 / .22));
    box-shadow: inset 0 1px 4px rgb(0 0 0 / .6), inset 0 0 0 1px rgb(255 255 255 / .05);
}
.m83b-title {
    position: absolute;
    top: 10px;
    left: 16px;
    font: 700 11px/1 Cousine, ui-monospace, monospace;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: rgb(255 255 255 / .66);
}
.m83b-jack {
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    gap: 7px;
    flex: 1 1 0;
    min-width: 0;
    padding: 4px 2px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: rgb(255 255 255 / .74);
    font: 700 11px/1 Cousine, ui-monospace, monospace;
    letter-spacing: .04em;
    white-space: nowrap;
    cursor: pointer;
}
.m83b-jack.is-end { cursor: default; }
.m83b-jack.on { color: var(--mc, #ffc53d); }
.m83b-jack[data-machine].is-end { color: var(--mc); }
.m83b-jack:focus-visible { outline: 2px solid hsl(var(--pt-accent) 82% 62%); }

/* The socket (the LFO card's, larger) */
.m83b-jack i {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: radial-gradient(circle, #05060a 0 32%, #1a1c24 34% 40%, #8d93a3 44% 52%, #d9dce4 58%, #6b7080 70%, #2a2d38 74%);
    box-shadow: 0 1px 3px rgb(0 0 0 / .8);
}
button.m83b-jack:not(.on):hover i { box-shadow: 0 0 0 3px color-mix(in oklab, var(--mc, #ffc53d), transparent 40%); }

.m83b-plays { left: 40px; right: 40px; top: 60px; padding-top: 34px; }
.m83b-plays .m83b-jack { gap: 6px; }
.m83b-plays .m83b-jack :deep(svg) { width: 74px; height: 50px; opacity: .55; }
.m83b-plays .m83b-jack.on :deep(svg) { opacity: 1; }
.m83b-plays .is-end { justify-content: flex-start; }
.m83b-plate {
    position: absolute;
    left: 40px;
    bottom: 40px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px 14px;
    border-radius: 6px;
    background: #b9bcc6;
    color: #23252d;
    font: 700 10px/1.2 Cousine, ui-monospace, monospace;
    letter-spacing: .04em;
    box-shadow: 0 1px 2px rgb(0 0 0 / .6);
}
.m83b-plate b { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; }
/* Vents, and a fan behind a grille: what the back of a machine has, and nothing to press */
.m83b-slots {
    position: absolute;
    background: repeating-linear-gradient(180deg, #0b0c11 0 7px, rgb(255 255 255 / .05) 7px 8px, transparent 8px 17px);
    border-radius: 4px;
    opacity: .75;
}
.m83b-pads .m83b-slots { right: 40px; bottom: 40px; width: 250px; height: 75px; }
.m83b-sound .m83b-slots { left: 40px; bottom: 44px; width: 38%; height: 194px; }
.m83b-compose .m83b-slots { left: 40px; right: 40px; bottom: 44px; height: 126px; }
.m83b-fan {
    position: absolute;
    right: 60px;
    bottom: 44px;
    width: 194px;
    height: 194px;
    border-radius: 50%;
    background:
        linear-gradient(90deg, transparent 47.5%, #3a3d49 47.5% 52.5%, transparent 52.5%),
        linear-gradient(0deg, transparent 47.5%, #3a3d49 47.5% 52.5%, transparent 52.5%),
        repeating-radial-gradient(circle, #3a3d49 0 3px, #0b0c11 3px 11px);
    box-shadow: 0 0 0 5px #343743, inset 0 4px 14px rgb(0 0 0 / .8);
}
.m83b-sticker {
    position: absolute;
    left: 50%;
    top: 48%;
    width: 196px;
    padding: 10px;
    border-radius: 10px;
    background: #f3efe6;
    box-shadow: 0 2px 6px rgb(0 0 0 / .55);
    transform: translateX(-50%) rotate(-7deg);
}

/* The instruments' own sockets at the left, so their cords fall clear of the mix's, lower at the right */
.m83b-outs { left: 16px; width: calc(50% - 20px); top: 44px; padding-inline: 6px; }
.m83b-mix { right: 16px; width: calc(50% - 20px); top: 152px; padding-inline: 6px; }
.m83b-outs .m83b-title, .m83b-mix .m83b-title { left: 12px; font-size: 10px; letter-spacing: .06em; }
.m83b-ends { right: 16px; width: calc(50% - 20px); bottom: 62px; padding: 12px 6px 10px; }
.m83b-song .m83b-name, .m83b-compose .m83b-name { left: auto; right: 42px; }
.m83b-song .m83b-vents, .m83b-compose .m83b-vents { right: auto; left: 40px; }

.m83b-lfo { --mc: #ffc53d; left: 40px; width: 44%; top: 58px; }
.m83b-pedals { left: calc(44% + 70px); right: 90px; top: 58px; padding-inline: 6px; }
.m83b-tunes { right: 28px; width: 92px; top: 58px; padding-top: 12px; }

.m83b-cords { z-index: 5; opacity: 0; transition: opacity .12s; }
.m83b-cords.up { opacity: 1; transition: opacity .2s; }
</style>
