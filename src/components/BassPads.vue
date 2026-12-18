<!-- src/components/BassPads.vue -->
<!-- The Bass machine's pads (the plan's item 4; option K of four rounds of mockups): the 16
     step pads (SynthStepGrid, its notes drawn in the pads' colours two octaves up, as Bass's
     30–250 Hz would all be blue), then its rows, Accent, Slide and Tie, as the Synth's are
     (StepStrips.vue, the plan's item 42: slim strips whose keys draw what they do, a press and a
     drag painting them; until then rows of caps with an LED, and the slides and ties drawn as
     arcs and bars under the notes' names, which the Slide and Tie strips draw now). A step's
     Slide and Tie are one or the other. Each click is one undo step, a drag one. -->
<template>
    <div class="bass-pads">
        <!-- Item 71's mockup (note 24): pads 1–8 with their rows, then 9–16 with theirs -->
        <template v-if="mock71 && narrow">
            <div v-for="half in [0, 1]" :key="half" class="m71-half" :data-half="half">
                <SynthStepGrid name="bass" :current-step="currentStep" :min-hz="BASS_MIN_HZ * HUE" :max-hz="BASS_MAX_HZ * HUE"
            :steps="lane.steps" @update:steps="(v: boolean[]) => (lane.steps = v)"
            :velocities="lane.velocities" @update:velocities="(v: number[]) => (lane.velocities = v)"
            :pitches="shownPitches" @update:pitches="(v: number[]) => (lane.pitches = v.map((hz) => hz / HUE))"
            :nearestNote="(hz: number) => nearestNote(hz / HUE)"
            :waveforms="waves" :ratchets="ones" :repeatNotes="sames" :every="lane.every" :repeatBrush="null" :defaultWave="wave === 'square' ? 'square' : 'sawtooth'"
            :noiseMask="offs" noiseTint="#fff" noise-mode="static" :noise-alpha="0" :noise-fps="14" :noise-speed="40"
            :noise-enabled="false" :pepper-alpha="0" :pepper-scale="6" :lfoView="null"
            @open-pad-settings="(p: any) => emit('open-pad-settings', p)" />
                <StepStrips class="bp-strips" :rows="STRIPS" :values="{ accents: lane.accents, slides: lane.slides, ties: lane.ties }"
            :steps="lane.steps" :pitches="lane.pitches" :carried="carried" :cols="8" :from="half * 8" :to="half * 8 + 8" @set="setFlag" />
            </div>
        </template>
        <template v-else>
        <SynthStepGrid name="bass" :current-step="currentStep" :min-hz="BASS_MIN_HZ * HUE" :max-hz="BASS_MAX_HZ * HUE"
            :steps="lane.steps" @update:steps="(v: boolean[]) => (lane.steps = v)"
            :velocities="lane.velocities" @update:velocities="(v: number[]) => (lane.velocities = v)"
            :pitches="shownPitches" @update:pitches="(v: number[]) => (lane.pitches = v.map((hz) => hz / HUE))"
            :nearestNote="(hz: number) => nearestNote(hz / HUE)"
            :waveforms="waves" :ratchets="ones" :repeatNotes="sames" :every="lane.every" :repeatBrush="null" :defaultWave="wave === 'square' ? 'square' : 'sawtooth'"
            :noiseMask="offs" noiseTint="#fff" noise-mode="static" :noise-alpha="0" :noise-fps="14" :noise-speed="40"
            :noise-enabled="false" :pepper-alpha="0" :pepper-scale="6" :lfoView="null"
            @open-pad-settings="(p: any) => emit('open-pad-settings', p)" />
        <StepStrips class="bp-strips" :rows="STRIPS" :values="{ accents: lane.accents, slides: lane.slides, ties: lane.ties }"
            :steps="lane.steps" :pitches="lane.pitches" :carried="carried" :cols="narrow ? 8 : 16" @set="setFlag" />
    </template>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { mock71 } from '../lib/mock71';
import SynthStepGrid from './SynthStepGrid.vue';
import StepStrips, { type StripRow } from './StepStrips.vue';
import { BASS_MAX_HZ, BASS_MIN_HZ, bassPlan, type BassWave } from '../audio/bass';
import { toggleBassFlag, type BassLane } from '../lib/machines/bass';

const props = defineProps<{
    lane: BassLane;
    wave: BassWave;
    currentStep: number;
    nearestNote: (hz: number) => string;
    // Two rows of 8 pads (under 640 px): the strips in two lines of 8 too
    narrow?: boolean;
}>();
const emit = defineEmits<{
    (e: 'open-pad-settings', payload: { name: string; index: number; anchorRect: DOMRect }): void;
}>();

// The pads' colours run 100–2000 Hz; Bass's notes are drawn two octaves up
const HUE = 4;
const n = computed(() => props.lane.steps.length);
const shownPitches = computed(() => props.lane.pitches.map((hz) => hz * HUE));
const waves = computed(() => Array(n.value).fill(props.wave === 'square' ? 'square' : 'sawtooth'));
const ones = computed(() => Array(n.value).fill(1));
const sames = computed(() => Array(n.value).fill('same'));
const offs = computed(() => Array(n.value).fill(false));

const STRIPS: StripRow[] = [
    { id: 'accents', label: 'Accent', hint: 'louder, the filter opening further', kind: 'accent' },
    { id: 'slides', label: 'Slide', hint: 'into the next note', kind: 'slide' },
    { id: 'ties', label: 'Tie', hint: 'through the next step', kind: 'tie' },
];

// The steps a note carries into (tied or slid into): their keys aren't dimmed
const carried = computed(() => {
    const plan = bassPlan(props.lane, n.value);
    const c = Array(n.value).fill(false);
    plan.forEach((h) => { if (h) for (let k = 1; k < h.steps; k++) c[(h.step + k) % n.value] = true; });
    return c;
});

function setFlag(id: string, i: number, on: boolean) {
    toggleBassFlag(props.lane, id as 'accents' | 'slides' | 'ties', i, on);
}
</script>

<style scoped>
.bp-strips {
    padding-top: 28px;
}

/* Two rows of 8 pads (a narrow screen) */
@media (max-width: 639.98px) {
    .bp-strips {
        padding-top: 24px;
    }
}
</style>
