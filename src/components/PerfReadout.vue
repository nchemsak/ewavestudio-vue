<!-- src/components/PerfReadout.vue -->
<!-- The hidden ?perf readout (item 74, note 18; src/lib/perf.ts): opened as …/studio2/?perf, a
     small box in the bottom-left corner shows, once a second, how the live scheduler keeps up and
     the audio's latencies, for reading off a slow device (an older iPad). Nothing else shows it. -->
<template>
    <div class="perf" role="status" aria-label="Performance">
        <div>{{ audio }}</div>
        <div>tick gap <b :class="{ bad: now.tickGapMs > 100 }">{{ ms(now.tickGapMs) }}</b>
            · margin <b :class="{ bad: now.marginMs != null && now.marginMs < 10 }">{{ now.marginMs == null ? '–' : ms(now.marginMs) }}</b></div>
        <div>frame gap <b :class="{ bad: now.frameGapMs > 100 }">{{ ms(now.frameGapMs) }}</b>
            · late <b :class="{ bad: now.late > 0 }">{{ now.late }}</b> · skipped <b :class="{ bad: now.skipped > 0 }">{{ now.skipped }}</b></div>
        <div>sound lost <b :class="{ bad: lost > 50 }">{{ ms(lost) }}</b>
            · audio gap <b :class="{ bad: gap != null && gap > 60 }">{{ gap == null ? '–' : ms(gap) }}</b> · views {{ fps }}/s</div>
        <div class="perf-dim">{{ playing ? 'playing' : 'stopped' }} · {{ ctx.state }}{{ about }}</div>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { audioProbe, browserName, createLostClock, perfTry, type PerfPeriod, type PerfStats } from '../lib/perf';
import { viewFps } from '../lib/viewClock';

const props = defineProps<{ ctx: AudioContext; perf: PerfStats; playing: boolean }>();

const now = ref<PerfPeriod>({ tickGapMs: 0, marginMs: null, frameGapMs: 0, late: 0, skipped: 0 });
const audio = ref('');
const lost = ref(0);
const gap = ref<number | null>(null);
const fps = ref(30);
const about = [browserName(navigator.userAgent), perfTry(location.search)].filter(Boolean).map((x) => ` · ${x}`).join('');
const clock = createLostClock();
const ms = (v: number) => `${v.toFixed(v < 10 ? 1 : 0)} ms`;

function read() {
    now.value = props.perf.take();
    lost.value = clock.read(performance.now(), props.ctx.currentTime, props.playing && props.ctx.state === 'running');
    fps.value = viewFps();
    const c = props.ctx as AudioContext & { outputLatency?: number };
    const lat = (s: number | undefined) => (typeof s === 'number' ? ms(s * 1000) : '–');
    audio.value = `${c.sampleRate} Hz · base ${lat(c.baseLatency)} · output ${lat(c.outputLatency)}`;
}

// The screen's frames, for the frame gap (only while the readout is there)
let raf = 0;
function frame(t: number) {
    props.perf.frame(t);
    raf = requestAnimationFrame(frame);
}

let timer = 0;
let stopProbe: (() => void) | null = null;
onMounted(() => {
    audioProbe(props.ctx, (v) => { gap.value = v; }).then((stop) => { stopProbe = stop; }, () => { });
    read();
    timer = window.setInterval(read, 1000);
    raf = requestAnimationFrame(frame);
});
onBeforeUnmount(() => {
    clearInterval(timer);
    stopProbe?.();
    cancelAnimationFrame(raf);
});
</script>

<style scoped>
.perf {
    position: fixed;
    left: 8px;
    bottom: 8px;
    z-index: 2800;
    padding: 6px 8px;
    border-radius: 6px;
    background: rgb(0 0 0 / 0.78);
    color: #d8ffe9;
    font: 11px/1.45 ui-monospace, Menlo, Consolas, monospace;
    pointer-events: none;
}

.perf b {
    font-weight: 700;
}

.perf b.bad {
    color: #ff8a8a;
}

.perf-dim {
    opacity: 0.7;
}
</style>
