<!-- MOCK60: item 60's round 3 gallery: every picture, every style, on the rack's cards -->
<template>
    <div class="g" :class="{ dark }">
        <section v-if="sec === 'pics'" class="pics">
            <div v-for="m in MACHINES" :key="m.id" class="row" :data-row="m.id">
                <div v-for="(t, i) in m.pics" :key="i" class="tile" :data-machine="m.id">
                    <MachinePicture class="pic" :machine="m.id" :pic="i + 1" :look="look" />
                    <b>{{ m.name }} {{ i + 1 }}</b><small>{{ t }}</small>
                </div>
            </div>
        </section>
        <section v-else class="styles">
            <div v-for="s in STYLES" :key="s[0]" class="srow" :data-style="s[0]">
                <div class="slabel"><b>{{ s[1] }}</b></div>
                <div v-for="(m, j) in MACHINES" :key="m.id" class="tile small" :data-machine="m.id">
                    <MachinePicture class="pic" :machine="m.id" :pic="+combo[j]" :look="s[0]" />
                    <b>{{ m.name }}</b>
                </div>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import MachinePicture from './MachinePicture.vue';

const q = new URLSearchParams(location.search);
const dark = q.has('dark');
if (dark) document.documentElement.className = '';
const sec = q.get('sec') || 'pics';
const look = q.get('look') || 'outline';
const combo = q.get('combo') || '1111';
const MACHINES = [
    { id: 'rhythm', name: 'Synth', pics: ['A keyboard (round 2)', 'A modular synth and its cables', 'A keytar', 'A wave on a big screen'] },
    { id: 'bass', name: 'Bass', pics: ['A bass guitar (round 2)', 'A bass amp, booming', 'A double bass, plucked', 'A bass guitar and its amp'] },
    { id: 'drums', name: 'Drums', pics: ['A drum kit (round 2)', 'A drum and its sticks', 'A drum machine\'s pads', 'Bongos'] },
    { id: 'drift', name: 'Drift', pics: ['A violin and its bow (round 2)', 'A harp', 'An accordion', 'A violin on a cloud'] },
];
const STYLES = (q.get('styles') || 'outline,flat,glossy,crayon,pixel,faces').split(',').map((s) => [s, ({
    outline: 'Outlined (D)', flat: 'Flat', glossy: 'Glossy', crayon: 'Crayon', pixel: 'Pixel', faces: 'Faces',
} as Record<string, string>)[s] ?? s]);
</script>

<style scoped>
.g { padding: 16px; background: #fdf3e1; font-family: system-ui, sans-serif; color: #2b2541; display: inline-block; }
.g.dark { background: #0d0a1c; color: #e9e4ff; }
.row, .srow { display: flex; gap: 12px; margin-bottom: 12px; align-items: stretch; }
.slabel { width: 92px; display: grid; align-items: center; font-size: 15px; }
.tile {
    width: 210px; height: 158px; border-radius: 18px; display: grid; justify-items: center; align-content: start;
    padding: 10px 8px 8px; box-sizing: border-box; gap: 2px;
    background: color-mix(in oklch, var(--mc) 45%, #fffcf6);
}
.tile[data-machine='rhythm'] { --mc: #7cc8ff; }
.tile[data-machine='bass'] { --mc: #ffd257; }
.tile[data-machine='drums'] { --mc: #ff8f7a; }
.tile[data-machine='drift'] { --mc: #6fe0b4; }
.dark .tile { background: #1d1733; box-shadow: inset 0 0 0 1px #3a3060; }
.pic { width: 100%; height: 96px; }
.tile b { font-size: 15px; letter-spacing: .04em; margin-top: 4px; }
.tile small { font-size: 12px; opacity: .8; }
.tile.small { width: 180px; height: 128px; }
.tile.small .pic { height: 84px; }
</style>
