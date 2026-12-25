<!-- components/ExportDialog.vue -->
<!-- File → Export audio…: what to export (src/audio/export/exportFiles.ts makes the files;
	 DrumSequencer downloads them). Length in bars, to loop or as a song, and which files: the mix,
	 pedal stems, a MIDI file, a one-shot at a chosen note; normalize. Several files come as
	 one .zip. While the chain has a filled cell (PR 111), Play picks the pattern showing or the
	 chain, once through: a bar per cell (its repeats' bars since item 53), so Bars gives way to
	 the song's length. On a tablet, the song is the mix alone (item 53: a long song's stems need
	 more memory than a tablet has), as phone mode's every export is. -->
<template>
	<teleport to="body">
		<div v-if="open" class="export-overlay" @mousedown.self="!busy && emit('close')">
			<div ref="panel" class="export-dialog" role="dialog" aria-modal="true" aria-labelledby="export-title" tabindex="-1">
				<div class="export-head">
					<h2 id="export-title" class="export-title">Export audio</h2>
					<button class="pt-btn export-close" type="button" @click="stop(), emit('close')">Close</button>
				</div>

				<div v-if="chain" class="export-row">
					<div class="export-label">Play</div>
					<div class="pt-seg pt-seg-sm" role="group" aria-label="Play">
						<button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': o.play === 'pattern' }"
							:aria-pressed="o.play === 'pattern'" @click="playWhat('pattern')">Pattern {{ slotName }}</button>
						<button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': o.play === 'chain' }"
							:aria-pressed="o.play === 'chain'" @click="playWhat('chain')">Song</button>
					</div>
					<span v-if="playChain" class="export-hint export-chain">{{ chain.text }}</span>
				</div>

				<div v-if="playChain" class="export-row">
					<div class="export-label">Bars</div>
					<span class="export-hint">{{ bars }}, the song once through · {{ lengthText }}</span>
				</div>
				<div v-else class="export-row">
					<div class="export-label">Bars</div>
					<div class="pt-seg pt-seg-sm" role="group" aria-label="Bars">
						<button v-for="b in EXPORT_BARS" :key="b" type="button" class="pt-seg-btn hw-led-top"
							:class="{ 'is-active': o.bars === b }" :aria-pressed="o.bars === b" @click="o.bars = b">{{ b }}</button>
					</div>
					<span class="export-hint">{{ lengthText }}</span>
				</div>

				<div class="export-row">
					<div class="export-label">Ending</div>
					<div class="pt-seg pt-seg-sm" role="group" aria-label="Ending">
						<button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': o.ending === 'loop' }"
							:aria-pressed="o.ending === 'loop'" @click="o.ending = 'loop'">To loop</button>
						<button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': o.ending === 'tail' }"
							:aria-pressed="o.ending === 'tail'" @click="o.ending = 'tail'">As a song</button>
					</div>
				</div>
				<p class="export-note">{{ endingText }}</p>
				<!-- The LFO's cycle is longer than the loop, or doesn't fit it: the loop would jump
					 back to another point of the LFO's sweep -->
				<p v-if="lfoUneven" class="export-note export-lfo-note">
					The LFO's cycle takes {{ lfoBars }} bars, so a {{ bars }}-bar loop won't repeat smoothly{{ lfoFit && !playChain ? '.' : ': As a song, or the LFO\'s RETRIG, avoids that.' }}
					<button v-if="lfoFit && !playChain" type="button" class="pt-btn pt-btn-sm" @click="o.bars = lfoFit">Use {{ lfoFit }} bars</button>
				</p>
				<!-- Drift's Motion (the plan's item 19): a cycle longer than the loop, or one that doesn't fit it -->
				<p v-if="motionUneven" class="export-note export-motion-note">
					Drift's Motion takes {{ motionBars }} bars a cycle, so a {{ bars }}-bar loop won't repeat smoothly{{ motionFit && !playChain ? '.' : ': As a song avoids that.' }}
					<button v-if="motionFit && !playChain" type="button" class="pt-btn pt-btn-sm" @click="o.bars = motionFit">Use {{ motionFit }} bars</button>
				</p>
				<!-- Drift's chords take longer than the loop, or don't fit it -->
				<p v-if="driftUneven" class="export-note export-drift-note">
					Drift's chords take {{ driftBars }} bars, so a {{ bars }}-bar loop won't repeat them all{{ !playChain ? '.' : ': As a song avoids the jump.' }}
					<button v-if="!playChain" type="button" class="pt-btn pt-btn-sm" @click="o.bars = driftBars as any">Use {{ driftBars }} bars</button>
				</p>

				<!-- On a phone (phone mode): just the mix, normalized; the rest is for a computer -->
				<p v-if="simple" class="export-note">One WAV file of the mix, as loud as it can go without clipping.
					Stems, a MIDI file and one-shots are in the Full view.</p>
				<!-- A song on a tablet (item 53): the mix alone -->
				<p v-else-if="mixOnly" class="export-note export-song-note">One WAV file of the mix: on a tablet a song's
					stems take more memory than it has. Stems and the MIDI file of the song are on a computer.</p>
				<fieldset v-if="!mixOnly" class="export-files">
					<legend class="export-label">Files</legend>
					<label class="export-check">
						<input type="checkbox" v-model="o.mix" />
						<span>Mix</span>
						<span class="export-hint">{{ playChain ? 'the song as you hear it' : 'the pattern as you hear it' }}</span>
					</label>
					<label class="export-check">
						<input type="checkbox" v-model="o.stems" />
						<span>Pedal stems</span>
						<span class="export-hint">{{ stemsText }}</span>
					</label>
					<label class="export-check">
						<input type="checkbox" v-model="o.machineStems" />
						<span>Instrument stems</span>
						<span class="export-hint">{{ machineStemsText }}</span>
					</label>
					<label class="export-check">
						<input type="checkbox" v-model="o.midi" />
						<span>MIDI file</span>
						<span class="export-hint">{{ playChain ? 'the song\'s notes' : 'the pattern\'s notes' }}, a track for each instrument</span>
					</label>
					<div class="export-check">
						<input id="export-one-shot" type="checkbox" v-model="o.oneShot" />
						<span class="export-one-shot">
							<label for="export-one-shot">One-shot at</label>
							<select v-model.number="o.oneShotHz" class="pt-select export-select" aria-label="One-shot note"
								:disabled="!o.oneShot">
								<option v-for="n in notes" :key="n.hz" :value="n.hz">{{ n.label }}</option>
							</select>
						</span>
						<span class="export-hint">one hit of the sound, for a sampler or drum rack</span>
					</div>
				</fieldset>

				<label v-if="!mixOnly" class="export-check export-normalize">
					<input type="checkbox" v-model="o.normalize" />
					<span>Normalize</span>
					<span class="export-hint">louder: peaks at −1 dB, the mix and stems by the same amount</span>
				</label>

				<div class="export-actions">
					<!-- (a screen reader hears that it has started, and that it's done, not every bar) -->
					<span v-if="busy" class="export-hint export-status" role="progressbar" aria-label="Export" aria-valuemin="0"
						:aria-valuemax="done.of" :aria-valuenow="done.bars" :aria-valuetext="statusText">{{ statusText }}</span>
					<span v-else class="export-hint export-status" aria-live="polite">{{ statusText }}</span>
					<button ref="cancelKey" class="pt-btn" type="button" @click="cancel">Cancel</button>
					<button class="pt-btn export-go" type="button" :disabled="busy || fileCount === 0"
						@click="emit('export', mixOnly ? { ...o, mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: true } : { ...o })">{{ busy ? 'Exporting…' : 'Export' }}</button>
				</div>
			</div>
		</div>
	</teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { useLayer } from '../composables/useLayer';
import { endingFor, EXPORT_BARS, type ExportOptions } from '../audio/export/exportOptions';
import type { ExportProgress } from '../audio/export/exportFiles';

const props = defineProps<{
	open: boolean;
	options: ExportOptions;                     // starting choices (the last ones used)
	notes: { hz: number; label: string }[];     // the one-shot's note choices
	bpm: number;
	effectsOn: { delay: boolean; reverb: boolean; noise: boolean; tape: boolean };
	busy: boolean;
	progress: ExportProgress | null;            // where it is, while busy
	simple?: boolean;                           // phone mode: Bars and Ending only, the mix normalized
	// Bars after which the LFO's cycle starts again on a bar line (lfoAlignBars); 0 while it
	// moves nothing or restarts with each note (RETRIG), when any loop length repeats smoothly
	lfoBars?: number;
	// The chain while a cell is filled (PR 111): its cells as words ("A×4 B C×2") and its bars
	chain?: { text: string; bars: number } | null;
	songMixOnly?: boolean;                      // a tablet: the song (Play: Song) is the mix alone (item 53)
	slotName?: string;                          // the pattern showing ("A")
	bassOn?: boolean;                           // Bass plays (unmuted, a step on): its own machine stem
	// The other machines that play (unmuted, something on), each a machine stem; given, it's
	// used instead of bassOn
	machinesOn?: string[];
	// Bars Drift's chords take (4 or 8) while it plays, else 0
	driftBars?: number;
	// Bars a cycle of Drift's Motion takes while it plays and moves (motionLoopBars), else 0
	motionBars?: number;
	// Whether the overdrive or the lo-fi pedal is on: they bend the sum, so the machine stems
	// then add up to the mix only nearly
	bending?: boolean;
}>();

const emit = defineEmits<{
	(e: 'export', options: ExportOptions): void;
	(e: 'stop'): void;                          // the export under way
	(e: 'close'): void;
}>();

const o = reactive<ExportOptions>({ ...props.options });
const panel = ref<HTMLElement | null>(null);

// While it's making the files, Cancel and Escape stop it, and the dialog stays with its choices
// (item 86; until then neither did anything); Close does both
function stop() {
	if (props.busy) emit('stop');
}
function cancel() {
	if (props.busy) emit('stop'); else emit('close');
}
const cancelKey = ref<HTMLButtonElement | null>(null);
// Export, just pressed, can't be pressed again: the keyboard goes to the key that can
watch(() => props.busy, (busy) => { if (busy) nextTick(() => cancelKey.value?.focus()); });

// What plays: the chain once through (a bar per cell), or the pattern o.bars times
const playChain = computed(() => o.play === 'chain' && !!props.chain?.bars);
const bars = computed(() => (playChain.value ? props.chain!.bars : o.bars));
// The song ends as one, its echoes ringing out; a pattern loops (Ending, under it, changes either)
function playWhat(play: ExportOptions['play']) {
	if (play !== o.play) o.ending = endingFor(play);
	o.play = play;
}
// One WAV of the mix: phone mode's every export, a tablet's song
const mixOnly = computed(() => !!props.simple || (playChain.value && !!props.songMixOnly));

const lengthText = computed(() => {
	const s = (bars.value * 4 * 60) / props.bpm;
	const t = s < 10 ? `${s.toFixed(1)} s` : s < 90 ? `${Math.round(s)} s` : `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
	return `${t} at ${props.bpm} BPM`;
});

const endingText = computed(() => o.ending === 'loop'
	? `Exactly ${bars.value} bar${bars.value === 1 ? '' : 's'}. The reverb and echoes ringing at the end are added onto the start, so it repeats seamlessly in a DAW.`
	: 'Starts clean, and the reverb and echoes ring out after the last bar: for a part\'s first entrance, or the end of a song.');

// A loop whose length isn't a whole number of the LFO's cycles (a 1-bar loop of a 4-bar LFO)
const lfoBars = computed(() => props.lfoBars ?? 0);
const lfoUneven = computed(() => o.ending === 'loop' && lfoBars.value > 1 && bars.value % lfoBars.value !== 0);
// The shortest length that holds whole cycles (none for a dotted 1/8, whose cycle is 3 bars)
const lfoFit = computed(() => EXPORT_BARS.find((b) => b % lfoBars.value === 0) ?? null);

const STEM_EFFECTS = ['delay', 'reverb', 'noise', 'tape'] as const;
const stems = computed(() => ['dry', ...STEM_EFFECTS.filter((p) => props.effectsOn[p])]);
// "a, b and c"
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const stemsText = computed(() => {
	const off = STEM_EFFECTS.filter((p) => !props.effectsOn[p]);
	if (stems.value.length === 1) return `dry only: ${list([...off])} are off`;
	return `${list(stems.value)}: they add up to the mix${off.length ? `; ${list([...off])} ${off.length === 1 ? 'is' : 'are'} off` : ''}`;
});

// The machine stems (PR 116): each machine on its own, through the pedals, and the lo-fi
// pedal's noise as a file of its own (unless the pedal stems have it already)
const others = computed(() => props.machinesOn ?? (props.bassOn ? ['bass'] : []));
const machineStems = computed(() => ['synth', ...others.value,
	...(props.effectsOn.tape && !o.stems ? ['tape'] : [])]);
const machineStemsText = computed(() => {
	const sum = props.bending ? 'they add up to the mix nearly (the overdrive and lo-fi pedal bend the sum)' : 'they add up to the mix';
	return others.value.length ? `${list(machineStems.value)}: ${sum}` : 'synth only: the other instruments are muted or have nothing on';
});

// A loop shorter than Drift's chords, or not a whole number of them
const driftBars = computed(() => props.driftBars ?? 0);
const driftUneven = computed(() => o.ending === 'loop' && driftBars.value > 1 && bars.value % driftBars.value !== 0);

// Drift's Motion, as the LFO: a loop of whole cycles (none fits a 16-bar cycle)
const motionBars = computed(() => props.motionBars ?? 0);
const motionUneven = computed(() => o.ending === 'loop' && motionBars.value > 1 && bars.value % motionBars.value !== 0);
const motionFit = computed(() => EXPORT_BARS.find((b) => b % motionBars.value === 0) ?? null);

const fileCount = computed(() => mixOnly.value ? 1 :
	(o.mix ? 1 : 0) + (o.stems ? stems.value.length : 0) + (o.machineStems ? machineStems.value.length : 0)
	+ (o.midi ? 1 : 0) + (o.oneShot ? 1 : 0));

// How far it is, in bars of all the files
const done = computed(() => {
	const at = props.progress;
	return at ? { bars: (at.file - 1) * at.bars + Math.max(0, at.bar - 1), of: at.files * at.bars } : { bars: 0, of: 1 };
});
const statusText = computed(() => {
	if (props.busy) {
		const at = props.progress;
		return `Making ${at && at.files > 1 ? `part ${at.file} of ${at.files}` : 'it'}${at?.bar ? `: bar ${at.bar} of ${at.bars}` : '…'}${
			bars.value > 8 ? (at?.bar ? '. ' : ' ') + 'Keep this page open.' : ''}`;
	}
	const n = fileCount.value;
	return n === 0 ? 'Choose at least one file' : n === 1 ? '1 file' : `${n} files, in one .zip`;
});

// Each time it opens: the starting choices. Last, after what it reads: since item 62 the dialog is
// mounted the first time it opens, so this runs at once
watch(() => props.open, (isOpen) => {
	if (!isOpen) return;
	Object.assign(o, props.options);
	if (!props.chain) o.play = 'pattern';
	// A loop starts out at least as long as the LFO's cycle, when one of the lengths fits it
	if (!playChain.value && lfoUneven.value && lfoFit.value && lfoFit.value > o.bars) o.bars = lfoFit.value;
	// And at least as long as Drift's chords, and its Motion's cycle
	if (!playChain.value && driftUneven.value && driftBars.value > o.bars) o.bars = driftBars.value as any;
	if (!playChain.value && motionUneven.value && motionFit.value && motionFit.value > o.bars) o.bars = motionFit.value;
}, { immediate: true });
useLayer(() => props.open, () => panel.value, cancel);
</script>

<style scoped>
.export-overlay {
	position: fixed;
	inset: 0;
	z-index: 1100;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 16px;
	background: rgb(0 0 0 / 0.45);
}

/* The pad menu's look (.pt-popover), centered */
.export-dialog {
	width: min(470px, 100%);
	max-height: calc(100vh - 32px);
	overflow-y: auto;
	padding: 14px 16px;
	border: 1px solid transparent;
	border-radius: var(--pt-radius-sm);
	background:
		linear-gradient(145deg, var(--pt-panel), var(--pt-surface-2)) padding-box,
		linear-gradient(90deg, hsl(var(--pt-accent) 84% 64% / 0.95), hsl(calc(var(--pt-accent) + 10) 84% 64% / 0.95)) border-box;
	box-shadow: 0 12px 40px rgb(0 0 0 / 0.45), inset 0 0 0 1px rgb(255 255 255 / 0.03);
	color: var(--pt-text);
	outline: none;
}

.export-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 10px;
}

.export-title {
	margin: 0;
	font-size: 1.05rem;
	font-weight: 700;
	color: var(--pt-text-strong);
}

.export-close,
.export-actions .pt-btn {
	min-height: 30px;
	padding: 4px 12px;
	font-size: 0.8rem;
}

.export-row {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
	margin: 8px 0;
}

.export-label {
	width: 64px;
	color: var(--pt-muted);
	font-size: 0.85rem;
	padding: 0;
}

.export-hint {
	color: var(--pt-muted);
	font-size: 0.75rem;
}

.export-note {
	margin: 0 0 6px 74px;
	color: var(--pt-muted);
	font-size: 0.75rem;
	line-height: 1.35;
}

.export-lfo-note {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 6px 10px;
	color: var(--pt-text);
}

.export-files {
	margin: 10px 0 4px;
	padding: 0;
	border: 0;
	display: grid;
	gap: 8px;
}

.export-files legend {
	float: left;
	margin-bottom: 4px;
}

/* A checkbox, its name, and a hint on the line below the name */
.export-check {
	display: grid;
	grid-template-columns: 15px 1fr;
	align-items: center;
	gap: 2px 8px;
	font-size: 0.85rem;
	clear: both;
}

.export-check .export-hint {
	grid-column: 2;
}

.export-one-shot {
	display: inline-flex;
	align-items: center;
	gap: 8px;
}

.export-check input[type="checkbox"] {
	accent-color: hsl(var(--pt-accent) 80% 60%);
	width: 15px;
	height: 15px;
	margin: 0;
}

.export-select {
	width: auto;
	min-height: 28px;
	padding: 2px 8px;
	font-size: 0.8rem;
}

/* 16 px on a touch screen, so an iPad doesn't zoom in when it opens (item 74, note 12) */
@media (pointer: coarse) {
	.export-select {
		font-size: 16px;
	}
}

.export-select:disabled {
	opacity: 0.5;
}

.export-normalize {
	margin-top: 10px;
}

/* (as tall as the two lines a song's export says, so nothing moves as it starts) */
.export-actions {
	display: flex;
	align-items: center;
	gap: 8px;
	min-height: 36px;
	margin-top: 11px;
}

.export-actions .pt-btn {
	flex: none;
}

.export-status {
	margin-right: auto;
}

/* The accent, as for what makes something (Generate, Save); its word at 4.5 : 1, as theirs */
.export-go {
	min-width: 106px;
}

.export-go:not(:disabled) {
	--cap-hi: hsl(var(--pt-accent) 78% 46%);
	--cap-lo: hsl(var(--pt-accent) 82% 38%);
	--cap-edge: color-mix(in oklab, var(--cap-lo), black 60%);
	--cap-ink: #fff;
}

.theme-analog .export-go:not(:disabled) {
	--cap-hi: hsl(var(--pt-accent) 78% 58%);
	--cap-lo: hsl(var(--pt-accent) 74% 46%);
	--cap-ink: #1d1206;
}

@media (max-width: 480px) {
	.export-note {
		margin-left: 0;
	}
}

.export-chain {
	font-family: var(--pt-font);
	letter-spacing: 0.08em;
}
</style>
