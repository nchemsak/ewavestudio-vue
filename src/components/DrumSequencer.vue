<template>
	<div class="drum-sequencer" :class="[currentTheme, { 'in-pieces': !phoneActive }]" :style="padSizeStyle" :data-machine="machine">
		<!-- PHONE START
			 Phone mode (usePhoneMode.ts): a phone held sideways gets its own layout instead of the
			 one below. Its Sound, FX and Key pages show the same panels again. The Play view
			 (usePlayView.ts, the plan's item 51) is the same layout with `play`: a tablet, or Simple. -->
		<PhoneLayout v-if="phoneActive" :ctx="phoneCtx" :play="playActive">
			<template #sound>
				<!-- Drums shown (PR 121): its four slot cards, compact, with a Mix group (Level, Pedals, the meter) -->
				<!-- Drift shown (part 3): its Sound section, compact (the swarm's screen, its knobs with Filter and
					 Spread: the X/Y pad is on the Pads page), with a Mix group (the meter, Level, Reverb: the rail's Pedals) -->
				<!-- The Play view's Sound page for the Synth (the plan's item 51, part 2; option C of three
					 mockups, "rows, as a rack"): Envelope, Pitch, Filter, FM and Unison, each a row across
					 the page: its name, its screen, its keys, its knobs. The waves are on the Pads page. -->
				<div v-if="playActive && !driftChosen && !drumsChosen && !bassChosen" class="pv-page pv-sound">
					<div class="pv-rows">
						<div class="pv-row">
							<span class="pv-name">Envelope</span>
							<div class="module envelope">
								<EnvelopeModule :color="'#4CAF50'" :showToggle="false" v-model:enabled="envelopeEnabled"
									v-model:attackMs="ampEnvAttackMs" v-model:decayMs="ampEnvDecayMs" />
							</div>
						</div>
						<div class="pv-row">
							<span class="pv-name">Pitch</span>
							<div class="module pitch-env">
								<PitchEnvModule :enabled="pitchEnvEnabled" v-model:semitones="pitchEnvSemitones"
									v-model:decayMs="pitchEnvDecayMs" v-model:mode="pitchMode" />
							</div>
						</div>
						<div class="pv-row">
							<span class="pv-name">Filter</span>
							<div class="module filter">
								<FilterModule :color="'#FF5722'" :showToggle="false" v-model:enabled="filterEnabled"
									v-model:cutoff="filterCutoff" v-model:resonance="filterResonance"
									v-model:envAmount="filterEnvAmount" v-model:envDecayMs="filterEnvDecayMs"
									:lfoView="lfoView" :spectrum="viewSource">
									<template #tools>
										<VelSwitch v-model="velocityRouting.cutoff.value" :name="VEL_SWITCHES.cutoff.label" :tip="VEL_SWITCHES.cutoff.tip" :disabled="!filterEnabled"
										:note="velNote.key === 'cutoff' ? velNote.text : ''" @switched-on="onVelSwitchedOn('cutoff')" />
									</template>
								</FilterModule>
							</div>
						</div>
						<!-- FM and Unison with their screens (phone mode's are compact, without) -->
						<div class="pv-row">
							<div class="module fm">
								<FMModule :color="'#3F51B5'" :showToggle="false" :lfoView="lfoView" v-model:enabled="fmEnabled"
									v-model:modFreq="fmModFreq" v-model:index="fmIndex" v-model:ratio="fmRatio" />
							</div>
						</div>
						<div class="pv-row">
							<div class="module unison">
								<UnisonEffect :showToggle="false" v-model:enabled="unisonEnabled" v-model:voices="unisonVoices"
									v-model:detune="detuneCents" v-model:spread="stereoSpread" />
							</div>
						</div>
					</div>
				</div>
				<div v-else-if="driftChosen" class="pl-drift-sound" :class="{ 'pv-page pv-drift': playActive }">
					<DriftSoundPage :play="playActive" :drift="drift" :notes="driftNotes" :bar="driftPick" :chord="driftLabels[driftPick] ?? ''"
						@preview="previewDrift()">
						<!-- Phone mode's: in the Play view an instrument's level is its stairs, on its card, and how
							 much of it goes into the pedals is on the FX page (item 97); Bass and Drums too -->
						<template v-if="!playActive" #mix>
							<div class="df-kgroup pl-dfmix" role="group" aria-label="Drift mix">
								<span class="df-kcap">Mix</span>
								<LevelMeter :read="() => machineLevel('drift')" :active="viewSource.active" label="Drift level meter" />
								<div class="pl-mix-knobs">
									<Knob v-model="drift.level" label="Level" :min="0" :max="1" :step="0.01" size="small"
										:value-text="`${Math.round(drift.level * 100)}%`" />
									<Knob v-model="drift.pedals" label="Reverb" :min="0" :max="1" :step="0.01" size="small"
										:value-text="`${Math.round(drift.pedals * 100)}%`" />
								</div>
							</div>
						</template>
					</DriftSoundPage>
				</div>
				<div v-else-if="drumsChosen" class="pl-drum-sound" :class="{ 'pv-page pv-drums': playActive }">
					<DrumSound compact :play="playActive" :drums="drums" :kit="drumKit" :picked="drumPick" :playing="isPlaying" :names="drumNames" :drummer="drummerNow"
						@played-by="setDrummerOn" @solo="toggleDrumSolo"
						@preview="previewDrum" @chosen="hearDrum">
						<template v-if="!playActive" #mix>
							<div class="pl-dmix" role="group" aria-label="Drums mix">
								<span class="bs-kcap">Mix</span>
								<LevelMeter :read="() => machineLevel('drums')" :active="viewSource.active" label="Drums level meter" />
								<Knob v-model="drums.level" label="Level" :min="0" :max="1" :step="0.01" size="small"
									:value-text="`${Math.round(drums.level * 100)}%`" />
								<Knob v-model="drums.pedals" label="Pedals" :min="0" :max="1" :step="0.01" size="small"
									:value-text="`${Math.round(drums.pedals * 100)}%`" />
							</div>
						</template>
					</DrumSound>
				</div>
				<!-- Bass shown (PR 118): its Sound section, compact, with a Mix group (Level, Pedals, the meter) -->
				<div v-else-if="bassChosen" class="pl-bass-sound" :class="{ 'pv-page pv-bass': playActive }">
					<BassSound compact :moveUnder="!playActive" :sound="bass" :noteHz="bassScreenHz" :noteName="nearestNote(bassScreenHz)" @preview="auditionBass(bassScreenHz)">
						<template v-if="!playActive" #mix>
							<div class="bs-kgroup pl-mix" role="group" aria-label="Bass mix">
								<span class="bs-kcap">Mix <LevelMeter :read="() => machineLevel('bass')" :active="viewSource.active" label="Bass level meter" /></span>
								<div class="pl-mix-knobs">
									<Knob v-model="bassLane.level" label="Level" :min="0" :max="1" :step="0.01" size="small"
										:value-text="`${Math.round(bassLane.level * 100)}%`" />
									<Knob v-model="bassLane.pedals" label="Pedals" :min="0" :max="1" :step="0.01" size="small"
										:value-text="`${Math.round(bassLane.pedals * 100)}%`" />
								</div>
							</div>
						</template>
					</BassSound>
				</div>
				<!-- The Synth's Sound page (the plan's item 25, option A of three mockups): Envelope, Pitch and
					 Filter are the desktop's screens, a finger dragging a grip (PR 107), their mini knobs larger
					 beside them; under them the waves, the Sample strip, and FM over Unison, at a finger's size -->
				<div v-else class="pl-sound">
					<div class="pl-sound-row pl-shapes">
						<div class="module envelope">
							<EnvelopeModule :color="'#4CAF50'" :showToggle="false" v-model:enabled="envelopeEnabled"
								v-model:attackMs="ampEnvAttackMs" v-model:decayMs="ampEnvDecayMs" />
						</div>
						<div class="module pitch-env">
							<PitchEnvModule :enabled="pitchEnvEnabled" v-model:semitones="pitchEnvSemitones"
								v-model:decayMs="pitchEnvDecayMs" v-model:mode="pitchMode" />
						</div>
						<div class="module filter">
							<FilterModule :color="'#FF5722'" :showToggle="false" v-model:enabled="filterEnabled"
								v-model:cutoff="filterCutoff" v-model:resonance="filterResonance"
								v-model:envAmount="filterEnvAmount" v-model:envDecayMs="filterEnvDecayMs"
								:lfoView="lfoView" :spectrum="viewSource">
								<template #tools>
									<VelSwitch v-model="velocityRouting.cutoff.value" :name="VEL_SWITCHES.cutoff.label" :tip="VEL_SWITCHES.cutoff.tip" :disabled="!filterEnabled"
									:note="velNote.key === 'cutoff' ? velNote.text : ''" @switched-on="onVelSwitchedOn('cutoff')" />
								</template>
							</FilterModule>
						</div>
					</div>
					<div class="pl-sound-row">
						<!-- The waves (PR 106): the eight, the guitar (item 95), Random (as the desktop's tile, in the accent:
							 it rolls the pads' waves again), and the desktop's Sample strip under them
							 (REC, the recording, its dice and Length). A wave is lit only while every
							 pad plays it (litWave), as on the desktop. -->
						<section class="pt-card pl-waves" aria-label="Wave">
							<div class="pl-wave-grid" :data-guitars="guitarKeys.length">
								<button v-for="t in WAVE_TILES" :key="t.value" type="button" class="pt-btn"
									:aria-pressed="litWave === t.value" :aria-label="t.label" @click="applyWaveToAll(t.value)">{{ t.value === 'triangle' ? 'TRI' : t.label }}</button>
								<button v-for="w in guitarKeys" :key="w" type="button" class="pt-btn pl-gtr"
									:aria-pressed="litWave === w" :aria-label="GUITAR_LABELS[w]" @click="applyWaveToAll(w)"><small>GTR</small>{{ GUITAR_NAMES[w].toUpperCase() }}</button>
								<button type="button" class="hw-cap pl-random" :disabled="!randomPoolArray.length" :title="randomTooltip"
									:aria-label="wavesMixed ? 'Random waves: the pads play a mix, roll again' : 'Random waves'"
									@click="applyRandomWaves()">
									<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" />
										<circle cx="8" cy="8" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="16" cy="16" r="1.6" /></svg>
									<span>RANDOM</span>
								</button>
							</div>
							<div class="st-strip pl-sample">
								<SampleTile :sample="sample" :state="recorder.state.value" :level="recorder.level.value"
									:lit="litWave === 'sample'" v-model:length="sampleLength"
									:randomIncluded="randomPool.sample" @toggle-random="onToggleRandom"
									@pick="applyWaveToAll('sample')" @record="recordSample()" :playing="isPlaying" @hear="hearSample()" />
							</div>
						</section>
						<!-- Noise is on the Mod page since PR 73, as its whole card. FM and Unison: the
							 desktop's cards, compact (PR 106: the ribbon, the keys, the mini knobs; no screen) -->
						<div class="pl-gens">
							<div class="module fm">
								<FMModule compact :color="'#3F51B5'" :showToggle="false" :lfoView="lfoView" v-model:enabled="fmEnabled"
									v-model:modFreq="fmModFreq" v-model:index="fmIndex" v-model:ratio="fmRatio" />
							</div>
							<div class="module unison">
								<UnisonEffect compact :showToggle="false" v-model:enabled="unisonEnabled" v-model:voices="unisonVoices"
									v-model:detune="detuneCents" v-model:spread="stereoSpread" />
							</div>
						</div>
					</div>
				</div>
			</template>
			<!-- Mod (PR 73): the LFO and the Noise card, which didn't fit on Sound (one screen, no
				 scrolling, from 568 × 320) -->
			<!-- The Play view's waves (item 51, part 2), on the Synth's Pads page under Edit: the desktop's
				 eight tiles with their pictures and names, the guitar and Random (it rolls the pads'
				 waves again; which waves it picks from is set in the Full view) in a third row
				 (item 97), and the Sample strip under them -->
			<template v-if="playActive" #padwaves>
				<section class="pv-waves" aria-label="Wave" :data-guitars="guitarKeys.length">
					<div class="pv-wtiles" role="radiogroup" aria-label="Waveforms">
						<div v-for="t in WAVE_TILES" :key="t.value" class="pv-wtile">
							<WaveButton :modelValue="litWave" :value="t.value" :label="t.label" :showDice="false"
								:palette="t.palette" :pulseWidth="pulseWidth" :lfoView="t.value === 'pulse' ? lfoView : null"
								@update:modelValue="() => applyWaveToAll(t.value)" />
						</div>
					</div>
					<div class="pv-wguitar"><GuitarStrip :waves="guitarKeys" :lit="litWave" @pick="applyWaveToAll" /></div>
					<div class="pv-wtile pv-rtile">
						<RandomWaveTile :waves="padWaves" :palettes="WAVE_PALETTES" :mixed="wavesMixed"
							:disabled="!randomPoolArray.length" :title="randomTooltip" @roll="applyRandomWaves()" />
					</div>
					<div class="st-strip pv-wsample">
						<SampleTile :sample="sample" :state="recorder.state.value" :level="recorder.level.value"
							:lit="litWave === 'sample'" v-model:length="sampleLength"
							:randomIncluded="randomPool.sample" noTick @toggle-random="onToggleRandom"
							@pick="applyWaveToAll('sample')" @record="recordSample()" :playing="isPlaying" @hear="hearSample()" />
					</div>
				</section>
			</template>
			<template #mod>
				<!-- Drift's (the plan's item 24): Motion and Pulse beside its X/Y pad. Bass and Drums have
					 nothing here, so their Mod tab is greyed out (PhoneLayout's pageOn) -->
				<!-- The Play view's (item 51, part 2): the X/Y pad square, Motion and Pulse beside it, without
					 Pulse's 1/32 (left to the Full view) -->
				<div v-if="driftChosen && playActive" class="pv-page pv-driftmod">
					<DriftModPage play :drift="drift" :motionView="driftMotionView" />
				</div>
				<DriftModPage v-else-if="driftChosen" :drift="drift" :motionView="driftMotionView" />
				<!-- The Synth's: the desktop's cards since PR 106: the LFO's ribbon, screen and patch
					 bay, and Noise's ribbon (the classic LFO card and Noise's ON pill before) -->
				<div v-else class="pl-mod" :class="{ 'pv-page pv-mod': playActive }">
					<div class="module mod lfo-card">
						<SectionWrap id="pl-lfo" title="LFO" :modelValue="true">
							<LFOGroup :showToggle="false" :pulseInUse="pulseInUse" :fmInUse="fmInUse" v-model="lfoEnabled"
								v-model:depth="lfoDepth" :target="lfoTarget" @update:target="chooseLfoTarget" v-model:waveform="lfoWaveform"
								v-model:division="lfoDivision"
								v-model:retrigger="lfoRetrigger" v-model:bipolar="lfoBipolar" :depthMax="lfoDepthMax"
								:steps="steps" color="#00BCD4" :column="!playActive">
								<!-- The Play view's: what the LFO moves, five keys, the one it moves shown moving (items 97, 103) -->
								<template v-if="playActive" #targets="{ targets, target, pick, enabled }">
									<LfoTiles :targets="targets" :target="target" :lfoView="lfoView" :enabled="enabled" :filterOn="filterEnabled" @pick="pick" />
								</template>
							</LFOGroup>
						</SectionWrap>
					</div>
					<div class="module noise">
						<div class="noise-tv-bg" :class="{ on: noiseEnabled }" :style="noiseModuleStyle">
							<button type="button" class="noise-ribbon" :class="{ 'is-on': noiseEnabled }"
								:aria-pressed="noiseEnabled" aria-label="Toggle noise"
								@click="noiseEnabled = !noiseEnabled">
								<span class="noise-ribbon-led" aria-hidden="true"></span>
								<span class="noise-ribbon-label">NOISE</span>
							</button>
							<div v-if="noiseEnabled" class="noise-overlay mode-static" aria-hidden="true">
								<div class="grain"></div>
							</div>
							<SectionWrap id="pl-noise" title="" :modelValue="true">
								<div class="gen-panel noise-panel">
									<div class="noise-inline">
										<NoiseModule :showToggle="false" v-model:enabled="noiseEnabled"
											v-model:amount="noiseAmount" v-model:colorMorph="noiseColor"
											v-model:mask="noiseMask" :steps="steps" :velocities="velocities" v-model:attackBurst="noiseAttackBurst"
											v-model:burstMs="noiseBurstMs" :color="'#9C27B0'">
											<template v-if="playActive" #screen>
												<NoiseScreen :enabled="noiseEnabled" :mask="noiseMask" :steps="steps" :velocities="velocities" :burstMs="noiseBurstMs" :amount="noiseAmount" />
											</template>
										</NoiseModule>
									</div>
								</div>
							</SectionWrap>
						</div>
					</div>
				</div>
			</template>
			<template #fx>
				<!-- The Play view's (item 51, part 2): the pedals in the Full view's shape, REV left to the
					 Full view; since item 71 as the Full view lays them out, three across and the lo-fi
					 deck under them (phone mode keeps four stomp boxes in a row) -->
				<div class="fx-pair pedalboard pl-fx" :class="{ 'pv-page pv-fx': playActive }">
					<DelayEffect :showToggle="false" :audioCtx="audioCtx" v-model:enabled="delayEnabled"
						:tempo="tempo" v-model:division="delayDivision" v-model:delayTime="delayTime"
						v-model:delayFeedback="delayFeedback"
						v-model:delayMix="delayMix" v-model:toneEnabled="delayToneEnabled"
						v-model:toneHz="delayToneHz" v-model:toneType="delayToneType" v-model:pingPong="delayPingPong" />
					<DriveEffect :showToggle="false" v-model:enabled="driveEnabled" :driveType="'overdrive'"
						v-model:driveAmount="driveAmount" v-model:driveTone="driveTone"
						v-model:driveMix="driveMix" v-model:crush="driveCrush" />
					<ReverbEffect :showToggle="true" :audioCtx="audioCtx" v-model:enabled="reverbEnabled"
						v-model:mix="reverbMix" v-model:decay="reverbDecay" v-model:tone="reverbTone"
						v-model:reverse="reverbReverse" :noReverse="playActive"
						v-model:swell="reverbSwell" />
					<PumpEffect v-model:enabled="pumpEnabled" v-model:amount="pumpAmount" :kick="hasKick" />
					<TapeEffect v-model:enabled="tapeEnabled" v-model:age="tapeAge" v-model:wobble="tapeWobble"
						v-model:mode="tapeMode" v-model:phone="tapePhone" :playing="isPlaying" :layout="playActive ? 'deck' : 'pedal'" />
					<!-- The Simple view's only, under the deck: the ambient sounds (item 82) and the Just A
						 key (a pattern's own pedals and mix, item 73), lit in the pattern's colour while it
						 has them; side by side on a short or narrow page (_playView.scss) -->
					<div v-if="playActive" class="fx-foot">
						<AmbienceStrip v-model:level="ambience.level" v-model:distance="ambience.distance" v-model:breathe="ambience.breathe"
							:lists="slotAmbience" :slot-index="currentSlot" @toggle="toggleAmbientNow" />
						<button type="button" role="switch" class="hw-cap hw-led-left own-key" :class="{ 'hw-down': justNow }" :style="slotColour(currentSlot)"
							:aria-checked="justNow ? 'true' : 'false'" :title="`Pattern ${showingName}'s own pedals and levels (off: the whole song's)`"
							@click="setJust(!justNow)">Just {{ showingName }}</button>
					</div>
				</div>
			</template>
			<template #key>
				<!-- Drums (PR 121): dimmed with a note, as on the desktop -->
				<div class="module melody pl-melody" :class="{ 'is-off': drumsChosen, 'drift-key': driftChosen, 'pv-page pv-key': playActive }">
					<p v-if="drumsChosen" class="melody-off-note">The Melody Maker works on Synth and Bass: pick SYN or BASS.</p>
					<SectionWrap id="pl-melody" title="Melody Maker" :modelValue="true" :inert="drumsChosen || undefined">
						<!-- What Generate makes; Generate is the card's last line (PR 82) -->
						<template #tools>
							<MelodyModeSwitch v-model="melodyUi.mode" :views="playActive" />
						</template>
						<MelodyMaker compact :tall="playActive" :key="`pl-melody-${resetNonce}`" :frequencies="editPitches"
							:steps="editSteps" :min-freq="editMinHz" :max-freq="editMaxHz" :octave-shift="bassChosen ? -2 : 0" :currentTheme="currentTheme"
							:ratchets="bassChosen ? undefined : synthInstrument?.ratchets" :repeat-notes="bassChosen ? undefined : synthInstrument?.repeatNotes" :repeat-chord="repeatChord"
							:swing="swing" :note-steps="bassChosen ? bassNoteSteps : noteSteps" :playView="playView" :bar-at="barAt" :next-lane="nextLane" :chord="driftChosen ? (isPlaying && driftLabels[driftBarNow] || null) : undefined"
							:initial-key-root="melodyUi.keyRoot" :initial-key-scale="melodyUi.keyScale"
							:initial-range-preset="melodyUi.rangePreset" :initial-arp-pattern="melodyUi.arpPattern"
							:initial-arp-rate="melodyUi.arpRate" :initial-arp-octaves="melodyUi.arpOctaves"
							:initial-arp-tones="melodyUi.arpTones" :initial-arp-skip="melodyUi.arpSkip"
							:initial-mode="melodyUi.mode"
							@update:frequencies="editPitches = $event" @update:steps="editSteps = $event"
							@octave-shift="onEditOctaveShift($event)"
							:queued-key="queuedKey" :queued-at="queuedKeyAt" :song-hz="editSongHz" :key-at="editKeyAt" :key-kept="keyKept" @key-chosen="onKeyChosen" @scale-chosen="onScaleChosen"
							@mode-change="(v) => { melodyUi.mode = v }"
							@key-root-change="(r) => { onKeyRootChange(r); melodyUi.keyRoot = r as any; }"
							@key-scale-change="(s) => { melodyUi.keyScale = s as any }"
							@range-preset-change="(p) => { melodyUi.rangePreset = p as any }"
							@arp-pattern-change="(v) => { melodyUi.arpPattern = v as any }"
							@arp-rate-change="(v) => { melodyUi.arpRate = v as any }"
							@arp-octaves-change="(v) => { melodyUi.arpOctaves = v as any }"
							@arp-tones-change="(v) => { melodyUi.arpTones = v as any }"
							@arp-skip-change="(v) => { melodyUi.arpSkip = v }" />
					</SectionWrap>
				</div>
			</template>
		</PhoneLayout>
		<!-- PHONE END -->

		<!-- Top bar: the logo, then Save/Open/Import/Export and Undo/Redo. In phone mode the same
			 bar moves into the phone layout's menu (PhoneLayout.vue). It comes after the phone layout,
			 so the menu exists before the bar moves in, and its target changes with the mode, as a
			 Teleport looks its target up again only then (not when `disabled` changes). -->
		<Teleport defer :to="phoneActive ? '#phone-menu-slot' : 'body'" :disabled="!phoneActive">
			<section class="pt-card ds-topbar">
				<!-- In phone mode it's the ☰ menu itself (`menu`, the plan's item 22, option C) -->
				<ProjectControls ref="projectControls" :exporting="isExporting" :can-undo="canUndo" :can-redo="canRedo"
					:menu="phoneActive" :play="playActive" :menu-open="phoneCtx.menuOpen" @close="phoneCtx.menuOpen = false"
					@desktop="phoneCtx.menuOpen = false; phoneCtx.fullLayout()" @reset="(sound: boolean) => { phoneCtx.reset(sound); phoneCtx.menuOpen = false; }"
					@export-audio="openExportDialog" @undo="undo" @redo="redo" @about="phoneCtx.menuOpen = false; aboutOpen = true" @guitar="phoneCtx.menuOpen = false; guitarOpen = true">
					<!-- The logo is the link back to the main site (PR 92; it was a link under the frame).
						 In the installed app it opens in the browser, not in the app's window. -->
					<template #brand>
						<a class="topbar-home" href="/" title="Return to Ephemeral Wave"
							:target="pwa.state.standalone ? '_blank' : undefined"
							:rel="pwa.state.standalone ? 'noopener' : undefined">
							<AppLogo class="topbar-logo" words label="Ephemeral Wave: return to the main site" />
						</a>
					</template>
					<!-- The gear: Theme and MIDI (SettingsMenu.vue; PR 92, option A of three mockups).
						 Not in phone mode, where themes are in the ☰ menu and MIDI isn't offered. -->
					<template v-if="!phoneActive" #tools-right>
						<!-- The Simple view's key (the plan's item 51; item 71, way C of three mockups: one key
							 with a picture, in sight, where the switch Simple | Full was): the Play view. Not on
							 a phone, which has phone mode (File → Phone view), nor in a window too small for it.
							 Back from the Simple view is its ☰ menu's Full view, out of a child's stray tap -->
						<button v-if="viewOffered" type="button" class="hw-cap simple-key"
							title="The Simple view: the pads, the instruments and the song, made for a finger"
							@click="chooseView('simple')"><svg viewBox="0 0 24 24" aria-hidden="true"><path
								d="M4 4h7v7H4Zm9 0h7v7h-7ZM4 13h7v7H4Zm9 0h7v7h-7Z" /></svg><span>Simple view</span></button>
						<!-- The guitar helper's key (item 98), once it's turned on in the gear's panel -->
						<button v-if="guitar.on" type="button" class="hw-cap about-key guitar-key" aria-label="Guitar helper" :aria-expanded="guitarOpen ? 'true' : 'false'"
							title="Guitar helper: the chords of what plays, and where the fingers go" @click="guitarOpen = !guitarOpen"><GuitarIcon /></button>
						<!-- The About panel's key (item 56): what the app is, help, feedback, privacy -->
						<button type="button" class="hw-cap about-key" aria-label="About and help"
							title="About, help and feedback" @click="aboutOpen = true">?</button>
						<SettingsMenu :midi="midi" @about="aboutOpen = true" />
					</template>
				</ProjectControls>
			</section>
		</Teleport>

		<!-- LAYOUT START
			 In pieces (item 83; docs/cables.md), each a piece of hardware of its own. From 1200 px: the
			 pads' piece, the knobs, the display and Play over the instruments' keys and the Step
			 Sequencer; under it four boxes (PartBoxes.vue), a cord from the pads to the open one; and
			 that one part, the page's width: Compose, Sound, the pedals or Song (the machine rail). All
			 four turn round at once to their backs, where the cables are (CableBacks.vue).
			 Under 1200 px: the transport, the rail beside it, the pads, then Compose, Sound and Pedals
			 as tabs. Under 720 px (item 112): the transport, the pads, then the tabs, the rail one of them
			 (Song), and the instruments at the window's foot. `data-tab` says which part shows,
			 `data-cables` whether the backs do. -->
		<div v-show="!phoneActive" ref="gridEl" class="ds-grid" :data-tab="openPart" :data-cables="wideFull ? (turned ? 'all' : 'off') : undefined" :data-turning="turning ? '' : undefined">

			<TopCord v-if="wideFull" :clock="cableClock" />
			<!-- The machine rail (PR 108, where the big screen was): the scope and the spectrogram,
				 then a row per machine (its LED mutes it, its level is the lane's volume, its steps in
				 their colours), Chop, the ambient sounds, the patterns and the chain. From 1200 px it's
				 the Song part: moved to the parts' place, so the keyboard comes to it after the boxes
				 (its target is there at every width, and changes with it, as the top bar's does). Under 720 px
				 it's the Song tab's, in the same place -->
			<Teleport defer :to="wideFull || small ? '#song-place' : 'body'" :disabled="!(wideFull || small)">
			<MachineRail v-if="synthInstrument" class="ds-rail" :song="wideFull" :tab="small" :inert="turned || undefined" :analyser="analyser" :stereo="stereoScope" :sampleRate="audioCtx.sampleRate"
				:active="viewSource.active" :machines="railMachines" :chosen="machine"
				:currentStep="currentStep" :playing="isPlaying" :project="projectShown" @toggle-mute="onRailMute" @update:level="onRailLevel"
				@update:pedals="onRailPedals" :meter="machineLevel"
				@toggle-fx="(id: MachineId) => { machineMix.fx[id] = !machineMix.fx[id]; }" @toggle-solo="(id: MachineId) => { machineMix.solo[id] = !machineMix.solo[id]; }"
				@choose="(id: string) => { machine = id as any; }"
				:slots="slotView" :currentSlot="currentSlot" :queuedSlot="queuedSlot" v-model:copyArmed="copyArmed" v-model:copyEvolve="copyEvolve"
				@choose-slot="chooseSlot"
				:chain="chain" :repeats="chainRepeats" :chainOn="chainOn" :chainUsable="chainUsable" :chainPlaying="chainPlaying"
				@chain-cell="setChainCell" @chain-repeat="setChainRepeat"
				:chainChop="chainChop" :chopOn="chop.enabled" @chain-chop="setChainChop"
				:chainCrash="chainCrash" :crashBack="songCrash.sound === 'backwards'" @chain-crash="setChainCrash"
				:chainSweep="chainSweep" :sweepSound="songSweep.sound" @chain-sweep="setChainSweep"
				:slotNote="slotNote" @song="rollSongDice"
				:slotPlace="slotPlaceNow" @roll-slot="rollSlotDie"
				:ownMarks="ownMarks" :ownMix="ownMixNow">
				<!-- The song's crash (item 104): which one, its Level and Tune; and its sweep (item 106) -->
				<template #crash>
					<SongKeys :crash="songCrash" :cells="crashCells" :sweep="songSweep" :sweepCells="sweepCells" :playing="isPlaying" :up="!wideFull"
						@set="setSongCrash" @hear="hearCrash" @set-sweep="setSongSweep" @hear-sweep="hearSweep" />
				</template>
				<!-- Chop (the plan's item 65): a row of its own under the machines -->
				<template #chop>
					<ChopRow :chop="chop" :playing="isPlaying" :step="currentStep" :bar="playBar" :tempo="tempo" :swing="swing"
						:song="chopSongNow" @set="setChop" />
				</template>
				<!-- Ambient sounds (item 82; look A of two mockups): over the pattern keys, whose sounds they are -->
				<template #ambience>
					<AmbienceRow v-model:level="ambience.level" v-model:distance="ambience.distance" v-model:breathe="ambience.breathe"
						:lists="slotAmbience" :slot-index="currentSlot" @toggle="toggleAmbientNow" />
				</template>
			</MachineRail>
			</Teleport>


			<!-- Transport: Volume, Tempo, Swing, then Sounds and Patterns side by side, then Play (under 1200 px) -->
			<section class="pt-card transport-card ds-transport" :class="{ 'list-open': styleList }">
				<div class="transport-row">
					<div class="transport-knobs">
						<!-- Volume -->
						<div class="position-relative text-center knob-wrap">
							<!-- The LFO's Level target shows on it (a dot and an arc; LfoModKnob reads the view) -->
							<LfoModKnob :lfoView="lfoView" valueKey="level" rangeKey="levelRange" midi-id="transport.volume" v-model="volume" label="Volume" :value-text="`${Math.round(volume * 100)}%`" :min="0" :max="1" :step="0.01" size="medium"
								:useThemeArc="true" @knobStart="activeKnob = 'volume'" @knobEnd="activeKnob = null" />
							<div class="stepper-value" aria-live="polite" :title="`${Math.round(volume * 100)}%`">
								{{ Math.round(volume * 100) }}%
							</div>
						</div>

						<!-- Tempo -->
						<div class="position-relative text-center tempo-wrap">
							<Knob midi-id="transport.tempo" v-model="tempo" label="Tempo" :min="20" :max="300" :step="1" size="medium"
								:detents="TEMPO_DETENTS"
								:useThemeArc="true" @knobStart="activeKnob = 'tempo'" @knobEnd="activeKnob = null" />
							<!-- Tap tempo (PR 88): in the knob's top-right corner, so nothing moves -->
							<button type="button" class="tap-btn hw-cap hw-cap-sm" :class="{ 'is-counting': tapCount > 0 && tapCount < 4 }"
								:aria-label="tapLabel" :title="tapLabel" @pointerdown.prevent="onTap"
								@click="isPlainClick($event) && onTap()" @keydown.enter.prevent="onTap">TAP</button>
							<div class="tempo-stepper" role="group" aria-label="Tempo">
								<button class="stepper-btn hw-cap hw-cap-sm" type="button" title="Tempo −1" aria-label="Tempo −1"
									v-bind="holdTempo(() => nudgeTempo(-1))" @mousedown.prevent>−</button>

								<div class="stepper-value" :class="{ 'on-stop': TEMPO_DETENTS.includes(tempo) }" aria-live="polite"
									:title="`${tempo} BPM`">{{ tempo }}</div>

								<button class="stepper-btn hw-cap hw-cap-sm" type="button" title="Tempo +1" aria-label="Tempo +1"
									v-bind="holdTempo(() => nudgeTempo(1))" @mousedown.prevent>+</button>
							</div>
						</div>

						<!-- Swing -->
						<div class="position-relative text-center knob-wrap">
							<Knob midi-id="transport.swing" v-model="swing" label="Swing" :value-text="swingText" :min="0" :max="0.5" :step="0.01" size="medium"
								:detents="SWING_DETENTS"
								:useThemeArc="true" @knobStart="activeKnob = 'swing'" @knobEnd="activeKnob = null" />
							<div class="stepper-value" :class="{ 'on-stop': SWING_DETENTS.includes(swing) }" aria-live="polite"
								:title="`${swingText} swing`">
								{{ Math.round(swing * 100) }}%
							</div>
						</div>

						<!-- Feel (item 87, src/audio/feel.ts): from Tight (0, today's sound) to Loose -->
						<div class="position-relative text-center knob-wrap">
							<Knob midi-id="transport.feel" v-model="feel" label="Feel" :value-text="feelText(feel)" :min="0" :max="1" :step="0.01" size="medium"
								:useThemeArc="true" @knobStart="activeKnob = 'feel'" @knobEnd="activeKnob = null" />
							<div class="stepper-value" aria-live="polite" :title="FEEL_TIP">{{ feelText(feel) }}</div>
						</div>
					</div>

					<!-- Where the song is (item 50: the preset boxes went to the headers they act on): the bar,
						 the pattern showing, the key, the chain. Between the knobs and the card's end from
						 1200 px; a row of its own under the knobs and Play narrower. -->
					<SongDisplay class="transport-display" :playing="isPlaying" :step="currentStep" :steps="stepLength" :tempo="tempo"
						:key-root="melodyUi.keyRoot" :key-scale="melodyUi.keyScale" :chain-on="chainOn"
						:song-bar="songBarNow" :song-bars="songBars" :chain="chain" :repeats="chainRepeats" :chain-cell="chainPlaying"
						:next="chainJump" :rolled="rolledLine" @jump="jumpChain" />

					<!-- Play, Roll a song and REC (TransportKeys.vue, the plan's item 32; from 1200 px a long
						 key under the rail's chain until item 83) -->
					<div class="transport-right">
						<TransportKeys wide-label song :playing="isPlaying" :step="currentStep" :rec="take.state.value" :rec-text="take.text.value"
							:rec-disabled="!take.supported" @play="onPlayClick" @rec="take.toggle()" @song="rollWholeSong"
							:song-style="songStyle" @style="chooseStyle" @list="(on: boolean) => styleList = on">
							<!-- What Play plays (item 92; look A of two): the pattern showing over and over, or the song -->
							<template #plays><LoopSong :on="chainOn" :pattern="SLOT_NAMES[currentSlot]" :bars="songBars" :order="chainText(chain, chainRepeats)" @pick="playSong" /></template>
						</TransportKeys>
					</div>
				</div>
			</section>

			<!-- The four instruments, down the pads' left side (item 83) -->
			<InstrumentKeys v-if="wideFull" class="ds-instruments" :machines="railMachines" :chosen="machine" :meter="meterOf" :active="viewSource.active"
				@choose="chooseMachine" @toggle-mute="onRailMute" />

			<!-- Step Sequencer -->
			<section class="pt-card step-card ds-steps" v-if="synthInstrument">
				<div class="pt-subheader step-sequencer-subheader">
					<div class="channel-caption d-flex align-items-center gap-2">
						<!-- (from 1200 px the instruments' keys beside the pads have the LED and the picture) -->
						<button v-if="!wideFull && !small" type="button" class="mute-dot" :class="{ muted: machineMuted }"
							@click="onRailMute(machine)" role="switch" :aria-checked="machineMuted ? 'false' : 'true'" :aria-label="`${machineName} on`"
							:title="`Turn ${machineName} ${machineMuted ? 'on' : 'off'}`"></button>
						<!-- The instrument shown, a place of its own (item 71, way B of three mockups): named
							 big in its colour (--mc, _themes.scss) with its picture, as in the Simple view. Its
							 room is fixed, so the presets never move from one instrument to the next -->
						<h2 class="pt-title ds-head"><MachinePicture v-if="!wideFull && !small" :machine="machine" class="ds-head-pic" /><b>{{ machineName }}</b><span
							class="visually-hidden"> step sequencer</span></h2>
						<!-- The machine's Pattern presets (item 50): a stepper and its dice -->
						<PresetStepper :key="`pattern-${machine}`" class="head-presets" kind="pattern" :machine="machineName"
							:presets="patternPresets.presets" :active="patternPresets.active" :rolled="isRolled(`pattern:${machine}`)"
							@choose="patternPresets.choose" @random="patternPresets.roll" />

						<!-- No Vol knob while there's one lane (PR 92): the Volume knob is enough. The lane's
							 volume (channelVolume) is still saved and played; it comes back as each
							 machine's level in the machines' rail. -->

						<!-- The Repeats brush: pick ×2–×4, then click or drag across pads to give them that
						     many quick hits (a pad that has them already goes back to one). It stays
						     picked until Esc, its lit button, or a click outside the pads' frame. -->
						<div v-if="machine === 'rhythm'" class="repeat-brush" role="group" aria-label="Repeats brush"
							title="Pick a number, then click or drag across pads to give them that many quick hits. Click a pad again for one hit. Esc, the lit button or a click elsewhere puts the brush down.">
							<span class="repeat-brush__label" aria-hidden="true">Repeats</span>
							<button v-for="n in BRUSH_COUNTS" :key="n" type="button" class="vel-btn hw-cap hw-cap-sm hw-led-left"
								:class="{ on: repeatBrush === n }" :aria-pressed="repeatBrush === n"
								:aria-label="`Repeats brush ×${n}`" @click="toggleRepeatBrush(n)">×{{ n }}</button>
						</div>
						<!-- The Drums machine's brushes (the plan's item 34): ×1–×4 repeats or Ghost, painted
						     along a row as the Synth's Repeats brush is across its pads. Repeats, which the
						     Synth has too, right after the presets as on the Synth; Ghost, Drums' own, by
						     Reset (item 71: the header steady) -->
						<div v-if="drumsChosen" class="repeat-brush drum-brushes" role="group" aria-label="Drum brushes"
							title="Pick one, then click or drag along a row: its steps get that many quick hits, or become ghost notes (soft, half the time). A step that has it already takes it off. Esc, the lit button or a click elsewhere puts the brush down.">
							<span class="repeat-brush__label" aria-hidden="true">Repeats</span>
							<button v-for="n in BRUSH_COUNTS" :key="n" type="button" class="vel-btn hw-cap hw-cap-sm hw-led-left"
								:class="{ on: drumBrush === n }" :aria-pressed="drumBrush === n" :aria-label="`Drum repeats brush ×${n}`"
								@click="drumBrush = drumBrush === n ? null : n">×{{ n }}</button>
							<button type="button" class="vel-btn hw-cap hw-cap-sm hw-led-left ghost-brush" :class="{ on: drumBrush === 'ghost' }" :aria-pressed="drumBrush === 'ghost'"
								aria-label="Ghost brush" @click="drumBrush = drumBrush === 'ghost' ? null : 'ghost'">Ghost</button>
						</div>
					</div>

					<!-- Clear pads (PR 127: the ⋯ menu went; "Reset" until item 86, which sounded like the whole
					     app): the machine shown's pads, one undo step -->
					<button type="button" class="steps-reset hw-cap hw-cap-sm pt-danger" :title="`Clear ${machineName}'s pads`"
						:aria-label="`Clear pads (${machineName})`"
						@click="driftChosen ? resetDriftPads() : drumsChosen ? resetDrumPads() : bassChosen ? resetBassPads() : resetSynthPadsToDefaults()">Clear pads</button>
				</div>

				<!-- While the Repeats brush is picked: a dashed frame round the pads, and a tag on its
				     bottom edge saying so and how to finish (neither changes the layout). The Synth's was
				     on the top edge until item 92, over the brush's own ×2, ×3 and ×4 -->
				<div class="step-card__grid" :class="{ 'is-brushing': !!repeatBrush || !!drumBrush }" :data-machine="machine">
					<div v-if="drumBrush" class="brush-note" role="status">
						{{ drumBrush === 'ghost' ? 'Painting ghost notes' : drumBrush === 1 ? 'Clearing repeats' : `Painting ×${drumBrush} repeats` }}<span class="brush-note__how"> · Esc or click elsewhere to finish</span>
					</div>
					<div v-if="repeatBrush" class="brush-note" role="status">
						{{ repeatBrush === 1 ? 'Clearing repeats' : `Painting ×${repeatBrush} repeats` }}<span class="brush-note__how"> · Esc or click elsewhere to finish</span>
					</div>
					<DriftPads v-if="driftChosen" :plates="driftPlates" :chords="drift.chords" :length="drift.length" :labels="driftLabels"
						:picked="driftPick" :playing="isPlaying ? driftBarNow : -1"
						:strikes="drift.strikes" :lifts="drift.lifts" @mark="setDriftMark"
						:follow="drift.follow" @toggle="toggleDriftPlate" @pick="pickDriftBar" @length="setDriftLength" @follow="followPatterns" />
					<DrumPads v-else-if="drumsChosen" :brush="drumBrush" :solo="drums.drummer.on && !!patternSolos[currentSlot]" @open-step="openDrumStep" :rows="drums.rows" :slots="drums.slots" :names="drumNames" :sources="drumSources"
						:hues="drumHues" :picked="drumPick" :current-step="currentStep" @update:rows="setDrumRows"
						@pick="(k: number) => { drumPick = k; }" @toggle-mute="toggleDrumSlotMute" />
					<BassPads v-else-if="bassChosen" :lane="bassLane" :wave="bass.wave.value" :current-step="currentStep" :narrow="narrowPads"
						:nearestNote="nearestNote"
						@open-pad-settings="({ index, anchorRect }) => openBassPad(index, anchorRect)" />
					<template v-else>
					<!-- On a narrow Full view (item 71, the maintainer's note 24): pads 1–8 with their rows
						 under them (the grid's `split`), then 9–16 with theirs -->
					<SynthStepGrid :name="synthInstrument.name" :current-step="currentStep" :min-hz="MIN_PAD_HZ"
						:max-hz="MAX_PAD_HZ" v-model:steps="synthInstrument.steps"
						v-model:velocities="synthInstrument.velocities" v-model:pitches="synthInstrument.pitches"
						:nearestNote="nearestNote"
						:waveforms="(synthInstrument as any).waveforms" v-model:ratchets="synthInstrument.ratchets"
						:repeatNotes="synthInstrument.repeatNotes" :every="synthInstrument.every" :repeatBrush="repeatBrush"
						:defaultWave="selectedWaveform" :noiseMask="noiseMask"
						:noiseTint="noiseHexFromMorph(noiseColor)" noise-mode="static" :noise-alpha="0.32"
						:noise-fps="14" :noise-speed="40" :noise-enabled="noiseEnabled" :pepper-alpha="0.2"
						:pepper-scale="6" :lfoView="lfoView" :split="narrowPads ? 8 : 0" @open-pad-settings="({ name, index, anchorRect }) =>
							openPadSettings(name, index, { currentTarget: { getBoundingClientRect: () => anchorRect } } as any)">
						<template #split>
							<StepStrips :rows="SYNTH_STRIPS" :values="synthStripValues" :steps="synthInstrument.steps" :pitches="synthInstrument.pitches"
								:noiseOn="noiseEnabled" :noiseTint="noiseHexFromMorph(noiseColor)" :cols="8" :from="0" :to="8" class="synth-strips strips-half" @set="setSynthStrip">
								<template #noise><NoiseSteps :mask="noiseMask" :steps="synthInstrument.steps" :velocities="synthInstrument.velocities" @lay="layNoise" /></template>
							</StepStrips>
						</template>
					</SynthStepGrid>
					<!-- The Synth's rows (the plan's item 42): Accent, Slide and Noise, strips under the pads -->
					<StepStrips :rows="SYNTH_STRIPS" :values="synthStripValues" :steps="synthInstrument.steps" :pitches="synthInstrument.pitches"
						:noiseOn="noiseEnabled" :noiseTint="noiseHexFromMorph(noiseColor)" :cols="narrowPads ? 8 : 16" :from="narrowPads ? 8 : 0"
						class="synth-strips" @set="setSynthStrip">
						<template v-if="!narrowPads" #noise><NoiseSteps :mask="noiseMask" :steps="synthInstrument.steps" :velocities="synthInstrument.velocities" @lay="layNoise" /></template>
					</StepStrips>
					</template>

				</div>
			</section>

			<!-- Tabs (under 1200 px): which of Compose, Sound and Pedals shows, and under 720 px Song -->
			<div class="ds-tabs" role="tablist" aria-label="Panels" @keydown="onTabKeydown">
				<button v-for="t in panelTabs" :key="t.id" :id="`tab-${t.id}`" type="button" role="tab" class="ds-tab"
					:class="{ on: openPart === t.id }" :aria-selected="openPart === t.id"
					:aria-controls="t.panel" :tabindex="openPart === t.id ? 0 : -1" @click="openThePart(t.id)">
					{{ t.label }}
				</button>
			</div>

			<!-- The boxes (from 1200 px): the open part's cord, and the Flip tab -->
			<PartBoxes v-if="wideFull" class="ds-parts" :open="openPart" :cables="cables" :turned="turned" :chain="chain" :cell="chainPlaying"
				:songBars="chainOn ? songBars : 0" :keyRoot="melodyUi.keyRoot" :keyName="keyName" :machine="machineNow" :sound="soundPresetName" :pedals="pedalsNow"
				:level="levelNow" :active="viewSource.active" :clock="cableClock" @open="openBox" @all="showBacks(!cables)" />
			<!-- Play again, at the gap's left end, while the page has moved down past the transport's;
				 and the way back up to the pads -->
			<div v-if="wideFull && playAway" class="ds-play">
				<TransportKeys play-only :playing="isPlaying" :step="currentStep" :rec="take.state.value" rec-text="" @play="onPlayClick" />
				<button type="button" class="hw-cap ds-up" title="Back up to the pads" @click="upToThePads"><span aria-hidden="true">↑ </span>Pads</button>
			</div>
			<div id="song-place"></div>

			<!-- Sound: three rows, each filled edge to edge (side by side from 1200 px) -->
			<section id="sound-panel" class="ds-section ds-sound" :inert="turned || undefined"
				:aria-labelledby="activeTab === 'fx' ? undefined : 'sound-title'" :aria-label="activeTab === 'fx' ? 'Pedals' : undefined" :data-bass="bassChosen ? '' : undefined" :data-drums="drumsChosen ? '' : undefined" :data-drift="driftChosen ? '' : undefined">
				<div class="ds-sound-head">
					<!-- Whose sound: the instrument in its colour, as over the pads (item 71; its picture and
						 the coloured line over the card went in item 96: one top line for all four parts) -->
					<h2 id="sound-title" class="ds-section-title ds-shead"><b>{{ machineName }}</b> Sound</h2>
					<!-- The machine's Sound presets (item 50): a stepper and its dice -->
					<PresetStepper :key="`sound-${machine}`" class="head-presets" kind="sound" :machine="machineName"
						:presets="soundPresets.presets" :active="soundPresets.active" :rolled="isRolled(`sound:${machine}`)"
						@choose="soundPresets.choose" @random="soundPresets.roll" />
					<!-- Who plays Drums' pattern (item 106) -->
					<PlayedBy v-if="drumsChosen" :on="drums.drummer.on" @set="setDrummerOn" />
					<!-- Keep as drum (the plan's item 5): one hit of Rhythm's sound into a Drums slot -->
					<div v-if="machine === 'rhythm'" class="keep-drum" role="group" aria-label="Keep as drum">
						<span class="keep-drum__cap" aria-hidden="true">{{ keptNote || 'Keep as drum' }}</span>
						<!-- The hit Keep would save (the plan's item 11, option A of three mockups): a chip like
						     the Drums' screens, which plays it while stopped, and an arrow to the slots -->
						<button type="button" class="keep-hit" :style="{ '--h': keepHitHue }" :aria-label="keepHitLabel"
							:title="keepHitTitle" @click="auditionKeepHit()">
							<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path :d="keepHit?.path ?? 'M0 30 L200 30'" /></svg>
						</button>
						<span class="keep-hit__arrow" aria-hidden="true">→</span>
						<button v-for="(n, k) in drumNames" :key="k" type="button" class="hw-cap hw-cap-sm keep-drum__slot"
							:class="{ busy: keepingDrum === k }" :style="{ '--h': drumHues[k] }" :disabled="keepingDrum != null"
							:aria-label="`Keep as drum in slot ${k + 1}`"
							:title="`Keep a hit of this sound as a drum, in Drums slot ${k + 1} (now ${n})`" @click="keepAsDrum(k)">{{ k + 1 }}</button>
						<span class="visually-hidden" role="status">{{ keptNote }}</span>
					</div>
				</div>
				<!-- The Drift machine's (item 52): Swarm, Chord, Movement. Kept mounted (v-show) so MIDI learn
					 sees its knobs -->
				<DriftSound v-show="driftChosen" :drift="drift" :notes="driftNotes" :bar="driftPick" :chord="driftLabels[driftPick] ?? ''"
					:motionView="driftMotionView" :slotName="SLOT_NAMES[currentSlot]" :kickRow="drums.rows[0]" :tempo="tempo" :swing="swing"
					:steps="stepLength" @preview="previewDrift()" />
				<!-- The Drums machine's: a card per slot, the drummer's under them while it plays. Kept mounted
					 (v-show) so MIDI learn sees its knobs -->
				<DrumSound v-show="drumsChosen" @solo="toggleDrumSolo" :drums="drums" :kit="drumKit" :picked="drumPick" :playing="isPlaying" :names="drumNames" :drummer="drummerNow"
					@preview="previewDrum" @chosen="hearDrum" />
				<!-- The Bass machine's: wave tiles and Sub, its screen, its knobs; the pedals stay (the Pedals card) -->
				<BassSound v-show="bassChosen" :sound="bass" :noteHz="bassScreenHz" :noteName="nearestNote(bassScreenHz)" @preview="auditionBass(bassScreenHz)" />

				<!-- The waves: twelve places the same size (item 117, A of three mockups; until then eight tiles, a narrow
					 Random beside them and two strips under them): the eight, the guitar, Sample, two wide, and Random.
					 Then two rows, in the order the eye and Tab go: the shapes and Noise, over FM, Unison and the LFO -->
				<div class="sound-row sound-row-1">
					<div class="module generators">
						<SectionWrap id="generators" title="" v-model="collapsibleState['generators']">
							<div class="wave-row">
								<div class="wave-set" role="radiogroup" aria-label="Waveforms">
									<div v-for="t in WAVE_TILES" :key="t.value" class="wave-cell">
										<WaveButton :modelValue="litWave" :value="t.value" :label="t.label"
											:palette="t.palette" :pulseWidth="pulseWidth"
											:lfoView="t.value === 'pulse' ? lfoView : null"
											:randomIncluded="randomPool[t.value]" @toggle-random="onToggleRandom"
											@update:modelValue="() => applyWaveToAll(t.value)" />
										<!-- The pulse's width: a mini knob in the Pulse tile's corner (beside the tile's
											 button, not inside it, so turning it doesn't pick the wave). The LFO's PW
											 target moves it too. -->
										<div v-if="t.value === 'pulse'" class="pulse-width-knob">
											<Knob midi-id="pulse.width" v-model="pulseWidth" label="Pulse Width" hideLabel size="mini"
												:min="PULSE_WIDTH_MIN" :max="PULSE_WIDTH_MAX" :step="1"
												:value-text="`${pulseWidth}%`" color="#ff7eb3"
												@knobStart="pulseWidthTip = true" @knobEnd="pulseWidthTip = false" />
											<span v-if="pulseWidthTip" class="custom-tooltip">Width {{ pulseWidth }}%</span>
										</div>
									</div>
								</div>
								<!-- The guitar's long note (item 95); a song from before item 104 may have three -->
								<div class="wave-cell gs-cell" :data-guitars="guitarKeys.length"><GuitarStrip :waves="guitarKeys" :lit="litWave" @pick="applyWaveToAll" /></div>
								<!-- Sample: a sound recorded from the microphone (PR 95) -->
								<div class="wave-cell st-cell">
									<SampleTile tile :sample="sample" :state="recorder.state.value" :level="recorder.level.value"
										:lit="litWave === 'sample'" v-model:length="sampleLength"
										:randomIncluded="randomPool.sample" @toggle-random="onToggleRandom"
										@pick="applyWaveToAll('sample')" @record="recordSample()" :playing="isPlaying" @hear="hearSample()" />
								</div>
								<!-- Random (PR 83) never stays down; while the pads play a mix it shows it -->
								<div class="wave-cell rw-cell">
									<RandomWaveTile :waves="padWaves" :palettes="WAVE_PALETTES" :mixed="wavesMixed"
										:disabled="!randomPoolArray.length" :title="randomTooltip" @roll="applyRandomWaves()" />
								</div>
							</div>
						</SectionWrap>
					</div>
				</div>

				<!-- Envelope and Filter, each a screen you drag with mini knobs beside it (PR 77); Pitch, and FM and
					 Unison under them, their knobs and keys alone since item 117 -->
				<div class="sound-row sound-row-2">
					<div class="module envelope">
						<EnvelopeModule :color="'#4CAF50'" :showToggle="false" v-model:enabled="envelopeEnabled"
							v-model:attackMs="ampEnvAttackMs" v-model:decayMs="ampEnvDecayMs"
							:hit="hitPicture" :hitText="hitText" />
					</div>

					<div class="module pitch-env">
						<PitchEnvModule plain :enabled="pitchEnvEnabled" v-model:semitones="pitchEnvSemitones"
							v-model:decayMs="pitchEnvDecayMs" v-model:mode="pitchMode" />
					</div>

					<div class="module filter">
						<FilterModule :color="'#FF5722'" :showToggle="false" v-model:enabled="filterEnabled"
							v-model:cutoff="filterCutoff" v-model:resonance="filterResonance"
							v-model:envAmount="filterEnvAmount" v-model:envDecayMs="filterEnvDecayMs"
							:lfoView="lfoView" :spectrum="viewSource">
							<template #tools>
								<VelSwitch v-model="velocityRouting.cutoff.value" :name="VEL_SWITCHES.cutoff.label" :tip="VEL_SWITCHES.cutoff.tip" :disabled="!filterEnabled"
								:note="velNote.key === 'cutoff' ? velNote.text : ''" @switched-on="onVelSwitchedOn('cutoff')" />
							</template>
						</FilterModule>
					</div>

					<!-- Noise: which pads have it is set at the Noise row under them (NoiseSteps.vue) -->
					<div class="module noise">
						<div class="noise-tv-bg" :class="{ on: noiseEnabled }" :style="noiseModuleStyle">
							<!-- vertical ribbon toggle -->
							<button type="button" class="noise-ribbon" :class="{ 'is-on': noiseEnabled }"
								:aria-pressed="noiseEnabled" aria-label="Toggle noise"
								@click="noiseEnabled = !noiseEnabled">
								<!-- An LED, so the ribbon reads as the card's switch, not a label (PR 74) -->
								<span class="noise-ribbon-led" aria-hidden="true"></span>
								<span class="noise-ribbon-label">NOISE</span>
							</button>

							<div v-if="noiseEnabled" class="noise-overlay mode-static" aria-hidden="true">
								<div class="grain"></div>
							</div>

							<SectionWrap id="noise" title="" v-model="collapsibleState['noise']">
								<div class="gen-panel noise-panel">
									<div class="noise-inline">
										<NoiseModule :showToggle="false" v-model:enabled="noiseEnabled"
											v-model:amount="noiseAmount" v-model:colorMorph="noiseColor"
											v-model:attackBurst="noiseAttackBurst"
											v-model:burstMs="noiseBurstMs" :color="'#9C27B0'" />
									</div>
								</div>
							</SectionWrap>
						</div>
					</div>
				</div>

				<div class="sound-row sound-row-3">
					<!-- FM and Unison: a ribbon switch, mini knobs over keys -->
					<div class="module fm">
						<FMModule plain :color="'#3F51B5'" :showToggle="false" :lfoView="lfoView" v-model:enabled="fmEnabled"
							v-model:modFreq="fmModFreq" v-model:index="fmIndex" v-model:ratio="fmRatio" />
					</div>

					<div class="module unison">
						<UnisonEffect plain :showToggle="false" v-model:enabled="unisonEnabled" v-model:voices="unisonVoices"
							v-model:detune="detuneCents" v-model:spread="stereoSpread" />
					</div>

					<!-- No header: the card's ribbon is its name and its switch, and RETRIG is on the
					     card (LFOGroup.vue, PR 75). SectionWrap stays for the card's frame. -->
					<div class="module mod lfo-card">
						<SectionWrap id="mod" title="LFO" v-model="collapsibleState['mod']">
							<LFOGroup column :showToggle="false" :pulseInUse="pulseInUse" :fmInUse="fmInUse" v-model="lfoEnabled"
								v-model:depth="lfoDepth" :target="lfoTarget" @update:target="chooseLfoTarget" v-model:waveform="lfoWaveform"
								v-model:division="lfoDivision"
								v-model:retrigger="lfoRetrigger" v-model:bipolar="lfoBipolar" :depthMax="lfoDepthMax"
								:steps="steps" color="#00BCD4" />
						</SectionWrap>
					</div>
				</div>

				<!-- The pedals: a part, or a tab, of their own, in the Sound section with Sound's cards hidden -->
				<div id="effects-panel" class="module fx">
					<SectionWrap id="fx" title="Pedals" v-model="collapsibleState['fx']">
						<!-- The master switch (the plan's item 68): the whole song, after the pedals -->
						<template #tools>
							<!-- A pattern's own pedals and mix (item 73): SONG | JUST B; and the patterns A-F, to
							     go between them without leaving the pedals (item 102) -->
							<PedalPatterns :keys="wideFull" :slots="slotView" :current="currentSlot" :queued="queuedSlot" :own="ownMarks" :kept="keptMarks" :differ="notTheSongs.map((k) => PEDAL_NAMES[k])"
								@pick="(i, now) => { copyArmed = false; chooseSlot(i, now); }" @just="setJust" />
							<PillSwitch v-model="masterEnabled" class="fx-master" label="MASTER" name="Master"
								tip="The whole song mastered: a low cut, gentle glue, a touch of air, and as loud as released music" />
						</template>
						<!-- (data-own: "not the song's" under a pedal) -->
						<div class="fx-pair pedalboard" :style="slotColour(currentSlot)">
							<DelayEffect :data-own="ownTag('delay')" :showToggle="false" :audioCtx="audioCtx" v-model:enabled="delayEnabled"
								:tempo="tempo" v-model:division="delayDivision" v-model:delayTime="delayTime"
								v-model:delayFeedback="delayFeedback"
								v-model:delayMix="delayMix" v-model:toneEnabled="delayToneEnabled"
								v-model:toneHz="delayToneHz" v-model:toneType="delayToneType" v-model:pingPong="delayPingPong" />
							<DriveEffect :data-own="ownTag('drive')" :showToggle="false" v-model:enabled="driveEnabled" :driveType="'overdrive'"
								v-model:driveAmount="driveAmount" v-model:driveTone="driveTone"
								v-model:driveMix="driveMix" v-model:crush="driveCrush" />
							<ReverbEffect :data-own="ownTag('reverb')" :showToggle="true" :audioCtx="audioCtx" v-model:enabled="reverbEnabled"
								v-model:mix="reverbMix" v-model:decay="reverbDecay" v-model:tone="reverbTone"
								v-model:reverse="reverbReverse"
								v-model:swell="reverbSwell" />
							<!-- The tape pedal, last in the chain: a low deck under the three pedals
							     (option C of three mockups; the phone's FX page has it as a pedal) -->
							<TapeEffect :data-own="ownTag('tape')" v-model:enabled="tapeEnabled" v-model:age="tapeAge" v-model:wobble="tapeWobble"
								v-model:mode="tapeMode" v-model:phone="tapePhone" :playing="isPlaying" layout="deck" />
							<!-- Pump (item 105): the same deck again, under it -->
							<PumpEffect :data-own="ownTag('pump')" v-model:enabled="pumpEnabled" v-model:amount="pumpAmount" :kick="hasKick" layout="deck" />
						</div>
					</SectionWrap>
				</div>
			</section>

			<!-- Compose: Pattern Tools and Melody Maker -->
			<section id="compose-panel" class="ds-section ds-compose" :inert="turned || undefined" aria-labelledby="compose-title">
				<h2 id="compose-title" class="ds-section-title">Compose</h2>
				<div class="module pattern-tools" :class="{ 'is-off': driftChosen }">
					<p v-if="driftChosen" class="melody-off-note">Pattern Tools work on the Synth, Bass and Drums: Drift's plates and bars are on its pads.</p>
					<!-- On Drums, its fills and loudness work on the picked row, named in the title -->
					<SectionWrap id="pattern-tools" :title="drumsChosen ? `Pattern Tools · ${drumNames[drumPick]}` : 'Pattern Tools'" v-model="collapsibleState['pattern-tools']" :inert="driftChosen || undefined">
						<!-- (from 1200 px it's on the part's top line, whose instrument it is said there as Sound's: item 96) -->
						<template v-if="wideFull" #title><b>{{ machineName }}</b> Pattern Tools{{ drumsChosen ? ` · ${drumNames[drumPick]}` : '' }}</template>
						<PatternTools :steps="editSteps" :velocities="editVelocities" :pitches="editPitches" :nudge="loudnessNudge" :noOctave="drumsChosen"
							:title="`Pattern ${showingName}${drumsChosen ? ` · ${drumNames[drumPick]}` : ''}`" :noteName="nearestNote"
							:keyRoot="melodyUi.keyRoot" :keyScale="melodyUi.keyScale" :minHz="editMinHz" :maxHz="editMaxHz"
							@update:steps="editSteps = $event" @update:velocities="editVelocities = $event"
							@octave-shift="onEditOctaveShift" @note-step="onEditNoteStep" @move="onEditMove" />
					</SectionWrap>
				</div>

				<!-- Drums: the Melody Maker has no notes to work on, so it's dimmed, with a note -->
				<!-- Drift: its plates are the key's chord, so the keyboard and Scale stay live (they move
					 the plates); Generate, which writes steps, is dimmed -->
				<div class="module melody" :class="{ 'is-off': drumsChosen, 'drift-key': driftChosen }">
					<p v-if="drumsChosen" class="melody-off-note">The Melody Maker works on Synth and Bass: pick one of them first.</p>
					<!-- Its options are on the card since PR 68 (no ⋯ menu) -->
					<SectionWrap id="melody" title="Melody Maker" v-model="collapsibleState['melody']" :inert="drumsChosen || undefined">
							<!-- What Generate makes; Generate is the card's last line (PR 82) -->
							<template #tools>
								<MelodyModeSwitch v-model="melodyUi.mode" views />
							</template>
						<MelodyMaker :key="`melody-${resetNonce}`" ref="melodyRef" :frequencies="editPitches"
							:steps="editSteps" :min-freq="editMinHz" :max-freq="editMaxHz" :octave-shift="bassChosen ? -2 : 0" :currentTheme="currentTheme"
							:ratchets="bassChosen ? undefined : synthInstrument?.ratchets" :repeat-notes="bassChosen ? undefined : synthInstrument?.repeatNotes" :repeat-chord="repeatChord"
							:swing="swing" :note-steps="bassChosen ? bassNoteSteps : noteSteps" :playView="playView" :bar-at="barAt" :next-lane="nextLane" :chord="driftChosen ? (isPlaying && driftLabels[driftBarNow] || null) : undefined"
							:initial-key-root="melodyUi.keyRoot" :initial-key-scale="melodyUi.keyScale"
							:initial-range-preset="melodyUi.rangePreset" :initial-arp-pattern="melodyUi.arpPattern"
							:initial-arp-rate="melodyUi.arpRate" :initial-arp-octaves="melodyUi.arpOctaves"
							:initial-arp-tones="melodyUi.arpTones" :initial-arp-skip="melodyUi.arpSkip"
							:initial-mode="melodyUi.mode"
							@update:frequencies="editPitches = $event" @update:steps="editSteps = $event"
							@octave-shift="onEditOctaveShift($event)"
							:queued-key="queuedKey" :queued-at="queuedKeyAt" :song-hz="editSongHz" :key-at="editKeyAt" :key-kept="keyKept" @key-chosen="onKeyChosen" @scale-chosen="onScaleChosen"
							@mode-change="(v) => { melodyUi.mode = v }"
							@key-root-change="(r) => { onKeyRootChange(r); melodyUi.keyRoot = r as any; }"
							@key-scale-change="(s) => { melodyUi.keyScale = s as any }"
							@range-preset-change="(p) => { melodyUi.rangePreset = p as any }"
							@arp-pattern-change="(v) => { melodyUi.arpPattern = v as any }"
							@arp-rate-change="(v) => { melodyUi.arpRate = v as any }"
							@arp-octaves-change="(v) => { melodyUi.arpOctaves = v as any }"
							@arp-tones-change="(v) => { melodyUi.arpTones = v as any }"
							@arp-skip-change="(v) => { melodyUi.arpSkip = v }" />
					</SectionWrap>
				</div>
			</section>

			<!-- The backs, once they've been asked for: all four, with the cables between them -->
			<CableBacks v-if="backsUsed" :open="turned" :state="cableState" :clock="cableClock" :hits="playsAt" @patch="patch" />
			<!-- A small window's foot (item 112): the four instruments, always in sight, and Play beside them
				 while the transport's has gone over the window's top -->
			<div v-if="small" class="ds-foot" :class="{ 'with-play': playAway }">
				<InstrumentKeys foot :machines="railMachines" :chosen="machine" :meter="meterOf" :active="viewSource.active"
					@choose="chooseMachine" @toggle-mute="onRailMute" />
				<div class="ds-foot-play"><TransportKeys v-if="playAway" play-only :playing="isPlaying" :step="currentStep" :rec="take.state.value" rec-text="" @play="onPlayClick" /></div>
			</div>
			<!-- LAYOUT END -->
		</div>
		<!-- A share link's project just opened, or work left unsaved (ShareNotice.vue) -->
		<ShareNotice :playing="isPlaying" :empty="nothingToPlay" @play="onSharePlay" @save="projectControls?.saveNow()" />
		<!-- The hidden ?perf readout (item 74): how the scheduler keeps up, on a slow device -->
		<PerfReadout v-if="perf" :ctx="audioCtx" :perf="perf" :playing="isPlaying" />
		<!-- The About panel (item 56): the top bar's "?" key, or the ☰ menu's About & help -->
		<AboutPanel v-if="aboutUsed" :open="aboutOpen" :compact="phoneActive" :phone="phoneMode" @close="aboutOpen = false" @tour="tourAgain" />
		<!-- The guitar helper (item 98; docs/guitar.md): the chords of what plays, on a guitar's neck -->
		<GuitarHelper v-if="guitarUsed" :open="guitarOpen" :small="phoneMode" :simple="playActive" :playing="isPlaying" :song="projectState" :clock="guitarClock"
			@close="guitarOpen = false" @play="onPlayClick" @jump="jumpChain" />
		<!-- The quick tour (item 57): on a first visit, and from the help -->
		<QuickTour v-if="tour" :view="phoneMode ? 'phone' : playActive ? 'simple' : 'full'" :first="tour === 'first'" :playing="isPlaying" :empty="nothingToPlay"
			:machine="machine" :rolls="songRolls" :unsaved="project.unsaved" @go="tourGo" @end="tour = ''" />
		<!-- File → Export audio… (src/audio/export/exportFiles.ts makes the files) -->
		<ExportDialog v-if="exportUsed" :open="exportOpen" :options="exportOptions" :notes="oneShotNotes" :bpm="tempo"
			:effectsOn="exportEffectsOn" :lfoBars="exportLfoBars" :chain="exportChain ? { bars: exportChain.bars } : null" :songMixOnly="playTablet" :slotName="SLOT_NAMES[currentSlot]" :bassOn="!!exportState.bass" :machinesOn="exportMachines" :driftBars="exportState.drift ? exportState.drift.length : 0" :motionBars="exportState.drift ? motionLoopBars(driftMotion(drift)) : 0" :bending="exportBending" :busy="isExporting" :progress="exportProgress" :simple="phoneActive"
			@export="runExport" @stop="exportStop?.abort()" @close="exportOpen = false" />
		<PadSettingsPopover :key="padSettings.name ? `${padSettings.name}-${padSettings.index}` : 'pad-popover'"
			v-model:open="padPopover.open" v-model:hz="currentPadHz" :nearestNote="nearestNote" v-model:wave="currentPadWave" :hasSample="!!sample"
			:noise="padNoiseHeard" v-model:ratchet="currentPadRatchet" v-model:repeatNotes="currentPadRepeatNotes" v-model:every="currentPadEvery" :minHz="MIN_PAD_HZ" :maxHz="MAX_PAD_HZ"
			:anchorRect="padPopover.anchorRect" :title="padPopover.title" @audition="hz => auditionPad(padSettings.index, hz)" />
		<!-- A Drums step's ⋮ (the plan's item 34): its repeats, chance, bars and ghost -->
		<PadSettingsPopover v-if="drumStepPop.open && drumsChosen" :key="`drum-${drumStepPop.slot}-${drumStepPop.step}`" v-model:open="drumStepPop.open" :hz="220" :minHz="MIN_PAD_HZ" :maxHz="MAX_PAD_HZ"
			:anchorRect="drumStepPop.rect" :title="`${drumNames[drumStepPop.slot]} · step ${drumStepPop.step + 1}`" :drumStep="drumStepNow"
			@update:drumStep="setDrumStepNow" :picture="drumPicture(drumStepPop.slot)" :colour="`hsl(${drumHues[drumStepPop.slot]} 85% 66%)`"
			@audition="auditionDrumStep(drumStepPop.slot, drumStepPop.step)" />
		<!-- A Bass pad's ⋮: its note only -->
		<PadSettingsPopover :key="`bass-${bassPad.index}`" v-model:open="bassPad.open" v-model:hz="bassPadHz" :nearestNote="nearestNote"
			:screenWave="bass.wave.value === 'square' ? 'square' : 'sawtooth'"
			:minHz="BASS_MIN_HZ" :maxHz="BASS_MAX_HZ" :anchorRect="bassPad.anchorRect" :title="`Bass step ${bassPad.index + 1}`"
			v-model:every="bassPadEvery" @audition="hz => auditionBass(hz)" />
	</div>
</template>

<script setup lang="ts">
// IMPORTS START
import { ref, reactive, watch, onMounted, onBeforeUnmount, nextTick, computed, markRaw, shallowRef, provide, defineAsyncComponent, h } from 'vue';
import { SONG_ROLLS } from './diceRolls';
import Knob from './Knob.vue';
import PillSwitch from './PillSwitch.vue';
import { DEFAULT_DELAY_DIVISION, DEFAULT_DELAY_TIME, DEFAULT_TEMPO, followDelaySync } from '../lib/delaySync';
import { DEFAULT_SWELL } from '../audio/reverb/reverse';
import { TEMPO_DETENTS, SWING_DETENTS, TRIPLET_SWING } from '../lib/knobDetents';
import { feelText } from '../lib/tempoKeys';
import { NOTE_TO_SEMITONE, shortestInterval, remapScale, nearestRootHz, patternCenterHz, chordPitchClasses, type KeyScale } from '../lib/melody/theory';
import { createKeyMover, KEY_HOME, placeOfKey, songNotes, type KeyAt, type Pads } from '../lib/melody/keyPlace';
import UnisonEffect from './modules/UnisonEffect.vue';
import LFOGroup from './modules/LFOGroup.vue';
import MachineRail from './MachineRail.vue';
import TransportKeys from './TransportKeys.vue';
import LoopSong from './LoopSong.vue';
import InstrumentKeys from './InstrumentKeys.vue';
import PartBoxes from './PartBoxes.vue';
import type { Act, PartId, PatchState } from '../lib/cables';
import { useTakeRecorder } from '../composables/useTakeRecorder';
import { useMediaQuery } from '../composables/useMediaQuery';
import type { ViewSource } from './cardViews';
import PitchEnvModule from './modules/PitchEnvModule.vue';
import PhoneLayout from './PhoneLayout.vue';
import { usePhoneMode } from '../composables/usePhoneMode';
import { tour } from '../composables/useTour';
import { useHoldRepeat } from '../composables/useHoldRepeat';
import { isPlainClick } from '../lib/press';
import { usePlayView } from '../composables/usePlayView';
import FMModule from './modules/FMModule.vue';
import FilterModule from './modules/FilterModule.vue';
import EnvelopeModule from './modules/EnvelopeModule.vue';
import NoiseModule from './modules/NoiseModule.vue';
import SynthStepGrid from './SynthStepGrid.vue'
import SectionWrap from './SectionWrap.vue';
import WaveButton from './WaveButton.vue'
// The Play view's pages (item 51, part 2): imported after the panels above, so it wins their ties
import '../assets/styles/_playView.scss';
import VelSwitch from './VelSwitch.vue';
import LfoModKnob from './LfoModKnob.vue';
import SettingsMenu from './SettingsMenu.vue';
import GuitarIcon from './GuitarIcon.vue';
import { guitar } from '../composables/useGuitar';
import { usePwa } from '../composables/usePwa';
import { LFO_DEPTH_MAX, LFO_DEFAULT_DEPTH, type LfoTarget } from '../audio/lfo';
import { clampRatchet, ratchetHits, ratchetPitches, clampRepeatNotes, stepSpan, type RepeatNotes } from '../audio/ratchet';
import { UNISON_VOICES_MAX, UNISON_VOICES_MIN } from '../audio/unison';
import { PULSE_WIDTH_MIN, PULSE_WIDTH_MAX, RANDOM_WAVE_IDS, WAVE_IDS, WAVE_LABELS, padWaveLabel, type PadWave } from '../audio/waves';
import { decodeSample, encodeSample, sampleSeconds, SAMPLE_LENGTH_DEFAULT, SAMPLE_ROOT_HZ, SAMPLE_WAVE, type SampleData } from '../audio/sample';
import MelodyMaker from './MelodyMaker.vue';
import RandomWaveTile from './RandomWaveTile.vue';
import GuitarStrip from './GuitarStrip.vue';
import SampleTile from './SampleTile.vue';
import { useSampleRecorder } from '../composables/useSampleRecorder';
import { useAudioRest, analyserPeak, AUDIO_REST_CHECK_MS } from '../composables/useAudioRest';
import MelodyModeSwitch from './MelodyModeSwitch.vue';
import { useMidiInput } from '../composables/useMidiInput';
import { useMidiLearn } from '../composables/useMidiLearn';

// Saving Imports
import { remember, remembered, storageKey } from "../lib/storage/namespace";
import { count, countReturn } from '../lib/analytics';
import { say } from '../lib/say';
import ProjectControls from './ProjectControls.vue';
import AppLogo from './AppLogo.vue';
import MachinePicture from './MachinePicture.vue';
import {
	buildSnapshot,
	applySnapshot,
	resetToFactoryDefaults,
	type ProjectState,
	type Instrument,
	type MelodyUi,
	type Wave,
	type KeyRoot,
	resetSoundToFactoryDefaults,
} from '../lib/project/snapshot';
import { useProjectSync } from '../composables/useProjectSync';
import { downloadFile } from '../lib/storage/exportImport';
import { useUndoHistory } from '../composables/useUndoHistory';

// WAV Export
import type { StepSequencerState } from '../audio/export/scheduleStepSequencer';
import type { ExportProgress } from '../audio/export/exportFiles';

// Reverb
import { TAPE_DEFAULTS, type TapeMode } from '../audio/tape';
import { bassTile, tileSets } from '../lib/bassTiles';
import { PUMP_DEFAULTS, pumps } from '../audio/pump';

// Live sound engine
import { useLiveEngine } from '../audio/liveEngine';
import { createRhythm, rhythmVoice } from '../lib/machines/rhythm';
import { applyBassSound, bassVoice, createBass, createBassLane } from '../lib/machines/bass';
import { useLfoVisual } from '../composables/useLfoVisual';
import { useDriftMotion } from '../composables/useDriftMotion';
import { usePlayhead } from '../composables/usePlayhead';
import PresetStepper from './PresetStepper.vue';
import SongDisplay from './SongDisplay.vue';
import SongKeys from './SongKeys.vue';
import PlayedBy from './PlayedBy.vue';
import { BASS_PATTERNS, BASS_SOUNDS, bassPatternFrom, bassPatternKey, bassSoundKey, bassSoundOf, randomBassPattern, randomBassSound, type BassStep } from '../lib/machines/bassPresets';
import BassPads from './BassPads.vue';
import StepStrips from './StepStrips.vue';
import NoiseSteps from './NoiseSteps.vue';
import { motionLoopBars } from '../audio/driftMotion';
import { createDrift, DRIFT_FOLLOW_LENGTH, driftMotion, driftVoice, togglePlate, copyToNextBar, emptyMarks, setBarMark, type Drift } from '../lib/machines/drift';
import { anySolo, createMix, dry, heard, MACHINE_IDS, type MachineId } from '../lib/machines/mix';
import { anyOwn, noOwnSounds, pedalsThatDiffer, type OwnSounds, type Pedals } from '../lib/machines/ownSound';
import { chooseOwn, clearOwnSounds, copyOwnSound, ownNow, patternSound, putOwnSound, readMix, readPedals, songPedals, swapOwnSound, type SongSound } from '../lib/project/ownSoundState';
import { AMBIENCE_LEVEL_DEFAULT, noAmbience, toggleAmbient, type AmbientSound, type SlotAmbience } from '../lib/machines/ambience';
import { loadAmbient } from '../audio/ambience';
import { chopActive, createChop } from '../lib/machines/chop';
import { railBarDots } from '../lib/driftView';
import { DRIFT_PROGRESSIONS, DRIFT_SOUNDS, driftProgressionKey, driftSoundKey, driftSoundKeys, progressionChords, randomDriftProgression, randomDriftSound } from '../lib/machines/driftPresets';
import type { DriftVoice } from '../audio/drift';
import { barPitches, chordLabel, driftHasNotes, heldInBar, plateHz as driftPlateHzOf, platePitchClasses, plateSemitones, plateSpelling, driftRootMidi } from '../audio/drift';
import { createDrums, hitToSound, keepSound, projectSounds, slotData, slotSound, soundName, type Drums } from '../lib/machines/drums';
import { keepRender } from '../lib/machines/madeHits';
import { soundHue } from '../lib/machines/drumColours';
import { DRUM_KITS, DRUM_PATTERNS, drumKitKey, followBass, drumRowsFrom, drumRowsKey, kitSlots, randomDrumKit, randomDrumPattern, type DrumHit } from '../lib/machines/drumPresets';
import { loadDrumKit } from '../audio/drumKit';
import { feelKind } from '../audio/feel';
import { sweepDefaults, type SongSweep } from '../lib/machines/sweep';
import { DRUMMER_STYLES, STYLE_KNOBS, drummerPart, drummerSaved, knobsOf, noSolos, PART_NAMES, rolledDrummer, setDrummerStyle, SOLO_BARS, SOLO_WAYS, soloBarIn, type DrummerStyle, type PatternSolos, type SoloBar, type SoloWay } from '../lib/machines/drummer';
import { CRASH_KIT, crashDefaults, type SongCrash } from '../audio/crash';
import { clampEvery, copyDrumRow, drumStepRepeats, fitEvery, hitPeaks, type DrumEvery, type DrumRow, type KitId } from '../audio/drums';
import type { DrumBrush } from './DrumPads.vue';
import LevelMeter from './LevelMeter.vue';
import ShareNotice from './ShareNotice.vue';
import { DEFAULT_EXPORT_OPTIONS, endingFor, type ExportOptions } from '../audio/export/exportOptions';
import { GUITAR_LABELS, GUITAR_NAMES, guitarsFor } from '../audio/guitar';
import { hitSeconds, formatLength, formatPeak, type HitPicture } from './hitView';
import { peakOf } from '../lib/export/audio';
import { drumNote, midiNoteOf, midiToHz, notesInRange } from '../lib/export/midiNotes';
import { exportNames, keyLabel, takeName } from '../lib/export/names';
import { zipFiles } from '../lib/export/zip';
import { PRESETS } from '../lib/presets/library';
import { applyPreset, soundKey, soundKeys } from '../lib/presets/presets';
import { randomPreset, MIXED_WAVES_CHANCE } from '../lib/presets/random';
import { PATTERNS } from '../lib/patterns/library';
import { applyPattern, patternKey } from '../lib/patterns/patterns';
import { moveList, moveLinks, MOVED_LANE_FIELDS, LINKED_LANE_FIELDS, type MoveKind, notePitches, octavePitches } from '../lib/patterns/move';
import { bassOf, drumRowsOf, drumsOf, emptyBass, loadBassIntoLane } from '../lib/patterns/slots';
import { bassDefaultHz } from '../lib/project/snapshot';
import { BASS_MAX_HZ, BASS_MIN_HZ } from '../audio/bass';
import { barsToMark, chainBarAt, chainBarSlots, chainCells, chainLength, chainText, chopSongBar, chopSongBars, crashSongBar, crashSongBars, cycleCell, cycleRepeat, driftPulseOf, emptyChain, emptyChainChop, emptyChainCrash, emptyChainSweep, emptyRepeats, emptyRhythm, emptySlots, jumpChainPos, loadIntoLane, mapSlotPitches, nextChainPos, rhythmOf, setSlotPulse, slotFromLane, slotColour, slotHasSteps, SLOT_NAMES, type Chain, type DriftPulse, type PatternSlot, type Slots, songPhrases, soloSongBars, sweepSongBars } from '../lib/patterns/slots';
import { addTap, tapBpm } from '../lib/tapTempo';
import { padHue, spectrumColour, spectrumHue } from '../lib/padColour';
import { randomPattern } from '../lib/patterns/random';
import { drumKind, drumRoles, evolveKey, placeName, SOON_UNDER_BPM, type Energy, type SlotPart, type SongContext, type SongHas } from '../lib/patterns/songParts';
import { loadSongKit, songKit } from '../lib/patterns/songKit';
import { ANY_STYLE, flavorIdFrom, loadedRecipes, loadRecipes, styleById } from '../lib/styles/styles';
import { rolledBefore, rolledParts, rolledText } from '../lib/styles/rolled';
import type { BassRecipe, Flavor, StylePart, StyleRecipe } from '../lib/styles/recipes';
import {
	lfoCutoffAt, lfoCutoffSwing, lfoPulseWidthAt, lfoPulseWidthRange, lfoBendAt, lfoBendRange,
	lfoFmAmountAt, lfoFmAmountRange, lfoLevelAt, lfoLevelRange, type LfoView,
} from '../lib/lfoVisual';
import { lfoAlignBars, NOISE_STOPS, type NoiseKey } from '../audio/synthHelpers';

// The export engine and the Export audio dialog are fetched when first used (item 62: the main
// chunk had reached Vite's 800 kB, docs/checks.md); the Envelope card's hit fetches it at start
const exportEngine = () => import('../audio/export/exportFiles');
const ExportDialog = defineAsyncComponent(() => import('./ExportDialog.vue'));
// The About panel too, fetched when first opened (item 79, the main chunk at 800 kB again)
const AboutPanel = defineAsyncComponent(() => import('./AboutPanel.vue'));
const TopCord = defineAsyncComponent(() => import('./TopCord.vue'));
const GuitarHelper = defineAsyncComponent(() => import('./GuitarHelper.vue'));
// A pad's ⋮ pop-up and the hidden ?perf readout, chunks of their own too (item 80: the main chunk
// had reached the build's limit): the pop-ups load at start, beside the app, and open on a tap
const PadSettingsPopover = defineAsyncComponent(() => import('./PadSettingsPopover.vue'));
const PerfReadout = defineAsyncComponent(() => import('./PerfReadout.vue'));
const QuickTour = defineAsyncComponent(() => import('./QuickTour.vue'));
// Drift's Sound and Mod pages in phone mode and the Play view (item 82, the same limit): fetched as
// either view shows (below, "Phone mode"), so they're there before Drift is opened
const loadDriftSoundPage = () => import('./DriftSoundPage.vue');
const loadDriftModPage = () => import('./DriftModPage.vue');
const DriftSoundPage = defineAsyncComponent(loadDriftSoundPage);
const DriftModPage = defineAsyncComponent(loadDriftModPage);
// The ambient sounds' strip on the Simple view's FX page (item 82), and what the LFO moves on its
// Mod page (item 83)
const AmbienceStrip = defineAsyncComponent(() => import('./AmbienceStrip.vue'));
const LfoTiles = defineAsyncComponent(() => import('./simple/parts').then((m) => m.LfoTiles as any));
const NoiseScreen = defineAsyncComponent(() => import('./simple/parts').then((m) => m.NoiseScreen as any));
// Drift's Sound cards in the Full view (item 83), Drums' (item 84) and Bass's (item 87) in every view,
// and Pattern Tools in Compose (item 87): always mounted, so fetched at start, beside the app
const DriftSound = defineAsyncComponent(() => import('./DriftSound.vue'));
const DrumSound = defineAsyncComponent(() => import('./DrumSound.vue'));
const BassSound = defineAsyncComponent(() => import('./BassSound.vue'));
const PedalPatterns = defineAsyncComponent(() => import('./PedalPatterns.vue'));
// (item 106, for room in the main chunk; its place is kept until it's here)
const railRow = (loader: () => Promise<any>, place: string) => defineAsyncComponent({ loader, delay: 0, loadingComponent: () => h('div', { class: `chop-wait ${place}`, 'aria-hidden': 'true' }, [h('i')]) });
const ChopRow = railRow(() => import('./ChopRow.vue'), 'chop-box'), AmbienceRow = railRow(() => import('./AmbienceRow.vue'), 'amb-box');
const PatternTools = defineAsyncComponent(() => import('./PatternTools.vue'));
// The pedals (item 105), likewise
const pedal = (name: 'DelayEffect' | 'DriveEffect' | 'ReverbEffect' | 'TapeEffect' | 'PumpEffect') => defineAsyncComponent(() => import('./modules/pedals').then((m) => m[name] as any));
const DelayEffect = pedal('DelayEffect'), DriveEffect = pedal('DriveEffect'), ReverbEffect = pedal('ReverbEffect'), TapeEffect = pedal('TapeEffect'), PumpEffect = pedal('PumpEffect');
// Drift's pads in the Full view (item 98), as phone mode's, and Drums' (item 119): fetched at start too, so they're
// there before the machine is picked
const loadDriftPads = () => import('./DriftPads.vue'), loadDrumPads = () => import('./DrumPads.vue');
const DriftPads = defineAsyncComponent(loadDriftPads), DrumPads = defineAsyncComponent(loadDrumPads);
onMounted(() => { for (const load of [loadDriftPads, loadDrumPads]) load().catch(() => { /* asked for again when its machine is picked */ }); });

// IMPORTS END

const resetNonce = ref(0);
const isMobile = ref(false);


function updateIsMobile() {
	if (typeof window === 'undefined') return;
	isMobile.value = window.matchMedia('(max-width: 768px)').matches;
}

onMounted(() => {
	updateIsMobile();
	if (typeof window !== 'undefined') {
		window.addEventListener('resize', updateIsMobile);
	}
});

onBeforeUnmount(() => {
	if (typeof window !== 'undefined') {
		window.removeEventListener('resize', updateIsMobile);
	}
});

// Unison voices: 2–4 (src/audio/unison.ts), 3 at most on a small screen
const unisonMaxVoices = computed(() => (isMobile.value ? 3 : UNISON_VOICES_MAX));

// -----------------------------------------------------------------------------------------------------------------------------------------

//SEQUENCER TOOLS START

const STEP_COUNT = 16 as const;
const stepLength = ref<typeof STEP_COUNT>(STEP_COUNT);

// RHYTHM MACHINE START
// The synth lane's sound settings, as refs (src/lib/machines/rhythm.ts), under the names
// this file has always used for them
const rhythm = createRhythm({ maxVoices: unisonMaxVoices, steps: stepLength.value });
const {
	envelope: { enabled: envelopeEnabled, attackMs: ampEnvAttackMs, decayMs: ampEnvDecayMs },
	filter: { enabled: filterEnabled, cutoff: filterCutoff, resonance: filterResonance, envAmount: filterEnvAmount, envDecayMs: filterEnvDecayMs },
	noise: { enabled: noiseEnabled, color: noiseColor, amount: noiseAmount, mask: noiseMask, attackBurst: noiseAttackBurst, burstMs: noiseBurstMs },
	unison: { enabled: unisonEnabled, voices: unisonVoices, detuneCents, stereoSpread },
	lfo: {
		enabled: lfoEnabled, rate: lfoRate, depth: lfoDepth, depths: lfoDepths, target: lfoTarget, waveform: lfoWaveform,
		sync: lfoSync, division: lfoDivision, retrigger: lfoRetrigger, bipolar: lfoBipolar,
	},
	fm: { enabled: fmEnabled, modFreq: fmModFreq, index: fmIndex, ratio: fmRatio },
	pitchEnv: { enabled: pitchEnvEnabled, semitones: pitchEnvSemitones, decayMs: pitchEnvDecayMs, mode: pitchMode },
	pulse: { width: pulseWidth },
	sample,
	sampleLength,
	randomWaves,
	velocity: velocityRouting,
} = rhythm;
// RHYTHM MACHINE END

// BASS MACHINE START
// The Bass machine (the plan's item 4; src/lib/machines/bass.ts, src/audio/bass.ts): its
// sound, and its lane (the current slot's Bass track as it's being edited, with its mute and
// level). `machine` is the one the pads and the Sound section show (not saved).
const bass = createBass();
const bassLane = createBassLane(STEP_COUNT, 55);
const machine = ref<'rhythm' | 'bass' | 'drums' | 'drift'>('rhythm');
const bassChosen = computed(() => machine.value === 'bass');
const drumsChosen = computed(() => machine.value === 'drums');
const driftChosen = computed(() => machine.value === 'drift');
const machineMuted = computed(() => (driftChosen.value ? drift.muted : drumsChosen.value ? drums.muted : bassChosen.value ? bassLane.muted : !!synthInstrument.value?.muted));
// The machines' names on screen: the Rhythm machine reads "Synth" since PR 136 (the plan's item
// 18; its saved and code name stays `rhythm`)
const MACHINE_NAMES: Record<MachineId, string> = { rhythm: 'Synth', bass: 'Bass', drums: 'Drums', drift: 'Drift' };
const machineName = computed(() => MACHINE_NAMES[machine.value]);
// The rail's mixer (PR 116): how much of Rhythm goes through the pedals (Bass's is bassLane.pedals)
const rhythmPedals = ref(1);
// FX and Solo per machine (the plan's item 12, src/lib/machines/mix.ts): the rail's two caps on
// each row. FX off plays a machine dry, round every pedal; while any machine is soloed only the
// soloed ones are heard, live and in the export (the MIDI file too), as a mute would.
const machineMix = createMix();
// Chop (the plan's item 65, src/lib/machines/chop.ts): the rail's row under the machines, a fifth
// pedal that cuts the sound in time before the others (src/audio/chop.ts)
const chop = createChop();
// A change from its row; switched on, counted (once a visit, as every tool)
function setChop(v: Partial<typeof chop>) {
	if (v.enabled) count('tool/chop');
	Object.assign(chop, v);
}
// Ambient sounds (item 82, src/lib/machines/ambience.ts): their Level, Near-Far and Breathe (saved, item
// 94); which are on in each pattern is `slotAmbience`, with the patterns
const ambience = reactive({ level: AMBIENCE_LEVEL_DEFAULT, even: true, distance: 0, breathe: 0 });
// The bar playing, counted from Play as the engine counts Chop's (−1 stopped): Chop's screen
const playBar = ref(-1);
// The master switch (the plan's item 68, src/audio/master.ts): MASTER in the Pedals card's
// header, on the output before the limiter: a low cut, 2:1 glue, a touch of air, and the song
// as loud as released music. Off on a new project; switched on, counted
const masterEnabled = ref(false);
watch(masterEnabled, (on) => { if (on) count('tool/master'); });
function machineIsMuted(id: MachineId) {
	return id === 'drift' ? drift.muted : id === 'drums' ? drums.muted : id === 'bass' ? bassLane.muted : !!synthInstrument.value?.muted;
}
const isHeard = (id: MachineId) => heard(id, machineIsMuted(id), machineMix.solo);

// The rail's rows (MachineRail.vue): Rhythm (the synth lane) and Bass
const railMachines = computed(() => {
	const r = synthInstrument.value;
	return [
		...(r ? [{ id: 'rhythm', name: 'Synth', steps: r.steps, pitches: r.pitches ?? [], velocities: r.velocities, muted: r.muted, level: r.channelVolume, pedals: rhythmPedals.value, ...mixOf('rhythm') }] : []),
		{ id: 'bass', name: 'Bass', steps: bassLane.steps, pitches: bassLane.pitches, velocities: bassLane.velocities, hueScale: 4, muted: bassLane.muted, level: bassLane.level, pedals: bassLane.pedals, ...mixOf('bass') },
		// Drums: its four rows stacked in each step, each in its sound's colour
		{ id: 'drums', name: 'Drums', steps: [], pitches: [], velocities: [], muted: drums.muted, level: drums.level, pedals: drums.pedals, ...mixOf('drums'),
			stack: Array.from({ length: stepLength.value }, (_, i) => drums.rows.map((r, k) => (r.steps[i] && !drums.slots[k]?.muted ? drumHues.value[k] : null))) },
		// Drift: a cell per bar, its chord's name (or its plates as dashes where a name doesn't
		// fit: item 37), the bar playing outlined
		{ id: 'drift', name: 'Drift', steps: [], pitches: [], velocities: [], muted: drift.muted, level: drift.level, pedals: drift.pedals, ...mixOf('drift'),
			bars: driftLabels.value, barNow: driftBarNow.value,
			barDots: Array.from({ length: drift.length }, (_, b) => railBarDots(heldInBar(drift.chords, drift.length, b), driftPlates.value.map((p) => p.hue))) },
	];
});
// A row's FX and Solo caps, and whether another machine's solo silences it
function mixOf(id: MachineId) {
	return { fx: !dry(id, machineMix), soloed: machineMix.solo[id], soloedOut: anySolo(machineMix.solo) && !machineMix.solo[id] };
}
function onRailMute(id: string) {
	if (id === 'drift') drift.muted = !drift.muted;
	else if (id === 'drums') drums.muted = !drums.muted;
	else if (id === 'bass') bassLane.muted = !bassLane.muted;
	else if (synthInstrument.value) toggleMute(synthInstrument.value.name);
}
// A Bass pad's ⋮: its note (PadSettingsPopover with no wave, noise or repeats)
const bassPad = reactive({ open: false, index: 0, anchorRect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } });
// The open Bass pad's Every (item 75): which bars it plays in
const bassPadEvery = computed<DrumEvery>({
	get: () => bassLane.every[bassPad.index] ?? 'all',
	set: (e) => {
		if (!bassPad.open || bassPad.index < 0) return;
		bassLane.every = bassLane.every.map((x, i) => (i === bassPad.index ? clampEvery(e) : x));
		if (clampEvery(e) !== 'all') count('tool/pad_every');
	},
});
function openBassPad(index: number, r: DOMRect) {
	if (bassPad.open && bassPad.index === index) { bassPad.open = false; return; }
	bassPad.index = index;
	bassPad.anchorRect = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
	bassPad.open = true;
}
const bassPadHz = computed({
	get: () => bassLane.pitches[bassPad.index] ?? 55,
	set: (hz: number) => {
		if (!bassPad.open) return; // the popover settles its value as it mounts
		const p = [...bassLane.pitches];
		p[bassPad.index] = hz;
		bassLane.pitches = p;
	},
});
// A Bass note, now, as its pads play it (only while stopped: playing, the pattern plays it)
function auditionBass(hz: number) {
	if (bassLane.muted || isPlaying.value) return;
	const play = () => playBassNow(hz, 0.8);
	if (audioCtx.state === 'running') play();
	else audioCtx.resume().then(play, () => { });
}
// The note Bass's screen draws: its first note that's on, or the key's root
const bassScreenHz = computed(() => {
	const i = bassLane.steps.findIndex(Boolean);
	return i >= 0 ? bassLane.pitches[i] : bassDefaultHz(currentDefaultHz.value);
});
// The ⋯ menu's Reset Pads, for Bass: every step off, full velocity, the key's root, no accent, slide or tie
function resetBassPads() {
	stepsAdvanced.open = false;
	const n = stepLength.value, hz = bassDefaultHz(currentDefaultHz.value);
	Object.assign(bassLane, {
		steps: Array(n).fill(false), velocities: Array(n).fill(1), pitches: Array(n).fill(hz),
		accents: Array(n).fill(false), slides: Array(n).fill(false), ties: Array(n).fill(false), every: Array(n).fill('all'),
	});
}
function onRailLevel(id: string, v: number) {
	if (id === 'drift') drift.level = v;
	else if (id === 'drums') drums.level = v;
	else if (id === 'bass') bassLane.level = v;
	else if (synthInstrument.value) synthInstrument.value.channelVolume = v;
}
function onRailPedals(id: string, v: number) {
	if (id === 'drift') drift.pedals = v;
	else if (id === 'drums') drums.pedals = v;
	else if (id === 'bass') bassLane.pedals = v;
	else rhythmPedals.value = v;
}
// BASS MACHINE END

// DRUMS MACHINE START
// The Drums machine (the plan's item 5; src/lib/machines/drums.ts, src/audio/drums.ts): four
// slots, each playing a recording (the frozen kit's, or a sound kept from Rhythm), and its rows
// (the current slot's Drums track as it's being edited). The picked row (not saved) is what
// Pattern Tools' fills and loudness work on.
const drums: Drums = createDrums(STEP_COUNT);
const drumPick = ref(0);
// The kit, once loaded (drumKit.ts; a chunk of its own): the pictures and the export read it
const drumKit = shallowRef<Record<KitId, any> | null>(null);
loadDrumKit().then((k) => { drumKit.value = k; }).catch(() => { });
const drumHues = computed(() => drums.slots.map((_, k) => soundHue(slotSound(drums, k))));
// (the drummer's three are its own: item 106)
const drumNames = computed(() => drums.slots.map((_, k) => (drums.drummer.on && drummerPart(k) != null ? PART_NAMES[drummerPart(k)!]! : soundName(slotSound(drums, k), projectSounds(drums)))));
const drumSources = computed(() => drums.slots.map((_, k) => { if (drums.drummer.on && drummerPart(k) != null) return 'Drummer'; const ref = slotSound(drums, k); return ref.startsWith('kit:') ? 'Kit' : ref.startsWith('made:') ? 'Synth' : drums.kept.find((x) => x.id === ref)?.file ? 'File' : 'Kept'; }));
// A Homemade song's own hits (item 90, madeHits.ts): rendered as the song gets them, silent until then (a
// moment, as the kit's are); a render that fails is asked for again by the next export or song
async function renderMadeHits() {
	const missing = drums.made.filter((h) => !h.sound);
	if (!missing.length) return;
	const { renderMadeHit } = await exportEngine();
	await Promise.all(missing.map(async (h) => {
		const sound = await renderMadeHit(h);
		if (sound) { keepRender(h, sound); h.sound = sound; }
	}));
}
watch(() => drums.made, () => { renderMadeHits().catch((err) => console.warn("The song's drums could not be made:", err)); }, { immediate: true });
function setDrumRows(rows: DrumRow[]) { drums.rows = rows; }
// One step of a row on or off (and its velocity), a new row as the desktop's pads make one
function setDrumCell(k: number, i: number, c: { on: boolean; vel?: number }) {
	drums.rows = drums.rows.map((r, j) => (j !== k ? r : {
		...r,
		steps: r.steps.map((s, x) => (x === i ? c.on : s)),
		velocities: c.vel == null ? r.velocities : r.velocities.map((v, x) => (x === i ? c.vel! : v)),
	}));
}
// The picked row as a lane (phone mode's Loudness): its steps and velocities, Pattern Tools' way
const drumPickedRow = reactive({
	get steps() { return editSteps.value; },
	set steps(v: boolean[]) { editSteps.value = v; },
	get velocities() { return editVelocities.value; },
	set velocities(v: number[]) { editVelocities.value = v; },
});
function toggleDrumSlotMute(k: number) {
	drums.slots = drums.slots.map((s, j) => (j === k ? { ...s, muted: !s.muted } : s));
}
// A click on a slot's picture: its hit (only while stopped: playing, the pattern plays it)
function previewDrum(k: number) {
	drumPick.value = k;
	hearDrum(k);
}
// ...or another sound just put in the slot (item 115)
function hearDrum(k: number) {
	if (!isPlaying.value) playDrumNow(k);
}
// The ⋯ menu's Reset Pads, for Drums: every row's steps off, full velocity
function resetDrumPads() {
	stepsAdvanced.open = false;
	drums.rows = drumRowsOf(null, stepLength.value);
}
// Keep as drum (Rhythm's Sound): one hit of Rhythm's sound as it is now (the hit behind the
// Envelope card: renderHit, but dry), kept with the song's (KEPT_MAX) and put in slot `k`. One undo step.
const keepingDrum = ref<number | null>(null);
const keptNote = ref('');
let keptNoteTimer: ReturnType<typeof setTimeout> | null = null;
async function keepAsDrum(k: number) {
	if (keepingDrum.value != null || !synthInstrument.value) return;
	keepingDrum.value = k;
	try {
		// Dry, as the kit is: the Drums machine has its own way into the delay, reverb and lo-fi
		// pedal (the drive stays: it's part of the hit's tone)
		const state = dryState(exportState.value);
		const hz = hitHz.value, wave = selectedWaveform.value;
		const sound = hitToSound(await (await exportEngine()).renderHit(state, hz, wave, hitSeconds(state, wave, hz)), state.sampleRate);
		if (!sound) { showKeptNote('That sound is silent: nothing kept'); return; }
		const kept = keepSound(drums, k, sound);
		showKeptNote(`Kept as ${kept.name}, in Drums slot ${k + 1}`);
		count('tool/keep_as_drum');
	} catch (err) {
		console.warn('The sound could not be kept:', err);
	} finally {
		keepingDrum.value = null;
	}
}
// Dry, as the kit is: the Drums machine has its own way into the delay, reverb and lo-fi pedal
function dryState(st: any) {
	return { ...st, fx: { ...st.fx, delay: { ...st.fx.delay, enabled: false }, reverb: { ...st.fx.reverb, enabled: false },
		...(st.fx.tape ? { tape: { ...st.fx.tape, enabled: false } } : {}) } };
}
// The hit Keep would save (the plan's item 11): rendered with the hit behind the Envelope card,
// dry, as hitToSound() makes it (mono, −1 dBFS, cut where it fades); its picture, note and length.
// The chip in Rhythm's Sound title draws it and plays it, while stopped, as a Drums slot would
const keepHit = shallowRef<{ sound: SampleData; path: string; name: string; length: string } | null>(null);
const keepHitHue = computed(() => padHue(hitHz.value));
const keepHitLabel = computed(() => (keepHit.value ? `Hear the hit Keep would save: ${keepHit.value.name}, ${keepHit.value.length}` : 'Hear the hit Keep would save'));
const keepHitTitle = computed(() => (isPlaying.value ? 'The hit Keep would save (stop to hear it)' : 'Click to hear the hit Keep would save'));
function keepHitPath(x: Float32Array, cols = 60) {
	const h: number[] = [];
	for (let c = 0; c < cols; c++) {
		let m = 0;
		const a = Math.floor((c / cols) * x.length), b = Math.max(a + 1, Math.floor(((c + 1) / cols) * x.length));
		for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i] ?? 0));
		h.push(Math.min(1, m / 0.891));
	}
	const w = 200 / cols;
	let top = 'M0 30', bottom = '';
	h.forEach((v, c) => { top += ` L${(c * w).toFixed(1)} ${(30 - v * 27).toFixed(1)}`; });
	for (let c = cols - 1; c >= 0; c--) bottom += ` L${(c * w).toFixed(1)} ${(30 + h[c] * 27).toFixed(1)}`;
	return `${top} L200 30${bottom} Z`;
}
let keepHitDirty = false;
async function renderKeepHit(st: any, hz: number, wave: any, name: string) {
	keepHitDirty = false;
	const dry = dryState(st);
	const sound = hitToSound(await (await exportEngine()).renderHit(dry, hz, wave, hitSeconds(dry, wave, hz)), dry.sampleRate);
	if (!sound) { keepHit.value = null; return; }
	const x = decodeSample(sound.data);
	keepHit.value = { sound, path: keepHitPath(x), name, length: formatLength((x.length / sound.sampleRate) * 1000) };
}
function auditionKeepHit() {
	if (isPlaying.value || !keepHit.value) return;
	playDrumSound(keepHit.value.sound);
}
function showKeptNote(text: string) {
	keptNote.value = text;
	if (keptNoteTimer) clearTimeout(keptNoteTimer);
	keptNoteTimer = setTimeout(() => { keptNote.value = ''; }, 3500);
}
// What the export plays: each slot's recording and settings, the rows (or one set per bar)
// With the chain, `crash`: each bar's crash mark (item 79), and the song's crash (item 104)
function drumsExport(barRows?: DrumRow[][], crash?: boolean[], sweep?: { ahead: number; lands: boolean }[], phrases?: number[], solos?: (SoloBar | null)[]) {
	if (!isHeard('drums')) return undefined;
	const rowsPlay = (rows: DrumRow[]) => rows.some((r, k) => !drums.slots[k]?.muted && r.steps.some(Boolean));
	const crashes = !!crash?.some(Boolean) && !!drumKit.value;
	const sweeps = !!sweep?.some((b) => b.lands);
	// The drum solo's bars (item 113): the song's, or the pattern showing's, if it's one
	const way = patternSolos.value[currentSlot.value], solo = barRows ? solos : way ? Array.from({ length: SOLO_BARS }, (_, bar) => ({ way, bar })) : undefined;
	if (!(barRows ?? [drums.rows]).some(rowsPlay) && !crashes && !sweeps && !(drums.drummer.on && solo?.some(Boolean))) return undefined;
	return {
		...(crashes ? { crash: { ...songCrash, data: drumKit.value![CRASH_KIT] ?? null, bars: crash! } } : {}),
		...(sweeps ? { sweep: { ...songSweep, song: sweep! } } : {}),
		// (`takes`: its kit, which runExport() waits for)
		...(drums.drummer.on ? { drummer: { ...drummerSaved(drums.drummer), phrases, solos: solo } } : {}),
		slots: drums.slots.map((sl, k) => ({ data: slotData(drums, k, drumKit.value), tune: sl.tune, decay: sl.decay, level: sl.level, muted: sl.muted, snap: sl.snap, note: drumNote(slotSound(drums, k), k), feel: feelKind(slotSound(drums, k), k) })),
		level: drums.level, pedals: drums.pedals,
		rows: (barRows?.[0] ?? drums.rows).map(copyDrumRow),
		barRows,
	};
}
// DRUMS MACHINE END

// DRIFT MACHINE START
// The Drift machine (the plan's item 6; src/lib/machines/drift.ts, src/audio/drift.ts): six
// plates, the key's chord in thirds, and a chord per bar (4 or 8 bars, the project's, counted
// from Play across the chain). The bar the plates edit (not saved) is driftPick; while playing,
// the bar playing (item 59: `driftHold`, after the live engine).
const drift: Drift = createDrift();
const driftPick = ref(0);
// Each plate's pitch, name and colour in the key (the Melody Maker's key and scale)
const driftPlateHz = computed(() => driftPlateHzOf(melodyUi.keyRoot, melodyUi.keyScale as KeyScale));
const driftNames = computed(() => plateSpelling(platePitchClasses(melodyUi.keyRoot, melodyUi.keyScale as KeyScale), accidentalMode.value));
const DEGREES = ['1', '3', '5', '7', '9', '11'];
const driftPlates = computed(() => {
	const r = driftRootMidi(melodyUi.keyRoot);
	return plateSemitones(melodyUi.keyScale as KeyScale).map((st, k) => {
		const m = r + st;
		return { name: driftNames.value[m % 12], octave: `${driftNames.value[m % 12]}${Math.floor(m / 12) - 1}`, deg: DEGREES[k], hue: padHue(driftPlateHz.value[k] * 2) };
	});
});
// Each bar's chord's name ('' for nothing held)
const driftLabels = computed(() => {
	const pcs = platePitchClasses(melodyUi.keyRoot, melodyUi.keyScale as KeyScale);
	return Array.from({ length: drift.length }, (_, b) =>
		chordLabel(heldInBar(drift.chords, drift.length, b).flatMap((on, k) => (on ? [pcs[k]] : [])), driftNames.value));
});
// The notes of the bar the plates edit (the swarm's screen)
// The picked bar's notes as they sound, voiced (Octave and Voicing, the plan's item 21), an
// octave up while it's lifted (item 43)
const driftNotes = computed(() => barPitches(drift.chords, drift.length, driftPick.value, driftPlateHz.value, drift.voicing, drift.octave, drift)
	.map((hz) => ({ hz, hue: padHue(hz * 2) })));
// A shorter length keeps the picked bar inside it
watch(() => drift.length, (n) => { if (driftPick.value >= n) driftPick.value = 0; });
function toggleDriftPlate(bar: number, plate: number) {
	togglePlate(drift, bar, plate);
	nextTick(() => previewDrift(bar));
}
function pickDriftBar(bar: number) {
	// While playing: the bar playing follows again, another holds the plates (item 59)
	if (isPlaying.value) driftHold.value = bar !== driftBarNow.value;
	driftPick.value = bar;
	previewDrift(bar);
}
// While stopped, a bar's chord (a plate or a bar clicked, the screen)
function previewDrift(bar = driftPick.value) {
	if (!isPlaying.value) previewDriftBar(bar);
}
// The header's Reset, for Drift: nothing held in any bar, no Strike or Lift
function resetDriftPads() {
	stepsAdvanced.open = false;
	drift.chords = drift.chords.map((r) => r.map(() => false));
	drift.strikes = emptyMarks();
	drift.lifts = emptyMarks();
}
// Strike and Lift (the plan's item 43): a bar line or a bar's Oct ↑ clicked (the desktop's roll),
// or a key of the phone's strip; one undo step (a drag along the phone's strip too)
function setDriftMark(kind: 'strike' | 'lift', bar: number, on: boolean) {
	setBarMark(drift, kind, bar, on);
}
// For the export: unless it's muted or holds nothing. `barRows`: the Drums rows of each bar
// (the chain's); Pulse's Duck follows slot 1's (the plan's item 20). `barPulses`: each bar's
// Pulse (the chain's cells', the plan's item 40; else the pattern showing's, the voice's)
// Following the patterns (item 53): each bar's chord is its slot's bar (`barSlots`: the chain's
// bars' slots; else the pattern showing's, every bar)
// Pump's kicks (item 105): Drums' slot 1's row, or each bar's with the chain (heard or not)
const pumpKicks = (barRows?: DrumRow[][]) => (barRows ?? [drums.rows]).map((rows) => copyDrumRow(rows[0]));
function driftExport(barRows?: DrumRow[][], barPulses?: DriftPulse[], barSlots?: number[]) {
	const follow = drift.follow ? (barSlots ?? [currentSlot.value]) : null;
	const bars = follow ? follow.map((slotIdx) => slotIdx % Math.max(1, drift.length)) : null;
	const chords = bars ? bars.map((b) => [...drift.chords[b]]) : drift.chords.map((r) => [...r]);
	const length = bars ? bars.length : drift.length;
	if (!isHeard('drift') || !driftHasNotes(chords, length)) return undefined;
	return {
		voice: driftVoice(drift), level: drift.level, pedals: drift.pedals, length,
		chords, plateHz: [...driftPlateHz.value],
		strikes: bars ? bars.map((b) => drift.strikes[b]) : [...drift.strikes], lifts: bars ? bars.map((b) => drift.lifts[b]) : [...drift.lifts],
		duck: (barRows ?? [drums.rows]).map((rows) => copyDrumRow(rows[0])),
		...(barPulses ? { pulses: barPulses.map((p) => ({ mode: p.pulseMode, depth: p.pulseDepth })) } : {}),
	};
}
// Drift's sounds and progressions (the plan's item 6, part 2; src/lib/machines/driftPresets.ts):
// while Drift is chosen the boxes are its. A sound sets Drift's sound only; a progression its
// bars (how many, and each one's plates). One undo step each; a button is lit while Drift's sound
// or bars are exactly its. A progression picks bar 1. Neither plays anything (item 37: no other
// machine's preset does; until then, while stopped, they played bar 1's chord): the plates, the
// bars and the swarm's screen do. Each pattern keeps its own Pulse, so the sound is named while any
// pattern of the song plays it (driftSoundKeys, item 87).
const driftKeys = computed(() => driftSoundKeys(driftVoice(drift), patternSlots.value
	.filter((slot, i) => i !== currentSlot.value && slotHasSteps(slot)).map((slot) => driftPulseOf(slot, drift.pulseDepth))));
const activeDriftSoundId = computed<string | null>(() =>
	DRIFT_SOUNDS.find((p) => driftKeys.value.includes(driftSoundKey(p.sound)))?.id ?? null);
const activeDriftProgressionId = computed<string | null>(() => {
	// bars with a Strike or a Lift aren't a progression's (item 43: a progression has none)
	const marked = (list: boolean[]) => list.slice(0, drift.length).some(Boolean);
	if (marked(drift.strikes) || marked(drift.lifts)) return null;
	const key = driftProgressionKey(drift.length, drift.chords);
	return DRIFT_PROGRESSIONS.find((p) => driftProgressionKey(p.length, progressionChords(p.bars)) === key)?.id ?? null;
});
function setDriftSound(v: DriftVoice) {
	Object.assign(drift, v);
	// Its Pulse on every pattern (the plan's item 40: each pattern keeps its own)
	patternSlots.value = setSlotPulse(patternSlots.value, { pulseMode: v.pulseMode, pulseDepth: v.pulseDepth });
}
// Bars 4 or 8, a chord a bar; or A–F (item 53; A–D until item 70): a bar for each pattern, the
// slot playing picking its bar, so a song's chain keeps them lined up however long each cell repeats
function setDriftLength(n: number) {
	drift.length = n;
	drift.follow = false;
}
function followPatterns() {
	drift.length = DRIFT_FOLLOW_LENGTH;
	drift.follow = true;
}
function setDriftProgression(length: number, bars: number[][]) {
	drift.length = length;
	drift.follow = false; // a chord a bar, from Play (item 53)
	drift.chords = progressionChords(bars);
	// No Strike or Lift (item 43), as a pattern clears the Synth's rows
	drift.strikes = emptyMarks();
	drift.lifts = emptyMarks();
	driftPick.value = 0;
}
function chooseDriftSound(id: string) {
	const p = DRIFT_SOUNDS.find((x) => x.id === id);
	if (!p) return;
	setDriftSound(p.sound);
	count('preset/drift_sound');
}
function rollDriftSound(track = true) {
	inStyle(() => {
		const rc = styleRecipe('drift');
		setDriftSound(rc ? R().styleDriftSound(rc.drift, Math.random) : randomDriftSound());
		if (track) count('dice/drift_sound');
	});
}
function chooseDriftProgression(id: string) {
	const p = DRIFT_PROGRESSIONS.find((x) => x.id === id);
	if (!p) return;
	setDriftProgression(p.length, p.bars);
	count('preset/drift_chords');
}
function rollDriftProgression(track = true) {
	inStyle(() => {
		const rc = styleRecipe('drift');
		// Its own die always plays chords; only Roll a song leaves Drift out of a style's song
		const key = (x: { length: number; bars: number[][] }) => JSON.stringify([x.length, progressionChords(x.bars)]);
		const now = JSON.stringify([drift.length, drift.chords]);
		let p = rc ? another(() => R().styleDriftProgression(rc.drift, randomDriftProgression, Math.random, true), key, now) : randomDriftProgression();
		// A flavour's held chords are always the same: sway instead, rather than nothing
		if (rc && key(p) === now) p = R().styleDriftProgression({ ...rc.drift, progression: 'sway' }, randomDriftProgression, Math.random, true);
		setDriftProgression(p.length, p.bars);
		if (track) count('dice/drift_chords');
	});
}
// Phone mode's Copy (part 3): the picked bar's plates into the next bar, which it then picks
// (and plays, while stopped); one undo step. Nothing after the last bar.
function copyDriftBar() {
	const to = copyToNextBar(drift, driftPick.value);
	if (to < 0) return;
	if (isPlaying.value) driftHold.value = to !== driftBarNow.value; // item 59, as a bar picked
	driftPick.value = to;
	nextTick(() => previewDrift(to));
}
// DRIFT MACHINE END


const melodyRef = ref<(InstanceType<typeof MelodyMaker> & {
	getUi?: () => any;
	setUi?: (u: any) => void;
	generate?: () => void;
}) | null>(null);
// The phone's Key page has a Melody Maker of its own

const melodyUi = reactive<MelodyUi>({
	keyRoot: 'A',
	keyScale: 'naturalMinor', // so the first Generate makes a melody (None gave every pad the key)
	rangePreset: 'mid',
	arpPattern: 'up',
	arpRate: '1/16',
	arpOctaves: 1,
	arpTones: 'chord',
	arpSkip: false,
	mode: 'random',
	keyAt: null,
});

// The key's chord (pitch classes), which a pad's Up or Down repeats step through
// (src/audio/ratchet.ts, ratchetPitches): the Melody Maker's key and scale, as its arpeggio's
// Chord tones
const repeatChord = computed(() => chordPitchClasses(melodyUi.keyRoot, melodyUi.keyScale));

function setStepLength() {
	const target = STEP_COUNT;

	const resize = <T,>(arr: T[], fill: T) =>
	(arr.length === target
		? arr
		: (arr.length < target
			? [...arr, ...Array(target - arr.length).fill(fill)]
			: arr.slice(0, target)));

	instruments.value.forEach(inst => {
		inst.steps = resize(inst.steps, false);
		inst.velocities = resize(inst.velocities, 1.0);

		if (inst.pitches) inst.pitches = resize(inst.pitches, currentDefaultHz.value);
		if ((inst as any).waveforms)
			(inst as any).waveforms = resize((inst as any).waveforms, selectedWaveform.value as any);
		if (inst.ratchets) inst.ratchets = resize(inst.ratchets, 1);
		if (inst.repeatNotes) inst.repeatNotes = resize(inst.repeatNotes, 'same');
		if (inst.accents) inst.accents = resize(inst.accents, false);
		if (inst.slides) inst.slides = resize(inst.slides, false);
		if (inst.every) inst.every = resize(inst.every, 'all');
	});

	noiseMask.value = resize(noiseMask.value, true);
	stepLength.value = target;
}


const padSizeStyle = computed(() => ({ '--padTEST-size': '41px' }));


//SEQUENCER TOOLS END

// -----------------------------------------------------------------------------------------------------------------------------------------


// -----------------------------------------------------------------------------------------------------------------------------------------

//Effects Panel Advanced Menu BEGIN

const fxAdvanced = reactive({ open: false, x: 0, y: 0 });
const fxAnchor = ref<HTMLElement | null>(null);

function onFxEsc(e: KeyboardEvent) {
	if (e.key === 'Escape') {
		// Esc puts the Repeats brush down, unless it's closing a pad's settings first
		if (repeatBrush.value && !padPopover.value.open) repeatBrush.value = null;
		if (drumBrush.value && !drumStepPop.open) drumBrush.value = null;
		if (fxAdvanced.open) fxAdvanced.open = false;
		if (stepsAdvanced.open) stepsAdvanced.open = false;
	}
}

onMounted(() => window.addEventListener('keydown', onFxEsc, { capture: true }));
onBeforeUnmount(() => window.removeEventListener('keydown', onFxEsc, { capture: true } as any));

function resetDelayDrive() {
	// Delay defaults
	delayFeedback.value = 0.3;
	delayMix.value = 0.3;
	if (!delaySync.value) delayTime.value = 0.2;

	// Drive defaults
	driveAmount.value = 0.4;
	driveMix.value = 0.5;
	driveTone.value = 5000;
}

//Effects Panel Advanced Menu END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Step Sequencer — Advanced BEGIN

const stepsAdvanced = reactive({ open: false, x: 0, y: 0 });

function openStepsAdvanced(e: MouseEvent) {
	const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
	stepsAdvanced.x = Math.round(r.right + 8);
	stepsAdvanced.y = Math.round(r.bottom + 8);
	stepsAdvanced.open = true;
}

// The Repeats brush (Step Sequencer header): while set, clicking or dragging across pads gives
// them that many hits (SynthStepGrid). Not saved; File → New puts it down.
const BRUSH_COUNTS = [1, 2, 3, 4] as const;
const repeatBrush = ref<number | null>(null);
function toggleRepeatBrush(n: number) {
	repeatBrush.value = repeatBrush.value === n ? null : n;
}

// A click anywhere else puts the brush down (PR 74), so pads go back to turning on and off
// without having to find the lit button: anywhere but the pads' frame, the brush's own
// buttons, and what goes with painting (data-keeps-brush): Play / Stop, to hear it, and Undo /
// Redo, to take a stroke back and carry on. The click still does its own job.
function onBrushPointerDown(e: PointerEvent) {
	if (!repeatBrush.value && !drumBrush.value) return;
	const t = e.target as Element | null;
	if (!t?.closest || t === document.documentElement) return; // the page's scrollbar
	if (t.closest('.step-card__grid, .repeat-brush, [data-keeps-brush]')) return;
	repeatBrush.value = null;
	drumBrush.value = null;
}
onMounted(() => document.addEventListener('pointerdown', onBrushPointerDown, true));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onBrushPointerDown, true));

// Every pad back to one hit (the Step Sequencer's ⋯ menu); one undo step
function clearRepeats() {
	const inst = synthInstrument.value;
	if (inst?.ratchets) inst.ratchets = inst.ratchets.map(() => 1);
	if (inst?.repeatNotes) inst.repeatNotes = inst.repeatNotes.map(() => 'same');
	stepsAdvanced.open = false;
}

function resetSynthPadsToDefaults() {
	const inst = synthInstrument.value as any;
	if (!inst) return;

	selectedKeyRoot.value = 'A';
	globalOctaveOffset.value = 0;

	const len = stepLength.value;
	const baseHz = freqForRootAtOct('A', defaultOctaveForPads);

	// Clear selection, reset per-pad volume, melody, and waveform
	inst.steps = Array(len).fill(false);
	inst.velocities = Array(len).fill(1.0);
	inst.pitches = Array(len).fill(baseHz);
	inst.waveforms = Array(len).fill('sine' as OscillatorType);
	inst.ratchets = Array(len).fill(1);
	inst.repeatNotes = Array(len).fill('same');
	inst.accents = Array(len).fill(false);
	inst.slides = Array(len).fill(false);
	inst.every = Array(len).fill('all');

	// Keep the global waveform selector consistent with pad defaults
	selectedWaveform.value = 'sine';

	// Close the menu after resetting
	stepsAdvanced.open = false;
}

// Step Sequencer — Advanced END

// -----------------------------------------------------------------------------------------------------------------------------------------

// PANEL MENU START

// UI state for header tabs + menus
const ui = reactive({
	generatorsTab: 'osc' as 'osc' | 'noise',
	soundTab: 'env' as 'env' | 'filter',
	movementTab: 'lfo' as 'lfo' | 'unison',
	fxTab: 'delay' as 'delay' | 'drive',
	menus: {
		fx: { open: false, x: 0, y: 0 },
	} as Record<string, { open: boolean; x: number; y: number }>
});

// Generators tab
ui.generatorsTab ??= 'osc';

ui.menus.gen = ui.menus.gen ?? { open: false, x: 0, y: 0 };
const info = reactive({
	gen: { open: false, x: 0, y: 0 }
});

function closeOverlays() {
	for (const k in ui.menus) (ui.menus as any)[k].open = false;
	for (const k in info) (info as any)[k].open = false;
}


// PANEL MENU END

// -----------------------------------------------------------------------------------------------------------------------------------------

//Sequencer Accordian BEGIN

const seqOpen = ref(remembered('seqOpen') === 'true');
watch(seqOpen, v => remember('seqOpen', String(v)));

//Sequencer Accordian END

// -----------------------------------------------------------------------------------------------------------------------------------------

//Collapsible Cards BEGIN

// Which collapsibles exist on this page (keep ids in one place)
const collapseIds = [
	'pattern-tools',
	'melody',
	'generators',
	'envelope',
	'filter',
	'fm',
	'unison',
	'mod',
	'fx',
] as const;

type CollapseId = typeof collapseIds[number];

const collapsibleState = reactive<Record<CollapseId, boolean | undefined>>({
	'pattern-tools': undefined,
	'melody': undefined,
	'generators': undefined,
	'envelope': undefined,
	'filter': undefined,
	'fm': undefined,
	'unison': undefined,
	'mod': undefined,
	'fx': undefined,
});

const allOpen = computed(() => collapseIds.every(id => collapsibleState[id] === true));
const allClosed = computed(() => collapseIds.every(id => collapsibleState[id] === false));

//Collapsible Cards END

// Panel tabs START
// Under 1200 px, Compose, Sound and Pedals are tabs under the Step Sequencer, in the boxes' order
// (item 96); the grid's data-tab says which shows. From 1200 px they're three of the four boxes, with Song (PARTS AND
// CABLES, below), which is a tab too under 720 px (item 112: a column of everything else until then). Not saved.
type PanelTab = 'sound' | 'fx' | 'compose';
const PANEL_TABS: { id: PartId; label: string; panel: string }[] = [
	{ id: 'compose', label: 'Compose', panel: 'compose-panel' },
	{ id: 'sound', label: 'Sound', panel: 'sound-panel' },
	{ id: 'fx', label: 'Pedals', panel: 'effects-panel' },
];
const SONG_TAB = { id: 'song' as const, label: 'Song', panel: 'song-panel' };
const panelTabs = computed(() => (small.value ? [...PANEL_TABS, SONG_TAB] : PANEL_TABS));
const activeTab = ref<PanelTab>('sound');

// Left/Right (and Home/End) move between the tabs, as in any tab list
function onTabKeydown(e: KeyboardEvent) {
	const tabs = panelTabs.value, i = tabs.findIndex(t => t.id === openPart.value);
	const next = e.key === 'ArrowRight' ? (i + 1) % tabs.length
		: e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length
			: e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
	if (next < 0) return;
	e.preventDefault();
	openThePart(tabs[next].id);
	nextTick(() => document.getElementById(`tab-${tabs[next].id}`)?.focus());
}
// Panel tabs END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Theming START

const currentTheme = ref('');

// Theming END

// -----------------------------------------------------------------------------------------------------------------------------------------

// FM Synthesis START

// The settings are the Rhythm machine's (RHYTHM MACHINE, above)

// FM Synthesis END

// -----------------------------------------------------------------------------------------------------------------------------------------

const A4 = 440;
const MIN_PAD_HZ = 100;
const MAX_PAD_HZ = 2000;

const ROOT_TO_SEMITONE: Record<string, number> = {
	'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6,
	'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
};

const defaultOctaveForPads = 3;
const selectedKeyRoot = ref<KeyRoot>('A');

function midiToFreq(m: number) { return A4 * Math.pow(2, (m - 69) / 12); }
function freqForRootAtOct(root: string, oct: number) {
	const semi = ROOT_TO_SEMITONE[root] ?? 9; // fallback 'A'
	return midiToFreq((oct + 1) * 12 + semi);
}
const defaultPadHz = computed(() => freqForRootAtOct(selectedKeyRoot.value, defaultOctaveForPads));

const globalOctaveOffset = ref(0);

const currentDefaultHz = computed(() =>
	defaultPadHz.value * Math.pow(2, globalOctaveOffset.value)
);

const SHARP_NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']);
const SHARP_KEYS = new Set(['G', 'D', 'A', 'E', 'B', 'F#', 'C#']);

type AccidentalMode = 'sharp' | 'flat';
const accidentalMode = computed<AccidentalMode>(() => {
	const r = selectedKeyRoot.value;
	if (r.includes('b') || FLAT_KEYS.has(r)) return 'flat';
	if (r.includes('#') || SHARP_KEYS.has(r)) return 'sharp';
	return 'sharp';
});

function midiToNamePref(m: number, mode: AccidentalMode = accidentalMode.value) {
	const names = mode === 'flat' ? FLAT_NOTE_NAMES : SHARP_NOTE_NAMES;
	const n = ((m % 12) + 12) % 12;
	const o = Math.floor(m / 12) - 1;
	return `${names[n]}${o}`;
}


// -----------------------------------------------------------------------------------------------------------------------------------------

// Window listeners START
// (The big screen and its views lived here until PR 108: its scope and spectrogram are the
// machine rail's now, MachineRail.vue; the spectrum, the hit and the tuner are drawn in the
// Filter, Envelope and Melody Maker cards, cardViews.ts.)

onMounted(() => {

	window.addEventListener('keydown', onGlobalKeydown, { capture: true });
	window.addEventListener('keyup', onGlobalKeyup, { capture: true });

});
onBeforeUnmount(() => {
	window.removeEventListener('keydown', onGlobalKeydown, { capture: true } as any);
	window.removeEventListener('keyup', onGlobalKeyup, { capture: true } as any);

});

// Window listeners END

// -----------------------------------------------------------------------------------------------------------------------------------------

// DRUM STEPS START
// A Drums step's variations (the plan's item 34; src/audio/drums.ts plays them): the brushes in
// the header paint ×1–×4 repeats or Ghost along a row (DrumPads), and a step's ⋮ (or a
// right-click) opens its pop-up (PadSettingsPopover's drum step): Repeats, Ghost, Chance and
// Every. A change turns the step on, as the brushes do; one undo step each. The brushes aren't
// saved; File → New, another machine, Esc or a click elsewhere puts them down.
const drumBrush = ref<DrumBrush>(null);
const drumStepPop = reactive({ open: false, slot: 0, step: 0, rect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } });
function openDrumStep({ slot, step, rect }: { slot: number; step: number; rect: DOMRect }) {
	if (drumStepPop.open && drumStepPop.slot === slot && drumStepPop.step === step) { drumStepPop.open = false; return; }
	Object.assign(drumStepPop, { open: true, slot, step, rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height } });
}
type DrumStepVars = { repeats: number; chance: number; every: DrumEvery; ghost: boolean };
function drumStepVars(k: number, i: number): DrumStepVars & { velocity: number } {
	const r = drums.rows[k];
	return { repeats: r?.repeats[i] ?? 1, chance: r?.chances[i] ?? 100, every: r?.every[i] ?? 'all', ghost: !!r?.ghosts[i], velocity: r?.velocities[i] ?? 1 };
}
function setDrumStepVars(k: number, i: number, v: Partial<DrumStepVars>) {
	drums.rows = drums.rows.map((r, j) => (j !== k ? r : {
		...r,
		steps: r.steps.map((x, m) => (m === i ? true : x)),
		repeats: v.repeats == null ? r.repeats : r.repeats.map((x, m) => (m === i ? v.repeats! : x)),
		chances: v.chance == null ? r.chances : r.chances.map((x, m) => (m === i ? v.chance! : x)),
		every: v.every == null ? r.every : r.every.map((x, m) => (m === i ? v.every! : x)),
		ghosts: v.ghost == null ? r.ghosts : r.ghosts.map((x, m) => (m === i ? v.ghost! : x)),
	}));
}
const drumStepNow = computed(() => drumStepVars(drumStepPop.slot, drumStepPop.step));
function setDrumStepNow(v: DrumStepVars) {
	const was = drumStepNow.value;
	setDrumStepVars(drumStepPop.slot, drumStepPop.step, {
		...(v.repeats !== was.repeats ? { repeats: v.repeats } : {}), ...(v.chance !== was.chance ? { chance: v.chance } : {}),
		...(v.every !== was.every ? { every: v.every } : {}), ...(v.ghost !== was.ghost ? { ghost: v.ghost } : {}),
	});
}
// The step as it plays (its repeats at the tempo, its velocity or a ghost's), whatever its chance
// and bars; only while stopped (playing, the pattern plays it), not while its slot is muted
function auditionDrumStep(k: number, i: number) {
	if (isPlaying.value || drums.muted || drums.slots[k]?.muted) return;
	const stepS = 60 / tempo.value / 4;
	const hits = drumStepRepeats(drums.rows[k], i, 0, stepSpan(i, stepLength.value, stepS, swing.value));
	if (hits.length) playDrumNow(k, hits.map((h) => ({ at: h.time, vel: h.vel })));
}
// The slot's hit, the part it plays (its Tune and Decay), for the step's pop-up
function drumPicture(k: number): number[] {
	const d = slotData(drums, k, drumKit.value);
	return d ? hitPeaks(decodeSample(d.data), d.sampleRate, drums.slots[k]?.tune ?? 0, drums.slots[k]?.decay ?? 1) : [];
}
watch(machine, () => { drumBrush.value = null; drumStepPop.open = false; });
// DRUM STEPS END

// SYNTH ROWS START
// The Synth's rows under its pads (the plan's item 42; StepStrips.vue): Accent and Slide, the
// lane's per step (saved in each pattern slot, accent.ts plays them), and Noise, the noise mask
// (which steps get noise: the pad pop-up's switch until then). A key set while the Noise card is
// off turns it on with noise on that step only (as the pop-up's switch did; the mask before
// couldn't be heard). Each change is an undo step, a drag one.
const narrowPads = useMediaQuery('(max-width: 639.98px)');
const SYNTH_STRIPS = [
	{ id: 'accents', label: 'Accent', hint: 'a harder hit', kind: 'accent' as const },
	{ id: 'slides', label: 'Slide', hint: 'into the next note', kind: 'slide' as const },
	{ id: 'noise', label: 'Noise', hint: 'which steps get noise', kind: 'noise' as const },
];
const synthStripValues = computed(() => {
	const inst = synthInstrument.value;
	const n = inst?.steps.length ?? 0;
	return {
		accents: Array.from({ length: n }, (_, i) => !!inst?.accents?.[i]),
		slides: Array.from({ length: n }, (_, i) => !!inst?.slides?.[i]),
		noise: Array.from({ length: n }, (_, i) => noiseEnabled.value && (noiseMask.value[i] ?? true)),
	};
});
function setSynthStrip(id: string, i: number, on: boolean) {
	if (id === 'noise') { setStepNoise(i, on); return; }
	const inst = synthInstrument.value;
	if (!inst || (id !== 'accents' && id !== 'slides')) return;
	const n = inst.steps.length;
	inst[id] = Array.from({ length: n }, (_, j) => (j === i ? on : !!inst[id]?.[j]));
}
// The six ways to lay it (the key at the Noise row's name, NoiseSteps.vue): the card comes on with them
function layNoise(mask: boolean[]) {
	noiseMask.value = mask;
	if (!noiseEnabled.value && !(noiseAmount.value > 0)) noiseAmount.value = 0.25;
	noiseEnabled.value = true;
}
// A step's noise: while the Noise card is off, turning one on turns the card on with only that
// step's noise (its Amount up to 25 % if it's at 0)
function setStepNoise(i: number, on: boolean) {
	if (!noiseEnabled.value) {
		if (!on) return;
		noiseMask.value = Array.from({ length: stepLength.value }, (_, j) => j === i);
		if (!(noiseAmount.value > 0)) noiseAmount.value = 0.25;
		noiseEnabled.value = true;
		return;
	}
	const m = Array.isArray(noiseMask.value) && noiseMask.value.length === stepLength.value ? [...noiseMask.value] : Array(stepLength.value).fill(true);
	m[i] = on;
	noiseMask.value = m;
}
// SYNTH ROWS END

// Pad settings popover BEGIN

const padPopover = ref({
	open: false,
	title: '',
	anchorRect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }
});

function openPadSettings(name: string, index: number, evt: MouseEvent) {
	// The ⋮ of the pad whose settings are open closes them
	if (padPopover.value.open && padSettings.name === name && padSettings.index === index) {
		padPopover.value.open = false;
		return;
	}
	padSettings.name = name;
	padSettings.index = index;

	const r = (evt.currentTarget as HTMLElement).getBoundingClientRect();
	padPopover.value.anchorRect = {
		left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height
	}
	padPopover.value.title = `Step ${index + 1}`;
	padPopover.value.open = true;
}

function closePadSettings() {
	padPopover.value.open = false;
}

const padSettings = reactive({
	name: null as null | string,
	index: -1
});

// Pad settings popover END

// -----------------------------------------------------------------------------------------------------------------------------------------

const volume = ref(0.75);
const tempo = ref(DEFAULT_TEMPO);
const swing = ref(0);
// Feel (item 87, src/audio/feel.ts): from Tight (0, as the steps say) to Loose (1)
const feel = ref(0);
const FEEL_TIP = 'Feel: Tight, every hit exactly on time and alike, as a machine plays; Loose, as a person would';
// The Swing knob's readout; its notch at 33 % is a triplet feel (src/lib/knobDetents.ts)
const swingText = computed(() => `${Math.round(swing.value * 100)}%${Math.abs(swing.value - TRIPLET_SWING) < 1e-9 ? ' (triplet)' : ''}`);
const activeKnob = ref(null);
const hoveredPad = ref(null);

const selectedWaveform = ref<PadWave>("sine");
const waves = WAVE_IDS;

// The Waveforms panel's tiles (src/audio/waves.ts lists the waves)
const WAVE_PALETTES: Record<PadWave, string[]> = {
	sine: ['#fff', '#7bd0ff', '#666'],
	triangle: ['#7cf3c9', '#b47aff', '#ffd06b'],
	sawtooth: ['#ff9a62', '#ffd06b', '#75f0ff'],
	square: ['#a2f5a6', '#7bd0ff', '#ff7eb3'],
	pulse: ['#ff7eb3', '#ffd06b', '#b47aff'],
	organ: ['#ffb86b', '#ff7eb3', '#7bd0ff'],
	hollow: ['#7cf3c9', '#7bd0ff', '#a2f5a6'],
	glass: ['#e6c6ff', '#7bd0ff', '#fff'],
	'gtr-sing': ['#ff9ecb', '#b47aff', '#7bd0ff'],
	'gtr-howl': ['#ff7eb3', '#ff6b6b', '#ffd06b'],
	'gtr-clear': ['#e6c6ff', '#ff9ecb', '#fff'],
	sample: ['#ff6b6b', '#ffd06b', '#fff'],
};
const WAVE_TILES = WAVE_IDS.map(value => ({
	value, label: WAVE_LABELS[value].toUpperCase(), palette: WAVE_PALETTES[value],
}));

// The waves Random picks from (the tiles' dice badges, `randomWaves`, the Rhythm machine's).
// Saved with the project since PR 85 (synth.randomWaves), so File → New, a sound preset and
// opening a project set it; before, it was the page's own and carried over from project to
// project. The recording can be in it too (PR 100; the Sample strip's dice badge, shown once
// there's a recording): 'sample' after the eight, in the pool only while there is a recording.
const randomPool = computed<Record<PadWave, boolean>>(() =>
	Object.fromEntries(RANDOM_WAVE_IDS.map(w => [w, randomWaves.value.includes(w)])) as Record<PadWave, boolean>
);

const randomPoolArray = computed<PadWave[]>(() =>
	RANDOM_WAVE_IDS.filter(w => randomPool.value[w] && (w !== SAMPLE_WAVE || !!sample.value)));

function onToggleRandom(w: PadWave, next: boolean, only = false) {
	if (only) randomWaves.value = [w];
	else randomWaves.value = RANDOM_WAVE_IDS.filter(k => (k === w ? next : randomPool.value[k]));
}

const randomTooltip = computed(() =>
	randomPoolArray.value.length
		? `Random from: ${randomPoolArray.value.map(w => padWaveLabel(w)).join(', ')}`
		: 'Select at least one wave using the little dice badges'
);

const waveLabel = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

// const perPadWavesActive = computed(() => {
// 	const inst = synthInstrument.value as any;
// 	return !!(inst && inst.waveforms && Array.isArray(inst.waveforms));
// });

// function randomizeSynthPadWaves() {
// 	const inst = synthInstrument.value as any;
// 	if (!inst) return;
// 	const len = stepLength.value;
// 	inst.waveforms = Array.from({ length: len }, () => waves[Math.floor(Math.random() * waves.length)]) as any;
// }

// function clearSynthPadWaves() {
// 	const inst = synthInstrument.value as any;
// 	if (!inst) return;
// 	inst.waveforms = Array(stepLength.value).fill(selectedWaveform.value as any);
// }

function applyWaveToAll(w: PadWave) {
	selectedWaveform.value = w;
	const inst = synthInstrument.value as any;
	if (!inst) return;
	inst.waveforms = Array(stepLength.value).fill(w);
}

// The wave every pad plays, or null while they play a mix (after Random, or a pad's wave
// changed in its ⋮ menu). Only that wave's tile is lit; with a mix, Random is. The main wave
// (selectedWaveform) stays as it was: MIDI notes and the one-shot export play it.
const litWave = computed<PadWave | null>(() => {
	const inst = synthInstrument.value as any;
	const fallback = selectedWaveform.value;
	if (!inst) return fallback;
	const waves = inst.waveforms as PadWave[] | undefined;
	if (!Array.isArray(waves)) return fallback;
	let first: PadWave | null = null;
	for (let i = 0; i < stepLength.value; i++) {
		const w = (waves[i] ?? fallback) as PadWave;
		if (first === null) first = w;
		else if (w !== first) return null;
	}
	return first ?? fallback;
});
const wavesMixed = computed(() => litWave.value === null);
// Each pad's wave, which the Random tile shows while they play a mix
const padWaves = computed<PadWave[]>(() => {
	const inst = synthInstrument.value as any;
	const fallback = selectedWaveform.value;
	return Array.from({ length: stepLength.value }, (_, i) => (inst?.waveforms?.[i] ?? fallback) as PadWave);
});

// The guitar's keys: Sing, and Howl or Clear while a pad of any pattern plays it (item 104)
const guitarKeys = computed(() => guitarsFor([...padWaves.value,
	...patternSlots.value.flatMap((x, i) => (i === currentSlot.value ? [] : x?.tracks.flatMap((t) => ('waveforms' in t && t.waveforms) || []) ?? []))]));

function applyRandomWaves() {
	const inst = synthInstrument.value as any;
	if (!inst) return;

	const pool: PadWave[] = randomPoolArray.value.length
		? randomPoolArray.value
		: [...WAVE_IDS]; // fallback

	inst.waveforms = Array.from({ length: stepLength.value }, () =>
		pool[Math.floor(Math.random() * pool.length)]
	) as any;
}

const isFineAdjust = ref(false);

function nearestNote(hz) { return midiToNamePref(freqToMidi(hz)); }

function midiOf(octave, semitone) {
	return (octave + 1) * 12 + semitone;
}
function freqOf(octave, semitone) {
	return midiToFreq(midiOf(octave, semitone));
}
function isFreqInRange(f) {
	return f >= MIN_PAD_HZ && f <= MAX_PAD_HZ;
}
function isNoteInRange(octave, semitone) {
	return isFreqInRange(freqOf(octave, semitone));
}

const instruments = ref<Instrument[]>([
	{
		name: 'synth-voice',
		label: 'Percussion Synth',
		type: 'synth',
		isCustom: false,
		isEditingName: false,
		muted: false,
		channelVolume: 0.5,
		steps: Array(stepLength.value).fill(false),
		velocities: Array(stepLength.value).fill(1.0),
		pitches: Array(stepLength.value).fill(currentDefaultHz.value),
		waveforms: Array(stepLength.value).fill('sine' as OscillatorType),
		ratchets: Array(stepLength.value).fill(1), // hits per step (src/audio/ratchet.ts)
		repeatNotes: Array(stepLength.value).fill('same'), // what the hits play (ratchet.ts)
		accents: Array(stepLength.value).fill(false), // a harder hit (src/audio/accent.ts, the plan's item 42)
		slides: Array(stepLength.value).fill(false), // the next hit glides from this step's note
		every: Array(stepLength.value).fill('all'), // the bars each step plays in (item 75)
	},
]);

const synthInstrument = computed(() => instruments.value.find(i => i.name === 'synth-voice'));

// Patterns A–F (saved; see PATTERN SLOTS): the six slots, and which one plays. The synth lane
// is the current slot as it's being edited.
const patternSlots = ref<Slots>(emptySlots());
const currentSlot = ref(0);
// The chain (saved; see PATTERN SLOTS): 16 cells (eight until item 53), each a slot or null,
// each played ×1, ×2, ×4 or ×8 (item 53), and whether it plays
const chain = ref<Chain>(emptyChain());
const chainOn = ref(false);
const chainRepeats = ref<number[]>(emptyRepeats());
// Chop in the song (saved, item 75): the cells Chop plays in (none marked: every cell)
const chainChop = ref<boolean[]>(emptyChainChop());
// The song's crash (saved, item 79): the cells it plays in; and which one it is, its Level and its
// Tune (saved, item 104; src/audio/crash.ts)
const chainCrash = ref<boolean[]>(emptyChainCrash());
const songCrash = reactive<SongCrash>(crashDefaults());
// The song's sweep (saved, item 106): the cells it leads into, and which one (src/lib/machines/sweep.ts)
const chainSweep = ref<boolean[]>(emptyChainSweep());
const songSweep = reactive<SongSweep>(sweepDefaults());
// The style (saved; see STYLES): Any or one of src/lib/styles/styles.ts's, and the flavour last
// rolled in it ('' for none)
const songStyle = ref(ANY_STYLE);
const styleFlavor = ref('');
// What Roll a song or the Song dice made, in words (saved, item 92; src/lib/styles/rolled.ts)
const rolledSong = ref('');
// Each slot's place in the song the Song dice last made (saved, item 69): the part it was made
// as, or null, which the pattern die rolls it again for
const songParts = ref<(SlotPart | null)[]>([null, null, null, null]);
// A pattern's own pedals and mix (saved, item 73; src/lib/project/ownSoundState.ts): each slot's
// (null: the song's), the one showing's being the settings themselves; and the song's, kept
// aside while one with its own shows
const ownSounds = ref<OwnSounds>(noOwnSounds());
const songSound: SongSound = {};
const ownAside = ref<OwnSounds>(noOwnSounds()); // a pattern's own while it plays the song's (item 102)
// The ambient sounds on in each pattern (saved, item 82): the keys over the pattern keys and on the
// Simple view's FX page switch the pattern showing's. Switched on while stopped, one is heard for two
// seconds; each is made the first time a pattern has it (src/audio/ambience.ts), ready for Play
const slotAmbience = ref<SlotAmbience>(noAmbience(SLOT_NAMES.length));
const ambientNow = computed(() => slotAmbience.value[currentSlot.value] ?? []);
const toggleAmbientNow = (sound: AmbientSound) => toggleAmbientIn(currentSlot.value, sound);
function toggleAmbientIn(slot: number, sound: AmbientSound) {
	slotAmbience.value = toggleAmbient(slotAmbience.value, slot, sound);
	const on = !!slotAmbience.value[slot]?.includes(sound);
	hearAmbient(on ? sound : null);
	if (on) count('tool/ambience');
}
watch(slotAmbience, (lists) => { for (const sound of new Set(lists.flat())) loadAmbient(sound); }, { immediate: true });
// A drum solo in a pattern (saved, item 113; docs/drums.md, "Drum solos"): four bars of the drummer's own in place
// of its beat. Roll a song makes one in some songs, and the drummer's card turns the pattern showing's on or off: the
// groove opening up where it has a bass line, round the kit where the drums are alone. The pattern's kick, snare
// or hats changed while it's on (a pad, a preset, a dice): what was written is what plays, so the solo ends
const patternSolos = ref<PatternSolos>(noSolos(SLOT_NAMES.length));
const soloOf = (p: { energy: Energy; how?: number } | null | undefined): SoloWay | null => (p?.energy === 'solo' ? SOLO_WAYS[p.how ?? 0] ?? 'open' : null);
const setSolo = (slot: number, way: SoloWay | null) => { patternSolos.value = patternSolos.value.map((w, i) => (i === slot ? way : w)); };
function toggleDrumSolo() {
	const s = currentSlot.value, on = !patternSolos.value[s];
	setSolo(s, !on ? null : bassLane.steps.some(Boolean) ? 'open' : 'round');
	say(on ? `A drum solo in pattern ${SLOT_NAMES[s]}, four bars` : `Pattern ${SLOT_NAMES[s]} plays its beat again`);
	if (on) count('tool/drum_solo');
}
watch(() => [currentSlot.value, patternSolos.value, drumRowsKey(drums.rows.filter((_, k) => drummerPart(k) != null))] as const, ([s, solos, rows], [s0, solos0, rows0]) => {
	// (another pattern, project, undo or roll comes with a list of its own)
	if (s !== s0 || solos !== solos0 || rows === rows0 || !solos[s]) return;
	setSolo(s, null);
	say(`The drum solo is over: pattern ${SLOT_NAMES[s]} plays its beat`);
});
// A PATTERN'S OWN START (item 73; src/lib/project/ownSoundState.ts, docs/effects.md, "A pattern's
// own pedals and mix"): JUST B (the Pedals card's switch, the Simple view's key under the lo-fi
// deck, phone mode's SONG | JUST B on its FX page) gives the pattern showing pedals and a mix of
// its own, the song's as they are to start with; off, it plays the song's again, its own put aside
// for the next time (item 102). Both engines switch them at the bar line, the tails ringing on.
const showingName = computed(() => SLOT_NAMES[currentSlot.value]);
const justNow = computed(() => !!ownSounds.value[currentSlot.value]);
const ownMixNow = computed(() => !!ownSounds.value[currentSlot.value]?.mix);
const ownMarks = computed(() => ownSounds.value.map((o) => !!o));
const keptMarks = computed(() => ownAside.value.map((o) => !!o));
const PEDAL_NAMES = { delay: 'Delay', drive: 'Overdrive', reverb: 'Reverb', tape: 'Lo-fi', pump: 'Pump' };
const notTheSongs = computed(() => (ownSounds.value[currentSlot.value]?.pedals ? pedalsThatDiffer(readPedals(projectState), songPedals(projectState)) : []));
const ownTag = (pedal: keyof typeof PEDAL_NAMES) => (notTheSongs.value.includes(pedal) ? '' : undefined);
function setJust(on: boolean) {
	if (on === justNow.value && (!on || ownMixNow.value)) return;
	chooseOwn(projectState, on);
	if (on) count('song/own');
}
// A PATTERN'S OWN END
const steps = computed<boolean[]>({
	get: () => synthInstrument.value?.steps ?? [],
	set: v => { if (synthInstrument.value) synthInstrument.value.steps = v; }
});

const velocities = computed<number[]>({
	get: () => synthInstrument.value?.velocities ?? [],
	set: v => { if (synthInstrument.value) synthInstrument.value.velocities = v; }
});

const padFrequencies = computed<number[]>({
	get: () => synthInstrument.value?.pitches ?? [],
	set: v => { if (synthInstrument.value) synthInstrument.value.pitches = v; }
});

const currentPadWave = computed<PadWave>({
	get() {
		const inst = instruments.value.find(i => i.name === padSettings.name) as any;
		if (!inst) return selectedWaveform.value as PadWave;
		const i = padSettings.index;
		return (inst.waveforms?.[i] ?? selectedWaveform.value) as PadWave;
	},
	set(w) {
		const inst = instruments.value.find(i => i.name === padSettings.name) as any;
		if (!inst) return;
		if (!Array.isArray(inst.waveforms) || inst.waveforms.length !== stepLength.value) {
			inst.waveforms = Array(stepLength.value).fill(selectedWaveform.value as Wave);
		}
		inst.waveforms[padSettings.index] = w;
	}
});

// Per-pad repeat notes (what the hits play: Same, Up or Down the key's chord) for the pad
// settings popover; undefined (no row) for a lane without them
const currentPadRepeatNotes = computed<RepeatNotes | undefined>({
	get() {
		const inst = instruments.value.find(i => i.name === padSettings.name);
		if (!inst?.repeatNotes) return undefined;
		return clampRepeatNotes(inst.repeatNotes[padSettings.index]);
	},
	set(m) {
		const inst = instruments.value.find(i => i.name === padSettings.name);
		if (!inst?.repeatNotes || padSettings.index < 0) return;
		const next = [...inst.repeatNotes];
		next[padSettings.index] = clampRepeatNotes(m);
		inst.repeatNotes = next;
	}
});

// Per-pad ratchet (Repeats: 1–4 quick hits within the step) for the pad settings popover;
// undefined (no row) for a lane without ratchets
const currentPadRatchet = computed<number | undefined>({
	get() {
		const inst = instruments.value.find(i => i.name === padSettings.name);
		if (!inst?.ratchets) return undefined;
		return inst.ratchets[padSettings.index] ?? 1;
	},
	set(n) {
		const inst = instruments.value.find(i => i.name === padSettings.name);
		if (!inst?.ratchets || padSettings.index < 0) return;
		const next = [...inst.ratchets];
		next[padSettings.index] = clampRatchet(n);
		inst.ratchets = next;
	}
});

// The open pad's Every (item 75, as a drum step's): which bars it plays in
const currentPadEvery = computed<DrumEvery | undefined>({
	get() {
		const inst = instruments.value.find(i => i.name === padSettings.name);
		return inst?.every ? inst.every[padSettings.index] ?? 'all' : undefined;
	},
	set(e) {
		const inst = instruments.value.find(i => i.name === padSettings.name);
		if (!inst?.every || padSettings.index < 0) return;
		inst.every = inst.every.map((x, i) => (i === padSettings.index ? clampEvery(e) : x));
		if (clampEvery(e) !== 'all') count('tool/pad_every');
	}
});

// The open pad's noise as heard (the pop-up's screen draws specks for it; its switch went with
// the plan's item 42: the Noise strip under the pads sets it)
const padNoiseHeard = computed(() => {
	const i = padSettings.index;
	return noiseEnabled.value && i >= 0 && (noiseMask.value[i] ?? true);
});

const currentPadHz = computed({
	get() {
		const inst = instruments.value.find(i => i.name === padSettings.name);
		if (!inst) return 220;
		return inst.pitches?.[padSettings.index] ?? 220;
	},
	set(hz) { setPadHz(hz); }
});

const currentPadHzDisplay = computed({
	get: () => Number(currentPadHz.value).toFixed(2),
	set: v => {
		const parsed = parseFloat(v);
		if (!isNaN(parsed)) {
			currentPadHz.value = parsed;
		}
	}
});

const availableOctaves = computed(() => {
	const octs = [];
	for (let o = 0; o <= 8; o++) {
		for (let s = 0; s < 12; s++) {
			if (isNoteInRange(o, s)) { octs.push(o); break; }
		}
	}
	return octs;
});

// Global Octave controls
function canShiftOctave(hz, deltaOct) {
	const factor = Math.pow(2, deltaOct);
	const target = hz * factor;
	return target >= MIN_PAD_HZ && target <= MAX_PAD_HZ;
}

// Every pad an octave up or down (Pattern Tools' arrows, the Melody Maker, the phone's Octave)
function octaveShiftAllSkip(deltaOct) {
	const inst = synthInstrument.value;
	if (!inst) return;

	// Advance the global default so new pads keep tracking the octave.
	globalOctaveOffset.value += deltaOct;

	let moved = 0, skipped = 0;

	for (let i = 0; i < inst.pitches.length; i++) {
		const before = inst.pitches[i];
		if (canShiftOctave(before, deltaOct)) {
			inst.pitches[i] = before * Math.pow(2, deltaOct);
			moved++;
		} else {
			skipped++;
		}
	}
}

// Disable specific note buttons that would be out of range
function isNoteDisabled(semitone, octave) {
	return !isNoteInRange(octave, semitone);
}

function freqToMidi(f) { return Math.round(69 + 12 * Math.log2(f / A4)); }

// Pattern Tools' Move (PR 88): rotate the pattern one step (round the bar's end) or reverse it.
// Each pad's step, velocity, pitch, wave, repeats and noise move together; one undo step (the
// undo history records it like any change). The phone's Pads page has the same.
function movePattern(kind: MoveKind) {
	const inst = synthInstrument.value as any;
	if (!inst) return;
	for (const f of MOVED_LANE_FIELDS) {
		if (Array.isArray(inst[f])) inst[f] = moveList(inst[f], kind);
	}
	for (const f of LINKED_LANE_FIELDS) {
		if (Array.isArray(inst[f])) inst[f] = moveLinks(inst[f], kind);
	}
	noiseMask.value = moveList(noiseMask.value, kind) as boolean[];
	count('tool/move');
}

function onPatternOctaveShift(delta: number) {
	octaveShiftAllSkip(delta);
}

// The Melody Maker's key, whoever set it (a click, a project loading, undo). The pads only
// move when someone picks a key (onKeyChosen); loading or undoing brings its own pads.
function onKeyRootChange(root: typeof selectedKeyRoot.value) {
	selectedKeyRoot.value = root;
}

// Someone clicked a key on the Melody Maker's piano: the song moves to it. Stopped, at once, and the
// key plays; while playing, at the next bar's step 1 (the key blinks until then; Shift+click: at once),
// without the key's note, which would clash with the old key still playing (see BAR QUEUE).
// `at`: which one, as a MIDI note, from two octaves of piano: that far, up or down (item 102,
// src/lib/melody/keyPlace.ts). One octave has one key of each name: the shorter way round, as before
type Key = typeof selectedKeyRoot.value;
function onKeyChosen(root: Key, now = false, at?: number) {
	const audition = !isPlaying.value;
	if (root === selectedKeyRoot.value && (at == null || at === editKeyAt.value) && !now) {
		cancelQueued('key'); // back to the key it's in: nothing to wait for, and it plays
		moveToKey(root, true, at);
		return;
	}
	atNextBar('key', at == null ? root : `${root}@${at}`, () => moveToKey(root, audition, at), now);
}
// Every pattern's pads of the Synth or Bass, the pattern showing's as they're being edited
const slotPads = (m: 'rhythm' | 'bass'): (Pads | null)[] => patternSlots.value.map((slot, i) => (i !== currentSlot.value
	? (m === 'bass' ? bassOf(slot) : rhythmOf(slot)) : m === 'bass' ? bassLane : synthInstrument.value as Pads | undefined) ?? null);
const songHz = (m: 'rhythm' | 'bass') => songNotes(slotPads(m).filter((p) => p !== null));
const keyPlace = computed<KeyAt>(() => {
	const pc = NOTE_TO_SEMITONE[melodyUi.keyRoot] ?? 0, place = (m: 'rhythm' | 'bass') => placeOfKey(songHz(m), pc, KEY_HOME[m], melodyUi.keyAt?.[m]);
	return { rhythm: place('rhythm'), bass: place('bass') };
});
// The piano's: the instrument shown's notes in every pattern, its key's place, and whether that was picked
const editSongHz = computed(() => songHz(bassChosen.value ? 'bass' : 'rhythm'));
const editKeyAt = computed(() => keyPlace.value[bassChosen.value ? 'bass' : 'rhythm']);
const keyKept = computed(() => melodyUi.keyAt?.[bassChosen.value ? 'bass' : 'rhythm'] === editKeyAt.value);
const keyMovers = { rhythm: createKeyMover(MIN_PAD_HZ, MAX_PAD_HZ), bass: createKeyMover(BASS_MIN_HZ, BASS_MAX_HZ) };
function moveToKey(root: Key, audition: boolean, at?: number) {
	const inst = synthInstrument.value, shown = bassChosen.value ? 'bass' : 'rhythm', from = keyPlace.value;
	const semitones = at == null ? shortestInterval(selectedKeyRoot.value, root) : at - from[shown];
	if (inst && semitones) {
		// The key is the project's: every pattern moves, and Bass with the Synth
		const move = (m: 'rhythm' | 'bass') => {
			const pads = slotPads(m), to = keyMovers[m](pads.map((p) => p ?? { pitches: [], steps: [] }), semitones, at != null && m === shown);
			return { by: to.by, pitches: (i: number) => (was: number[]) => (pads[i] ? to.pitches[i] : was) };
		};
		const synth = move('rhythm'), low = move('bass'), now = currentSlot.value;
		inst.pitches = synth.pitches(now)(inst.pitches);
		bassLane.pitches = low.pitches(now)(bassLane.pitches);
		patternSlots.value = patternSlots.value.map((slot, i) => (i === now ? slot : mapSlotPitches(slot, synth.pitches(i), low.pitches(i))));
		melodyUi.keyAt = { rhythm: from.rhythm + synth.by, bass: from.bass + low.by };
	}
	selectedKeyRoot.value = root;
	melodyUi.keyRoot = root;
	if (inst && audition) auditionNote(at == null ? nearestRootHz(root, patternCenterHz(inst.pitches, inst.steps)) : midiToHz(keyPlace.value.rhythm));
}

// Someone picked a scale: each pad keeps its place in the scale (or goes to the nearest note
// of the new one); to "None", nothing moves
function onScaleChosen({ from, to }: { from: MelodyUi['keyScale']; to: MelodyUi['keyScale'] }) {
	const inst = synthInstrument.value;
	if (inst) inst.pitches = remapScale(inst.pitches, selectedKeyRoot.value, from, to, MIN_PAD_HZ, MAX_PAD_HZ);
	bassLane.pitches = remapScale(bassLane.pitches, selectedKeyRoot.value, from, to, BASS_MIN_HZ, BASS_MAX_HZ);
	mapOtherSlots((p) => remapScale(p, selectedKeyRoot.value, from, to, MIN_PAD_HZ, MAX_PAD_HZ),
		(p) => remapScale(p, selectedKeyRoot.value, from, to, BASS_MIN_HZ, BASS_MAX_HZ));
	melodyUi.keyScale = to;
}

// One note of the synth lane's sound, now, as a MIDI key would play it (not while the lane is
// muted). The click that asks for it lets audio start. opts: with the noise or not (a pad's
// noise switch), and as a pad's repeats (2–4 quick hits within a step at the tempo, as the
// sequencer plays them, ratchet.ts)
function auditionNote(hz: number, wave?: string, opts: { noise?: boolean; repeats?: number; repeatNotes?: string } = {}) {
	const inst = synthInstrument.value;
	if (!inst || inst.muted) return;
	const play = () => {
		startLfoIfNeeded();
		const step = 60 / tempo.value / 4;
		const hitHz = ratchetPitches(hz, opts.repeats ?? 1, opts.repeatNotes, repeatChord.value);
		ratchetHits(audioCtx.currentTime + 0.003, step, opts.repeats ?? 1).forEach((hit, k) => {
			playSynthNote(hitHz[k] ?? hz, Math.min(1, 0.8 * (inst.channelVolume ?? 1)), synthDecay.value, hit.time,
				wave ?? selectedWaveform.value, { addNoise: opts.noise ?? true, vel: 0.8, maxDuration: hit.maxDuration });
		});
	};
	if (audioCtx.state === 'running') play();
	else audioCtx.resume().then(play, () => { });
}

// A pad's note picked (its ⋮ settings, the phone's note picker): it plays as that pad does,
// on its wave, with its noise switch and its repeats, but only while stopped; while playing,
// the pattern plays it (a second note on top would clash)
function auditionPad(index: number, hz: number) {
	const inst = synthInstrument.value;
	if (!inst || index < 0 || isPlaying.value) return;
	auditionNote(hz, inst.waveforms?.[index] ?? selectedWaveform.value, {
		noise: noiseMask.value?.[index] ?? true,
		repeats: inst.ratchets?.[index] ?? 1,
		repeatNotes: inst.repeatNotes?.[index],
	});
}

// Pad pitch and volume sliders
const activeVolumePad = ref(null);
const activePitchPad = ref(null);

const synthDecay = computed(() => ampEnvDecayMs.value / 1000);

const pulseWidthTip = ref(false);

// VEL SWITCHES START
// The Filter card has a VEL switch (VelSwitch.vue) for the cutoff's amount above (Envelope's,
// Pitch's and Noise's went in PR 67: hard to hear; their amounts stay at 0). Turning it on shows
// what it does: if every step that's on is at full velocity (so the switch can't change anything
// yet), a note under it and a glow on Pattern Tools' Loudness. (Until PR 108 it also showed the
// big screen's filter view for a moment, softer steps dashed.)
type VelKey = 'cutoff';
const VEL_SWITCHES: Record<VelKey, { label: string; tip: string }> = {
	cutoff: { label: 'Velocity shapes Cutoff', tip: 'Softer steps are darker' },
};
const VEL_NOTE_MS = 3500;
const velNote = reactive<{ key: VelKey | null; text: string }>({ key: null, text: '' });
const loudnessNudge = ref(0);
let velNoteTimer: ReturnType<typeof setTimeout> | null = null;

function onVelSwitchedOn(key: VelKey) {
	const lit = steps.value.map((on, i) => (on ? velocities.value[i] ?? 1 : null)).filter((v) => v != null);
	if (lit.length && lit.every((v) => v >= 1)) {
		velNote.key = key;
		velNote.text = `Every step is at full velocity: try Peaks or Stairs, in ${phoneActive.value ? 'Edit' : 'Compose'}`;
		loudnessNudge.value++;
		if (velNoteTimer) clearTimeout(velNoteTimer);
		velNoteTimer = setTimeout(() => { velNote.key = null; velNote.text = ''; }, VEL_NOTE_MS);
	}
}
onBeforeUnmount(() => { if (velNoteTimer) clearTimeout(velNoteTimer); });
// VEL SWITCHES END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Noise START

// Visual swatch colors for each noise key (match NoiseModule’s swatch look)
const NOISE_HEX: Record<NoiseKey, string> = {
	brown: '#6a4b2f',
	pink: '#f5a3bd',
	white: '#ffffff',
	blue: '#7bbcff',
	violet: '#c7a4ff',
};

// tiny local util (unique name to avoid collisions)
function __mixHex(a: string, b: string, w: number) {
	const toRgb = (h: string) => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
	const pad = (n: number) => Math.round(n).toString(16).padStart(2, '0');
	const [ar, ag, ab] = toRgb(a.replace('#', ''));
	const [br, bg, bb] = toRgb(b.replace('#', ''));
	const r = ar + (br - ar) * w, g = ag + (bg - ag) * w, b2 = ab + (bb - ab) * w;
	return `#${pad(r)}${pad(g)}${pad(b2)}`;
};

// Given morph t (0..1), pick adjacent NOISE_STOPS and blend their hexes.
// Uses existing NOISE_STOPS and noise keys.
function noiseHexFromMorph(t: number) {
	t = Math.max(0, Math.min(1, t));
	let a = NOISE_STOPS[0], b = NOISE_STOPS[NOISE_STOPS.length - 1];
	for (let i = 0; i < NOISE_STOPS.length - 1; i++) {
		const s0 = NOISE_STOPS[i], s1 = NOISE_STOPS[i + 1];
		if (t >= s0.pos && t <= s1.pos) { a = s0; b = s1; break; }
	}
	const span = Math.max(1e-6, b.pos - a.pos);
	const w = (t - a.pos) / span;
	return __mixHex(NOISE_HEX[a.key], NOISE_HEX[b.key], w);
};

const noiseModuleStyle = computed(() => {
	const tint = noiseHexFromMorph(noiseColor.value);
	const alpha = 0.32;
	const fps = 14;
	const speed = 40;
	const pepperA = 0.20;
	const pepperScale = 6;
	return {
		'--noise-tint': tint,
		'--noise-alpha': String(alpha),
		'--noise-fps': String(fps),
		'--noise-speed': String(speed),
		// The grain drifts in steps, `fps` a second (item 54), as the pads' (SynthStepGrid.vue)
		'--noise-pan-steps': String(Math.max(1, Math.round((fps * 60) / speed))),
		'--pepper-alpha': String(pepperA),
		'--pepper-scale': String(pepperScale)
	} as Record<string, string>;
});


// The settings (noiseColor: a continuous morph 0..1, brown → violet) are the Rhythm machine's

// Noise END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Delay Start

const delayEnabled = ref(false);
const delaySync = ref(true);
// The TIME knob's note division; with sync on, the delay time follows it and the tempo
// (followDelaySync, just below). Starting values match the defaults in snapshot.ts.
const delayDivision = ref(DEFAULT_DELAY_DIVISION);
const delayTime = ref(DEFAULT_DELAY_TIME);
const delayFeedback = ref(0.3);
const delayMix = ref(0.3);
const delayToneHz = ref(5000);
const delayToneEnabled = ref(true);
const delayToneType = ref<'lowpass' | 'highpass'>('lowpass');
const delayPingPong = ref(false); // the PING PONG switch: echoes alternate left and right
followDelaySync({ tempo, division: delayDivision, sync: delaySync, time: delayTime });

//Delay END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Drive START

const driveEnabled = ref(false);
const driveType = ref('overdrive');
const driveAmount = ref(0.4);
const driveTone = ref(5000);
const driveMix = ref(0.5);
const driveCrush = ref(false); // the CRUSH switch: a bit crusher in the driven path

//Drive END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Reverb START
const reverbEnabled = ref(false);
const reverbMix = ref(0.18);
const reverbDecay = ref(1.4);

// 0 = dark, 1 = bright
const reverbTone = ref(0.6);      // normalized tone control
// REV: the reverb backwards, each swell SWELL long (src/audio/reverb/reverse.ts)
const reverbReverse = ref(false);
const reverbSwell = ref(DEFAULT_SWELL);

// Reverb END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Tape START

// The tape pedal, last in the chain (src/audio/tape.ts). Starting values match snapshot.ts.
const tapeEnabled = ref(false);
const tapeAge = ref(TAPE_DEFAULTS.age);       // 0..1: saturation, a duller top, hiss
const tapeWobble = ref(TAPE_DEFAULTS.wobble); // 0..1: wow and flutter
const tapeMode = ref<TapeMode>(TAPE_DEFAULTS.mode); // 'tape' | 'vinyl'
const tapePhone = ref(TAPE_DEFAULTS.phone); // PHONE: 300 Hz–3.4 kHz in mono (the plan's item 14)

// Tape END

// Pump (item 105, src/audio/pump.ts): everything but the drums dips on each kick. The song's: a Synth
// sound leaves it as it is
const pumpEnabled = ref(PUMP_DEFAULTS.enabled);
const pumpAmount = ref(PUMP_DEFAULTS.amount); // 0..1
const hasKick = computed(() => drums.rows[0].steps.some(Boolean)); // (nothing to dip on without one)

// -----------------------------------------------------------------------------------------------------------------------------------------

// Unison / Detune START


watch(unisonVoices, (v) => {
	const cap = unisonMaxVoices.value;
	let clamped = v;
	if (v < UNISON_VOICES_MIN) clamped = UNISON_VOICES_MIN;
	if (v > cap) clamped = cap;
	if (clamped !== v) unisonVoices.value = clamped;
});

watch(unisonMaxVoices, (cap) => {
	if (unisonVoices.value > cap) {
		unisonVoices.value = cap;
	}
});

// Unison / Detune END

// -----------------------------------------------------------------------------------------------------------------------------------------

// TEMPO Controls START

//  Tempo helpers (whole-number BPM only) 
const MIN_BPM = 20;
const MAX_BPM = 300;

function setTempoClamp(v: number) {
	// force integers, clamp to range
	tempo.value = Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(v)));
}

// Tap tempo (src/lib/tapTempo.ts): four taps on the beat set the tempo, each one after that
// updates it; a pause of 2 s starts again. On pointerdown, not click, so a tap lands when the
// finger does.
const tapTimes = ref<number[]>([]);
const tapCount = computed(() => tapTimes.value.length);
const tapLabel = computed(() => {
	const n = tapCount.value;
	return n > 0 && n < 4 ? `Tap tempo: ${4 - n} more` : 'Tap tempo: tap four times on the beat';
});
function onTap() {
	tapTimes.value = addTap(tapTimes.value, performance.now());
	const bpm = tapBpm(tapTimes.value, MIN_BPM, MAX_BPM);
	if (bpm != null) setTempoClamp(bpm);
	if (tapTimes.value.length === 4) count('tool/tap_tempo');
}

function nudgeTempo(delta: number) {
	setTempoClamp(tempo.value + delta);
}

// Hold-to-repeat on − and +: a step at once, then after a brief delay one every 60 ms; Enter and a
// screen reader's click step once (useHoldRepeat.ts, item 86)
const { hold: holdTempo } = useHoldRepeat((n) => (n ? 60 : 350));

// Guard: if something ever sets a non-integer, normalize it.
watch(tempo, (v) => {
	if (!Number.isInteger(v)) setTempoClamp(v);
});

// TEMPO Controls END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Export to wav file START

//  Export: state 
const isExporting = ref(false);

//  Export: computed StepSequencer state (pure data for offline render) 
const exportState = computed<StepSequencerState>(() => {
	const inst = synthInstrument.value!;
	const stepsCount = stepLength.value;

	const wf = (idx: number) =>
		(inst as any).waveforms?.[idx] ?? selectedWaveform.value;

	// The voice, as the live engine plays it (rhythmVoice: the LFO's rate is its division at
	// the tempo, unison's voices capped as on this screen)
	const voice = rhythmVoice(rhythm, tempo.value);

	return {
		bpm: tempo.value,
		stepsCount: stepsCount as 16 | 32,
		swing: swing.value,
		feel: feel.value,
		masterVolume: volume.value,
		channelVolume: inst.channelVolume,

		pattern: {
			// Rhythm while it's heard (not muted, nor silenced by another machine's solo)
			active: isHeard('rhythm') ? [...inst.steps] : inst.steps.map(() => false),
			velocities: [...inst.velocities],
			pitches: [
				...(inst.pitches ?? Array(stepsCount).fill(currentDefaultHz.value)),
			],
			waveforms: Array.from({ length: stepsCount }, (_, i) => wf(i)),
			ratchets: Array.from({ length: stepsCount }, (_, i) => inst.ratchets?.[i] ?? 1),
			repeatNotes: Array.from({ length: stepsCount }, (_, i) => inst.repeatNotes?.[i] ?? 'same'),
			accents: Array.from({ length: stepsCount }, (_, i) => !!inst.accents?.[i]),
			slides: Array.from({ length: stepsCount }, (_, i) => !!inst.slides?.[i]),
			every: fitEvery(inst.every, stepsCount),
			repeatChord: repeatChord.value,
		},

		synth: {
			...voice,
			noise: { ...voice.noise, mask: [...noiseMask.value] },
			sample: sample.value,
		},

		fx: {
			delay: {
				enabled: delayEnabled.value,
				sync: delaySync.value,
				time: delayTime.value,
				feedback: delayFeedback.value,
				mix: delayMix.value,
				toneEnabled: delayToneEnabled.value,
				toneHz: delayToneHz.value,
				toneType: delayToneType.value,
				pingPong: delayPingPong.value,
			},
			drive: {
				enabled: driveEnabled.value,
				type: "overdrive",
				amount: driveAmount.value,
				tone: driveTone.value,
				mix: driveMix.value,
				crush: driveCrush.value,
			},
			reverb: {
				enabled: reverbEnabled.value,
				mix: reverbMix.value,
				decay: reverbDecay.value,
				tone: reverbTone.value,
				reverse: reverbReverse.value,
				swell: reverbSwell.value,
			},
			tape: {
				enabled: tapeEnabled.value,
				age: tapeAge.value,
				wobble: tapeWobble.value,
				mode: tapeMode.value,
				phone: tapePhone.value,
			},
			pump: {
				enabled: pumpEnabled.value,
				amount: pumpAmount.value,
			},
		},

		// The Bass machine, unless it isn't heard (muted, or another's solo) or has no step on
		bass: !isHeard('bass') || !bassLane.steps.some(Boolean) ? undefined : {
			voice: bassVoice(bass),
			level: bassLane.level,
			pedals: bassLane.pedals,
			pattern: bassPatternOf(bassLane),
		},
		// The Drums machine, unless it's muted or has nothing to play
		drums: drumsExport(),
		// The Drift machine, unless it's muted or holds nothing
		drift: driftExport(),
		// The rail's mixer: how much of Rhythm goes through the pedals
		rhythmPedals: rhythmPedals.value,
		// The machines whose FX is off: dry, round every pedal
		dryMachines: { ...Object.fromEntries((['rhythm', 'bass', 'drums', 'drift'] as const).map((id) => [id, dry(id, machineMix)])) },
		kicks: pumpKicks(), // (Pump's)
		// Chop, while it changes the sound
		chop: chopActive(chop) ? { cut: chop.cut, fill: chop.fill, every: chop.every, depth: chop.depth } : undefined,
		// The ambient sounds of the pattern showing (item 82), unless an instrument is soloed
		ambience: ambienceExport(),
		// The master switch, while it's on
		master: masterEnabled.value ? { enabled: true } : undefined,

		sampleRate: audioCtx?.sampleRate || 48000,
		// Long enough for Drift's Release (and the reverb after it)
		tailSeconds: Math.max(5, drift.release * (stepsCount * 60 / tempo.value / 4) + 3),
	};
});

// The ambient sounds (item 82), with the chain each bar's (`bars`); silent, as live, while an
// instrument is soloed
function ambienceExport(bars?: AmbientSound[][]) {
	if (anySolo(machineMix.solo) || !(bars ? bars.some((l) => l.length) : ambientNow.value.length)) return undefined;
	return { ...ambience, sounds: [...ambientNow.value], bars };
}

// A Bass pattern's lists, copied
function bassPatternOf(t: { steps: boolean[]; velocities: number[]; pitches: number[]; accents: boolean[]; slides: boolean[]; ties: boolean[]; every?: DrumEvery[] }) {
	return {
		steps: [...t.steps], velocities: [...t.velocities], pitches: [...t.pitches],
		accents: [...t.accents], slides: [...t.slides], ties: [...t.ties], every: fitEvery(t.every, t.steps.length),
	};
}


// Export to wav file END

// -----------------------------------------------------------------------------------------------------------------------------------------

// LFO START

// The settings are the Rhythm machine's (lfoDepths: each target's depth as last set, the
// current target's is lfoDepth)

// A new target picked: the depth set for the old one is kept, and the new one's comes back
// (the first time, LFO_DEFAULT_DEPTH: a little, so the LFO doesn't seem to turn off). Before
// PR 65 the depth went to 0 on every change. One undo step, target and depth together.
function chooseLfoTarget(t: LfoTarget) {
	const from = lfoTarget.value;
	if (t === from) return;
	lfoDepths.value = { ...lfoDepths.value, [from]: lfoDepth.value };
	lfoTarget.value = t;
	lfoDepth.value = lfoDepths.value[t] ?? LFO_DEFAULT_DEPTH[t];
}

// Does anything play the pulse wave? (the LFO's PW target only affects pulse notes): the main
// wave (MIDI notes play it), or any step that's on, in an unmuted lane, set to Pulse
const pulseInUse = computed(() => {
	if (selectedWaveform.value === 'pulse') return true;
	const inst = synthInstrument.value as any;
	if (!inst || inst.muted) return false;
	return (inst.steps as boolean[]).some((on, i) => on && (inst.waveforms?.[i] ?? selectedWaveform.value) === 'pulse');
});


// Does anything use FM? (the LFO's FM target moves the FM card's Amount: nothing while FM is off)
const fmInUse = computed(() => fmEnabled.value && fmIndex.value > 0);

// The Depth knob's range for each target (src/audio/lfo.ts)
const lfoDepthMax = computed(() => LFO_DEPTH_MAX[lfoTarget.value] ?? 100);

// LFO END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Project settings START

// Every setting a project saves, grouped like a saved project (see ProjectState in
// src/lib/project/snapshot.ts). Saving and loading use it, and the live engine gets its groups.
const projectState: ProjectState = {
	ui: { currentTheme, stepLength, collapsibleState, seqOpen },
	transport: { volume, tempo, swing, feel },
	synth: {
		...rhythm,
		tuning: { selectedKeyRoot, globalOctaveOffset, currentDefaultHz },
	},
	fx: {
		delay: {
			enabled: delayEnabled,
			sync: delaySync,
			division: delayDivision,
			time: delayTime,
			feedback: delayFeedback,
			mix: delayMix,
			toneEnabled: delayToneEnabled,
			toneHz: delayToneHz,
			toneType: delayToneType,
			pingPong: delayPingPong,
		},
		drive: { enabled: driveEnabled, type: driveType, amount: driveAmount, tone: driveTone, mix: driveMix, crush: driveCrush },
		reverb: { enabled: reverbEnabled, mix: reverbMix, decay: reverbDecay, tone: reverbTone, reverse: reverbReverse, swell: reverbSwell },
		tape: { enabled: tapeEnabled, age: tapeAge, wobble: tapeWobble, mode: tapeMode, phone: tapePhone },
		pump: { enabled: pumpEnabled, amount: pumpAmount },
	},
	instruments,
	bass: { sound: bass, lane: bassLane },
	drums,
	drift,
	mixer: { rhythmPedals, mix: machineMix },
	chop,
	master: { enabled: masterEnabled },
	patterns: { slots: patternSlots, current: currentSlot, chain, chainOn, repeats: chainRepeats, style: songStyle, styleFlavor, rolled: rolledSong, songParts, chainChop, chainCrash, crash: songCrash, chainSweep, sweep: songSweep, own: ownSounds, songSound, ownAside, ambience: slotAmbience, solos: patternSolos },
	ambience,
	melody: melodyUi,
	selectedWaveform,
	setStepLength,
};

// Project settings END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Live sound engine START

// The AudioContext, effects graph, LFO, synth voices and sequencer clock live in
// src/audio/liveEngine.ts. It reads the settings above and follows their changes.
const {
	audioCtx,
	analyser,
	fineAnalyser,
	stereoScope,
	output,
	outputDelay,
	isPlaying,
	currentStep,
	playSynthNote,
	playBassNow,
	playDrumNow,
	playDrumSound,
	playCrashNow,
	playSweepNow,
	drummerState,
	playSampleNow,
	previewDriftBar,
	hearAmbient,
	driftBarNow,
	driftMotionNow,
	machineLevel,
	startLfoIfNeeded,
	togglePlay,
	hardStopSequencer,
	lfoNow,
	soundingRecently,
	barPosition,
	perf,
} = useLiveEngine({
	transport: projectState.transport,
	pattern: { lanes: instruments, stepLength, selectedWaveform, noiseMask, repeatChord },
	rhythm,
	bass: projectState.bass,
	drums,
	drift,
	driftPlateHz,
	// Following the patterns (item 53): the slot showing picks Drift's bar (A bar 1, B bar 2...)
	driftFollow: () => (drift.follow ? currentSlot.value : null),
	// Chop in the song (item 75): the bar the chain is on (after chainBar()), or null with the Chain off
	chopSong: () => chopSongNow.value,
	// The song's crash (item 79): whether the chain's bar (after chainBar()) starts with it
	crashSong: () => chainOn.value && crashSongBar(chain.value, chainCrash.value, { cell: chainCell.value, rep: chainRep.value }),
	// ...and whether the bar after it will (item 104: Backwards sounds before it), as chainBar() will have it
	crashNext: () => {
		const next = chainOn.value ? jumpChainPos(chain.value, chainRepeats.value, { cell: chainCell.value, rep: chainRep.value }, chainJump.value) : null;
		return !!next && crashSongBar(chain.value, chainCrash.value, next);
	},
	crash: songCrash,
	// The song's sweep (item 106): how many bars the next cell marked for it is from the chain's bar, and whether this is one's first
	sweepSong: () => {
		if (!chainOn.value || !chainSweep.value.some(Boolean)) return null;
		const at = { cell: chainCell.value, rep: chainRep.value };
		return { ahead: barsToMark(chain.value, chainRepeats.value, chainSweep.value, at, songSweep.bars, chainJump.value), lands: crashSongBar(chain.value, chainSweep.value, at) };
	},
	sweep: songSweep,
	// The drummer's fills lead out of a part of the song (item 106)
	phrase: () => drummerPhrase(),
	solo: () => soloNow(),
	// The ambient sounds (item 82): the pattern showing's, the one playing
	ambience,
	ambientSounds: () => ambientNow.value,
	rhythmPedals,
	mix: machineMix,
	chop,
	master: projectState.master,
	delay: projectState.fx.delay,
	drive: projectState.fx.drive,
	reverb: projectState.fx.reverb,
	tape: projectState.fx.tape,
	pump: projectState.fx.pump,
	onBarStart: (time: number) => { chainBar(); runQueued(); take.barStart(time); playBar.value++; soloBarStart(); },
});

// While playing, Drift's plates show the bar playing (item 59, the maintainer's 7: the bars lit
// it, the plates stayed on the bar picked). A bar picked while playing holds them there
// (`driftHold`, not saved) until Stop, or until the bar playing is picked again; so does Copy.
// Here, not in the DRIFT MACHINE section, as the engine's refs are made here.
const driftHold = ref(false);
watch(isPlaying, () => { driftHold.value = false; });
watch(driftBarNow, (b) => {
	if (isPlaying.value && !driftHold.value && b >= 0 && b < drift.length) driftPick.value = b;
});

// What the views in the cards read (cardViews.ts): the fine analyser, while anything sounds
// (playing, or a note in the last 1.5 s: MIDI, a preview)

const viewSource: ViewSource = markRaw({
	analyser: fineAnalyser,
	sampleRate: audioCtx.sampleRate,
	active: () => isPlaying.value || soundingRecently(1500),
});

// Where the song's bar is in the drummer's eight (item 106; null: a loop's, counted from Play)
const songPhraseList = computed(() => songPhrases(chain.value, chainRepeats.value, patternSolos.value));
function drummerPhrase(): number | null {
	return chainOn.value ? songPhraseList.value[chainBarAt(chain.value, chainRepeats.value, { cell: chainCell.value, rep: chainRep.value })] ?? null : null;
}
// The drum solo's bar (item 113), where the pattern showing has one: in the song its cell's, else counted from the
// bar its pattern came in; stopped, its first
const soloFrom = ref(0);
let soloSlot = -1;
function soloBarStart() {
	if (playBar.value === 0 || soloSlot !== currentSlot.value) { soloFrom.value = playBar.value; soloSlot = currentSlot.value; }
}
function soloNow(): SoloBar | null {
	const way = patternSolos.value[currentSlot.value];
	if (!way) return null;
	if (chainOn.value && chainCell.value >= 0) return { way, bar: soloBarIn(chainRepeats.value[chainCell.value] ?? 1, chainRep.value) };
	return { way, bar: Math.max(0, playBar.value - soloFrom.value) % SOLO_BARS };
}
// What the drummer's card shows (item 106, DrummerCard.vue): the bar playing, or the first
const drummerNow = reactive({
	state: drummerState,
	bar: computed(() => Math.max(0, playBar.value)),
	phrase: computed(() => (isPlaying.value && playBar.value >= 0 ? drummerPhrase() : null)),
	solo: computed(() => soloNow()),
	step: currentStep,
	swing, tempo,
});

// Live sound engine END

// -----------------------------------------------------------------------------------------------------------------------------------------

// LFO visualizer START

// Shows what the LFO is doing on the control it moves, without turning that control (so it can
// still be turned while the LFO runs): a dot and range arc on the Cutoff knob, the Pulse tile's
// bar, or a bar on the lit step pads. The arithmetic is in src/lib/lfoVisual.ts, the frame clock
// in src/composables/useLfoVisual.ts. `lfoView` is passed down as one object, so only the
// components that read it redraw every frame (not this one).
const lfoMoving = computed(() => lfoEnabled.value && lfoDepth.value > 0);
const { lfoPos } = useLfoVisual({ lfoNow, soundingRecently, active: lfoMoving });
const lfoAt = (target: string) => lfoMoving.value && lfoTarget.value === target;
const lfoView: LfoView = reactive({
	cutoff: computed(() => (lfoAt('filter') && filterEnabled.value && lfoPos.value != null
		? lfoCutoffAt(filterCutoff.value, lfoDepth.value, audioCtx.sampleRate, lfoPos.value) : null)),
	cutoffRange: computed(() => (lfoAt('filter') && filterEnabled.value
		? lfoCutoffSwing(filterCutoff.value, lfoDepth.value, audioCtx.sampleRate) : null)),
	// The Pulse target only moves pulse notes, so the tile rests while nothing plays Pulse
	pulseWidth: computed(() => (lfoAt('pwm') && pulseInUse.value && lfoPos.value != null
		? lfoPulseWidthAt(pulseWidth.value, lfoDepth.value, lfoPos.value) : null)),
	pulseRange: computed(() => (lfoAt('pwm') && pulseInUse.value ? lfoPulseWidthRange(pulseWidth.value, lfoDepth.value) : null)),
	bend: computed(() => (lfoAt('pitch') && lfoPos.value != null ? lfoBendAt(lfoDepth.value, lfoPos.value) : null)),
	bendRange: computed(() => (lfoAt('pitch') ? lfoBendRange(lfoDepth.value) : null)),
	fmAmount: computed(() => (lfoAt('fm') && fmInUse.value && lfoPos.value != null
		? lfoFmAmountAt(fmIndex.value, lfoDepth.value, lfoPos.value) : null)),
	fmAmountRange: computed(() => (lfoAt('fm') && fmInUse.value ? lfoFmAmountRange(fmIndex.value, lfoDepth.value) : null)),
	level: computed(() => (lfoAt('amp') && lfoPos.value != null
		? lfoLevelAt(volume.value, lfoDepth.value, lfoPos.value) : null)),
	levelRange: computed(() => (lfoAt('amp') ? lfoLevelRange(volume.value, lfoDepth.value) : null)),
});

// Drift's Motion (the plan's item 19): where it has the X/Y pad's dot now, for the pad (and the
// phone's) only; like lfoView, never read its fields here
const driftMotionView = useDriftMotion({ now: driftMotionNow, active: computed(() => isPlaying.value && drift.motionDepth > 0) });

// The installed app opens the main site in the browser (the logo's link)
const pwa = usePwa();

// LFO visualizer END

// -----------------------------------------------------------------------------------------------------------------------------------------

// MELODY MAKER'S PLAYHEAD START

// While playing, the Melody Maker's screen draws a line where the bar is and lights the note
// that sounds (PR 80). `playView` is passed down as one object, like `lfoView`: don't read its
// fields here. `noteSteps` is how long a note sounds, in steps at the tempo: Attack + Decay
// (the engine's naturalEnd), or Decay alone with the envelope off (its gate).
const playView = usePlayhead({ barPosition, isPlaying });
const noteSteps = computed(() => {
	const ms = envelopeEnabled.value ? ampEnvAttackMs.value + ampEnvDecayMs.value : ampEnvDecayMs.value;
	return (ms / 1000) / (60 / tempo.value / 4);
});

// MELODY MAKER'S PLAYHEAD END


// -----------------------------------------------------------------------------------------------------------------------------------------

// Web MIDI (live keyboard input) START

// Device access and note input live in src/composables/useMidiInput.ts, the toolbar in
// MidiToolbar.vue. This decides what a MIDI note plays: the synth lane's sound at the note's
// pitch, with the global waveform, scaled by velocity and the synth channel volume. A
// controller's knobs (control changes) go to MIDI learn (src/composables/useMidiLearn.ts),
// which turns the knobs they're linked to.
const midi = useMidiInput({
	audioCtx,
	onControlChange: useMidiLearn().handleControlChange,
	noteToPlay(note, velocity) {
		const freq = midiToFreq(note);
		const decayTime = synthDecay.value; // seconds, as for sequencer notes
		const wf = selectedWaveform.value;

		// With Bass chosen, the keys play Bass (one note at a time), unless it's muted
		if (bassChosen.value) {
			if (bassLane.muted) return null;
			return () => playBassNow(freq, velocity);
		}

		// Only if the synth lane exists and isn't muted
		const inst = synthInstrument.value;
		if (!inst || inst.muted) return null;

		const chanVol = inst.channelVolume ?? 1;
		const amp = Math.min(1, velocity * chanVol);

		// Play "now" (slightly ahead to avoid a tiny click)
		return () => {
			startLfoIfNeeded();
			playSynthNote(freq, amp, decayTime, audioCtx.currentTime + 0.003, wf, {
				addNoise: true,
				vel: velocity, // the key's velocity also goes through velocity routing
			});
		};
	},
});

// Web MIDI (live keyboard input) END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Pad Settings START

function setPadHz(hz) {
	const inst = instruments.value.find(i => i.name === padSettings.name);
	if (!inst) return;
	const clamped = Math.max(MIN_PAD_HZ, Math.min(MAX_PAD_HZ, hz));
	inst.pitches[padSettings.index] = clamped;
}

// Pad Settings END

// -----------------------------------------------------------------------------------------------------------------------------------------

// Space Bar play/stop controls BEGIN

function isTypingTarget(el: EventTarget | null): boolean {
	const t = el as HTMLElement | null;
	if (!t) return false;
	return !!t.closest('input, textarea, select, [contenteditable], [contenteditable="true"]');
}

function onGlobalKeydown(e: KeyboardEvent) {
	// Ctrl/Cmd+Z undo; Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y redo. A text box keeps its own undo.
	const key = e.key.toLowerCase();
	if ((e.ctrlKey || e.metaKey) && !e.altKey && (key === 'z' || key === 'y')) {
		if (isTypingTarget(e.target)) return;
		e.preventDefault();
		if (key === 'y' || e.shiftKey) redo(); else undo();
		return;
	}

	const isSpace = e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar';
	if (!isSpace) return;

	if (e.repeat) {
		e.preventDefault();
		return;
	}
	const el = e.target as HTMLElement | null;

	// If typing, ignore
	if (isTypingTarget(el)) return;

	const onButton = el?.closest('button, [role="button"]');
	if (onButton) {
		e.preventDefault();
		e.stopPropagation();
		togglePlay();
		return;
	}

	e.preventDefault();
	togglePlay();
}

function onGlobalKeyup(e: KeyboardEvent) {
	const isSpace = e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar';
	if (!isSpace) return;
	const el = e.target as HTMLElement | null;
	if (el?.closest('button, [role="button"]')) {
		e.preventDefault();
		e.stopPropagation();
	}
}

// Space Bar play/stop controls END

// -----------------------------------------------------------------------------------------------------------------------------------------

const displayHz = computed(() =>
	(Math.round(currentPadHz.value * 100) / 100).toFixed(2)
);


// -----------------------------------------------------------------------------------------------------------------------------------------

// The counter (docs/conventions.md, "Analytics"): a visit that played, and each machine it heard
// with something to play, as the rail names them
const COUNT_NAMES: Record<MachineId, string> = { rhythm: 'synth', bass: 'bass', drums: 'drums', drift: 'drift' };
function countPlay() {
	count('play');
	const r = synthInstrument.value;
	const has: Record<MachineId, boolean> = {
		rhythm: !!r?.steps.some(Boolean),
		bass: bassLane.steps.some(Boolean),
		drums: drums.rows.some((row, k) => !drums.slots[k]?.muted && row.steps.some(Boolean)),
		drift: driftHasNotes(drift.chords, drift.length),
	};
	for (const id of Object.keys(COUNT_NAMES) as MachineId[]) if (has[id] && isHeard(id)) count(`machine/${COUNT_NAMES[id]}`);
}

function onPlayClick() {
	if (!isPlaying.value) countPlay();

	if (isPlaying.value) runQueued(); // stopping: what was waiting for the bar happens now
	togglePlay();
}
// Nothing to play (item 85): no step on in any pattern, no chord and no ambient sound. Play starts all
// the same, so a pad tapped is heard, and a notice says what to do (ShareNotice.vue); a phone held
// upright has no Play key then (PhoneHint.vue, through App.vue)
const nothingToPlay = computed(() => !slotView.value.some((s) => s.filled) && !driftHasNotes(drift.chords, drift.length)
	&& !slotAmbience.value.some((sounds) => sounds?.length) && !(drums.drummer.on && patternSolos.value.some(Boolean)));
defineExpose({ isPlaying, nothingToPlay, play: onPlayClick });
// The share notice's Play: the tap that lets audio start (only starts, never stops)
function onSharePlay() {
	if (!isPlaying.value) onPlayClick();
}
const projectControls = ref<InstanceType<typeof ProjectControls> | null>(null); // (its Save)
// RECORD A TAKE START

// REC (TransportKeys.vue) arms a take; it starts with Play, or at the next bar while playing
// (onBarStart), and Stop ends it once the tail has faded (src/composables/useTakeRecorder.ts,
// src/audio/take.ts). The take is what was heard, as a 32-bit float WAV, downloaded as
// "Project_120bpm_Amin_take1.wav". Play and REC sit in the rail from 1200 px, in the transport
// card under it.
const wideLayout = useMediaQuery('(min-width: 1200px)');
const smallLayout = useMediaQuery('(max-width: 719.98px)');
const styleList = ref(false); // Roll a song's style list, open over the pads
let takeCount = 0;
const takeSaved = ref('');
const take = useTakeRecorder({
	audioCtx, output, outputDelay, isPlaying,
	onTake: (wav, seconds) => {
		takeCount++;
		const name = takeName({ project: project.name || 'Untitled', bpm: tempo.value, key: keyLabel(melodyUi.keyRoot, melodyUi.keyScale) }, takeCount);
		downloadFile(name, wav, 'audio/wav');
		takeSaved.value = `Take saved: ${name}`;
		setTimeout(() => { takeSaved.value = ''; }, 4000);
		count('export/take');
	},
});
// For screen readers: what the take is doing
watch(() => takeSaved.value || ({ off: '', armed: 'Recording armed', recording: 'Recording', finishing: 'Finishing the take' } as const)[take.state.value],
	(words) => { if (words) say(words); });

// RECORD A TAKE END

// EXPORT AUDIO START

// File → Export audio…: the dialog (ExportDialog.vue) picks the files, exportFiles.ts renders
// them, and they download as one file or one .zip. The dialog starts from the last export's
// choices (in memory only, not saved); File → New puts back the defaults
// (resetUiToFactoryDefaults)
const exportOpen = ref(false);
// Whether it has been opened: it's fetched then, and kept
const exportUsed = ref(false);
// The About panel (item 56, AboutPanel.vue); whether it has been opened: it's fetched then (its
// watch on `open` runs as it mounts, open), and kept
const aboutOpen = ref(false);
const aboutUsed = ref(false);
watch(aboutOpen, (open) => { if (open) aboutUsed.value = true; }, { flush: 'sync' });
// The guitar helper (item 98, GuitarHelper.vue), fetched when it's first opened as well; where the song
// is, for it (refs, so only it redraws each step)
const guitarOpen = ref(false);
const guitarUsed = ref(false);
watch(guitarOpen, (open) => { if (open) guitarUsed.value = true; }, { flush: 'sync' });
// The quick tour's next thing: the small views' page and the Full view's part it's on; the Melody Maker
// (`notes`) writes for the Synth or Bass
function tourGo(page: string, part: PartId | '', notes: boolean) {
	if (notes && (drumsChosen.value || driftChosen.value)) machine.value = 'rhythm';
	phoneCtx.pageAsked = { page };
	if (!part) return;
	if (cables.value) frontsAtOnce();
	songOpen.value = part === 'song';
	if (part !== 'song') activeTab.value = part;
}
// The About panel's Show me: the tour again (useTour.ts), over the fronts and the small views' Pads page
async function tourAgain() {
	aboutOpen.value = false;
	tour.value = ''; // (from its start, if it was on)
	guitarOpen.value = false; // (its window over what the tour shows)
	if (cables.value) frontsAtOnce();
	phoneCtx.pageAsked = { page: 'play' };
	count('tour/again');
	await nextTick();
	tour.value = 'again';
}
const exportOptions = reactive<ExportOptions>({ ...DEFAULT_EXPORT_OPTIONS, oneShotHz: 220 });
const exportProgress = ref<ExportProgress | null>(null);
let exportStop: AbortController | null = null; // the one under way (Cancel)

// The one-shot's notes: the pads' range, each "A3 (220 Hz)"
const oneShotNotes = computed(() => notesInRange(MIN_PAD_HZ, MAX_PAD_HZ).map((n) => {
	const hz = midiToHz(n);
	return { hz, label: `${nearestNote(hz)} (${Math.round(hz)} Hz)` };
}));

// Which pedal stems would have sound in them
// After how many bars the LFO's cycle starts again on a bar line, for the Export dialog's loop
// lengths; 0 while it moves nothing, or with RETRIG (each note starts its own, so any loop fits)
const exportLfoBars = computed(() => (lfoEnabled.value && lfoDepth.value > 0 && !lfoRetrigger.value)
	? lfoAlignBars(lfoDivision.value) : 0);

// The other machines that play, each a machine stem
const exportMachines = computed(() => (['bass', 'drums', 'drift'] as const).filter((m) => !!exportState.value[m]));

// (with each pattern's own pedals, item 73: in any of the song's)
const exportPedalSets = computed(() => [readPedals(projectState), ...(exportChain.value?.sounds ?? []).map((x) => x.pedals)]);
const exportEffectsOn = computed(() => ({
	delay: exportPedalSets.value.some((p) => p.delay.enabled && p.delay.mix > 0),
	reverb: exportPedalSets.value.some((p) => p.reverb.enabled && p.reverb.mix > 0),
	noise: noiseEnabled.value && noiseAmount.value > 0,
	tape: exportPedalSets.value.some((p) => p.tape.enabled && p.tape.age > 0),
}));
// The overdrive or lo-fi pedal on: they bend the sum, so the stems add up to the mix nearly
const exportBending = computed(() => exportPedalSets.value.some((p) => p.drive.enabled || p.tape.enabled));

// A pattern's pedals for the export (as exportState's `fx`)
function exportFx(p: Pedals): StepSequencerState['fx'] {
	const { division: _, ...delay } = p.delay;
	return { delay, drive: { ...p.drive, type: 'overdrive' }, reverb: { ...p.reverb }, tape: { ...p.tape }, pump: { ...p.pump } };
}

// The chain for the Export dialog (PR 111): each bar's pattern, in order (the slot showing from
// the lane; a slot never used is an empty bar), with its own waves and noise (item 13), Drift's
// Pulse (item 40) and the key's chord; a cell repeated ×2–×8 (item 53) is as many bars. And its
// cells as words ("A×4 B C×2"), its bars, and each bar's slot
const exportChain = computed(() => {
	const lane = synthInstrument.value;
	if (!lane || !chainUsable.value) return null;
	const n = stepLength.value;
	const used = [...new Set(chain.value.filter((c): c is number => c != null))];
	const rhythmOfSlot = (slotIdx: number) => {
		const t = rhythmOf(slotIdx === currentSlot.value ? slotFromLane(lane, laneHz(), null, null, noiseMask.value) : patternSlots.value[slotIdx])
			?? emptyRhythm(n, laneHz(), selectedWaveform.value);
		return {
			active: isHeard('rhythm') ? [...t.steps] : t.steps.map(() => false), velocities: [...t.velocities], pitches: [...t.pitches],
			waveforms: Array.from({ length: n }, (_, i) => t.waveforms?.[i] ?? selectedWaveform.value),
			noise: Array.from({ length: n }, (_, i) => t.noise?.[i] ?? true),
			ratchets: [...t.ratchets], repeatNotes: [...t.repeatNotes], repeatChord: repeatChord.value,
			accents: [...t.accents], slides: [...t.slides], every: fitEvery(t.every, n),
		};
	};
	// Each slot's once, then a bar each (the same objects for a slot's bars)
	const bySlot = new Map(used.map((slotIdx) => [slotIdx, {
		pattern: rhythmOfSlot(slotIdx),
		bass: bassPatternOf(slotIdx === currentSlot.value ? bassLane : bassOf(patternSlots.value[slotIdx]) ?? emptyBass(n, bassHz())),
		drums: slotIdx === currentSlot.value ? drums.rows.map(copyDrumRow) : drumRowsOf(patternSlots.value[slotIdx], n),
		// Drift's Pulse, each cell's own (the plan's item 40)
		pulse: slotIdx === currentSlot.value ? { pulseMode: drift.pulseMode, pulseDepth: drift.pulseDepth }
			: driftPulseOf(patternSlots.value[slotIdx], drift.pulseDepth),
	}]));
	const barSlots = chainBarSlots(chain.value, chainRepeats.value);
	const bars = barSlots.map((slotIdx) => bySlot.get(slotIdx)!);
	// Each pattern's own pedals and mix, or the song's (item 73): only once one has its own
	const own = ownNow(projectState);
	const sounds = anyOwn(own) ? used.map((slotIdx) => ({ slotIdx, ...patternSound(projectState, slotIdx) })) : null;
	const soundOf = new Map(sounds?.map((x) => [x.slotIdx, { fx: exportFx(x.pedals), mix: x.mix }]) ?? []);
	return {
		sounds, barSounds: sounds ? barSlots.map((slotIdx) => soundOf.get(slotIdx)!) : undefined,
		patterns: bars.map((b) => b.pattern), bassPatterns: bars.map((b) => b.bass), drumRows: bars.map((b) => b.drums),
		pulses: bars.map((b) => b.pulse), barSlots,
		ambience: barSlots.map((slotIdx) => [...(slotAmbience.value[slotIdx] ?? [])]),
		bars: barSlots.length,
		// Chop in the song (item 75): each bar, whether Chop plays and whether it ends a change
		chopSong: chopSongBars(chain.value, chainRepeats.value, chainChop.value),
		// The song's crash (item 79): each bar, whether it starts with it
		crashSong: crashSongBars(chain.value, chainRepeats.value, chainCrash.value),
		// The song's sweep (item 106): each bar, how far the next marked cell is, round the end in a loop; and the drummer's eights
		sweepSong: sweepSongBars(chain.value, chainRepeats.value, chainSweep.value, songSweep.bars, exportOptions.ending === 'loop'),
		phrases: songPhrases(chain.value, chainRepeats.value, patternSolos.value),
		solos: soloSongBars(chain.value, chainRepeats.value, patternSolos.value),
	};
});

function openExportDialog() {
	// The chain when it plays in the app (Chain on), else the pattern showing
	const play = chainOn.value && exportChain.value ? 'chain' : 'pattern';
	if (play !== exportOptions.play) exportOptions.ending = endingFor(play);
	exportOptions.play = play;
	// The one-shot starts on the key's root in the pads' octave (A3 unless the key or octave
	// changed), as an exact note of the list
	exportOptions.oneShotHz = midiToHz(midiNoteOf(currentDefaultHz.value));
	exportUsed.value = true;
	exportOpen.value = true;
}

async function runExport(options: ExportOptions) {
	if (!synthInstrument.value || isExporting.value) return;
	// The next export starts from these choices (from phone mode's shorter dialog, only its bars
	// and ending, so the desktop's file choices stay as they were)
	Object.assign(exportOptions, phoneActive.value ? { play: options.play, bars: options.bars, ending: options.ending } : options);
	isExporting.value = true;
	const { signal } = exportStop = new AbortController();
	say('Exporting…');
	try {
		const chainNow = options.play === 'chain' ? exportChain.value : null;
		// With the chain, Bass plays each cell's pattern too
		const bassChain = chainNow && isHeard('bass') && chainNow.bassPatterns.some((p) => p.steps.some(Boolean))
			? { voice: bassVoice(bass), level: bassLane.level, pedals: bassLane.pedals, pattern: chainNow.bassPatterns[0], barPatterns: chainNow.bassPatterns }
			: undefined;
		await loadDrumKit().then((k) => { drumKit.value = k; }).catch(() => { });
		await renderMadeHits().catch(() => { });
		// (without its kit, offline before its first time, the slots play, as live)
		const takes = drums.drummer.on ? await import('../audio/drummerKit').then((m) => m.loadDrummerKit(drums.drummer.kit, audioCtx.sampleRate)).catch(() => null) : null;
		const drumsNow = chainNow ? drumsExport(chainNow.drumRows, chainNow.crashSong, chainNow.sweepSong, chainNow.phrases, chainNow.solos) : drumsExport();
		const files = await (await exportEngine()).buildExportFiles({ ...exportState.value, barPatterns: chainNow?.patterns, chopSong: chainNow?.chopSong,
			barSounds: chainNow?.barSounds, ambience: ambienceExport(chainNow?.ambience),
			bass: chainNow ? bassChain : exportState.value.bass, kicks: pumpKicks(chainNow?.drumRows),
			drums: drumsNow?.drummer ? { ...drumsNow, drummer: { ...drumsNow.drummer, takes } } : drumsNow,
			drift: chainNow ? driftExport(chainNow.drumRows, chainNow.pulses, chainNow.barSlots) : exportState.value.drift }, options, {
			project: project.name || 'Untitled',
			key: keyLabel(melodyUi.keyRoot, melodyUi.keyScale),
			oneShotWave: selectedWaveform.value,
			noteName: (hz) => nearestNote(hz),
		}, { progress: (at) => { exportProgress.value = at; }, signal });
		if (!files.length) return;
		const { zip } = exportNames({
			project: project.name || 'Untitled', bpm: tempo.value,
			key: keyLabel(melodyUi.keyRoot, melodyUi.keyScale), bars: chainNow ? chainNow.bars : options.bars,
			ending: options.ending, chain: !!chainNow,
		});
		if (files.length === 1) downloadFile(files[0].name, files[0].data, files[0].type);
		else downloadFile(zip, zipFiles(files), 'application/zip');
		say(`Exported ${files.length === 1 ? files[0].name : zip}`);
		exportOpen.value = false;
		// Each kind of file made, and whether it was the whole song
		if (options.mix) count('export/mix');
		if (options.stems) count('export/stems');
		if (options.midi) count('export/midi');
		if (options.oneShot) count('export/one_shot');
		if (chainNow) count('export/song');
	} catch (err) {
		if (signal.aborted) return say('Export cancelled');
		console.error('Export failed:', err);
		alert('The export couldn’t be made. Your song is as it was. If it’s a long one, close other tabs and try again, or export fewer files at a time.');
	} finally {
		isExporting.value = false;
		exportProgress.value = null;
	}
}

// EXPORT AUDIO END

function toggleMute(instrumentName) {
	const inst = instruments.value.find(i => i.name === instrumentName);
	if (inst) inst.muted = !inst.muted;
}

// -----------------------------------------------------------------------------------------------------------------------------------------

// SAVING BEGIN

// Turning settings into a project snapshot and back, and factory defaults, are in
// src/lib/project/snapshot.ts; keeping them in step with the project store (and File → New)
// is in src/composables/useProjectSync.ts.

// File → New: every saved setting back to its factory default, plus the parts of the screen
// that aren't saved
function resetUiToFactoryDefaults() {
	cancelQueued();
	copyArmed.value = false;
	hardStopSequencer();

	resetToFactoryDefaults(projectState);


	// Close any open menus/popovers, and put the Repeats brush down (and the Drums' brushes)
	fxAdvanced.open = false;
	stepsAdvanced.open = false;
	repeatBrush.value = null;
	drumBrush.value = null;
	drumStepPop.open = false;
	closeOverlays?.();

	// The Export audio dialog starts from its defaults again (it keeps the last export's
	// choices otherwise, also when another project is opened)
	exportOpen.value = false;
	Object.assign(exportOptions, DEFAULT_EXPORT_OPTIONS);

	// Force-reset components that hold local state (e.g., Melody Maker)
	resetNonce.value++;
}

const { project } = useProjectSync({
	settings: projectState,
	buildSnapshot: () => buildSnapshot(projectState),
	applySnapshot: (s) => applySnapshot(projectState, s),
	resetUiToFactoryDefaults,
	startFirstVisit,
});

// Undo/redo of settings changes (Ctrl/Cmd+Z and the buttons in ProjectControls); see
// src/composables/useUndoHistory.ts
const history = useUndoHistory({
	buildSnapshot: () => buildSnapshot(projectState),
	applySnapshot: (s) => applySnapshot(projectState, s),
});
const { canUndo, canRedo } = history;
// A change still waiting for the bar is thrown away: undo goes back from what's playing
function undo() { cancelQueued(); if (canUndo.value) say('Undone'); history.undo(); }
function redo() { cancelQueued(); if (canRedo.value) say('Redone'); history.redo(); }
// Opening or importing a project: nothing from the last one waits for its bar
// Counts the projects opened (the rail's spectrogram starts again with each). Save a copy… keeps both
const projectShown = ref(0);
watch(() => project.projectId, () => { if (!project.isContinued) { cancelQueued(); projectShown.value++; } });

// SAVING END

// -----------------------------------------------------------------------------------------------------------------------------------------

// PRESETS START

// Built-in presets (src/lib/presets/): a click sets the sound (synth, effects, the main wave
// and every pad's), never the pattern. It's one undo step, as any change is
// (useUndoHistory records once the settings have settled).
//
// The button of the preset the sound matches is lit, as soon as it's clicked. Its sound is
// noted once the panels have followed it (they may round a value), and compared with the
// project store's copy, so turning any sound knob afterwards unlights it, and undoing back to
// it lights it again. A preset not clicked yet on this page has no sound noted, so an opened
// project that happens to match it lights nothing.
const presetKeys = reactive<Record<string, string>>({});
const choosingPreset = ref<string | null>(null);
const synthKeys = computed(() => soundKeys(project.data)); // as any pattern of the song plays it
const activePresetId = computed<string | null>(() => choosingPreset.value
	?? PRESETS.find(p => synthKeys.value.includes(presetKeys[p.id]))?.id ?? null);

async function choosePreset(id: string, track = true) {
	const preset = PRESETS.find(p => p.id === id);
	if (!preset) return;
	applyPreset(projectState, preset);
	choosingPreset.value = id;
	if (track) count('preset/synth_sound');
	// Let the panels follow (props, their watchers and what they emit back), as undo does
	await nextTick();
	await nextTick();
	project.flushPending();
	presetKeys[id] = soundKey(project.data);
	if (choosingPreset.value === id) choosingPreset.value = null;
}

// The dice: a new sound from random settings (src/lib/presets/random.ts), applied like a
// preset. Nothing lights up; undo goes back to the sound before.
// About one roll in four (item 59, `MIXED_WAVES_CHANCE`) also rolls the pads' waves, as the
// Random tile does (the waves ticked, the pattern showing): until then the dice always put one
// wave on every pad, so a mix only ever came from the tile.
// In a style (item 64, see STYLES), a sound in its flavour: one wave on every pad.
function rollRandomSound(track = true) {
	inStyle(() => {
		const rc = styleRecipe('synth');
		if (rc) applyPreset(projectState, R().styleSynthSound(rc.synth, Math.random));
		else {
			applyPreset(projectState, randomPreset());
			if (randomPoolArray.value.length > 1 && Math.random() < MIXED_WAVES_CHANCE) applyRandomWaves();
		}
		if (track) count('dice/synth_sound');
	});
}

// Built-in patterns (src/lib/patterns/), beside Sounds: a click sets the synth lane's pattern
// (steps, velocities, pitches from the key's root, repeats), never the sound. One undo step.
// Its button is lit while the pattern matches, the same way as a preset's.
const patternKeys = reactive<Record<string, string>>({});
const choosingPattern = ref<string | null>(null);
const activePatternId = computed<string | null>(() => {
	if (choosingPattern.value) return choosingPattern.value;
	const key = patternKey(project.data);
	if (!key) return null;
	return PATTERNS.find(p => patternKeys[p.id] === key)?.id ?? null;
});

// A pattern changes at once, playing or not (the maintainer's call after PR 55: a key waits
// for the bar, a pattern doesn't)
async function choosePattern(id: string, track = true) {
	const pattern = PATTERNS.find(p => p.id === id);
	if (!pattern) return;
	if (track) count('preset/synth_pattern');
	applyPattern(projectState, pattern, { min: MIN_PAD_HZ, max: MAX_PAD_HZ });
	choosingPattern.value = id;
	await nextTick();
	await nextTick();
	project.flushPending();
	patternKeys[id] = patternKey(project.data);
	if (choosingPattern.value === id) choosingPattern.value = null;
}

// The Patterns dice: a new pattern from random choices (src/lib/patterns/random.ts), applied
// like a built-in one. Nothing lights up; undo goes back to the pattern before. In a style, one in
// its flavour (item 64).
function rollRandomPattern(track = true) {
	inStyle(() => {
		const rc = styleRecipe('synth');
		applyPattern(projectState, rc ? R().styleSynthPattern(rc.synthPattern, melodyUi.keyScale as KeyScale, Math.random, tempo.value) : randomPattern(),
			{ min: MIN_PAD_HZ, max: MAX_PAD_HZ });
		if (track) count('dice/synth_pattern');
	});
}

// The Bass machine's Sounds and Patterns (PR 117; src/lib/machines/bassPresets.ts): while Bass
// is chosen the boxes are its. A sound sets Bass's sound from its factory sound up; a pattern
// Bass's pattern, from the key's root in its octave. One undo step each. A button is lit while
// Bass's sound or pattern is exactly the preset's (Bass's knobs don't round what they're given).
const activeBassSoundId = computed<string | null>(() => {
	const key = bassSoundKey(bassVoice(bass));
	return BASS_SOUNDS.find((p) => bassSoundKey(bassSoundOf(p.sound)) === key)?.id ?? null;
});
const activeBassPatternId = computed<string | null>(() => {
	const key = bassPatternKey(bassLane);
	return BASS_PATTERNS.find((p) => bassPatternKey(bassPatternFrom(p.steps, bassHz())) === key)?.id ?? null;
});
function applyBassVoice(v: ReturnType<typeof bassSoundOf>) {
	applyBassSound(bass, v);
}
function chooseBassSound(id: string) {
	const p = BASS_SOUNDS.find((x) => x.id === id);
	if (!p) return;
	applyBassVoice(bassSoundOf(p.sound));
	count('preset/bass_sound');
}
function rollBassSound(track = true) {
	inStyle(() => {
		const rc = styleRecipe('bass');
		applyBassVoice(rc?.bass ? R().styleBassSound(rc.bass, Math.random) : randomBassSound());
		if (track) count('dice/bass_sound');
	});
}
// A line in a style, as loud as its flavour's (roll.ts's evenHeld)
const rolledBass = (rc: BassRecipe, scale: KeyScale, r = Math.random) => R().evenHeld(R().styleBassPattern(rc, scale, r), bassVoice(bass), tempo.value);
function applyBassSteps(steps: BassStep[], trimmed = false) {
	Object.assign(bassLane, bassPatternFrom(steps, bassHz(), stepLength.value, trimmed));
}
function chooseBassPattern(id: string) {
	const p = BASS_PATTERNS.find((x) => x.id === id);
	if (!p) return;
	applyBassSteps(p.steps);
	count('preset/bass_pattern');
}
function rollBassPattern(track = true) {
	inStyle(() => {
		const rc = styleRecipe('bass');
		applyBassSteps(rc?.bass ? another(() => rolledBass(rc.bass!, melodyUi.keyScale as KeyScale),
			(x) => bassPatternKey(bassPatternFrom(x, bassHz(), stepLength.value, true)), bassPatternKey(bassLane)) : randomBassPattern(), !!rc?.bass);
		if (track) count('dice/bass_pattern');
	});
}

// The Drums machine's kits and patterns (the plan's item 5, part 2;
// src/lib/machines/drumPresets.ts): while Drums is chosen the boxes are its. A kit sets the
// four slots' sounds, Tune, Decay and Level (not their mutes, not the kept sounds); a pattern
// the four rows. One undo step each. A button is lit while the slots or rows are exactly its.
const activeDrumKitId = computed<string | null>(() => {
	const key = drumKitKey(drums.slots);
	return DRUM_KITS.find((p) => drumKitKey(kitSlots(p, drums.slots)) === key)?.id ?? null;
});
const activeDrumPatternId = computed<string | null>(() => {
	const key = drumRowsKey(drums.rows);
	return DRUM_PATTERNS.find((p) => drumRowsKey(drumRowsFrom(drumPatternRows(p.id, p.rows), stepLength.value)) === key)?.id ?? null;
});
// A pattern's rows; Follow's from Bass's pattern as it is now (followBass())
function drumPatternRows(id: string, rows: DrumHit[][]): DrumHit[][] {
	return id === 'follow' ? followBass(bassLane, stepLength.value) : rows;
}
function chooseDrumKit(id: string) {
	const p = DRUM_KITS.find((x) => x.id === id);
	if (!p) return;
	drums.slots = kitSlots(p, drums.slots);
	count('preset/drums_kit');
}
// While the drummer plays (item 106) they're its styles: each sets its knobs and its tuning
const DRUMMER_PRESETS = DRUMMER_STYLES.map((id) => ({ id, label: STYLE_KNOBS[id].name, description: STYLE_KNOBS[id].description }));
function chooseDrummerStyle(id: string) {
	setDrummerStyle(drums.drummer, id as DrummerStyle);
	count('preset/drummer');
}
function rollDrummer() {
	const others = DRUMMER_STYLES.filter((x) => x !== drums.drummer.style), near = (v: number) => Math.round(20 * Math.min(1, Math.max(0, v + (Math.random() - 0.5) * 0.4))) / 20;
	setDrummerStyle(drums.drummer, others[Math.floor(Math.random() * others.length)]!);
	Object.assign(drums.drummer, { busy: near(drums.drummer.busy), room: near(drums.drummer.room), grit: near(drums.drummer.grit) });
	count('dice/drummer');
}
function setDrummerOn(on: boolean) {
	if (on === drums.drummer.on) return;
	drums.drummer.on = on;
	if (on) count('tool/drummer');
	say(on ? 'The drummer plays your pattern' : 'The machine plays your pattern');
}
function rollDrumKit(track = true) {
	inStyle(() => {
		const rc = styleRecipe('drums');
		if (rc?.drums) setStyleKit(rc);
		else drums.slots = kitSlots({ id: 'random', label: '', description: '', slots: randomDrumKit() }, drums.slots);
		if (track) count('dice/drums_kit');
	});
}
// A style's kit: from the frozen kit's sounds, or (Homemade, item 90) four hits made of the Synth
function setStyleKit(rc: StyleRecipe) {
	const slots = kitSlots({ id: 'random', label: '', description: '', slots: R().styleDrumKit(rc.drums!, Math.random) }, drums.slots);
	drums.made = rc.handmade ? R().styleMadeHits(rc.handmade, Math.random, { rootHz: 440 * 2 ** ((driftRootMidi(melodyUi.keyRoot) - 69) / 12), scale: melodyUi.keyScale as KeyScale }) : [];
	drums.slots = slots.map((s, k) => ({ ...s, sound: drums.made[k]?.id ?? s.sound }));
}
function chooseDrumPattern(id: string) {
	const p = DRUM_PATTERNS.find((x) => x.id === id);
	if (!p) return;
	drums.rows = drumRowsFrom(drumPatternRows(p.id, p.rows), stepLength.value);
	count('preset/drums_pattern');
}
// The slots' sounds' kinds, for the dice's crash (item 49: on a cymbal in slot 3)
const drumSlotKinds = () => drums.slots.map((_, k) => drumKind(slotSound(drums, k)));
function rollDrumPattern(track = true) {
	inStyle(() => {
		const rc = styleRecipe('drums');
		drums.rows = rc?.drums ? another(() => drumRowsFrom(R().styleDrumPattern(rc.drums!, Math.random), stepLength.value), drumRowsKey, drumRowsKey(drums.rows))
			: drumRowsFrom(randomDrumPattern(Math.random, drumSlotKinds()), stepLength.value);
		if (track) count('dice/drums_pattern');
	});
}

// Pattern Tools and the Melody Maker edit the machine shown (PR 117): Rhythm's lane, or Bass's
// (its own range, 30–250 Hz). The phone's pages still edit Rhythm's (the phone is part 3).
// Drums (the plan's item 5): Pattern Tools' fills and loudness work on the picked row; its moves on every row.
const editSteps = computed<boolean[]>({
	get: () => (drumsChosen.value ? drums.rows[drumPick.value].steps : bassChosen.value ? bassLane.steps : steps.value),
	set: (v) => {
		if (drumsChosen.value) drums.rows = drums.rows.map((r, k) => (k === drumPick.value ? { ...r, steps: v } : r));
		else if (bassChosen.value) bassLane.steps = v; else steps.value = v;
	},
});
const editVelocities = computed<number[]>({
	get: () => (drumsChosen.value ? drums.rows[drumPick.value].velocities : bassChosen.value ? bassLane.velocities : velocities.value),
	set: (v) => {
		if (drumsChosen.value) drums.rows = drums.rows.map((r, k) => (k === drumPick.value ? { ...r, velocities: v } : r));
		else if (bassChosen.value) bassLane.velocities = v; else velocities.value = v;
	},
});
const editPitches = computed<number[]>({
	get: () => (bassChosen.value ? bassLane.pitches : padFrequencies.value),
	set: (v) => { if (bassChosen.value) bassLane.pitches = v; else padFrequencies.value = v; },
});
const editMinHz = computed(() => (bassChosen.value ? BASS_MIN_HZ : MIN_PAD_HZ));
const editMaxHz = computed(() => (bassChosen.value ? BASS_MAX_HZ : MAX_PAD_HZ));
// How long a Bass note sounds, in steps, for the Melody Maker's screen
const bassNoteSteps = computed(() => (bass.decayMs.value * 1.6 / 1000) / (60 / tempo.value / 4));

// Which bar of the song plays, or which pattern in a loop (Falling notes: useBarShown.ts)
const barAt = computed(() => (isPlaying.value && chainOn.value ? `${chainCell.value}:${chainRep.value}` : currentSlot.value));
// The pattern after the bar playing, where it's another one: the song's next, or the one waiting in a loop (Falling
// notes shows its notes coming down after this bar's: item 116)
const nextLane = computed(() => {
	if (!isPlaying.value || drumsChosen.value) return null;
	const pos = chainOn.value ? jumpChainPos(chain.value, chainRepeats.value, { cell: chainCell.value, rep: chainRep.value }, chainJump.value) : null;
	const at = pos ? chain.value[pos.cell] : queuedSlot.value;
	if (at == null || at === currentSlot.value) return null;
	const slot = patternSlots.value[at], lane = bassChosen.value ? bassOf(slot) : rhythmOf(slot);
	return lane ? { frequencies: lane.pitches, steps: lane.steps, ...(lane.machine === 'rhythm' ? { ratchets: lane.ratchets, repeatNotes: lane.repeatNotes } : {}) } : { frequencies: [], steps: [] };
});

function onEditOctaveShift(delta: number) {
	if (drumsChosen.value) return; // a drum hit has no note (the arrows are greyed out)
	if (!bassChosen.value) { onPatternOctaveShift(delta); return; }
	// Every Bass pad that stays in its range moves (as Rhythm's arrows do theirs)
	bassLane.pitches = octavePitches(bassLane.pitches, delta, BASS_MIN_HZ, BASS_MAX_HZ);
}
// Note ▾ ▴ (item 87): every pad of the instrument shown one step along the key's scale (a note
// between its steps stays as far between; no scale: a semitone), an octave back in where it would
// leave the pads' range
function onEditNoteStep(delta: number) {
	if (drumsChosen.value) return;
	editPitches.value = notePitches(editPitches.value, delta, melodyUi.keyRoot, melodyUi.keyScale, editMinHz.value, editMaxHz.value);
	count('tool/move');
}
function onEditMove(kind: MoveKind) {
	if (drumsChosen.value) {
		// Every row's lists together, a step's variations with it (item 34)
		drums.rows = drums.rows.map((r) => ({
			steps: moveList(r.steps, kind)!, velocities: moveList(r.velocities, kind)!, repeats: moveList(r.repeats, kind)!,
			chances: moveList(r.chances, kind)!, every: moveList(r.every, kind)!, ghosts: moveList(r.ghosts, kind)!,
		}));
		count('tool/move');
		return;
	}
	if (!bassChosen.value) { movePattern(kind); return; }
	const n = bassLane.steps.length;
	for (const f of ['steps', 'velocities', 'pitches', 'accents', 'every'] as const) (bassLane as any)[f] = moveList(bassLane[f] as any[], kind);
	// A slide or tie joins a step to the next; reversed, it joins the step before (which comes after)
	for (const f of ['slides', 'ties'] as const) bassLane[f] = moveLinks(bassLane[f], kind)!;
	count('tool/move');
}

// The very first visit in this browser (useProjectSync) opens a starter beat, so the first
// Play makes a sound: one of the opening beats, all four instruments playing (item 87;
// src/lib/styles/openings.ts), at random. They come with the styles' recipes: while those can't be
// had (offline, or slow to come), a built-in sound and a built-in pattern, their buttons lit as if
// clicked, as before item 87. File → New stays empty (the maintainer's call).
const OPENING_WAIT_MS = 4000;
async function startFirstVisit() {
	const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
	await Promise.race([loadRecipes().catch(() => null), new Promise((done) => setTimeout(done, OPENING_WAIT_MS))]);
	const recipes = loadedRecipes();
	if (recipes) {
		const opening = pick(recipes.OPENINGS);
		rollStyledSong(opening.recipe);
		setDriftProgression(opening.drift.length, opening.drift.bars.map((b) => [...b]));
		// Its names in the steppers: Rolled, once the project made from it is open
		watch(() => project.projectId, () => { noteRolled(...EVERY_PRESET); }, { once: true, flush: 'post' });
	} else {
		const preset = pick(PRESETS), pattern = pick(PATTERNS);
		await choosePreset(preset.id, false);
		await choosePattern(pattern.id, false);
	}
	count('visit/first');
}

// BAR QUEUE START
// While playing, a key clicked in the Melody Maker waits for the next bar's step 1, as a
// hardware sequencer queues a change, so the bar that's playing finishes as it was. The key
// shows a pulsing ghost meanwhile, and the Melody Maker says so (queuedKey). The engine calls
// runQueued() just before it builds step 1 (onBarStart), so the bar starts with the new
// pitches. Stopped, or with Shift+click, it happens at once. One waiting change per kind: a
// new one replaces it. Stop applies what's waiting; undo, redo, opening a project and File →
// New throw it away. Each change is one undo step, as before. (Patterns waited too in PR 55;
// they change at once since, the maintainer's call: only 'key' is queued now.)
type QueueKind = 'key' | 'slot';
const queued = shallowRef<{ kind: QueueKind; id: string; run: () => void }[]>([]);
const queuedKeyId = computed(() => queued.value.find(q => q.kind === 'key')?.id.split('@') ?? null);
const queuedKey = computed(() => queuedKeyId.value?.[0] ?? null);
const queuedKeyAt = computed(() => (queuedKeyId.value?.[1] ? Number(queuedKeyId.value[1]) : null)); // which of the piano's
// A pattern slot waiting for the bar (PATTERN SLOTS), as its index
const queuedSlot = computed(() => { const id = queued.value.find(q => q.kind === 'slot')?.id; return id == null ? null : Number(id); });

function atNextBar(kind: QueueKind, id: string, run: () => void, now = false) {
	cancelQueued(kind);
	if (now || !isPlaying.value) run();
	else queued.value = [...queued.value, { kind, id, run }];
}
function cancelQueued(kind?: QueueKind) {
	queued.value = kind ? queued.value.filter(q => q.kind !== kind) : [];
}
// In the order they were asked for
function runQueued() {
	const due = queued.value;
	if (!due.length) return;
	queued.value = [];
	for (const q of due) q.run();
}
// BAR QUEUE END

// PATTERN SLOTS START
// Patterns A–F (the plan's item 2, part 1; src/lib/patterns/slots.ts): six patterns per
// project (four until item 70; none has a job of its own, item 90), under the machine rail's rows (option A of PR 108's mockups). A slot holds the
// steps, velocities, pitches and repeats, and (the plan's item 13) the pads' waves and which
// get noise: a wave tile, Random, a pad's ⋮ menu and the Noise card's pad buttons change the
// slot showing, a sound preset every slot's waves. The rest of the sound is shared. The synth lane is always the current slot being edited, so everything that reads or
// changes the pattern (the pads, Pattern Tools, Generate, the pattern presets, the engines,
// the export) works on the current slot as it did on the one pattern.
//
// A slot clicked while playing waits for the next bar's step 1 (the bar queue, with a pulsing
// ghost on its button), as a key does; stopped, or with Shift+click, at once. Copy, then a
// slot: that slot gets a copy of the current pattern and becomes the current one (at once: it
// sounds the same); Copy pressed twice, Evolve: a variation of it (item 63). Each is one undo
// step. A key or scale picked moves every slot.
const copyArmed = ref(false);
const copyEvolve = ref(false); // Copy pressed again: Evolve (item 63)
watch(copyArmed, (on) => { if (!on) copyEvolve.value = false; });

const slotView = computed(() => SLOT_NAMES.map((name, i) => ({
	name,
	// The current slot's steps are the lane's (its stored copy may be behind)
	filled: i === currentSlot.value
		? !!synthInstrument.value?.steps.some(Boolean) || bassLane.steps.some(Boolean) || drums.rows.some((r) => r.steps.some(Boolean))
		: slotHasSteps(patternSlots.value[i]),
})));

function laneHz() { return currentDefaultHz.value; }
function bassHz() { return bassDefaultHz(currentDefaultHz.value); }

// The lane's pattern into the current slot, then the slot `to` into the lane
function switchToSlot(to: number) {
	const lane = synthInstrument.value;
	if (!lane || to === currentSlot.value) return;
	const slots = [...patternSlots.value];
	slots[currentSlot.value] = slotFromLane(lane, laneHz(), bassLane, drums.rows, noiseMask.value, drift);
	loadSlot(lane, slots[to]);
	patternSlots.value = slots;
	// its own pedals and mix, or the song's (item 73)
	swapOwnSound(projectState, currentSlot.value, to);
	currentSlot.value = to;
}
// A slot into the lanes
function loadSlot(lane: Instrument, slot: PatternSlot | null) {
	// The slot's own waves and noise mask too (the plan's item 13); a slot never used: every pad
	// on the main wave, with noise
	const mask = loadIntoLane(lane, slot, stepLength.value, laneHz(), selectedWaveform.value);
	noiseMask.value = mask ?? Array(stepLength.value).fill(true);
	loadBassIntoLane(bassLane, slot, stepLength.value, bassHz());
	drums.rows = drumRowsOf(slot, stepLength.value);
	// Drift's Pulse (the plan's item 40); a slot never used: Off, the Depth knob left where it is
	Object.assign(drift, driftPulseOf(slot, drift.pulseDepth));
}

function chooseSlot(to: number, now = false) {
	if (copyArmed.value) { copySlotTo(to); return; }
	slotByChain = false;
	// A slot picked by hand while the chain plays takes over: the chain stops following
	if (chainOn.value && isPlaying.value) {
		chainOn.value = false;
		say(`Loop: pattern ${SLOT_NAMES[to]}. The song is off`); // (Loop | Song, beside Play, moves by itself)
	}
	if (to === currentSlot.value) { cancelQueued('slot'); return; } // nothing to wait for
	atNextBar('slot', String(to), () => switchToSlot(to), now);
	count('song/slot');
}

// Copy pressed twice reads Evolve (item 63): the slot clicked gets the pattern showing with six
// small changes (evolveSlot() in parts.ts: a note moved along the scale, a hit moved, added or
// taken away, a repeat, a bass note to its octave or fifth, a hat, a kick or a ghost snare added),
// and is loaded at once, as a copy is
function copySlotTo(to: number, evolving = copyEvolve.value) {
	const S = songKit();
	if (evolving && !S) { loadSongKit().then(() => copySlotTo(to, true), () => { copyArmed.value = false; }); return; } // (pressed before it has come)
	copyArmed.value = false;
	const lane = synthInstrument.value;
	if (!lane || to === currentSlot.value) return;
	cancelQueued('slot');
	slotByChain = false;
	// A slot copied into is no longer the part the Song dice made it (the pattern die makes it a
	// variation of the main pattern, item 69)
	songParts.value = songParts.value.map((p, i) => (i === to ? null : p));
	const from = currentSlot.value;
	const slots = [...patternSlots.value];
	slots[from] = slotFromLane(lane, laneHz(), bassLane, drums.rows, noiseMask.value, drift);
	// the pattern's own pedals and mix too (item 73), so it sounds the same
	copyOwnSound(projectState, from, to);
	copyAmbience(from, to);
	patternSolos.value = patternSolos.value.map((w, i, all) => (i === to ? all[from]! : w)); // (and its drum solo: item 113)
	if (evolving) {
		const key = evolveKey(melodyUi.keyRoot, melodyUi.keyScale as KeyScale, [MIN_PAD_HZ, MAX_PAD_HZ]);
		slots[to] = S!.evolveSlot(slots[from]!, stepLength.value, key, drumRoles(drumSlotKinds()), Math.random);
		patternSlots.value = slots;
		switchToSlot(to);
		count('song/evolve');
		return;
	}
	slots[to] = slotFromLane(lane, laneHz(), bassLane, drums.rows, noiseMask.value, drift);
	patternSlots.value = slots;
	currentSlot.value = to; // the lane already holds the copy
	count('song/copy');
}

// The same from any pattern to any other, the one showing (and playing) as it was: the phone's Song
// sheet (item 112), where the letters are only the brush
function copySlot(from: number, to: number) {
	const at = currentSlot.value, byChain = slotByChain;
	switchToSlot(from);
	copySlotTo(to, false);
	switchToSlot(at);
	slotByChain = byChain;
}

// A pattern's ambient sounds (item 82) go with it where it's copied
function copyAmbience(from: number, to: number) {
	slotAmbience.value = slotAmbience.value.map((l, i) => (i === to ? [...slotAmbience.value[from]!] : l));
}

// The slots other than the current one (the lane is moved by the caller) with their pitches
// passed through f: a key or scale picked moves every pattern
function mapOtherSlots(f: (pitches: number[]) => number[], fBass?: (pitches: number[]) => number[]) {
	patternSlots.value = patternSlots.value.map((slot, i) => (i === currentSlot.value ? slot : mapSlotPitches(slot, f, fBass)));
}
// The chain (PR 110, part 2 of the plan's item 2): cells under the slots, 16 since item 53, each
// repeated ×1, ×2, ×4 or ×8. While Chain is on and a cell is filled, each bar plays the cell's
// slot, its repeats over, then the next filled cell's (round again after the last), from the
// first cell on Play (or a jump's: item 80, below); the slot switches at the bar line, as a slot clicked does (chainBar()
// from the engine's onBarStart, before the bar queue). A slot picked by hand while it plays
// turns Chain off. A cell clicked steps through — A B C D E F (Shift+click: back), its repeats ×1
// ×2 ×4 ×8; each change is one undo step. The chain playing isn't an edit (comparableProject()
// in slots.ts).
const chainCell = ref(-1); // the cell playing; −1 before the first bar
const chainRep = ref(0);   // which of its repeats, from 0
// A jump (item 80): the cell the song goes to at the next bar line, from its first bar; while
// stopped, the cell Play starts at. Asked for from the display's strip (SongDisplay.vue) or the
// Simple view's Song sheet (its ▶); the same cell again takes it back. Not an edit, not saved:
// gone with the Song off, another project, or its cell emptied
const chainJump = ref<number | null>(null);
// The slot showing was put there by the chain (playing, or stopped where it was), not picked: the
// Song dice then builds around the song's main pattern (item 69)
let slotByChain = false;
watch(() => project.projectId, () => { slotByChain = false; });
const chainPlaying = computed(() => (isPlaying.value && chainOn.value ? chainCell.value : -1));
const chainUsable = computed(() => chainCells(chain.value).length > 0);
// The song's bars, and the one playing (from 0; −1 when the chain isn't playing)
const songBars = computed(() => chainLength(chain.value, chainRepeats.value));
// Chop in the song (item 75): what the chain's bar playing asks of Chop (Chop's screen); null
// with the Chain off or stopped
const chopSongNow = computed(() => (chainPlaying.value < 0 ? null
	: chopSongBar(chain.value, chainRepeats.value, chainChop.value, { cell: chainCell.value, rep: chainRep.value })));
const songBarNow = computed(() => (chainPlaying.value < 0 ? -1 : chainBarAt(chain.value, chainRepeats.value, { cell: chainCell.value, rep: chainRep.value })));

const guitarClock = { step: currentStep, songBar: songBarNow, driftBar: driftBarNow, jump: chainJump }; // (GuitarHelper.vue)

function chainBar() {
	if (!chainOn.value) return;
	const pos = jumpChainPos(chain.value, chainRepeats.value, { cell: chainCell.value, rep: chainRep.value }, chainJump.value);
	chainJump.value = null;
	if (pos == null) return;
	chainCell.value = pos.cell;
	chainRep.value = pos.rep;
	const slot = chain.value[pos.cell]!;
	cancelQueued('slot');
	if (slot !== currentSlot.value) switchToSlot(slot);
	slotByChain = true;
}
function restartChain() {
	chainCell.value = -1;
	chainRep.value = 0;
}
function jumpChain(cell: number) {
	if (!chainOn.value || chain.value[cell] == null) return;
	chainJump.value = chainJump.value === cell ? null : cell;
	if (chainJump.value != null) count('song/jump');
}
watch(chainOn, () => { chainJump.value = null; });
watch(() => project.projectId, () => { chainJump.value = null; });
watch(chain, (c) => { if (chainJump.value != null && c[chainJump.value] == null) chainJump.value = null; });
watch(isPlaying, restartChain, { flush: 'sync' }); // before the engine builds the first bar
watch(isPlaying, () => { playBar.value = -1; }, { flush: 'sync' });

// The Simple view's Song sheet (item 62, the brush): a cell given a pattern, or emptied
function paintChainCell(i: number, slot: number | null) {
	if (chain.value[i] === slot) return;
	chain.value = chain.value.map((c, k) => (k === i ? slot : c));
	if (!chainUsable.value) chainOn.value = false;
}
function setChainCell(i: number, back: boolean) {
	const next = [...chain.value];
	next[i] = cycleCell(next[i], back);
	chain.value = next;
	if (!chainUsable.value) chainOn.value = false;
}
// A cell's repeats (item 53): ×1 → ×2 → ×4 → ×8 (Shift+click: back). An emptied cell keeps
// its own, hidden, for when it's filled again
function setChainRepeat(i: number, back: boolean) {
	const next = [...chainRepeats.value];
	next[i] = cycleRepeat(next[i], back);
	chainRepeats.value = next;
	// The cell playing, shortened under the repeat it's on: it moves on at the next bar
	if (i === chainCell.value && chainRep.value >= next[i]) chainRep.value = next[i] - 1;
}
// Chop in the song (item 75): a cell's mark clicked. With any filled cell marked, Chop (its Cut
// and its Fill) plays only in those, each time round; with none, everywhere, as before
function setChainChop(i: number) {
	if (chain.value[i] == null) return;
	chainChop.value = chainChop.value.map((m, k) => (k === i ? !m : m));
	count('song/chop_mark');
}
// The song's crash (item 79): a cell's cymbal mark clicked. The crash plays on its first bar's beat 1,
// or into it, whatever the kit (an emptied cell's mark kept, hidden, as Chop's)
function setChainCrash(i: number) {
	if (chain.value[i] == null) return;
	chainCrash.value = chainCrash.value.map((m, k) => (k === i ? !m : m));
	count('song/crash_mark');
}
// The song's sweep (item 106): a cell's mark clicked; it's swept into, and landed on
function setChainSweep(i: number) {
	if (chain.value[i] == null) return;
	chainSweep.value = chainSweep.value.map((m, k) => (k === i ? !m : m));
	count('song/sweep_mark');
}
const sweepCells = computed(() => chainCells(chain.value).filter((i) => chainSweep.value[i]).length);
function setSongSweep(v: Partial<SongSweep>) {
	Object.assign(songSweep, v);
	count('song/sweep_sound');
}
function hearSweep() { if (!isPlaying.value) playSweepNow((60 / tempo.value / 4) * stepLength.value); }
// Which crash, its Level and Tune (item 104, CrashWindow.vue): one for the whole song
const crashCells = computed(() => chainCells(chain.value).filter((i) => chainCrash.value[i]).length);
function setSongCrash(v: Partial<SongCrash>) {
	Object.assign(songCrash, v);
	count('song/crash_sound');
}
function hearCrash() { if (!isPlaying.value) playCrashNow(); }
// Loop | Song (item 92, LoopSong.vue): what Play plays, the song's cells in turn or the pattern
// showing over and over
function playSong(on: boolean) {
	if (!chainUsable.value || on === chainOn.value) return;
	chainOn.value = on;
	if (on) cancelQueued('slot');
	restartChain(); // from the first cell: at the next bar while playing, or on Play
	count('song/chain');
}

// The Song dice (the plan's item 35; src/lib/patterns/song.ts): beside Copy, a short song from
// the pattern showing, which keeps its slot (item 69; before it, it was kept as A): the others,
// each for whatever suits the song (a chord and an energy, a chorus, a bridge, an intro, an ending...:
// item 90, src/lib/patterns/arrange.ts), and the chain, turned on (while playing, from its first cell
// at the next bar).
// Where the chain put the slot showing (playing, or stopped where it was), the song is made from
// the song's main pattern (saved, `songParts`; else the chain's first cell's): rolling again
// makes another song from the same pattern, not from B's chord. An empty pattern is rolled first
// (the Synth's, Bass's and the Drums' dice). The chain is a whole song
// (item 53): the form round four times, each faster (songLayout()). Drift, while it holds a
// chord, follows the patterns: its bars A–F the slots' chords, the slot playing picking its bar,
// and each pattern its own Pulse (item 40: a breakdown none, a build a 1/16 gate, a drop Duck).
// One undo step; the display names what it made, under KEY (item 92).
const slotNote = ref('');   // the rail's caption for a few seconds, after the pattern die: "B again · bridge"
let slotNoteTimer: ReturnType<typeof setTimeout> | null = null;
// What was rolled (item 92, src/lib/styles/rolled.ts; saved): "Daydream · Gaze: Four chords", or ''.
// A song saved before it was has its style's and kind's names; none while no cell is filled
const rolledLine = computed(() => (!chainUsable.value ? null
	: rolledParts(rolledSong.value || (songParts.value.some(Boolean) ? rolledBefore(songStyle.value, styleFlavor.value) : ''))));
function rollSongDice(track = true, changing = false, rolled: StyleRecipe | null = null, from4?: Flavor['from']) {
	inSong((S) => {
		const lane = synthInstrument.value;
		if (!lane) return;
		copyArmed.value = false;
		cancelQueued('slot');
		// (the chain's first cell of the song, not its intro: item 70)
		const from = slotByChain && chainOn.value ? (mainSlotOf() ?? chain.value.find((c) => c != null && songParts.value[c]?.energy !== 'intro') ?? currentSlot.value) : currentSlot.value;
		if (from !== currentSlot.value) switchToSlot(from);
		slotByChain = false;
		const n = stepLength.value;
		if (!lane.steps.some(Boolean) && !bassLane.steps.some(Boolean) && !drums.rows.some((r) => r.steps.some(Boolean))) {
			rollRandomPattern(false);
			rollBassPattern(false);
			rollDrumPattern(false);
		}
		const root = melodyUi.keyRoot, scale = melodyUi.keyScale as KeyScale;
		const drifting = driftHasNotes(drift.chords, drift.length);
		// In a style, one of its flavour's forms (item 64) that the key's mode allows
		// The song moved round so its main pattern stays in the slot showing (item 69)
		// An intro (item 70) leaves out an instrument that plays, and keeps one that does
		// and how often it opens with an intro (item 76), how long its chords are (item 87); Roll a song's
		// recipe is the one it just rolled in
		const rc = rolled ?? styleRecipe('synth');
		const has = laneHas(drifting && !rc?.drift.in);
		const soon = tempo.value < SOON_UNDER_BPM && songStyle.value !== 'ambient';
		// The song's patterns named in the order they're heard, any of the six in any part (item 90); the
		// Song dice's own pattern stays in its slot
		const plan = S.letters(S.rollSong(scale, Math.random, { drifting, forms: rc?.forms, has, intro: rc?.intro, changing, layout: rc?.layout, soon,
			keeps: rc?.keeps, lines: rc?.lines, arrange: true, soft: rc?.soft, bounce: rc?.synthPattern.notes === 'bounce',
			solos: changing ? rc?.drummer?.solos : undefined }), changing ? null : from); // (the drum solos Roll a song's alone: item 113)
		const main = plan.main ?? 0;
		if (rc?.handmade) S.inMetres(plan);
		if (main !== currentSlot.value) { // (Roll a song's: every pattern is new)
			swapOwnSound(projectState, currentSlot.value, main);
			currentSlot.value = main;
		}
		const a = slotFromLane(lane, laneHz(), bassLane, drums.rows, noiseMask.value, drift);
		const before = patternSlots.value, placesBefore = songParts.value;
		// (what the song leaves: a pattern of yours stays, one a song before it made goes, as Roll a song's do)
		const keeps = (i: number) => !plan.parts[i] && !changing && !placesBefore[i];
		const ctx = songContext(drifting);
		if (rc?.handmade) ctx.metres = otherBeats(rc);
		patternSlots.value = S.makeSong(a, plan, ctx, before.map((x, i) => (keeps(i) ? x : null)));
		// each slot's place, for the pattern die
		songParts.value = S.slotParts(plan);
		patternSolos.value = patternSolos.value.map((w, i) => (keeps(i) || (i === main && !changing) ? w : soloOf(plan.parts[i])));
		// The intro, the breakdown and the build with pedals and a mix of their own, or not, rolled
		// (item 73, src/lib/patterns/partSounds.ts); the main pattern keeps its own, if it has one
		const keepOwn = ownNow(projectState)[main] ?? null;
		clearOwnSounds(projectState);
		const bold = S.introCarries(songParts.value), sounds = S.rollPartSounds(Math.random, bold);
		// (a flavour's own way with its intro: item 87)
		const introSounds = rc?.intro?.sounds?.filter((x) => x !== 'radio' || bold);
		if (introSounds?.length) sounds.intro = introSounds[Math.floor(Math.random() * introSounds.length)] ?? null;
		S.partSounds(songParts.value, readPedals(projectState), readMix(projectState), tempo.value, Math.random, sounds)
			.forEach((o, i) => { if (o) putOwnSound(projectState, i, o); });
		if (keepOwn) putOwnSound(projectState, main, keepOwn);
		// Its ambient sounds (item 82; their Level stays): Roll a song's own, in some songs; the Song dice's, the main
		// pattern's in every part made from it (the slots it leaves keep theirs)
		const under = changing ? S.rollAmbience(rc?.ambient, !!rc, plan.parts, Math.random) ?? noAmbience(SLOT_NAMES.length) : null;
		slotAmbience.value = slotAmbience.value.map((l, i, all) => (under ? under[i]! : plan.parts[i] ? [...all[main]!] : l));
		// (a new song's own: item 87; Near–Far and Breathe its flavour's, else the middle, item 101)
		if (under) Object.assign(ambience, { even: true }, S.rollWeather(rc?.ambient, under, Math.random));
		// The main pattern as it changes while it repeats (item 82, Roll a song's alone)
		if (plan.parts[main]?.changes) loadSlot(lane, patternSlots.value[main]!);
		// The lane holds the main pattern already, but its Drift Pulse may be new (a drop's Duck,
		// the plan's item 40)
		Object.assign(drift, driftPulseOf(patternSlots.value[main], drift.pulseDepth));
		chain.value = plan.chain;
		chainRepeats.value = plan.repeats; // a whole song (item 53)
		// Chop in every cell of a new song (item 75); in a style, where it plays: a fill at a turning
		// point or two, a Cut in the build (item 76, roll.ts's styleChopSong())
		if (rc?.chop && chop.enabled) {
			const c = R().styleChopSong(rc.chop, chop.cut, plan.chain, plan.repeats, plan.parts, Math.random);
			chainChop.value = c.marks;
			chop.cut = c.cut;
		} else chainChop.value = emptyChainChop();
		// The drop's crash (item 79): the drop's cells; a new song has the Sizzle as it is, as its kinds were
		// heard (item 104: the Song dice leaves the one you picked)
		if (changing) Object.assign(songCrash, crashDefaults());
		// (and as the song comes back after a drum solo: item 113)
		chainCrash.value = S.crashCells(plan.chain, plan.parts);
		// The sweep into it (item 106), in the kinds it was picked for; the Song dice leaves which one you picked, and marks none
		if (changing) Object.assign(songSweep, sweepDefaults(), rc && R().styleSweep(rc, Math.random));
		chainSweep.value = rc?.sweep ? S.sweepCells(plan.chain, plan.parts) : emptyChainSweep();
		chainOn.value = true;
		restartChain(); // from A: on Play, or at the next bar while playing
		if (drifting) {
			// Drift follows the patterns (item 53): its bars A–F are the slots' chords, each held as
			// long as its cell repeats (an intro's empty unless it keeps Drift, item 70)
			const d = S.songDriftFollow(plan, root, scale);
			drift.length = d.length;
			// (a flavour's Drift may play in its break alone: item 87)
			drift.chords = d.chords.map((c, i) => (rc?.drift.in && !rc.drift.in.includes(plan.parts[i]?.energy as Energy) ? c.map(() => false) : c));
			drift.follow = true;
			// In a style, some songs strike its chords (item 76): each bar but an intro's starts them again
			const strike = !!rc?.drift.strike && Math.random() < rc.drift.strike;
			drift.strikes = emptyMarks().map((_, i) => strike && !!plan.parts[i] && !['intro', 'solo'].includes(plan.parts[i]!.energy));
			drift.lifts = emptyMarks();
		}
		const names = S.songNames(plan, root, scale);
		// What was rolled, in words, under KEY in the display: in a style its kind ("Daydream · Gaze: Four
		// chords"), and the four a Mash-up took its drums, bass, synth and Drift from (item 87)
		const flavor = songStyle.value === ANY_STYLE ? null : loadedRecipes()?.flavorById(styleFlavor.value);
		const mix = from4 ? `drums from ${from4.drums}, bass from ${from4.bass}, synth from ${from4.synth}, Drift from ${from4.drift}` : '';
		rolledSong.value = flavor ? rolledText(styleById(songStyle.value)?.short ?? '', flavor.name, mix || names.form) : rolledText('', names.form);
		say(`Song: ${flavor ? `${flavor.name}, ` : ''}${mix ? `${mix}, ` : ''}${names.form}, ${names.chords.join(' ')}; ${names.bars} bars: ${names.chain}`);
		if (track) count('dice/song');
	});
}
// Homemade's beats (item 90): others than the main pattern's, for its other parts (threes, fives, sevens)
const FULL_PARTS: readonly Energy[] = ['main', 'answer', 'lift', 'bridge'];
function otherBeats(rc: StyleRecipe): DrumRow[][] {
	const seen = new Set([drumRowsKey(drums.rows)]);
	return Array.from({ length: 12 }, () => drumRowsFrom(R().styleDrumPattern(rc.drums!, Math.random), stepLength.value))
		.filter((x) => { const k = drumRowsKey(x); return !seen.has(k) && !!seen.add(k); });
}
// Which instruments play in a slot (Drift: it holds a chord)
function slotHasNow(slot: PatternSlot | null, drifting: boolean): SongHas {
	return {
		rhythm: !!rhythmOf(slot)?.steps.some(Boolean), bass: !!bassOf(slot)?.steps.some(Boolean),
		drums: !!drumsOf(slot)?.rows.some((r) => r.steps.some(Boolean)), drift: drifting,
	};
}
// Which instruments play in the lanes now (Drift: it holds a chord)
function laneHas(drifting: boolean): SongHas {
	return {
		rhythm: !!synthInstrument.value?.steps.some(Boolean), bass: bassLane.steps.some(Boolean),
		drums: drums.rows.some((r) => r.steps.some(Boolean)), drift: drifting,
	};
}
function songContext(drifting: boolean): SongContext {
	return {
		root: melodyUi.keyRoot, scale: melodyUi.keyScale as KeyScale, n: stepLength.value, padRange: [MIN_PAD_HZ, MAX_PAD_HZ],
		drumKinds: drumSlotKinds(),
		drifting, pumping: pumps({ enabled: pumpEnabled.value, amount: pumpAmount.value }),
		bass: bassVoice(bass), tempo: tempo.value,
	};
}
// The song's main pattern, the one it was made around (none before a roll)
function mainSlotOf(): number | null {
	const i = songParts.value.findIndex((p) => p?.main);
	return i >= 0 ? i : null;
}

// The pattern die (item 69, mockup 2 of its round): on the slot showing's key, its four
// instruments' patterns rolled again as the Song dice would make it for its place in the song
// (`songParts`, saved), from the style and the main pattern; the other slots and the sounds
// untouched. The main pattern: the machines' Pattern dice, those with notes (all three on an
// empty one), its Drift chord kept. Another slot (remakePart(), songSlot()): its chord kept, its
// variation, bass line, groove, the instruments out or its fill rolled again, and Drift's bar
// for it, while Drift follows the patterns, set to its chord. A slot the Song dice didn't make
// (copied into, or before a roll): a variation of the main pattern (A when there's none). Evolve
// stays as it is. One undo step; the caption names the place.
const slotPlace = (s: number) => {
	const p = songParts.value[s] ?? null;
	return mainSlotOf() == null && s === 0 ? 'main' : placeName(p, chain.value.find((c) => c != null) === s);
};
// The slot showing's place, for the die's caption ("Roll C · breakdown") and title
const slotPlaceNow = computed(() => slotPlace(currentSlot.value));
function rollSlotDie() {
	inSong((S) => {
		const lane = synthInstrument.value;
		if (!lane) return;
		copyArmed.value = false;
		cancelQueued('slot');
		const s = currentSlot.value;
		const main = mainSlotOf() ?? 0;
		const parts = [...songParts.value];
		const from = s === main ? null : patternSlots.value[main];
		const place = slotPlace(s);
		if (!from || !slotHasSteps(from)) {
			// The main pattern (or one with none to vary): the machines' Pattern dice
			const has = [lane.steps.some(Boolean), bassLane.steps.some(Boolean), drums.rows.some((r) => r.steps.some(Boolean))];
			const all = !has.some(Boolean);
			if (all || has[0]) rollRandomPattern(false);
			if (all || has[1]) rollBassPattern(false);
			if (all || has[2]) rollDrumPattern(false);
			// In a song that keeps changing (item 82), the new pattern does too
			const p = parts[s];
			if (p && S.keepsChanging(parts)) {
				parts[s] = S.remadeMain(p, Math.random, S.bounces(parts));
				const slot = S.songSlot(slotFromLane(lane, laneHz(), bassLane, drums.rows, noiseMask.value, drift), parts, s, s, songContext(driftHasNotes(drift.chords, drift.length)));
				patternSlots.value = patternSlots.value.map((x, i) => (i === s ? slot : x));
				loadSlot(lane, slot);
				songParts.value = parts;
			}
		} else {
			const drifting = driftHasNotes(drift.chords, drift.length);
			const p = S.remakePart(parts[s] ?? null, Math.random, { sameLines: parts.some((x) => x?.energy === 'groove'), has: slotHasNow(from, drifting),
				changing: S.keepsChanging(parts), bounce: S.bounces(parts), lines: styleRecipe('bass')?.lines });
			parts[s] = p;
			// (Homemade, item 90: another of its beats)
			const beats = styleRecipe('drums'), ctx = songContext(drifting);
			if (beats?.handmade && FULL_PARTS.includes(p.energy)) { ctx.metres = otherBeats(beats); p.metre = 0; }
			// (made from the main pattern without its own changes: item 82)
			const base = parts[main]?.changes ? S.withoutChanges(from, drumRoles(drumSlotKinds()).hat) : from;
			const slot = S.songSlot(base, parts, s, main, ctx);
			const slots = [...patternSlots.value];
			slots[s] = slot;
			patternSlots.value = slots;
			loadSlot(lane, slot);
			songParts.value = parts;
			if (drift.follow && drifting && s < drift.chords.length) {
				const chords = drift.chords.map((c) => [...c]);
				const only = styleRecipe('drift')?.drift.in; // (a flavour's Drift may play in its break alone: item 87)
				chords[s] = S.partPlates(only && !only.includes(p.energy) ? null : p, melodyUi.keyRoot, melodyUi.keyScale as KeyScale);
				drift.chords = chords;
			}
		}
		setSolo(s, soloOf(parts[s])); // (a drum solo's: the other one, item 113)
		slotNote.value = `${SLOT_NAMES[s]} again · ${place}`;
		say(`Pattern ${SLOT_NAMES[s]} rolled again (${place})`);
		if (slotNoteTimer) clearTimeout(slotNoteTimer);
		slotNoteTimer = setTimeout(() => { slotNote.value = ''; }, 4000);
		count('dice/pattern');
	});
}
// PATTERN SLOTS END

// THE HEADERS' PRESETS (item 50): each machine's Sound presets in the Sound section's header and
// its Pattern presets in the Step Sequencer's (PresetStepper.vue), where the transport's boxes
// were. Its name is the preset the sound or pattern matches; else "Rolled" while it is still
// what a dice made (its own, Roll a song's, or an opening beat's), noted as a preset's is: a knob turned or a step
// changed makes it "—", and undoing back to it "Rolled" again; else "—".
const EVERY_PRESET = ['rhythm', 'bass', 'drums', 'drift'].flatMap((m) => [`sound:${m}`, `pattern:${m}`]);
const rolledKeys = reactive<Record<string, string>>({}); // 'sound:bass', 'pattern:drift'... → its key then
watch(() => project.projectId, () => { for (const k of Object.keys(rolledKeys)) delete rolledKeys[k]; });
function presetKeyNow(which: string): string | null {
	const marks = (list: boolean[]) => list.slice(0, drift.length).map(Number).join('');
	switch (which) {
		case 'sound:rhythm': return soundKey(project.data);
		case 'pattern:rhythm': return patternKey(project.data);
		case 'sound:bass': return bassSoundKey(bassVoice(bass));
		case 'pattern:bass': return bassPatternKey(bassLane);
		case 'sound:drums': return drumKitKey(drums.slots);
		case 'pattern:drums': return drumRowsKey(drums.rows);
		case 'sound:drift': return driftSoundKey(driftVoice(drift));
		case 'pattern:drift': return `${driftProgressionKey(drift.length, drift.chords)}|${marks(drift.strikes)}|${marks(drift.lifts)}`;
	}
	return null;
}
// Once the panels have followed the roll (the Synth's key is the project store's copy, as a preset's)
async function noteRolled(...which: string[]) {
	await nextTick();
	await nextTick();
	project.flushPending();
	for (const w of which) {
		const key = presetKeyNow(w);
		if (key) rolledKeys[w] = key;
		else delete rolledKeys[w];
	}
}
// (the Synth's and Drift's sounds as any pattern of the song plays them: see soundKeys and driftSoundKeys)
const isRolled = (which: string) => !!rolledKeys[which] && (which === 'sound:rhythm' ? synthKeys.value.includes(rolledKeys[which])
	: which === 'sound:drift' ? driftKeys.value.includes(rolledKeys[which]) : rolledKeys[which] === presetKeyNow(which));
type PresetChoice = { id: string; label: string; description: string };
function presetsOf(kind: 'sound' | 'pattern', m: string, presets: readonly PresetChoice[], active: string | null,
	choose: (id: string) => unknown, roll: () => unknown) {
	return {
		presets, active,
		choose: (id: string) => { delete rolledKeys[`${kind}:${m}`]; choose(id); say(`${machineName.value} ${kind}: ${presets.find((p) => p.id === id)?.label ?? id}`); },
		roll: () => { roll(); noteRolled(`${kind}:${m}`); say(`${machineName.value} ${kind} rolled`); },
	};
}
const soundPresets = computed(() => driftChosen.value
	? presetsOf('sound', 'drift', DRIFT_SOUNDS, activeDriftSoundId.value, chooseDriftSound, rollDriftSound)
	: drumsChosen.value
		? drums.drummer.on ? presetsOf('sound', 'drums', DRUMMER_PRESETS, drums.drummer.style, chooseDrummerStyle, rollDrummer)
			: presetsOf('sound', 'drums', DRUM_KITS, activeDrumKitId.value, chooseDrumKit, rollDrumKit)
		: bassChosen.value
			? presetsOf('sound', 'bass', BASS_SOUNDS, activeBassSoundId.value, chooseBassSound, rollBassSound)
			: presetsOf('sound', 'rhythm', PRESETS, activePresetId.value, choosePreset, rollRandomSound));
const patternPresets = computed(() => driftChosen.value
	? presetsOf('pattern', 'drift', DRIFT_PROGRESSIONS, activeDriftProgressionId.value, chooseDriftProgression, rollDriftProgression)
	: drumsChosen.value
		? presetsOf('pattern', 'drums', DRUM_PATTERNS, activeDrumPatternId.value, chooseDrumPattern, rollDrumPattern)
		: bassChosen.value
			? presetsOf('pattern', 'bass', BASS_PATTERNS, activeBassPatternId.value, chooseBassPattern, rollBassPattern)
			: presetsOf('pattern', 'rhythm', PATTERNS, activePatternId.value, choosePattern, rollRandomPattern));

// Roll a song (item 50), between REC and Play: a newcomer's one-click track. Every machine's
// sound and pattern dice, then the Song dice's song from them (B, C, D and the chain, from the
// pattern just rolled: so Chain goes off first, or the Song dice would start from the chain's
// first cell). The key, tempo, swing and the mixer stay as they are, unless a style is picked:
// then it sets the style's tempo, swing and scale (see STYLES). One undo step (it's all one
// change); counted as `dice/roll_a_song` alone, not as the nine dice. Every die it rolls
// tumbles with it (item 59, `songRolls`: the steppers' dice in sight, the Song dice).
const songRolls = ref(0);
provide(SONG_ROLLS, songRolls);
// STYLES START
// Styles (item 64; src/lib/styles/, docs/patterns.md, "Styles"): Any, or one of eleven, picked
// from the list joined to the Roll a song key. A style steers every die that rolls a sound, a
// pattern or a song: each rolls in one of its flavours (a recipe), the one last rolled so the song
// keeps it (saved, `styleFlavor`), or one of the style's at random when there's none yet or it
// has no such part (Bass and Drums rest in some). Roll a song rolls a flavour of its own, and
// sets the style's tempo, swing and scale (the key's root stays). Any: the dice as before.
// The recipes (a chunk of their own) are fetched once a style is picked, or a project in one
// opens; a die rolled in a style before they arrive waits for them (inStyle)
watch(songStyle, (id) => { if (id !== ANY_STYLE) loadRecipes().catch(() => { }); }, { immediate: true });
const R = () => loadedRecipes()!;
function inStyle(roll: () => void) {
	if (songStyle.value === ANY_STYLE || loadedRecipes()) roll();
	else loadRecipes().then(roll, () => { }); // (the page has said that it couldn't be fetched: main.ts)
}
// What makes a song (songKit.ts), a chunk of its own too (item 90): fetched once the page has settled; a
// Song dice, a pattern die or Roll a song before it arrives waits for it, then for the style's recipes
onMounted(() => setTimeout(() => { loadSongKit().catch(() => { }); }, 1200));
function inSong(roll: (S: NonNullable<ReturnType<typeof songKit>>) => void) {
	const S = songKit();
	if (S) inStyle(() => roll(S));
	else loadSongKit().then((kit) => inStyle(() => roll(kit)), () => { });
}
// The recipe a machine's die rolls in, for its part (none: as Any)
function styleRecipe(part: StylePart): StyleRecipe | null {
	const f = loadedRecipes()?.flavorFor(songStyle.value, styleFlavor.value, part);
	if (!f) return null;
	if (!flavorIdFrom(styleFlavor.value, songStyle.value)) styleFlavor.value = f.id;
	return f.recipe;
}
// A die in a style always changes something: a flavour has a few rhythms and grooves, so it
// could roll the one already there; it rolls again (at most 16 times in all) until it doesn't
function another<T>(roll: () => T, key: (x: T) => string, now: string): T {
	let x = roll();
	for (let i = 1; i < 16 && key(x) === now; i++) x = roll();
	return x;
}
// A style picked: its flavour comes with the next die (one undo step, as any setting)
function chooseStyle(id: string) {
	if (id === songStyle.value) return;
	songStyle.value = styleById(id) ? id : ANY_STYLE;
	styleFlavor.value = '';
	if (songStyle.value !== ANY_STYLE) count(`style/${songStyle.value}`);
}
// Roll a song in a style: every machine in a flavour rolled now
function rollStyledSong(rc: StyleRecipe) {
	const r = Math.random, n = stepLength.value;
	const [tlo, thi] = rc.tempo, [slo, shi] = rc.swing;
	tempo.value = Math.round(tlo + r() * (thi - tlo));
	swing.value = Math.round((slo + r() * (shi - slo)) * 100) / 100;
	feel.value = rc.feel ?? 0; // Feel (item 87): loose for Lofi, nearly tight for Club
	// The style's scale (one of them); the patterns are new, so nothing moves to it (onScaleChosen)
	const scale = R().styleScale(rc, r);
	melodyUi.keyScale = scale;
	melodyUi.keyAt = null; // (the key's place is where the new notes are)
	applyPreset(projectState, R().styleSynthSound(rc.synth, r));
	// Pump (item 105): the style's, or off
	const pumping = R().stylePump(rc, r);
	pumpEnabled.value = pumping.enabled;
	pumpAmount.value = pumping.amount;
	// Chop (item 76): the style's, or off, its knobs as they were (its marks come with the song,
	// rollSongDice)
	Object.assign(chop, R().styleChop(rc.chop, r) ?? { enabled: false });
	const pat = R().styleSynthPattern(rc.synthPattern, scale, r, tempo.value);
	applyPattern(projectState, pat, { min: MIN_PAD_HZ, max: MAX_PAD_HZ });
	// Bass and the Drums rest in a flavour without them (their sounds stay)
	if (rc.bass) { applyBassVoice(R().styleBassSound(rc.bass, r)); applyBassSteps(rc.bass.twin ? R().twinBass(pat, rc.bass) : rolledBass(rc.bass, scale, r), true); }
	else applyBassSteps(Array(16).fill(null));
	if (rc.drums) {
		setStyleKit(rc);
		drums.rows = drumRowsFrom(R().styleDrumPattern(rc.drums, r), n);
		drums.drummer = rolledDrummer(rc.drummer); // (item 106: a drummer in the kinds it was picked for)
	} else drums.rows = drumRowsFrom([[], [], [], []], n);
	const drifting = R().styleDrift(rc.drift, r);
	if (pumping.enabled && drifting.sound.pulseMode === 'duck') drifting.sound.pulseMode = 'off'; // (not dipped twice)
	setDriftSound(drifting.sound);
	const p = R().styleDriftProgression(rc.drift, randomDriftProgression, r);
	setDriftProgression(p.length, p.bars);
	// Drift under the others (item 69): its Level in the rail, the flavour's, or the sound's own (item 101)
	drift.level = drifting.level;
}
// STYLES END
function rollWholeSong() {
	songRolls.value++;
	inSong(() => {
		chainOn.value = false;
		drums.made = []; // (the last song's own hits)
		melodyUi.keyAt = null;
		// Every pattern the song's pedals and mix first (item 73), so the sound dice set the song's
		clearOwnSounds(projectState);
		const flavor = loadedRecipes()?.rollFlavor(songStyle.value);
		if (flavor) {
			styleFlavor.value = flavor.id;
			rollStyledSong(flavor.recipe);
		} else {
			pumpEnabled.value = false;
			drums.drummer = rolledDrummer(null);
			rollRandomSound(false); rollRandomPattern(false);
			rollBassSound(false); rollBassPattern(false);
			rollDrumKit(false); rollDrumPattern(false);
			rollDriftSound(false); rollDriftProgression(false);
		}
		rollSongDice(false, true, flavor?.recipe ?? null, flavor?.from);
		noteRolled(...EVERY_PRESET);
		count('dice/roll_a_song');
	});
}

// PRESETS END

// PHONE START
// Phone mode (usePhoneMode.ts, PhoneLayout.vue): the phone layout reads and writes the same
// settings as the desktop's, so a project sounds the same on both. Its four big knobs:
// Decay (the amp envelope's), Tone (the filter's cutoff), Sweep (the pitch envelope's amount,
// both ways, like the Pitch card's knob) and Space (the reverb's mix, which turns the reverb on
// above 0 and off at 0, and the delay's mix at 0.6 times it while the delay is on).
const { active: phoneMode, setFull: setPhoneFull } = usePhoneMode();
// The Play view (the plan's item 51, usePlayView.ts): the same layout on a tablet, and Simple on a
// computer, laid out for their room (PhoneLayout's `play`). `phoneActive` is either: the layout
// covers the page, the top bar is its ☰ menu, no hit renders, Export audio is the simple one.
const { active: playActive, offered: viewOffered, view, setView, tablet: playTablet } = usePlayView();
const phoneActive = computed(() => phoneMode.value || playActive.value);
watch(phoneActive, (on) => { if (on) { loadDriftSoundPage(); loadDriftModPage(); } }, { immediate: true });
// Simple | Full (either top bar), remembered on the device
function chooseView(v: 'simple' | 'full') {
	if (v === view.value) return;
	setView(v);
}
// The counter (docs/conventions.md, "Analytics"): the device, as the app took it (a phone, a
// tablet, or a computer), each view a visit showed (phone mode, Simple or Full), and a return
// visit (the last visit's day stays on the device, never sent)
count(`device/${usePhoneMode().onPhone.value ? 'phone' : playTablet.value ? 'tablet' : 'computer'}`);
watch(() => (phoneMode.value ? 'phone' : playActive.value ? 'simple' : 'full'), (v) => count(`view/${v}`), { immediate: true });
try { countReturn(localStorage, storageKey('last-visit')); } catch { /* private mode */ }
const SCALE_LABELS: Record<string, string> = {
	none: '(no scale)', major: 'major', naturalMinor: 'minor', pentMajor: 'pentatonic major',
	pentMinor: 'pentatonic minor', dorian: 'dorian', lydian: 'lydian', mixolydian: 'mixolydian',
	harmonicMinor: 'harmonic minor', phrygian: 'phrygian',
};

const phoneCtx = reactive({
	inst: synthInstrument,
	// The Synth's rows (the plan's item 42): the Pads page's switch and strips, and the pads' marks
	setSynthStrip, synthStripValues, SYNTH_STRIPS, noiseMask, noiseOn: noiseEnabled,
	noiseTint: computed(() => noiseHexFromMorph(noiseColor.value)),
	// Drift's Motion on the X/Y pad (the plan's item 19; its controls come to the phone with item 24)
	driftMotionView,
	// The machine the phone shows (PR 118; the top bar's RHY | BASS | DRUM, PR 121), and its lane
	// (Drums': its picked row, as Pattern Tools has it, for Loudness)
	machine,
	lane: computed(() => (drumsChosen.value ? drumPickedRow : bassChosen.value ? bassLane : synthInstrument.value)),
	bass,
	// Drums (PR 121): its rows, its slots, the picked row and its slot's Tune, Decay and Level
	drumRows: computed(() => drums.rows),
	drumSlots: computed(() => drums.slots),
	drumNames, drumHues, drummerState,
	drumPick,
	drumSlot: computed(() => knobsOf(drums, drumPick.value)), // (the drummer's drum, while it plays: item 106)
	drumKnobs: computed(() => drums.slots.map((_, k) => knobsOf(drums, k))),
	setDrumStep: (k: number, i: number, on: boolean) => setDrumCell(k, i, { on }),
	// A held step's velocity turns it on too (as a held pad's note does)
	setDrumVelocity: (k: number, i: number, v: number) => setDrumCell(k, i, { on: true, vel: v }),
	// A held step's variations (item 34): setting one turns it on
	drumVar: drumStepVars,
	setDrumVar: setDrumStepVars,
	toggleDrumMute: toggleDrumSlotMute,
	// Drift (part 3 of the plan's item 6): its plates, bars, the bar the plates edit, the bar
	// playing, and Copy (the picked bar into the next)
	drift,
	driftPlates, driftLabels, driftPick,
	driftPlaying: computed(() => (isPlaying.value ? driftBarNow.value : -1)),
	toggleDriftPlate, pickDriftBar, copyDriftBar, setDriftMark,
	currentStep, isPlaying, tempo, swing, feel, canUndo, canRedo,
	// The Sounds and Patterns steppers: the machine's own (Bass's while Bass is shown, Drums' kits and patterns)
	presets: computed(() => (driftChosen.value ? DRIFT_SOUNDS : drumsChosen.value ? (drums.drummer.on ? DRUMMER_PRESETS : DRUM_KITS) : bassChosen.value ? BASS_SOUNDS : PRESETS)),
	patterns: computed(() => (driftChosen.value ? DRIFT_PROGRESSIONS : drumsChosen.value ? DRUM_PATTERNS : bassChosen.value ? BASS_PATTERNS : PATTERNS)),
	activePresetId: computed(() => (driftChosen.value ? activeDriftSoundId.value : drumsChosen.value ? (drums.drummer.on ? drums.drummer.style : activeDrumKitId.value) : bassChosen.value ? activeBassSoundId.value : activePresetId.value)),
	activePatternId: computed(() => (driftChosen.value ? activeDriftProgressionId.value : drumsChosen.value ? activeDrumPatternId.value : bassChosen.value ? activeBassPatternId.value : activePatternId.value)),
	keyRoot: computed(() => melodyUi.keyRoot),
	keyScale: computed(() => melodyUi.keyScale),
	keyScaleLabel: computed(() => SCALE_LABELS[melodyUi.keyScale] ?? melodyUi.keyScale),
	minHz: editMinHz, maxHz: editMaxHz,
	decayMs: ampEnvDecayMs,
	cutoff: computed({
		get: () => filterCutoff.value,
		set: (v: number) => { filterCutoff.value = v; filterEnabled.value = true; },
	}),
	sweep: computed({
		get: () => (pitchMode.value === 'down' ? -pitchEnvSemitones.value : pitchEnvSemitones.value),
		set: (v: number) => {
			const n = Math.max(-48, Math.min(48, Math.round(v)));
			pitchEnvSemitones.value = Math.abs(n);
			if (pitchMode.value !== 'random' && n !== 0) pitchMode.value = n < 0 ? 'down' : 'up';
		},
	}),
	space: computed({
		get: () => (reverbEnabled.value ? reverbMix.value : 0),
		set: (v: number) => {
			reverbMix.value = v;
			reverbEnabled.value = v > 0;
			if (delayEnabled.value) delayMix.value = Math.round(v * 0.6 * 100) / 100;
		},
	}),
	togglePlay: onPlayClick,
	undo,
	redo,
	// The machine shown's presets and dice, as the Full view's steppers (a die's roll noted, so the
	// name says Rolled: item 62)
	choosePreset: (id: string) => soundPresets.value.choose(id),
	randomSound: () => soundPresets.value.roll(),
	choosePattern: (id: string) => patternPresets.value.choose(id),
	randomPattern: () => patternPresets.value.roll(),
	audition: auditionNote,
	auditionPad: (i: number, hz: number) => (bassChosen.value ? auditionBass(hz) : auditionPad(i, hz)),
	noteName: nearestNote,
	// The pads' colour of a note: Bass's drawn two octaves up, as on the desktop
	hue: (hz: number) => padHue(bassChosen.value ? hz * 4 : hz),
	// The ☰ menu's way to the whole synth: the Full view, phone mode's or the Play view's
	fullLayout: () => (phoneMode.value ? setPhoneFull(true) : chooseView('full')),
	setView: chooseView,
	guitarOpen, openGuitar: () => { guitarOpen.value = !guitarOpen.value; }, // the guitar helper (item 98)
	// ☰'s menu (the plan's item 22): PhoneLayout opens it, ProjectControls is it
	menuOpen: false,
	pageAsked: null as { page: string } | null, // a page asked for (the quick tour)
	// The machine shown's channel strip (the plan's item 23): its rail row (name, mute, level),
	// its LED and Level, and its meter
	strip: computed(() => railMachines.value.find((m) => m.id === machine.value) ?? railMachines.value[0]),
	toggleStrip: () => onRailMute(machine.value),
	setStripLevel: (v: number) => onRailLevel(machine.value, v),
	stripMeter: () => machineLevel(machine.value as any),
	viewActive: () => viewSource.active(),
	// Every pad an octave up or down (Pattern Tools' octave arrows)
	octave: (delta: number) => onEditOctaveShift(delta),
	// Every pad a note up or down the scale (Pattern Tools' Note ▾ ▴, item 87)
	noteStep: (delta: number) => onEditNoteStep(delta),
	// Shift or reverse the pattern (Pattern Tools' Move), the machine shown's
	move: (kind: MoveKind) => onEditMove(kind),
	// The menu's Reset: the pads as File → New has them (the Step Sequencer's Reset Pads), and
	// with `sound` the factory sound too (as File → New, presets' starting point)
	reset: (sound: boolean) => {
		resetSynthPadsToDefaults();
		if (sound) resetSoundToFactoryDefaults(projectState as any);
	},
	// For the top bar's tiny oscilloscope (not made reactive: a Web Audio node)
	analyser: markRaw(analyser),
	// The Play view's (the plan's item 51): Roll a song, the steppers' Rolled, the machines down the
	// side (their rail rows, LED and Level), the patterns A–F and the chain along the bottom, a drum
	// step's hit while stopped
	rollSong: rollWholeSong,
	// The style (item 64): the Simple view's Roll a song has its ▾ too
	songStyle, chooseStyle, songRolled: rolledLine,
	// Tap tempo, on the tempo's dial (item 72, TempoDial.vue): the Full view's TAP
	tapTempo: onTap, tapLabel, tapCount,
	rolled: (which: 'sound' | 'pattern') => isRolled(`${which}:${machine.value}`),
	railMachines,
	muteMachine: (id: string) => onRailMute(id),
	setMachineLevel: (id: string, v: number) => onRailLevel(id, v),
	setMachinePedals: onRailPedals, // the FX page's knobs, one beside each instrument (item 97)
	// The Drums' keys on its Pads page (item 97): the drum picked, heard while nothing plays
	drums, drumKit, hearDrum: previewDrum,
	slotNames: SLOT_NAMES,
	slots: slotView, // each one's name and whether it has notes (item 70: an empty key fainter)
	currentSlot, queuedSlot, chain, chainOn, chainPlaying, chainRepeats, songBarNow, songBars,
	chooseSlot: (i: number) => chooseSlot(i),
	// Loop | Song (items 62 and 92): the pattern showing over and over, or the whole song; what was
	// rolled, under the Roll a song key's words; a cell of the Simple
	// view's Song sheet painted or cleared, and its ×N stepped
	pickSong: (on: boolean) => playSong(on),
	paintCell: (i: number, slot: number | null) => paintChainCell(i, slot),
	stepRepeat: (i: number) => setChainRepeat(i, false),
	// The phone's Song sheet (item 112): a pattern into another, and any pattern's ambient sounds
	copySlot,
	ambience: slotAmbience,
	toggleAmbience: toggleAmbientIn,
	// The Play view's tap: a step turned on while stopped plays as it will (a beginner hears what a
	// pad does); not while its machine or slot is muted
	tapStep: (i: number, r: number) => {
		if (isPlaying.value) return;
		if (drumsChosen.value) auditionDrumStep(r, i);
		else if (bassChosen.value) auditionBass(bassLane.pitches[i]);
		else if (!synthInstrument.value?.muted) auditionPad(i, synthInstrument.value?.pitches?.[i]);
	},
	// Item 73's mockups (phone mode's FX page): A a ribbon in the machine switch's place, B a label there
	// A pattern's own pedals and mix (item 73): the FX page's SONG | JUST B
	ownNow: justNow, showingName, ownStyle: computed(() => slotColour(currentSlot.value)), setJust,
});
// PHONE END

// PARTS AND CABLES START
// The Full view in pieces (item 83; docs/cables.md). From 1200 px one part at a time is open under
// the pads, by its box (PartBoxes.vue): Compose, Sound, the pedals or Song (the machine rail).
// `activeTab` is the part open, as it's the tab picked in a narrower window; Song, which has no tab from
// 720 px (the rail is always in sight there), is a flag of its own. Not saved.
const wideFull = computed(() => wideLayout.value && !phoneActive.value);
// The Full view in a small window (item 112, way B of two mockups): the instruments at its foot, always in
// sight, so the page's pieces can follow one another down it (_notices.scss and App.vue keep clear of them)
const small = computed(() => smallLayout.value && !phoneActive.value);
watch(small, (on) => document.documentElement.classList.toggle('foot-on', on), { immediate: true });
onBeforeUnmount(() => document.documentElement.classList.remove('foot-on'));
const songOpen = ref(false);
const openPart = computed<PartId>(() => (songOpen.value && (wideFull.value || small.value) ? 'song' : activeTab.value));
function openThePart(part: PartId) {
	count(`part/${part === 'fx' ? 'pedals' : part}`);
	songOpen.value = part === 'song';
	if (part !== 'song') activeTab.value = part;
}

// The backs, where the cables are (CableBacks.vue, a chunk of its own, fetched as this layout shows):
// all four at once, by the Flip tab (item 119; a part had a back of its own too until item 89). `cables` is
// what was asked for, which the key says at once; `turned` what the pieces show: set once the backs are
// there, so all turn together. `turning`: from just before a turn until the fronts are back, the only time
// they have a transform.
const loadCableBacks = () => import('./CableBacks.vue');
const CableBacks = defineAsyncComponent(loadCableBacks);
const cables = ref(false);
const turned = ref(false);
const turning = ref(false);
const backsUsed = ref(false);
const gridEl = ref<HTMLElement | null>(null);
const TURN_MS = 760; // the last piece's turn, and a little (CableBacks' and the LAYOUT's styles)
let turns = 0;
let turnedBack: ReturnType<typeof setTimeout> | undefined;
async function showBacks(on: boolean) {
	const turn = ++turns;
	clearTimeout(turnedBack);
	cables.value = on;
	if (on) {
		turning.value = backsUsed.value = true;
		try {
			await loadCableBacks();
		} catch {
			if (turn === turns) showBacks(false); // (offline, before it was ever fetched)
			return;
		}
		// Two frames, so a back drawn for the first time starts turned away
		await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
		if (turn !== turns) return;
		count('cables/all');
	}
	turned.value = on;
	if (!on) turnedBack = setTimeout(() => { turning.value = false; }, TURN_MS);
}
/** The fronts again, at once: nothing turns */
function frontsAtOnce() {
	turns++;
	clearTimeout(turnedBack);
	cables.value = turned.value = turning.value = false;
}
/** A box opens its part; the open one, clicked again, brings its part into sight */
function openBox(part: PartId) {
	if (part === openPart.value) showThePart();
	else openThePart(part);
}
watch(wideFull, (on) => {
	if (on) return void loadCableBacks().catch(() => { /* asked for again when it's used */ });
	frontsAtOnce(); // (a narrower window, the Simple view)
}, { immediate: true });
onBeforeUnmount(() => { turns++; clearTimeout(turnedBack); });

// What a box or a key opens is often under the window's edge (a laptop's is 720 px tall), so the
// page moves up just enough to show it, the boxes still in sight
watch([openPart, turned], () => showThePart());
async function showThePart() {
	await nextTick();
	const grid = gridEl.value;
	if (!grid || !wideFull.value) return;
	const part = turned.value ? '.cb' : openPart.value === 'song' ? '.ds-rail' : openPart.value === 'compose' ? '.ds-compose' : '.ds-sound';
	const shown = grid.querySelector(part)?.getBoundingClientRect(), top = grid.querySelector('.parts-boxes')?.getBoundingClientRect();
	if (!shown || !top) return;
	const by = Math.min(shown.bottom + 16 - innerHeight, top.top - 12);
	if (by > 0) window.scrollBy({ top: by, behavior: glide() });
}
const glide = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' as const : 'smooth' as const);
// That can leave the transport over the window's top, and Play with it: a second Play shows in the
// gap over the boxes meanwhile, and a key back up to the pads (item 85). In a small window it's beside the
// instruments at the foot (item 112)
function upToThePads(e: MouseEvent) {
	window.scrollTo({ top: 0, behavior: glide() });
	// (the key goes once Play is back: the keyboard goes on to the instrument's own key)
	if (!e.detail) gridEl.value?.querySelector<HTMLElement>('.ds-instruments [aria-pressed="true"]')?.focus({ preventScroll: true });
}
const playAway = ref(false);
let playSeen: IntersectionObserver | undefined;
function watchPlay() {
	playSeen?.disconnect();
	playAway.value = false;
	const key = (wideFull.value || small.value) && gridEl.value?.querySelector('.ds-transport .tk-play');
	if (!key) return;
	playSeen = new IntersectionObserver((seen) => { playAway.value = seen[seen.length - 1].intersectionRatio < 0.6; }, { threshold: 0.6 });
	playSeen.observe(key);
}
onMounted(watchPlay);
watch([wideFull, small], watchPlay, { flush: 'post' });
onBeforeUnmount(() => playSeen?.disconnect());

// What the boxes show
const machineNow = computed(() => ({ id: machine.value, name: machineName.value }));
const keyName = computed(() => (melodyUi.keyScale === 'none' ? melodyUi.keyRoot : `${melodyUi.keyRoot} ${SCALE_LABELS[melodyUi.keyScale]}`));
const soundPresetName = computed(() => soundPresets.value.presets.find((x) => x.id === soundPresets.value.active)?.label // (as the stepper's window)
	?? (isRolled(`sound:${machine.value}`) ? 'Rolled' : 'Your own'));
const pedalsNow = computed(() => [ // (as the pedals stand)
	{ id: 'delay', name: 'Delay', on: delayEnabled.value }, { id: 'drive', name: 'Overdrive', on: driveEnabled.value },
	{ id: 'reverb', name: 'Reverb', on: reverbEnabled.value }, { id: 'tape', name: 'Lo-fi', on: tapeEnabled.value }, { id: 'pump', name: 'Pump', on: pumpEnabled.value },
]);
const meterOf = (id: string) => machineLevel(id as MachineId);
const levelNow = () => machineLevel(machine.value);
const chooseMachine = (id: string) => { machine.value = id as MachineId; };
/** For the lights on the cords: refs, so a step redraws neither the boxes nor the backs */
const cableClock = { step: currentStep, playing: isPlaying };
/** Whether an instrument plays at a step (Drift: at the start of a bar with a plate held) */
function playsAt(step: number, id: MachineId): boolean {
	const m = railMachines.value.find((x) => x.id === id);
	if (!m || m.muted || m.soloedOut) return false;
	if (id === 'drums') return drums.rows.some((r, k) => r.steps[step] && !drums.slots[k]?.muted);
	if (id === 'drift') return step === 0 && !!driftLabels.value[driftBarNow.value];
	return !!m.steps[step];
}

// What the cables show, and what a socket does: the front's own switches
const cableState = computed<PatchState>(() => ({
	machines: MACHINE_IDS.map((id) => ({ id, name: MACHINE_NAMES[id], fx: machineMix.fx[id], muted: machineIsMuted(id) })),
	chosen: machine.value, mode: melodyUi.mode,
	lfo: lfoTarget.value, lfoOn: lfoEnabled.value, pulseInUse: pulseInUse.value, fmInUse: fmInUse.value,
	bassWave: bassTile({ wave: bass.wave.value, move: bass.move.value }), pulse: drift.pulseMode,
	drums: drums.slots.map((x, k) => ({ name: drumNames.value[k], hue: drumHues.value[k], muted: x.muted })),
	pedals: { drive: driveEnabled.value, delay: delayEnabled.value, reverb: reverbEnabled.value, tape: tapeEnabled.value, pump: pumpEnabled.value },
}));
function patch(act: Act) {
	count('cables/patch');
	switch (act[0]) {
		case 'mute': return onRailMute(act[1]);
		case 'choose': return chooseMachine(act[1]);
		case 'through':
		case 'past': // (a muted one is plugged in again)
			machineMix.fx[act[1]] = act[0] === 'through';
			if (machineIsMuted(act[1])) onRailMute(act[1]);
			return;
		case 'pedal': {
			const pedal = { drive: driveEnabled, delay: delayEnabled, reverb: reverbEnabled, tape: tapeEnabled, pump: pumpEnabled }[act[1]];
			pedal.value = !pedal.value;
			return;
		}
		case 'lfo':
			if (lfoEnabled.value && lfoTarget.value === act[1]) { lfoEnabled.value = false; return; }
			lfoEnabled.value = true;
			return chooseLfoTarget(act[1]);
		case 'wave': { const to = tileSets(act[1]); bass.wave.value = to.wave; bass.move.value = to.move; return; }
		case 'pulse': drift.pulseMode = drift.pulseMode === act[1] ? 'off' : act[1]; return;
		case 'slot': return toggleDrumSlotMute(act[1]);
		case 'mode': melodyUi.mode = act[1]; return;
	}
}
// PARTS AND CABLES END

// -----------------------------------------------------------------------------------------------------------------------------------------

// THE HIT START

// One hit of the current sound (PR 94: the screen at rest; since PR 108 drawn behind the
// Envelope card's curve, EnvelopeModule): the one-shot the Export dialog would make
// (renderHit() in exportFiles.ts), rendered offline again whenever the sound changes, one render
// at a time (a change during one renders once more after it), once the settings have been
// still for HIT_SETTLE_MS. Not in phone mode (its Envelope screen has none, to spare a
// phone the renders); it renders on leaving phone mode.

// The hit: the one-shot's note (the key's root in the pads' octave) on the main wave
const hitHz = computed(() => midiToHz(midiNoteOf(currentDefaultHz.value)));
const hitPicture = shallowRef<HitPicture | null>(null);
// What it shows, for screen readers (the picture is hidden from them): "Hit: A3 Sine, 420 ms, peak −11.7 dB"
const hitText = ref('');
const hitWanted = computed(() => !phoneActive.value);
let hitDirty = true;
let hitBusy = false;
let hitAgain = false;

async function renderHitNow() {
	if (!synthInstrument.value) return;
	if (hitBusy) { hitAgain = true; return; }
	hitBusy = true;
	hitDirty = false;
	try {
		const state = exportState.value;
		const hz = hitHz.value;
		const wave = selectedWaveform.value;
		const channels = await (await exportEngine()).renderHit(state, hz, wave, hitSeconds(state, wave, hz));
		const name = `${nearestNote(hz)} ${padWaveLabel(wave)}`;
		hitPicture.value = { channels, sampleRate: state.sampleRate, hz, title: name };
		hitText.value = `Hit: ${name}, ${formatLength((channels[0].length / state.sampleRate) * 1000)}, peak ${formatPeak(peakOf(channels))}`;
		if (machine.value === 'rhythm') await renderKeepHit(state, hz, wave, name);
		else keepHitDirty = true;
	} catch (err) {
		console.warn('The hit could not be rendered:', err);
	} finally {
		hitBusy = false;
		if (hitAgain) {
			hitAgain = false;
			if (hitWanted.value) renderHitNow(); else hitDirty = true;
		}
	}
}

// Rendered once the settings have been still for HIT_SETTLE_MS, so a knob drag doesn't render
// it on every step
const HIT_SETTLE_MS = 120;
let hitTimer: ReturnType<typeof setTimeout> | null = null;
watch(() => [synthInstrument.value ? exportState.value : null, selectedWaveform.value, hitHz.value], () => {
	hitDirty = true;
	if (hitTimer) clearTimeout(hitTimer);
	hitTimer = setTimeout(() => { hitTimer = null; if (hitWanted.value) renderHitNow(); }, HIT_SETTLE_MS);
});
onBeforeUnmount(() => { if (hitTimer) clearTimeout(hitTimer); });
watch(hitWanted, (wanted) => { if (wanted && hitDirty) renderHitNow(); });
// The chip's hit is rendered only while Rhythm is shown: back on Rhythm, render it if the sound changed
watch(machine, (m) => { if (m === 'rhythm' && keepHitDirty && hitWanted.value) renderHitNow(); });
onMounted(() => { if (hitWanted.value) renderHitNow(); });

// THE HIT END

// -----------------------------------------------------------------------------------------------------------------------------------------

// SAMPLE START

// A sound recorded from the microphone, played by the pads as the 'sample' wave (sample.ts,
// useSampleRecorder.ts, SampleTile.vue). A recording is one undo step, and puts the recording
// on every pad (as a wave tile's click does) and plays it once on A3, as recorded.
const recorder = useSampleRecorder(audioCtx);

const sampleBusy = computed(() => ['asking', 'listening', 'recording'].includes(recorder.state.value));
// What the phone's REC button says while it's busy, or after nothing was heard
const sampleStatus = computed(() => ({
	asking: 'Allow mic', listening: 'Listening', recording: 'Rec…', denied: 'No mic', silent: 'Nothing', unsupported: 'No mic',
} as Record<string, string>)[recorder.state.value] ?? '');

// A click on the Sample strip's picture (item 38): the recording, as the pads play it on A3,
// Length applied, dry, at a preview's level (auditionNote()'s); only while stopped, as the
// other pictures, and not while the Synth is muted, as its keys
function hearSample() {
	const inst = synthInstrument.value;
	if (isPlaying.value || !sample.value || !inst || inst.muted) return;
	playSampleNow(sample.value, sampleLength.value, Math.min(1, 0.8 * (inst.channelVolume ?? 1)));
}

async function recordSample() {
	const rec = await recorder.record();
	if (!rec) return;
	sample.value = { data: encodeSample(rec), sampleRate: audioCtx.sampleRate };
	// A new recording plays whole, and Random may pick it (its dice badge lit)
	sampleLength.value = SAMPLE_LENGTH_DEFAULT;
	if (!randomWaves.value.includes(SAMPLE_WAVE)) randomWaves.value = RANDOM_WAVE_IDS.filter(w => w === SAMPLE_WAVE || randomWaves.value.includes(w));
	applyWaveToAll('sample');
	auditionNote(SAMPLE_ROOT_HZ, 'sample', { noise: false });
	count('tool/sample');
}

// SAMPLE END

// -----------------------------------------------------------------------------------------------------------------------------------------

// THE AUDIO'S REST START

// After a minute of silence the AudioContext is suspended, so the browser's audio thread stops
// (item 54; src/composables/useAudioRest.ts): a minute stopped, with no take or microphone
// recording, no note started (a note between two checks counts) and the output (the views'
// analyser, after Volume) silent. Every way to make a sound resumes it first, as at the page's
// first click.
const restBuf = new Float32Array(analyser.fftSize);
useAudioRest(audioCtx, {
	busy: () => isPlaying.value || take.state.value !== 'off' || sampleBusy.value || soundingRecently(2 * AUDIO_REST_CHECK_MS),
	peak: () => analyserPeak(analyser, restBuf),
});

// THE AUDIO'S REST END
</script>

<style scoped>
.pt-card .pt-section {
	margin-bottom: 8px;
}

.pt-card .pt-rule {
	margin: 10px 0;
}

@media (min-width: 1280px) {
	.pt-card,
	.pt-panel {
		padding: 10px 12px;
	}

	.pt-title {
		font-size: 14px;
		margin-bottom: .3rem;
	}

	.pt-btn {
		padding: 4px 8px;
		line-height: 1.1;
	}

	.pt-btn-group .pt-btn {
		min-height: 28px;
	}

	.pt-knob-row {
		gap: 10px;
	}
}

.pt-card,
.pt-panel {
	padding: 12px 14px;
}

.pt-title {
	margin: 0 0 .35rem;
}

/* An LED: the LEDs' colour while the lane plays (PR 93; the accent until then) */
.mute-dot {
	flex: none;
	width: 12px;
	height: 12px;
	padding: 0;
	border: 0;
	border-radius: 50%;
	background: var(--hw-led);
	box-shadow: 0 0 6px var(--hw-led), inset 0 0 0 1px rgba(255, 255, 255, .08);
	cursor: pointer;
	transition: transform .15s ease, filter .15s ease;
}

.mute-dot:hover {
	transform: scale(1.1);
}

.mute-dot.muted {
	filter: grayscale(.7) brightness(.7);
}

/* LAYOUT START
   In pieces since item 83 (see the template's LAYOUT comment; docs/cables.md, and docs/conventions.md,
   "Layout"). From 1200 px: the pads' piece across the page, four boxes under it, and the one part
   that's open. Under 1200 px: the rail beside the transport, the steps across, then the tabs (Compose,
   Sound, Pedals) and the one they show. Under 720 px everything is one column, the rail a fourth tab and
   the instruments along the window's foot (item 112). Inside
   Sound each row is filled edge to edge, and a card stretched taller than its controls keeps them
   centred. */

/* THE PIECES START: each has a body of its own, a light top edge and a shadow on the page, which
   shows in the gaps between them (one frame held them all until item 83: _drumSequencer.scss's, which
   phone mode and the Simple view keep). Their colours: _themes.scss */
.in-pieces {
	--piece-gap: 28px;
	--top-gap: var(--piece-gap); /* under the top bar, where its cord hangs (TopCord.vue) */
	--piece-r: 18px;
	--piece-body: linear-gradient(165deg, var(--piece-from, var(--pt-surface-1)), var(--piece-to, var(--pt-surface-2)) 75%);
	--piece-drop: 0 2px 0 rgb(0 0 0 / .55), 0 12px 24px rgb(0 0 0 / .42);
}

.drum-sequencer.in-pieces {
	background: none;
	box-shadow: none;
	border-radius: 0;
}

.in-pieces .ds-topbar,
.in-pieces .ds-transport,
.in-pieces .ds-steps,
.in-pieces .ds-rail,
.in-pieces .ds-tabs,
.in-pieces .ds-section {
	border: 1px solid var(--piece-edge);
	border-radius: var(--piece-r);
	background: var(--piece-body);
	box-shadow: inset 0 1px 0 var(--piece-hi), var(--piece-drop);
}

/* Roll a song's style list open over the pads: over their numbers and marks too (item 85) */
.in-pieces .ds-transport.list-open {
	z-index: 60;
}

/* The instrument's colour along the top of its pads (item 71; along Sound's too until item 96) */
.in-pieces .ds-steps {
	box-shadow: inset 0 3px 0 var(--mc), var(--piece-drop);
}

.in-pieces .ds-topbar {
	margin-bottom: var(--top-gap);
	padding: 8px 10px;
}


/* (the top bar was a frame in a frame) */
.in-pieces .ds-topbar :deep(.pc-toolbar) {
	padding: .35rem .5rem;
	border-color: transparent;
	background: none;
}

@media (max-width: 1199.98px) {
	.in-pieces {
		--piece-gap: 22px;
	}

	/* The tabs and the panel they show are one piece */
	.in-pieces .ds-tabs {
		border-bottom: 0;
		border-radius: var(--piece-r) var(--piece-r) 0 0;
		z-index: 1;
	}

	.in-pieces .ds-section {
		margin-top: calc(-1 * var(--piece-gap));
		border-top: 0;
		border-radius: 0 0 var(--piece-r) var(--piece-r);
	}
}

@media (max-width: 719.98px) {
	.in-pieces {
		--piece-gap: 18px;
	}

	.in-pieces .ds-section {
		padding: 12px 8px 8px;
	}
}

/* THE PIECES END */

/* The About panel's "?" key (item 56), a cap as tall as the gear */
.about-key {
	width: 34px;
	height: 34px;
	padding: 0;
	border-radius: .5rem;
	font-weight: 700;
	font-size: 15px;
}

/* The guitar helper's (item 98), in the LEDs' colour: it's there because it's on */
.guitar-key {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	color: var(--hw-led);
}

/* Under 576 px the gear's panel has it instead (SettingsMenu's About and help), so the project's
   name keeps its room */
@media (max-width: 575.98px) {
	.about-key:not(.guitar-key) {
		display: none;
	}
}

/* The logo, at the top bar's left end (ProjectControls' brand slot) */
.topbar-logo {
	--logo-size: 44px;
	margin: -4px 10px -4px 0;
	vertical-align: top;
}

/* The logo's link back to the main site */
.topbar-home {
	display: block;
	border-radius: 6px;
	transition: filter .15s;
}

.topbar-home:hover {
	filter: brightness(1.25);
}

/* Narrower, the sun alone: the project's name needs the room */
@media (max-width: 991.98px) {
	.topbar-logo {
		margin-right: 4px;
	}

	.topbar-logo :deep(.al-words) {
		display: none;
	}
}

/* Narrow windows: no logo either (the gear's panel has the link instead) */
@media (max-width: 575.98px) {
	.topbar-home {
		display: none;
	}
}

.ds-grid {
	position: relative;
	display: grid;
	gap: var(--piece-gap);
	align-items: start;
}

.ds-transport {
	grid-area: transport;
}

.ds-steps {
	grid-area: steps;
}

/* Steady (the plan's item 10): over 640 px, where every machine's pads are one row, the Step
   Sequencer card is as tall whichever machine it shows (Drums', the tallest: 321 px), its pads
   centred in what's left under the header. Until then it was 189 px on Rhythm, 236 on Drift and
   about 320 on Bass and Drums, so everything under it moved at each switch. Under 640 px the pads wrap into two rows and the
   machines differ too much (366–522 px): there it stays each machine's own height.
   Item 38: the pads are at the top (PR 128 centred them, so the Synth's pads were 141 px from
   the card's top and Bass's 77: Synth → Bass moved them 64 px), and every machine's first row
   is 75 px from the card's top, where the Synth's and Bass's pads are under their ⋮ and step
   numbers: Drums' cells 11 px lower (its grid 11 px shorter at the bottom, so the card stays
   321 px), Drift's plates 27 px lower. The room under the Synth's pads is for its rows (item
   42). */
@media (min-width: 640.02px) {
	.ds-steps {
		display: flex;
		flex-direction: column;
		min-height: var(--steps-h, 321px);
	}

	.ds-steps>.step-card__grid {
		margin-block: 0 auto;
	}

	.ds-steps>.step-card__grid[data-machine="drums"] {
		padding-bottom: 7px;
	}

	.ds-steps>.step-card__grid[data-machine="drums"]>.drum-pads {
		padding-top: 15px;
		padding-bottom: 0;
	}

	.ds-steps>.step-card__grid[data-machine="drift"]>.drift-pads {
		padding-top: 31px;
	}
}

/* The Synth's rows (the plan's item 42), under its pads in the room item 38 left: the card
   stays 321 px tall at 1600 px */
.synth-strips {
	padding-top: 28px;
}

@media (max-width: 639.98px) {
	.synth-strips {
		padding-top: 24px;
	}

	/* Pads 1–8's rows, in the grid's row gap under them (item 71): the gap leaves room for the
	   notes' names */
	.synth-strips.strips-half {
		padding-top: 0;
	}
}

.ds-rail,
.ds-section {
	align-self: stretch;
}

/* Where the Song part comes from 1200 px, a grid item itself */
#song-place {
	display: contents;
}

/* MASTER, in the Pedals' top line: the size of SONG and JUST B beside it (PedalPatterns.vue; item 109) */
.fx-master :deep(.pill-switch) {
	height: 22px;
	padding: 0 8px 0 6px;
	border-radius: 6px;
	font: 600 11px var(--pt-font);
}

.ds-tabs {
	display: none;
}

/* Transport: the knobs, the display (item 50; the preset boxes until then), Roll a song and Play */
.transport-row {
	display: flex;
	align-items: center;
	gap: 18px;
}

.transport-knobs {
	display: flex;
	align-items: center;
	gap: 14px;
}

.transport-display {
	flex: 1 1 auto;
	margin: 0 auto;
}

.transport-right {
	display: flex;
	align-items: center;
	gap: 18px;
}

/* Sound, Compose: their cards on a piece */
.ds-section {
	display: flex;
	flex-direction: column;
	gap: 14px;
	min-width: 0;
	padding: 10px;
}

.ds-section-title {
	margin: 2px 6px 0;
	font-size: 13px;
	font-weight: 700;
	line-height: 1.3;
	letter-spacing: .2em;
	text-transform: uppercase;
	color: var(--pt-text);
	opacity: .85;
}

/* Sound: the waves, and two rows of cards, each filled edge to edge */
.sound-row {
	display: grid;
	gap: 14px;
	align-items: stretch;
	min-width: 0;
}

/* Envelope, Pitch, Filter and Noise: the screens take what the knobs leave */
.sound-row-2 {
	grid-template-columns: minmax(0, 1.9fr) minmax(114px, 1fr) minmax(0, 2.23fr) minmax(158px, 1.36fr);
}

/* FM, Unison and the LFO */
.sound-row-3 {
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 2.45fr);
}

.sound-row-2>.module,
.sound-row-3>.module {
	min-height: 150px;
}

/* Every module fills its cell; a stretched card keeps its controls centred */
.ds-section .module {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.ds-section .module> :deep(.pt-card),
.ds-section .module>.noise-tv-bg,
.ds-section .module>.noise-tv-bg> :deep(.pt-card) {
	flex: 1 1 auto;
	display: flex;
	flex-direction: column;
}

.ds-section .module :deep(.pt-collapse-body) {
	flex: 1 1 auto;
	display: flex;
	flex-direction: column;
	justify-content: center;
}

/* Envelope, Pitch and Filter: knobs spread evenly across each card */
.sound-row-2 :deep(.pt-subblock) {
	width: 100%;
	margin: 0;
}

.sound-row-2 :deep(.pt-knob-row) {
	justify-content: space-evenly;
	flex-wrap: nowrap;
}

.ds-compose .module.melody {
	flex: 1 1 auto;
}

/* ONE PART AT A TIME: the box that's open, or under 1200 px the tab picked. The pedals are a part
   of their own (the box, or the tab), in the Sound section with Sound's cards hidden */
.ds-grid[data-tab="song"] .ds-sound,
.ds-grid[data-tab="song"] .ds-compose,
.ds-grid[data-tab="compose"] .ds-sound,
.ds-grid[data-tab="sound"] .ds-compose,
.ds-grid[data-tab="sound"] .module.fx,
.ds-grid[data-tab="fx"] .ds-compose,
.ds-grid[data-tab="fx"] .ds-sound-head,
.ds-grid[data-tab="fx"] .sound-row {
	display: none;
}

/* The tab or the box names Compose */
.ds-section-title:not(.ds-shead) {
	display: none;
}

/* From 1200 px (F and H of item 83's mockups). The pads' piece: the knobs, the display and Play over
   the instruments' keys and the Step Sequencer, one body with a groove between; the boxes, which
   bring the gap over them (PartBoxes.vue); the open part, the page's width, 12 px under its box and
   joined to it */
@media (min-width: 1200px) {
	.ds-grid {
		--steps-h: 326px;
		--part-h: 379px; /* every part's height, the Sound's on every instrument, and every back's (item 88) */
		--parts-gap: 92px; /* over the boxes, where the cord hangs */
		gap: 0;
		grid-template-columns: 206px minmax(0, 1fr);
		grid-template-areas:
			"transport transport"
			"instruments steps"
			"parts parts"
			"part part";
	}

	.in-pieces .ds-transport {
		padding-inline: 22px;
		border-bottom: 0;
		border-radius: var(--piece-r) var(--piece-r) 0 0;
		box-shadow: inset 0 1px 0 var(--piece-hi);
		z-index: 1;
	}

	/* (20 px, from 26: the display's KEY has room for both names of what was rolled, item 102) */
	.transport-row {
		gap: 20px;
	}

	.transport-display {
		max-width: 470px;
	}

	/* A laptop's width: a little closer together, so the display keeps its three columns beside
	   Loop | Song (item 92) */
	@media (max-width: 1439.98px) {
		.in-pieces .ds-transport { padding-inline: 16px; }
		.transport-row { gap: 18px; }
		.transport-knobs { gap: 10px; }
		.transport-right { --ls-side: 62px; --tk-play: 108px; }
	}

	.ds-instruments,
	.in-pieces .ds-steps {
		align-self: stretch;
		border: 1px solid var(--piece-edge);
		background: linear-gradient(180deg, color-mix(in oklab, var(--pt-surface-1), var(--pt-surface-2) 35%), var(--pt-surface-2) 80%);
		box-shadow: inset 0 3px 0 var(--mc), var(--piece-drop);
	}

	.ds-instruments {
		grid-area: instruments;
		border-width: 0 0 1px 1px;
		border-radius: 0 0 0 var(--piece-r);
	}

	.in-pieces .ds-steps {
		border-width: 0 1px 1px 0;
		border-radius: 0 0 var(--piece-r) 0;
	}

	/* (its keys say it's muted, and show its picture) */
	.ds-steps .ds-head {
		min-width: 86px;
	}

	.ds-parts {
		grid-area: parts;
	}

	/* In the gap's left end, clear of the cord to the first box at every width, so Play is its sign
	   alone */
	.ds-play {
		grid-area: parts;
		place-self: start;
		display: flex;
		align-items: flex-start;
		gap: 7px;
		margin-top: 25px;
		z-index: 4;
		animation: ds-play-in .2s ease-out;
	}

	.ds-up {
		height: 40px;
		padding: 0 9px;
		border-radius: 10px;
		font: 700 12px var(--pt-font);
	}


	@keyframes ds-play-in {
		from { opacity: 0; }
	}

	/* All four one height, so opening another moves nothing (item 88, the maintainer's note 6 after
	   PR 211: Song was 279 px, Pedals 338, Compose 422) */
	.ds-rail,
	.ds-section {
		grid-area: part;
		min-height: var(--part-h);
		margin-top: 12px;
	}

	.ds-grid:not([data-tab="song"]) .ds-rail {
		display: none;
	}

	/* (the first and the last box stand on their part's corner) */
	.in-pieces .ds-compose {
		border-top-left-radius: 0;
	}

	.in-pieces .ds-rail {
		border-top-right-radius: 0;
	}

	/* ONE TOP LINE (item 96, the maintainer's note 2 after PR 217): every part's names, in one kind of
	   letters, on a line 26 px tall, 12 px under its edge and 17 px in, with what belongs to the whole
	   part at its right end; what's in the part starts 48 px down and ends 17 px over its foot. An
	   instrument's name is in its colour. The rail's half is in MachineRail.vue (.is-part) */
	.ds-section {
		padding: 11px 16px 16px;
	}

	.ds-sound-head,
	.ds-section .module:is(.pattern-tools, .melody, .fx) :deep(.pt-subheader) {
		flex: none;
		height: 26px;
	}

	.ds-section .ds-shead,
	.ds-rail :deep(.mr-title),
	.ds-section .module:is(.pattern-tools, .melody, .fx) :deep(.pt-title) {
		height: auto;
		margin: 0;
		font: 700 14px/1 var(--pt-font);
		letter-spacing: .1em;
		text-transform: uppercase;
		white-space: nowrap;
		color: var(--pt-text);
		opacity: 1;
	}

	.ds-section .ds-shead b,
	.ds-section .pattern-tools :deep(.pt-title) b {
		font-size: inherit;
		color: var(--mc);
		letter-spacing: inherit;
		text-shadow: 0 0 14px color-mix(in oklab, var(--mc) 35%, transparent);
	}

	/* The cards Compose's two and the pedals were give their names to that line: Compose's frames start
	   under it, and the pedals have none (a frame in a frame) */
	.ds-section .module:is(.pattern-tools, .melody, .fx) > :deep(.pt-card) {
		padding: 0;
		border: 0;
		background: none;
		box-shadow: none;
	}

	.ds-section .module:is(.pattern-tools, .melody) :deep(.pt-collapse-body) {
		margin-top: 10px;
		padding: 12px 14px;
		border: 1px solid rgb(255 255 255 / .08);
		border-radius: var(--pt-radius);
		background: linear-gradient(145deg, var(--pt-surface-1), var(--pt-surface-2));
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / .05);
	}

	/* A low window, a laptop's: the spaces round the top bar and over the boxes are smaller, so the
	   four boxes' names are in sight under the pads (item 85; the cord is thinner: PartBoxes.vue) */
	@media (max-height: 719.98px) {
		.ds-grid { --parts-gap: 56px; }
		.in-pieces { --top-gap: 14px; }
		.in-pieces .ds-topbar { margin-top: -8px; }
		.ds-play { margin-top: 5px; }
	}

	/* Compose: Pattern Tools beside the Melody Maker */
	.ds-compose {
		display: grid;
		grid-template-columns: minmax(0, .52fr) minmax(0, 1fr);
	}

	/* Sound: the waves at the left, as tall as the two rows of cards beside them */
	.ds-sound {
		display: grid;
		grid-template-columns: 420px minmax(0, 1fr);
		grid-template-rows: auto minmax(0, 1fr) minmax(0, 1fr);
		grid-template-areas: "head head" "one two" "one three";
	}

	/* (its rows' gap is 14 px, 12 on the other three: 10 under the top line, as in every part) */
	.ds-sound-head { grid-area: head; margin-bottom: -4px; }
	.ds-sound:is([data-bass], [data-drums], [data-drift]) > .ds-sound-head { margin-bottom: -2px; }

	.sound-row-1 { grid-area: one; }
	.sound-row-1 :deep(.pt-card) { padding: 10px; }
	.sound-row-2 { grid-area: two; }
	.sound-row-3 { grid-area: three; }

	/* (the same size on every card: ShapePad.vue's plain ones have it) */
	.sound-row-2 :deep(.sp-card:not(.sp-plain) .sp-minis) {
		zoom: 1.16;
	}

	/* Pedals: larger, in one row with the lo-fi deck */
	.in-pieces .ds-grid[data-tab="fx"] .ds-sound {
		grid-template: "fx" minmax(0, 1fr) / minmax(0, 1fr);
	}

	/* (the pedals' panel fills the part on every instrument, so switching doesn't move them) */
	.ds-grid[data-tab="fx"] #effects-panel {
		grid-area: fx;
	}

	.module.fx .fx-pair {
		zoom: 1.32;
		grid-template-columns: repeat(3, 128px) minmax(0, 372px);
		grid-template-rows: 82.5px 82.5px;
		justify-content: center;
		align-items: center;
		gap: 18px;
	}

	/* (the two decks one over the other beside them, together as tall as they are and as far apart: item 116) */
	.module.fx .fx-pair > :nth-child(-n + 3) { grid-row: 1 / span 2; }
	.module.fx .fx-pair :deep(.deck-pedal.is-deck) { height: 82.5px; }
	.module.fx .fx-pair :deep(.is-deck .panel-bottom) { padding-top: 9px; }
	.module.fx .fx-pair :deep(.is-deck .deck-window) { height: 54px; }
	/* ("not the song's" under the upper one, in the gap) */
	.module.fx .fx-pair > :nth-child(4)[data-own]::after { bottom: -16.5px; padding-block: 1px 2px; }

	/* ...their words with them, so these are the smaller sizes: 10 px or more once enlarged */
	.module.fx .fx-pair :deep(.ps-label) { font-size: 7.68px; line-height: 7.68px; min-height: 15.36px; }
	.module.fx .fx-pair :deep(.ms-word) { font-size: 8px; }
	.module.fx .fx-pair :deep(.knob-small .knob-label) { font-size: 8.8px; }
	.module.fx .fx-pair.pedalboard :deep(.footswitch::after) { font-size: 7.6px; }

}

/* A small laptop: the page is narrower than its widest (1302 px), Sound's cards with it */
@media (min-width: 1200px) and (max-width: 1333px) {
	.ds-sound {
		grid-template-columns: 364px minmax(0, 1fr);
	}
}

/* THE TURN START: the open part turns away with the boxes as the four backs come round (CableBacks.vue
   has their half, PartBoxes.vue the boxes'). It has a transform only while the backs show or a turn is
   on: at rest the front is drawn flat, its pop-ups placed as ever */
.ds-grid[data-turning] .ds-rail,
.ds-grid[data-turning] .ds-section {
	transform: perspective(2400px) rotateY(0deg);
	-webkit-backface-visibility: hidden;
	backface-visibility: hidden;
	transition: transform .46s cubic-bezier(.45, .05, .3, 1), visibility 0s;
}

/* Turned away and still, it isn't drawn at all; and it's as tall as they are */
.ds-grid[data-cables="all"] .ds-rail,
.ds-grid[data-cables="all"] .ds-section {
	height: var(--part-h);
	min-height: 0;
	transform: perspective(2400px) rotateY(180deg);
	visibility: hidden;
	transition: transform .46s cubic-bezier(.45, .05, .3, 1), visibility 0s .72s;
}

@media (prefers-reduced-motion: reduce) {
	.ds-grid .ds-rail,
	.ds-grid .ds-section {
		transition: none !important;
	}
}

/* THE TURN END */

/* Tablets: the tabs, and the panel they show */
@media (max-width: 1199.98px) {
	.ds-grid {
		grid-template-areas:
			"transport rail"
			"steps steps"
			"tabs tabs"
			"panel panel";
	}

	.ds-rail {
		grid-area: rail;
		min-height: 170px;
	}

	.ds-section {
		grid-area: panel;
	}

	/* The tabs as hardware (item 71, the maintainer's note 14; way C of three mockups): one
	   ribbon of caps along the top of their piece, the picked one sunk with its name lit in the LEDs' colour (until
	   then tabs in the accent's glow, which blended into the theme) */
	.ds-tabs {
		grid-area: tabs;
		display: flex;
		gap: 0;
		padding: 4px;
	}

	.ds-tab {
		flex: 1;
		padding: 12px 14px;
		border: 0;
		border-radius: 0;
		background: linear-gradient(var(--cap-hi), var(--cap-lo));
		box-shadow: inset 0 1px 0 rgb(255 255 255 / .1), inset -1px 0 0 rgb(0 0 0 / .5);
		color: color-mix(in oklab, var(--cap-ink) 72%, transparent);
		font: inherit;
		font-size: .8rem;
		font-weight: 700;
		letter-spacing: .14em;
		text-transform: uppercase;
		cursor: pointer;
	}

	.ds-tab:first-child {
		border-radius: 8px 0 0 8px;
	}

	.ds-tab:last-child {
		border-radius: 0 8px 8px 0;
		box-shadow: inset 0 1px 0 rgb(255 255 255 / .1);
	}

	.ds-tab.on {
		color: var(--hw-led);
		text-shadow: 0 0 8px color-mix(in oklab, var(--hw-led), transparent 30%);
		background: linear-gradient(color-mix(in oklab, var(--pt-surface-2), black 35%), color-mix(in oklab, var(--pt-surface-2), black 15%));
		box-shadow: inset 0 2px 5px rgb(0 0 0 / .65), 0 0 10px color-mix(in oklab, var(--hw-led), transparent 80%);
	}

	.ds-tab:focus-visible {
		outline: 2px solid var(--pt-ring);
		outline-offset: 2px;
	}

	/* Pedals tab: the pedals at their desktop size (118 px wide at 1600 px), centred, the tape
	   deck under them as wide as the three: wider, they looked stretched (190 px) */
	.module.fx .fx-pair {
		grid-template-columns: repeat(3, minmax(0, 120px));
		justify-content: center;
		column-gap: 28px;
	}

	/* The transport: the display on a row of its own under the knobs and the keys; the card as
	   tall as the rail beside it, its rows centred (220 px beside a 380 px rail until item 50) */
	.transport-row {
		flex-wrap: wrap;
		row-gap: 12px;
		justify-content: space-between;
	}

	.transport-display {
		order: 3;
		flex: 1 1 100%;
		margin: 0;
	}

	/* The keys as wide as the card (TransportKeys.vue) */
	.transport-right {
		flex: 1 1 100%;
		--ls-side: 62px;
		--tk-play: 108px;
	}

	.ds-transport {
		align-self: stretch;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}
}

/* The top at 720–1199 px (item 71, the maintainer's note 15; way B of two mockups): the display
   on top, as wide as the card, the knobs under it and the keys at the bottom, filling the card
   (until then an empty band over the knobs, beside a rail squeezed into two lines a row); the
   rail a little wider */
@media (min-width: 720px) and (max-width: 1199.98px) {
	.ds-grid {
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
	}

	/* Item 112 (way A of three mockups; the maintainer's note 4 after PR 234): the knobs two by two, larger,
	   each with its name and its number beside it, in what the display and the keys leave; the keys two even
	   rows (TransportKeys.vue), the song's parts lettered (SongDisplay.vue) */
	.transport-row {
		flex: 1;
		display: grid;
		grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
		gap: 11px;
	}

	.transport-display {
		order: -1;
	}

	.transport-knobs {
		--dial: 72px;
		display: grid;
		grid-template-columns: repeat(2, minmax(max-content, 1fr));
		align-content: space-evenly;
		gap: 6px;
	}

	.transport-knobs :is(.knob-wrap, .tempo-wrap) {
		display: block;
		height: var(--dial);
	}

	.transport-knobs :deep(.knob-wrapper) {
		width: max-content;
		display: grid;
		grid-template-columns: var(--dial) auto;
		column-gap: 8px;
		height: 100%;
	}

	.transport-knobs :deep(.knob-dial) {
		grid-area: 1 / 1;
		width: var(--dial);
	}

	.transport-knobs :deep(.knob-label) {
		grid-area: 1 / 2;
		padding-top: calc(var(--dial) * .5 - 30px);
		font-size: 13px;
		line-height: 18px;
		text-align: left;
	}

	.transport-knobs :is(.knob-wrap > .stepper-value, .tempo-stepper) {
		position: absolute;
		left: calc(var(--dial) + 8px);
		top: calc(var(--dial) * .5 - 6px);
		margin: 0;
	}

	.transport-knobs .stepper-value {
		font-size: 15px;
		padding-block: 3px;
	}

	/* (the cell as wide as what's beside its dial, which is laid over it) */
	.transport-knobs .knob-wrap { min-width: calc(var(--dial) + 64px); }
	.transport-knobs .tempo-wrap { min-width: calc(var(--dial) + 118px); }
	.transport-knobs .tempo-stepper { gap: 4px; }
	.transport-knobs .tempo-stepper .stepper-value { min-width: 44px; padding-inline: 4px; }
	.transport-knobs .stepper-btn { height: 25px; }

	.transport-knobs .tap-btn {
		top: calc(var(--dial) * .5 - 31px);
		right: auto;
		left: calc(var(--dial) + 64px);
		padding: 4px 6px;
	}
}

@media (min-width: 800px) and (max-width: 1199.98px) {
	.transport-knobs { --dial: 85px; }
}

/* (the widest: the rail beside it is lower, its ambient sounds on one line, and nothing gets taller) */
@media (min-width: 1120px) and (max-width: 1199.98px) {
	.transport-row { gap: 8px; }
	.transport-knobs { --dial: 70px; gap: 3px; }
}

/* A small window (item 112, way B of two mockups, the maintainer's note 3 after PR 234): one column,
   where the song is and Play first, then the pads, then the tabs, the rail one of them (Song: on top of
   everything until then). The instruments are along its foot, whichever part is in sight */
@media (max-width: 719.98px) {
	.ds-grid {
		grid-template-columns: minmax(0, 1fr);
		grid-template-areas:
			"transport"
			"steps"
			"tabs"
			"panel";
		padding-bottom: calc(var(--foot-h) + 4px);
	}

	.in-pieces .ds-rail {
		grid-area: panel;
		margin-top: calc(-1 * var(--piece-gap));
		padding-top: 12px;
		border-top: 0;
		border-radius: 0 0 var(--piece-r) var(--piece-r);
	}

	.ds-grid:not([data-tab="song"]) .ds-rail {
		display: none;
	}

	/* (the smallest phones: nothing past the window's edge) */
	@media (max-width: 399.98px) {
		.transport-knobs { width: 100%; justify-content: space-between; gap: 0; }
	}

	@media (max-width: 359.98px) {
		.transport-knobs :deep(.knob-medium) { width: 50px; }
		.transport-knobs .tempo-stepper { gap: 2px; }
	}

	/* (its keys at the foot show its picture and say it's muted) */
	.ds-steps .ds-head {
		min-width: 86px;
	}

	/* (Roll a song's list of styles, over the foot) */
	.in-pieces .ds-transport.list-open { z-index: 1001; }

	.transport-display {
		order: -2;
	}

	.transport-right {
		order: -1;
	}

	.ds-foot {
		position: fixed;
		z-index: 1000; /* (over the pads' numbers, under the menus: 1001) */
		left: 0;
		right: 0;
		bottom: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 0;
		padding: 8px max(12px, env(safe-area-inset-right, 0px)) calc(9px + env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px));
		border-top: 1px solid var(--piece-edge);
		background: var(--pt-surface-1);
		box-shadow: inset 0 1px 0 var(--piece-hi), 0 -8px 20px rgb(0 0 0 / .4);
		transition: grid-template-columns .2s ease-out;
	}

	.ds-foot.with-play {
		grid-template-columns: minmax(0, 1fr) 81px;
	}

	/* (it comes in from the window's edge as the others make room) */
	.ds-foot-play :deep(.tk-play) {
		width: 73px;
		height: 51px;
		margin-left: 8px;
		border-radius: 12px;
	}

	@media (max-height: 479.98px) {
		.ds-foot-play :deep(.tk-play) { height: 35px; }
	}

	@media (prefers-reduced-motion: reduce) {
		.ds-foot { transition: none; }
	}

	.drum-sequencer {
		background: none;
		box-shadow: none;
	}

	.transport-row {
		justify-content: space-evenly;
	}

	.transport-right {
		justify-content: space-evenly;
	}

	.ds-transport {
		align-self: auto;
	}

	/* (two by two: the filter, Noise and the LFO each a line of their own) */
	.sound-row-2,
	.sound-row-3 {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.sound-row>.module:is(.filter, .noise, .mod) {
		grid-column: 1 / -1;
	}

	.sound-row-2>.module {
		min-height: 115px;
	}

	/* Pedals tab: the three pedals still across (about 110 px each), the deck under them */
	.module.fx .fx-pair {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		column-gap: 8px;
		row-gap: 16px;
	}

	.ds-tab {
		padding: 12px 4px;
		font-size: .72rem;
		letter-spacing: .06em;
	}
}

/* THE INSTRUMENT SHOWN START (item 71, way B of three mockups): a place of its own, named big in
   its colour (--mc, per machine in _themes.scss) with its picture over the pads and over Sound,
   and a line of its colour along the top of both, as the Simple view's cards are in their colours.
   The colour is never the only sign: the name and the picture say it too. */
.ds-head,
.ds-shead {
	display: flex;
	align-items: center;
	gap: 8px;
	margin: 0;
}

.ds-head b,
.ds-shead b {
	color: var(--mc);
	letter-spacing: .1em;
	text-transform: uppercase;
	text-shadow: 0 0 14px color-mix(in oklab, var(--mc) 35%, transparent);
}

.ds-head b {
	font-size: 21px;
	line-height: 1;
}

.ds-shead b {
	font-size: 15px;
	line-height: 1;
}

/* The name's room is fixed (the longest name and its picture fit), so the presets after it never
   move from one instrument to the next (item 71, the header steady) */
.ds-head {
	flex: none;
	min-width: 150px;
}

.ds-head-pic {
	flex: none;
	width: 42px;
	height: 28px;
}

/* No taller than the headers were (the Step Sequencer's caps, 23 px; Sound's title, 17 px), so
   no card grows: the picture reaches into the header's padding */
.ds-head {
	height: 23px;
}

.ds-head .ds-head-pic {
	margin-block: -2.5px;
}

/* Sound's: the old title's line (13 px × 1.3) under its 2 px, so the Synth's rows keep their
   heights to the pixel; its room fixed too, so its presets don't move either */
.ds-shead {
	height: calc(13px * 1.3);
	margin-top: 2px;
	flex: none;
	min-width: 165px;
}

/* The heading takes the room the presets' caption had: it says whose they are */
.ds-steps :deep(.ps-cap) {
	display: none;
}

/* The header steady (item 71, way A): after the name and the presets, what two or more
   instruments share (Repeats, the Synth's and Drums'); an instrument's own (Drums' Ghost) by
   Reset, which every instrument has in one place */
.step-sequencer-subheader .channel-caption {
	flex: 1;
}

.drum-brushes {
	flex: 1;
}

.drum-brushes .ghost-brush {
	margin-left: auto;
	margin-right: 6px;
}

/* THE INSTRUMENT SHOWN END */

/* THE BASS MACHINE CHOSEN (option K of the mockups): the Sound section is Bass's wave tiles
   and Sub, its screen, then its knobs. The Rhythm machine's rows are hidden (v-show would unmount
   nothing either way: these are display rules). */
.ds-sound[data-bass] {
	display: grid;
	gap: 12px;
	align-content: stretch;
	grid-template-columns: minmax(0, .5fr) minmax(0, .5fr) minmax(0, 1fr);
	grid-template-rows: auto 1fr auto;
	grid-template-areas: "title title title" "osc big big" "knobs knobs knobs";
}
.ds-sound[data-bass] > .ds-sound-head { grid-area: title; }
.ds-sound[data-bass] .sound-row { display: none; }
.ds-sound[data-bass] #effects-panel { grid-area: fx; }
/* One column: the tiles across, the screen, the knobs */
@media (max-width: 719.98px) {
	.ds-sound[data-bass] { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto; grid-template-areas: "title" "osc" "big" "knobs"; }
}
/* The Drums machine's Sound (the plan's item 5): the four slot cards across, and under them the
   drummer's while it plays (the shelf: the Sounds' place until item 115) */
.ds-sound[data-drums] {
	display: grid;
	gap: 12px;
	align-content: stretch;
	grid-template-columns: minmax(0, 1fr);
	grid-template-rows: auto 1fr auto;
	grid-template-areas: "title" "slots" "shelf";
}
.ds-sound[data-drums] > .ds-sound-head { grid-area: title; }
.ds-sound[data-drums] .sound-row { display: none; }
.ds-sound[data-drums] #effects-panel { grid-area: fx; }
@media (max-width: 1199.98px) {
	.ds-sound[data-drums] { grid-template-rows: auto; }
}

/* The Drift machine's Sound (item 52, option C): the swarm's screen beside the Chord column,
   then Movement across */
.ds-sound[data-drift] {
	display: grid;
	gap: 12px;
	align-content: stretch;
	grid-template-columns: minmax(0, 1fr) 210px;
	grid-template-rows: auto minmax(0, 1fr) auto;
	grid-template-areas: "title title" "swarm chord" "move move";
}
.ds-sound[data-drift] > .ds-sound-head { grid-area: title; }
.ds-sound[data-drift] .sound-row { display: none; }
.ds-sound[data-drift] #effects-panel { grid-area: fx; }
@media (max-width: 719.98px) {
	.ds-sound[data-drift] { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto; grid-template-areas: "title" "swarm" "chord" "move"; }
}

/* From 1200 px, the page's width (item 83): each in one row, or Drums in two flat ones, so all four
   are as tall as the Synth's (--part-h), and switching instruments moves nothing */
@media (min-width: 1200px) {
	.ds-sound[data-bass] {
		grid-template-columns: minmax(0, .5fr) minmax(0, 1.5fr) minmax(0, .9fr);
		grid-template-rows: auto minmax(0, 1fr);
		grid-template-areas: "title title title" "osc big knobs";
	}
	.ds-sound[data-drift] {
		grid-template-columns: minmax(0, 1fr) 210px minmax(0, .95fr);
		grid-template-rows: auto minmax(0, 1fr);
		grid-template-areas: "title title title" "swarm chord move";
	}
}
/* The pedals are alone in their part on every machine (item 38): the machine's own cards hide. They're
   inside its component, which this scoped style reaches only at its root: Drums' rule named its
   cards and missed them, and Bass had none, so since PRs 115 and 119 their Pedals tab showed
   their Sound cards beside or over the pedals. The Sound's head (Keep as drum, on the Synth's) is
   Sound's: without it the pedals sit in one place on every machine */
.ds-grid[data-tab="fx"] .ds-sound > .bass-sound,
.ds-grid[data-tab="fx"] .ds-sound > .drum-sound,
.ds-grid[data-tab="fx"] .ds-sound > .drift-sound { display: none; }
@media (max-width: 1199.98px) {
	.ds-grid[data-tab="fx"] .ds-sound[data-bass],
	.ds-grid[data-tab="fx"] .ds-sound[data-drums],
	.ds-grid[data-tab="fx"] .ds-sound[data-drift] {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto;
		grid-template-areas: "fx";
	}
}
/* The Sound section's head: its title, and on Rhythm's, Keep as drum at the right */
.ds-sound-head {
	display: flex;
	flex-wrap: wrap; /* a phone held upright (item 50): Keep as drum under the presets */
	align-items: center;
	gap: 6px 10px;
}
.keep-drum {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	margin-left: auto;
	margin-right: 6px;
}
.keep-drum__cap {
	white-space: nowrap;
	font: 700 10px/10px var(--pt-font);
	letter-spacing: .08em;
	text-transform: uppercase;
	color: var(--pt-text-dim, #b9a8d8);
	margin-right: 4px;
}
.keep-drum__slot {
	width: 22px;
	height: 18px;
	padding: 0;
	font: 700 10px var(--pt-font);
	border-bottom: 2px solid hsl(var(--h) 80% 60%);
}
.keep-drum__slot.busy {
	animation: keep-pulse .6s ease-in-out infinite alternate;
}
@keyframes keep-pulse { to { opacity: .45; } }
/* The hit Keep would save (the plan's item 11): a chip, in the screens'
   colours, its hit in its pad's colour; 18 px tall, as the caps, so the head keeps its height */
.keep-hit {
	--sp-bg: #0c1118;
	width: 58px;
	height: 18px;
	padding: 0;
	border: 0;
	border-radius: 5px;
	background: var(--sp-bg);
	box-shadow: inset 0 0 0 1px hsl(var(--h) 80% 60% / .45);
	overflow: hidden;
	cursor: pointer;
}
.theme-synthwave .keep-hit { --sp-bg: #2a0f52; }
.theme-analog .keep-hit { --sp-bg: #160f05; }
.keep-hit svg { display: block; width: 100%; height: 100%; }
.keep-hit path {
	fill: hsl(var(--h) 85% 62% / .5);
	stroke: hsl(var(--h) 85% 72%);
	stroke-width: 1;
	vector-effect: non-scaling-stroke;
}
.keep-hit:hover path { fill: hsl(var(--h) 85% 66% / .75); }
.keep-hit__arrow { font: 700 11px var(--pt-font); color: var(--pt-text-dim, #b9a8d8); margin: 0 2px; }
@media (prefers-reduced-motion: reduce) { .keep-drum__slot.busy { animation: none; opacity: .6; } }


/* Drums: the Melody Maker has no notes to work on */
.module.melody { position: relative; }
/* Its header on a phone's width has the name and two switches in 318 px, and how wide the letters come out
   differs by a few pixels from one computer to the next: the name is what gives way (on two lines), never
   the switches, which would stick out of the card */
.module.melody :deep(.pt-header-tools) { flex: none; }
@media (max-width: 479px) {
	.module.melody :deep(.pt-subheader) { gap: 6px; }
}
.module.melody.is-off > :not(.melody-off-note) { opacity: .35; filter: grayscale(.6); }
/* Drift: the key and scale move its plates; Generate writes steps, so it's dimmed */
.module.melody.drift-key :deep(.mm-gen-bar) { opacity: .35; filter: grayscale(.6); pointer-events: none; }
.module.pattern-tools.is-off > :not(.melody-off-note) { opacity: .35; filter: grayscale(.6); }
.module.pattern-tools.is-off { position: relative; }
.melody-off-note {
	position: absolute;
	z-index: 2;
	inset: 50% 12px auto;
	transform: translateY(-50%);
	margin: 0;
	padding: 10px 14px;
	border-radius: 8px;
	background: var(--pt-inset, #1a1030);
	box-shadow: 0 0 0 1px rgba(255, 255, 255, .12), 0 6px 18px rgba(0, 0, 0, .45);
	font: 700 11px var(--pt-font);
	text-align: center;
	color: var(--pt-text, #fff);
}

/* The headers' presets (item 50): they take no more height than the caps beside them, so no
   header grows (the die stands out 3 px above and below) */
.head-presets {
	margin-left: 6px;
	margin-block: -3px;
}

/* Under 1400 px the brushes' ×1–×4 go without the word Repeats (their tooltips keep it), so the
   Step Sequencer's header keeps one line on every machine (Drums', with Ghost, is the widest) */
@media (min-width: 640.02px) and (max-width: 1399.98px) {
	.step-sequencer-subheader .repeat-brush__label {
		display: none;
	}
}


/* LAYOUT END */

/* PHONE START: the phone layout's Sound, FX and Key pages (PhoneLayout.vue's slots) */
/* Bass's Sound page (PR 118): the tiles, the screen (Move under it: item 105), the knobs and Mix in one row */
.pl-bass-sound {
	display: grid;
	grid-template-columns: minmax(112px, 0.7fr) minmax(0, 1.6fr) minmax(170px, 1fr);
	grid-template-areas: "osc big knobs";
	gap: 8px;
	height: 100%;
	min-height: 0;
}
.pl-bass-sound .pl-mix-knobs { display: flex; justify-content: space-evenly; }
.pl-bass-sound .pl-mix { display: flex; flex-direction: column; gap: 2px; }
.pl-bass-sound .pl-mix .bs-kcap { display: flex; align-items: center; gap: 6px; font: 700 10px/10px var(--pt-font);
	letter-spacing: .06em; text-transform: uppercase; color: var(--pt-text-dim, #b9a8d8); }
/* The Synth's Sound page (item 25, option A): the screens over the waves and FM | Unison,
   filling the page (nothing scrolls at 568 × 320) */
.pl-sound {
	display: grid;
	grid-template-rows: minmax(0, 1fr) minmax(0, 1.2fr);
	gap: 6px;
	height: 100%;
	min-height: 0;
}
/* Drums' Sound page (PR 121): the four slot cards and Mix in one row */
.pl-drum-sound { height: 100%; min-height: 0; }
/* Drift's Sound page (part 3), its Mix group in the knobs' row */
.pl-drift-sound { height: 100%; min-height: 0; }
.pl-dfmix { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pl-dfmix .pl-mix-knobs { display: flex; gap: 6px; }
.pl-dfmix .df-kcap { font: 700 10px var(--pt-font); letter-spacing: .06em; text-transform: uppercase;
	color: var(--pt-text-dim, #b9a8d8); align-self: flex-start; }
.pl-dmix { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pl-dmix .bs-kcap { font: 700 10px var(--pt-font); letter-spacing: .06em; text-transform: uppercase;
	color: var(--pt-text-dim, #b9a8d8); }

.pl-sound-row {
	display: grid;
	grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
	gap: 6px;
	min-height: 0;
}

.pl-sound-row.pl-shapes {
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.5fr);
}

.pl-sound .module {
	display: flex;
	flex-direction: column;
	min-width: 0;
	min-height: 0;
}

.pl-sound .module> :deep(.pt-card) {
	flex: 1;
	min-height: 0;
	margin: 0;
	display: flex;
	flex-direction: column;
}

/* The screens: closer titles, grips a finger can see, mini knobs at 34 px (26 on the desktop) */
.pl-shapes :deep(.sp-card) {
	padding: 6px 8px;
}

.pl-shapes :deep(.sp-pad) {
	min-height: 0;
}

.pl-shapes :deep(.sp-title) {
	letter-spacing: 0.06em;
}

.pl-shapes :deep(.sp-title.right) {
	left: 4px;
	right: 4px;
}

.pl-shapes :deep(.sp-handle) {
	width: 16px;
	height: 16px;
	margin: -8px 0 0 -8px;
}

.pl-shapes :deep(.sp-minis) {
	gap: 0 6px;
}

.pl-shapes :deep(.sp-mini .knob-wrapper) {
	zoom: 1.3;
}

.pl-sound :deep(.sp-mini > span:not(.custom-tooltip)) {
	font-size: 10px;
	line-height: 1.15;
}

.pl-sound-row> .pl-waves {
	display: grid;
	align-content: center;
	gap: 6px;
	padding: 6px 8px;
	min-width: 0;
}

/* The eight waves, the guitar and Random: five across; six where a song has more of the guitars
   (item 104: guitarKeys), Random then taking the place left over */
.pl-wave-grid {
	display: grid;
	grid-template-columns: repeat(6, minmax(0, 1fr));
	gap: 5px;
}

.pl-wave-grid[data-guitars="1"] {
	grid-template-columns: repeat(5, minmax(0, 1fr));
}

.pl-wave-grid[data-guitars="2"] .pl-random {
	grid-column: span 2;
}

.pl-wave-grid .pt-btn {
	min-height: 36px;
	font-size: 10px;
	letter-spacing: 0;
	padding: 0;
	overflow: hidden;
	text-overflow: ellipsis;
}

.pl-waves .pt-btn[aria-pressed="true"] {
	box-shadow: 0 0 0 2px hsl(var(--pt-accent) 90% 60% / .35), 0 0 12px var(--pt-btn-glow);
	font-weight: 700;
}

/* Random: filled in the accent, as the desktop's tile (it makes something); it never stays down */
.pl-random {
	--cap-hi: hsl(var(--pt-accent) 78% 58%);
	--cap-lo: hsl(var(--pt-accent) 74% 46%);
	--cap-edge: color-mix(in oklab, var(--cap-lo), black 60%);
	--cap-ink: #fff;
	display: inline-flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 1px;
	min-width: 0;
	min-height: 36px;
	padding: 0;
	border: 0;
	border-radius: 8px;
	font: inherit;
	font-size: 10px;
	font-weight: 700;
	line-height: 1.1;
}

.pl-gtr {
	line-height: 1.15;
}

.pl-gtr small {
	display: block;
	font-size: 10px;
	opacity: .65;
}

.pl-random svg {
	width: 15px;
	height: 15px;
	fill: none;
	stroke: currentColor;
	stroke-width: 1.7px;
}

.pl-random svg circle {
	fill: currentColor;
	stroke: none;
}

.pl-random:disabled {
	opacity: 0.5;
}

/* The desktop's Sample strip, a little taller (44 px; 40 on the desktop) */
.st-strip.pl-sample {
	height: 44px;
	margin-top: 0;
}

/* FM over Unison, the desktop's cards without their screens: keys 36 px tall, knobs 38 px */
.pl-gens {
	display: flex;
	flex-direction: column;
	gap: 6px;
	min-height: 0;
	container: pl-gens / inline-size;
}


.pl-gens> .module {
	flex: 1 1 0;
}

.pl-gens :deep(.sp-unit > .sp-body) {
	flex: 1;
}

.pl-gens :deep(.sp-compact .sp-face) {
	padding: 4px 8px 4px 7px;
	gap: 8px;
}

.pl-gens :deep(.sp-compact .sp-key) {
	height: 36px;
	letter-spacing: 0;
}

.pl-gens :deep(.sp-compact .sp-ribbon) {
	width: 30px;
}

.pl-gens :deep(.sp-compact .sp-minis) {
	gap: 0 4px;
}

.pl-gens :deep(.sp-mini .knob-wrapper) {
	zoom: 1.45;
}

/* A narrow phone (568 px): FM's four keys in a row would be 25 px wide, so two by two */
@container pl-gens (max-width: 270px) {
	.pl-gens :deep(.fm-unit .sp-keys) {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 3px;
	}

	.pl-gens :deep(.fm-unit.sp-compact .sp-key) {
		height: 26px;
	}
}

/* Mod: the desktop's LFO and Noise cards (PR 106), one over the other, each as wide as the page and
   the two filling it (item 112, way B of two mockups; side by side from 700 px until then, half the
   page empty). The LFO as the Full view has it since item 117, its knobs and keys in a column at the
   right; the knobs and the keys larger where there's room */
.pl-mod {
	--mod-knob: 44px;
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	grid-template-rows: minmax(0, 1.5fr) minmax(0, 1fr);
	gap: 8px;
	height: 100%;
}

@media (max-height: 340px) {
	.pl-mod { gap: 6px; }
}

@media (min-height: 375px) {
	.pl-mod { --mod-knob: 54px; }
}

.pl-mod:not(.pv-mod) > .module { min-height: 0; }
.pl-mod:not(.pv-mod) :deep(:is(.pt-card, .pt-collapse-body, .gen-panel, .noise-inline, .knob-group, .noise-group, .knob-stack)) {
	display: grid;
	grid-template: minmax(0, 1fr) / minmax(0, 1fr);
	flex: 1 1 auto;
	height: 100%;
	min-height: 0;
	margin: 0;
	box-sizing: border-box;
}
.pl-mod:not(.pv-mod) > .module.noise > .noise-tv-bg,
.pl-mod:not(.pv-mod) > .module.noise > .noise-tv-bg > :deep(.pt-card) { min-height: 0; padding-block: 0; }
.pl-mod:not(.pv-mod) :deep(.knob-wrapper) { width: var(--mod-knob) !important; }
.pl-mod:not(.pv-mod) :deep(.has-column .lv-main) {
	grid-template: "screen side" minmax(0, 1fr) "bay side" 48px / minmax(0, 1fr) calc(var(--mod-knob) * 2 + 64px);
	padding: 8px 10px;
}
.pl-mod:not(.pv-mod) :deep(.lv-side) { flex-direction: row; gap: 8px; }
.pl-mod:not(.pv-mod) :deep(.has-column .lk-key) { width: 38px; height: 34px; }
.pl-mod:not(.pv-mod) :deep(.noise-main) { grid-template: minmax(0, 1fr) / auto minmax(0, 1fr); column-gap: 18px; height: 100%; padding-block: 6px; }
.pl-mod:not(.pv-mod) :deep(.mask-col) { height: 100%; }
.pl-mod:not(.pv-mod) :deep(.mask-stack) { display: grid; grid-template-rows: repeat(2, minmax(0, 46px)); align-content: center; gap: 6px; height: 100%; }
.pl-mod:not(.pv-mod) :deep(.mask-stack .pt-btn) { height: 100%; font-size: 12px; }

.pl-mod>.module {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.pl-mod>.module.noise>.noise-tv-bg,
.pl-mod>.module.noise>.noise-tv-bg> :deep(.pt-card) {
	flex: 1 1 auto;
	display: flex;
	flex-direction: column;
	justify-content: center;
}

/* The pedals near their desktop proportions (118 × 239 there), centred: stretched across the
   phone's width they were 262 px wide and looked fat */
.fx-pair.pl-fx {
	/* (Pump's, with one knob, narrower: item 105) */
	grid-template-columns: repeat(3, minmax(0, 137px)) minmax(0, 100px) minmax(0, 137px);
	justify-content: center;
	align-content: center;
	align-items: start;
	column-gap: 16px;
	height: 100%;
}

@media (max-width: 720px) {
	.fx-pair.pl-fx {
		grid-template-columns: repeat(3, minmax(0, 1fr)) minmax(0, .72fr) minmax(0, 1fr);
		column-gap: 5px;
	}
}

/* Key: the Melody Maker, compact (PR 106), filling the page: nothing scrolls at 568 × 320 */
.pl-melody {
	height: 100%;
}

.pl-melody> :deep(.pt-card) {
	height: 100%;
	display: flex;
	flex-direction: column;
	padding: 8px 12px 10px;
}

.pl-melody :deep(.pt-collapse-body) {
	flex: 1;
	min-height: 0;
	margin-top: 6px;
	display: flex;
}

.pl-melody :deep(.pt-title) {
	font-size: 1rem;
}

/* PHONE END */

.gen-toolbar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	margin: 4px 0 0;
}

.gen-divider {
	margin: 10px 0 12px;
}

.gen-panel {
	min-width: 0;
}

.noise-inline {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
}

.pt-dot {
	width: 14px;
	height: 14px;
	border-radius: 999px;
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 45%);
	background: var(--pt-surface-2);
	box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .05);
	cursor: pointer;
	transition: transform .12s ease, filter .2s ease, box-shadow .25s ease;
}

.pt-dot:hover {
	transform: scale(1.06);
}

.pt-dot.is-on {
	background: hsl(var(--pt-accent) 80% 60%);
	box-shadow: 0 0 0 3px hsl(var(--pt-accent) 90% 60% / .18), 0 0 12px var(--pt-btn-glow);
}

.noise-panel :deep(.pt-section-title),
.noise-panel :deep(.pt-title),
.noise-panel :deep(.group-title) {
	display: none !important;
}

.noise-inline :deep(.pt-subblock),
.noise-inline :deep(.pt-section) {
	margin: 0;
	padding: 0;
}

.gen-divider {
	margin: 10px 0 12px;
}

.noise-inline {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
}

.noise-inline> :not(.pt-dot) {
	flex: 1 1 auto;
	width: auto !important;
	min-width: 0;
}

.noise-panel :deep(.knob-group),
.noise-panel :deep(.pt-subblock),
.noise-panel :deep(.pt-section) {
	width: auto !important;
	padding: 0 !important;
	margin: 0 !important;
	align-items: center;
	min-width: 0;
}

.noise-panel :deep(.knob-group-header),
.noise-panel :deep(.group-title),
.noise-panel :deep(.pt-section-title),
.noise-panel :deep(.pt-title) {
	display: none !important;
}

.module.noise .noise-tv-bg {
	position: relative;
}

/* The LFO card (PR 75): no header (its ribbon is the title and the switch), filled edge to
   edge by LFOGroup */
.module.mod.lfo-card :deep(.pt-card) {
	padding: 0;
	overflow: hidden;
}

.module.mod.lfo-card :deep(.pt-subheader) {
	display: none;
}

.module.mod.lfo-card :deep(.pt-card),
.module.mod.lfo-card :deep(.pt-collapse-body),
.module.mod.lfo-card :deep(.knob-group),
.module.mod.lfo-card :deep(.knob-stack) {
	display: flex;
	flex: 1 1 auto;
	flex-direction: column;
	margin: 0;
	padding: 0;
	min-height: 0;
}

.noise-ribbon {
	position: absolute;
	top: 0;
	bottom: 0;
	left: 0;
	width: 40px;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 8px 0;
	border: 0;
	cursor: pointer;
	background: linear-gradient(180deg, color-mix(in oklab, var(--pt-surface-3, #26263a), transparent 0%), color-mix(in oklab, var(--pt-surface-1, #151522), transparent 0%));
	color: color-mix(in oklab, var(--pt-text, #e5e9ff), transparent 20%);
	box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.7);
	z-index: 2;
	isolation: isolate;
	transition: background-color 140ms ease, box-shadow 140ms ease, color 140ms ease, filter 120ms ease;
}

/* On: only its LED lights, as FM's and Unison's (item 85; filled with a purple of its own until
   then, the loudest thing in the part that's open first) */
.noise-ribbon.is-on {
	color: var(--pt-text);
}

.noise-ribbon:hover {
	filter: brightness(1.05) contrast(1.02);
}

/* The switch's LED, at the ribbon's top (the caps' LED colours, _hardware.scss) */
.noise-ribbon-led {
	position: absolute;
	top: 9px;
	left: 50%;
	width: 6px;
	height: 6px;
	margin-left: -3px;
	border-radius: 50%;
	background: var(--hw-led-off);
	box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.35);
}

.noise-ribbon.is-on .noise-ribbon-led {
	background: var(--hw-led);
	box-shadow: 0 0 6px var(--hw-led), 0 0 1px var(--hw-led);
}

.noise-ribbon-label {
	writing-mode: vertical-rl;
	text-orientation: mixed;
	text-transform: uppercase;
	letter-spacing: 0.14em;
	font-size: 11px;
	font-weight: 600;
	transform: rotate(180deg);
}

.module.noise .noise-panel {
	padding-left: 35px;
}

.pt-dot {
	width: 14px;
	height: 14px;
	border-radius: 999px;
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 45%);
	background: var(--pt-surface-2);
	box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .05);
	cursor: pointer;
	transition: transform .12s ease, filter .2s ease, box-shadow .25s ease;
}

.pt-dot:hover {
	transform: scale(1.06);
}

.pt-dot.is-on {
	background: hsl(var(--pt-accent) 80% 60%);
	box-shadow: 0 0 0 3px hsl(var(--pt-accent) 90% 60% / .18), 0 0 12px var(--pt-btn-glow);
}

.step-toolbar {
	margin-top: 4px;
	margin-bottom: 6px;
	align-items: center;
	gap: 8px;
}

.step-toolbar .pt-seg-btn {
	min-height: 26px;
}

.step-toolbar .step-dot {
	opacity: .4;
	margin: 0 2px;
}

.ds-steps {
	position: relative;
}

.steps-reset {
	margin-left: auto;
	padding: 2px 10px;
	font-size: 10px;
	letter-spacing: .06em;
}

.step-menu-anchor {
	position: relative;
}

.pt-menu-title {
	font-weight: 600;
	padding: 6px 10px;
	opacity: .9;
}

.pt-menu .pt-option.is-disabled {
	opacity: .5;
	pointer-events: none;
}

/* One tile per cell; the Pulse cell also holds the width knob in the tile's top-left corner
   (its tick is top-right) */
.wave-cell {
	position: relative;
	min-width: 0;
}

.pulse-width-knob {
	position: absolute;
	top: 5px;
	left: 6px;
	z-index: 3;
}

/* The Pulse tile is a cap that sits 2 px lower while it's chosen or pressed (_hardware.scss):
   its knob goes down with it */
.wave-cell :deep(.wave-btn.is-active)+.pulse-width-knob,
.wave-cell :deep(.wave-btn:active)+.pulse-width-knob {
	transform: translateY(2px);
}

/* ...and shows only while its tile is chosen, under the mouse or focused (item 85): eight tiles, one
   of them with a knob in its corner, asked for a look they didn't need. Always on a touch screen, and
   while MIDI learn waits for a knob */
@media (hover: hover) {
	.wave-cell:not(:hover, :focus-within):not(:has(.wave-btn.is-active, .midi-learnable)) .pulse-width-knob {
		opacity: 0;
	}
}

/* Over Random, which waves it may pick: every tick (WaveButton.vue hides them until then) */
.generators:has(.rw-tile:hover, .rw-tile:focus-visible) :deep(.mix-tick.on) {
	opacity: 1;
}

.pulse-width-knob .custom-tooltip {
	white-space: nowrap;
	/* open to the right: the knob sits at the panel's left edge */
	left: 0;
	right: auto;
	transform: none;
}

/* Twelve places the same size (item 117): four across beside the cards and on a phone, six on a tablet */
.wave-row {
	flex: 1 1 auto;
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	grid-auto-rows: minmax(84px, 1fr);
	gap: 8px;
}

@media (min-width: 720px) and (max-width: 1199.98px) {
	.wave-row { grid-template-columns: repeat(6, minmax(0, 1fr)); }
}

/* (a small tablet: the LFO on a line of its own, or its sockets' names run into each other) */
@media (min-width: 720px) and (max-width: 819.98px) {
	.sound-row-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	.sound-row-3>.module:not(.mod) { min-height: 115px; }
	.sound-row-3>.mod { grid-column: 1 / -1; }
}

.wave-set {
	display: contents;
}

.st-cell,
.gs-cell:not([data-guitars="1"]) {
	grid-column: span 2;
}

.gs-cell:not([data-guitars="1"])+.st-cell {
	grid-column: auto;
}

.wave-row :deep(:is(.wave-btn, .gs-key, .rw-tile)) {
	width: 100%;
	height: 100%;
	padding: 4px 2px;
	border-radius: 14px;
	justify-content: center;
	gap: 7px;
}

/* (the third row's three in the waves' own colours) */
.wave-row :deep(:is(.gs-key, .st-pick, .rw-tile)) {
	--cap-hi: color-mix(in oklab, var(--pt-tile-1, var(--pt-surface-1)), white 7%);
	--cap-lo: var(--pt-tile-2, var(--pt-surface-2));
	color: var(--pt-text);
}

.wave-row :deep(.gs-word) {
	display: flex;
	align-items: center;
	gap: 4px;
}

.wave-row :deep(.gs-key .hw-led) {
	position: static;
	width: 4px;
	height: 4px;
}

/* Random rolls: a ring in the accent, as what makes something; its die as tall as the pictures beside it
   (RandomWaveTile.vue lays a mix out by the cell's size) */
.rw-cell {
	container: rw / size;
}

.wave-row :deep(.rw-tile)::after {
	content: "";
	position: absolute;
	inset: 0;
	border: 1.5px solid hsl(var(--pt-accent) 85% 62% / .75);
	border-radius: inherit;
	pointer-events: none;
}

.wave-row :deep(.rw-top) {
	height: 44px;
	justify-content: center;
}

.wave-row :deep(:is(.wave-svg, .gs-pic)) {
	flex: none;
	width: 44px;
	height: 44px;
}

.wave-row :deep(:is(.wave-label, .gs-key, .st-label, .rw-label)) {
	font-size: 12px;
	font-weight: 400;
	line-height: 14px;
	letter-spacing: 0;
	text-transform: uppercase;
}

.mm-menu {
	position: absolute;
	min-width: 330px;
	border-radius: 12px;
	box-shadow: 0 12px 40px rgb(0 0 0 / .45);
	padding: 10px;
	z-index: 2001;
	background: var(--pt-panel);
	color: var(--pt-text);
	border: 1px solid var(--pt-hairline);
}

.mm-menu-title {
	font-weight: 700;
	color: var(--pt-menu-caption);
	opacity: .9;
	padding: 8px 8px 6px;
}



.mm-opt {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 8px;
	border-radius: 8px;
}

.mm-opt:hover {
	background: rgba(255, 255, 255, .04);
	cursor: pointer;
}

.mm-reset {
	text-align: center;
	color: var(--pt-menu-caption);
	opacity: .9;
	padding: 10px 8px 4px;
	cursor: pointer;
}

.mm-switch {
	--sw: 38px;
	--kn: 18px;
	width: var(--sw);
	height: 22px;
	border-radius: 999px;
	background: var(--pt-surface-2);
	border: 1px solid var(--pt-hairline);
	position: relative;
	cursor: pointer;
}

.mm-switch .kn {
	position: absolute;
	top: 50%;
	left: 2px;
	transform: translateY(-50%);
	width: var(--kn);
	height: var(--kn);
	border-radius: 999px;
	background: #fff;
	box-shadow: 0 2px 8px rgb(0 0 0 / .35);
}

.mm-switch.on {
	background: linear-gradient(180deg, hsl(var(--pt-accent) 80% 60%), hsl(var(--pt-accent-2, var(--pt-accent)) 80% 60%));
}

.mm-switch.on .kn {
	left: calc(100% - var(--kn) - 2px);
}

.mm-menu.is-local {
	left: calc(100% + 8px);
	top: 0;
	right: auto;
	bottom: auto;
}

.mm-overlay {
	position: fixed;
	inset: 0;
	z-index: 2000;
}

/* Step Sequencer header: the Velocity routing button, and the panel opens under the header */
.step-sequencer-subheader .channel-caption {
	position: relative;
	/* On a narrow screen the Repeats brush goes on a line of its own */
	flex-wrap: wrap;
	min-width: 0;
	row-gap: 4px;
}

/* The Repeats brush's buttons: toggles, small caps with an LED (_hardware.scss) */
.vel-btn {
	padding: 2px 7px 2px 6px;
	border-radius: 5px;
	border: 1px solid transparent;
	font: inherit;
	font-size: 10px;
	line-height: 1.4;
	letter-spacing: 0.06em;
	white-space: nowrap;
}

.repeat-brush {
	display: inline-flex;
	align-items: center;
	gap: 5px;
}

/* The Repeats brush is picked: a dashed frame round the pads (an outline, so nothing moves)
   and a tag on its bottom edge, off the header's brushes */
.step-card__grid {
	position: relative;
}

/* Drawn past the grid's bottom, round the pads' note chips; a pseudo-element, so nothing moves */
.step-card__grid.is-brushing::after {
	content: "";
	position: absolute;
	inset: -2px -2px -9px;
	border: 1px dashed hsl(var(--pt-accent) 80% 68%);
	border-radius: 10px;
	pointer-events: none;
}

.brush-note {
	position: absolute;
	bottom: -9px;
	left: 50%;
	transform: translate(-50%, 50%);
	z-index: 1001; /* over the pad numbers (1000) */
	padding: 1px 9px;
	border-radius: 999px;
	border: 1px solid hsl(var(--pt-accent) 80% 68%);
	background: hsl(var(--pt-accent) 55% 16%);
	color: #fff;
	font-size: 10px;
	line-height: 1.5;
	letter-spacing: 0.04em;
	white-space: nowrap;
	pointer-events: none;
}

/* A narrow screen: only what it's doing */
@media (max-width: 480px) {
	.brush-note__how {
		display: none;
	}
}

.repeat-brush__label {
	font-size: 10px;
	letter-spacing: 0.06em;
	opacity: 0.7;
	margin-right: 2px;
}

@media (max-width: 768px) {
	.mm-menu {
		position: fixed;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		width: calc(100vw - 32px);
		/* 16px padding on each side */
		max-width: 360px;
		max-height: 80vh;
		overflow-y: auto;
		right: auto;
		bottom: auto;
	}

	/* Override the "anchor to right" behavior just for mobile */
	.mm-menu.is-local {
		left: 50%;
		top: 50%;
		right: auto;
		bottom: auto;
	}
}


.fx-adv-anchor {
	position: relative;
}


.tempo-wrap {
	display: inline-flex;
	flex-direction: column;
	align-items: center;
}

.tap-btn {
	position: absolute;
	top: 14px;
	right: -2px;
	padding: 2px 4px;
	border-radius: 5px;
	border: 1px solid transparent;
	font-size: 10px;
	font-weight: 700;
	letter-spacing: 0;
	line-height: 10.8px;
}

/* Between the first tap and the fourth: lettering in the notch colour */
.tap-btn.is-counting {
	color: var(--knob-detent-on, #5effb0);
}

.tempo-stepper {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	margin-top: 2px;
	user-select: none;
}

.stepper-btn {
	min-width: 26px;
	/* (held, it runs: a finger on it doesn't scroll the page) */
	touch-action: none;
	border-radius: 6px;
	border: 1px solid transparent;
	line-height: 1;
	font-weight: 700;
}

.stepper-value {
	min-width: 42px;
	padding: 2px 8px;
	border-radius: 8px;
	border: 1px solid var(--pt-hairline, #2a2f3a);
	background: var(--pt-surface-1, #232733);
	color: var(--pt-text, #e9e9ef);
	font-family: var(--pt-font);
	font-weight: 700;
	font-size: 13px;
	line-height: 1.2;
	text-align: center;
}

.knob-wrap {
	display: inline-flex;
	flex-direction: column;
	align-items: center;
}

.knob-wrap .stepper-value {
	font-variant-numeric: tabular-nums;
	min-width: 42px;
}

/* The Tempo or Swing knob sits on one of its notches (src/lib/knobDetents.ts) */
.stepper-value.on-stop {
	color: var(--knob-detent-on, #5effb0);
	border-color: var(--knob-detent, rgba(94, 255, 176, 0.65));
	box-shadow: 0 0 8px var(--knob-detent, rgba(94, 255, 176, 0.65));
}

.module.noise .noise-tv-bg {
	border-radius: var(--pt-card-radius, 12px);
	overflow: hidden;
}

/* The ribbon (the switch) above the TV static (z 0), which shows over the card. Only the
   ribbon: the card has no z-index, or, as a flex item of the stretched panel, it would be
   drawn over both (PR 41 hid the switch that way) */
.module.noise .noise-tv-bg>.noise-ribbon {
	z-index: 1;
}

.module.noise .noise-overlay {
	position: absolute;
	inset: 0;
	border-radius: inherit;
	z-index: 0;
	pointer-events: none;
	--grain-unit: 8px;
	--grain-alpha: var(--noise-alpha, 0.24);
	background: linear-gradient(135deg, color-mix(in oklab, var(--noise-tint, #3ec2cc), transparent calc(100% - (var(--grain-alpha) * 100%))) 0%, transparent 60%), repeating-linear-gradient(0deg, color-mix(in oklab, var(--noise-tint, #3ec2cc), transparent 92%) 0px, color-mix(in oklab, var(--noise-tint, #3ec2cc), transparent 92%) 3px, transparent 6px, transparent 9px);
	background-size: auto, var(--grain-unit) var(--grain-unit);
	mix-blend-mode: screen;
	/* a third of its strength since item 85: the words and knobs on it come first */
	opacity: 0.3;
	background-position: 0 0, 0 0;
}

.module.noise .noise-overlay.mode-static {
	mix-blend-mode: screen;
}

.module.noise .noise-overlay.mode-static .grain {
	position: absolute;
	inset: 0;
	border-radius: inherit;
	background: radial-gradient(1px 1px at 20% 30%, color-mix(in oklab, var(--noise-tint, #9bf3ff), transparent calc(100% - (var(--noise-alpha, .28) * 100%))) 40%, transparent 41%), radial-gradient(1px 1px at 60% 80%, color-mix(in oklab, var(--noise-tint, #9bf3ff), transparent calc(100% - (var(--noise-alpha, .28) * 100%))) 45%, transparent 46%), radial-gradient(1px 1px at 80% 10%, color-mix(in oklab, var(--noise-tint, #9bf3ff), transparent calc(100% - (var(--noise-alpha, .28) * 100%))) 35%, transparent 36%), repeating-conic-gradient(from 0deg, color-mix(in oklab, var(--noise-tint, #9bf3ff), transparent calc(100% - (var(--noise-alpha, .28) * 100%))) 0% 1%, transparent 1% 2%);
	background-size: 60px 60px, 90px 90px, 120px 120px, 6px 6px;
	animation: noise-pan calc(1000ms * (60 / var(--noise-speed, 60))) steps(var(--noise-pan-steps, 12)) infinite;
	filter: contrast(110%) brightness(105%);
	opacity: 1;
}

/* Black “pepper” speckles */
.module.noise .noise-overlay .pepper {
	position: absolute;
	inset: 0;
	border-radius: inherit;
	pointer-events: none;
	mix-blend-mode: multiply;
	opacity: var(--pepper-alpha, 0.16);
	background: radial-gradient(1px 1px at 18% 22%, rgba(0, 0, 0, 0.85) 40%, transparent 41%), radial-gradient(1px 1px at 36% 76%, rgba(0, 0, 0, 0.85) 42%, transparent 43%), radial-gradient(1px 1px at 66% 48%, rgba(0, 0, 0, 0.85) 38%, transparent 39%), radial-gradient(1px 1px at 84% 16%, rgba(0, 0, 0, 0.85) 40%, transparent 41%), repeating-conic-gradient(from 0deg, rgba(0, 0, 0, 0.7) 0% 0.5%, transparent 0.5% 1.6%);
	background-size: 80px 80px, 110px 110px, 140px 140px, 170px 170px, var(--pepper-scale, 6px) var(--pepper-scale, 6px);
	animation: noise-shift var(--noise-anim-dur, 1s) steps(var(--noise-fps, 12)) infinite, noise-pan calc(1000ms * (60 / var(--noise-speed, 60))) steps(var(--noise-pan-steps, 12)) infinite;
	filter: contrast(115%);
}

/* Animations */
@keyframes noise-shift {
	0% {
		transform: translate3d(0, 0, 0) scale(1.0);
	}

	25% {
		transform: translate3d(-1px, 1px, 0) scale(1.01);
	}

	50% {
		transform: translate3d(1px, -1px, 0) scale(0.99);
	}

	75% {
		transform: translate3d(0.5px, -0.5px, 0) scale(1.0);
	}

	100% {
		transform: translate3d(0, 0, 0) scale(1.0);
	}
}

@keyframes noise-pan {
	from {
		background-position: 0 0, 0 0, 0 0, 0 0;
	}

	to {
		background-position: 60px 30px, -40px 60px, 80px -30px, 12px -12px;
	}
}

.fx-pair {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 12px;
	align-items: start;
}

/* EFFECTS PEDALS (PR 99, option D1 of four rounds of mockups) START
   Delay, overdrive and reverb across, the lo-fi deck and Pump's (item 105) under them, as wide as the
   three (their `deck` layout, deckPedal.css), or beside them from 1200 px (item 83: the page's width, LAYOUT);
   the phone's FX page (.pl-fx) keeps five tall pedals. Each pedal
   is 183 px tall, as before, so the card keeps its size:
   - its name runs down a painted ribbon on its left edge, with its LED at the top;
   - its face has corner screws and a bevel, two jack sockets stand on its top edge;
   - the knobs and its mini switch sit two by two, every caption under its own knob (before,
     TONE's caption sat between the top knobs and its knob ran into their captions);
   - the footswitch is a ribbed rubber treadle across the foot of the face.
   The deck has the same ribbon (across its left end), screws and treadle. */
@media (max-width: 1199.98px) {
	.module.fx .fx-pair> :nth-child(n + 4) {
		grid-column: 1 / -1;
	}
}

.fx-pair.pedalboard :deep(.knob-group) {
	padding: 0;
}

.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal)) {
	position: relative;
	grid-template-columns: 24px minmax(0, 1fr);
	grid-template-rows: 1fr;
	height: 183px;
}

/* Two jack sockets on the top edge, as on a pedal */
.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal)::before),
.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal)::after) {
	content: '';
	position: absolute;
	top: -5px;
	width: 13px;
	height: 6px;
	border-radius: 2px 2px 0 0;
	background: linear-gradient(#6a6a6a, #2a2a2a);
	box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
}

.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal)::before) {
	left: 38px;
}

.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal)::after) {
	right: 12px;
}

.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .panel-seam) {
	display: none;
}

/* The ribbon: the pedal's colour, darker, with its name in light letters, bottom to top */
.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .panel-bottom) {
	grid-column: 1;
	grid-row: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 0;
	border-radius: 8px 0 0 8px;
	background: linear-gradient(color-mix(in oklab, var(--pedal-lo) 62%, black), color-mix(in oklab, var(--pedal-lo) 48%, black));
	box-shadow: inset -2px 0 3px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.15);
}

.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .effect-label) {
	writing-mode: vertical-rl;
	transform: rotate(180deg);
	padding: 0;
	font-size: 0.95rem;
	letter-spacing: 0.08em;
	color: rgba(255, 255, 255, 0.93);
	text-shadow: 0 1px 1px rgba(0, 0, 0, 0.5);
}

/* The face: screws in its corners, a bevel, room at its foot for the treadle */
.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .panel-top) {
	grid-column: 2;
	grid-row: 1;
	border-radius: 0 8px 8px 0;
	padding: 4px 0 42px;
	grid-template-rows: auto 1fr 1fr;
	align-items: center;
	background:
		radial-gradient(circle at 8px 8px, #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		radial-gradient(circle at calc(100% - 8px) 8px, #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		radial-gradient(circle at 8px calc(100% - 8px), #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		radial-gradient(circle at calc(100% - 8px) calc(100% - 8px), #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		linear-gradient(var(--pedal-hi), var(--pedal-lo));
	box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.4), inset 0 -2px 0 rgba(0, 0, 0, 0.22), inset -1px 0 0 rgba(0, 0, 0, 0.15);
}

.fx-pair.pedalboard :deep(.delay-pedal .panel-top) {
	grid-template-areas: 'led led' 'time mix' 'tone sw';
}

.fx-pair.pedalboard :deep(.drive-pedal .panel-top) {
	grid-template-areas: 'led led' 'drive level' 'tone sw';
}

/* The LED at the top of the ribbon */
.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .check-led) {
	position: absolute;
	left: -18px;
	top: 8px;
	z-index: 1;
}

.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .pedal-switch) {
	position: static;
	grid-area: sw;
}

/* Every caption under its own knob */
.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .knob-cell .knob-wrapper) {
	display: flex;
	flex-direction: column-reverse;
	align-items: center;
}

.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .knob-cell .knob-wrapper .knob-label) {
	position: static;
	transform: none; /* (the lo-fi pedal's stood left of their knobs on the phone until item 85) */
	width: auto;
	margin-top: 2px;
	line-height: 1;
}

/* The footswitch: a ribbed rubber treadle across the foot of the face (the deck's at its end) */
.fx-pair.pedalboard :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .footswitch) {
	position: absolute;
	left: 40px;
	bottom: 9px;
	width: calc(100% - 56px);
	height: 28px;
}

.fx-pair.pedalboard :deep(.footswitch) {
	border-radius: 6px;
	background: repeating-linear-gradient(90deg, #26252a 0 3px, #3a383f 3px 6px);
	box-shadow:
		inset 0 2px 0 rgba(255, 255, 255, 0.12),
		inset 0 -3px 4px rgba(0, 0, 0, 0.5),
		0 2px 3px rgba(0, 0, 0, 0.45);
}

.fx-pair.pedalboard :deep(.footswitch::before) {
	display: none;
}

.fx-pair.pedalboard :deep(.footswitch:active) {
	transform: translateY(1px);
	filter: none;
}

/* The lo-fi deck: the same screws and bevel, its name and treadle on a painted stripe */
.fx-pair.pedalboard :deep(.deck-pedal.is-deck) {
	background:
		radial-gradient(circle at 8px 8px, #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		radial-gradient(circle at calc(100% - 8px) 8px, #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		radial-gradient(circle at 8px calc(100% - 8px), #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		radial-gradient(circle at calc(100% - 8px) calc(100% - 8px), #ededed 0 1.4px, #8c8c8c 2.2px, #3a3a3a 3px, transparent 3.6px),
		linear-gradient(var(--pedal-hi), var(--pedal-lo));
	box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.4), inset 0 -2px 0 rgba(0, 0, 0, 0.22);
}

.fx-pair.pedalboard :deep(.deck-pedal.is-deck .panel-bottom) {
	padding-left: 14px;
	padding-right: 10px;
	border-radius: 8px 0 0 8px;
	background: linear-gradient(color-mix(in oklab, var(--pedal-lo) 62%, black), color-mix(in oklab, var(--pedal-lo) 48%, black));
	box-shadow: inset -2px 0 3px rgba(0, 0, 0, 0.3);
}

.fx-pair.pedalboard :deep(.deck-pedal.is-deck .effect-label) {
	color: rgba(255, 255, 255, 0.93);
	text-shadow: 0 1px 1px rgba(0, 0, 0, 0.5);
}

.fx-pair.pedalboard :deep(.deck-pedal.is-deck .footswitch) {
	width: 44px;
	height: 24px;
	border-radius: 5px;
}

/* Its LED on the stripe, as the pedals' are on their ribbons (placed against the deck itself) */
.fx-pair.pedalboard :deep(.deck-pedal.is-deck) {
	position: relative;
}

.fx-pair.pedalboard :deep(.deck-pedal.is-deck .panel-top) {
	position: static;
}

.fx-pair.pedalboard :deep(.deck-pedal.is-deck .check-led) {
	grid-area: auto; /* not the pedal layout's 'led' area, which the deck's grid hasn't got */
	left: 4px;
	right: auto;
	top: 5px;
	width: 8px;
	height: 8px;
	z-index: 1;
}

/* The deck's two slide switches stand upright at every width: TAPE over the lever over VINYL,
   PHONE over its lever over OFF (the plan's item 28; until then TAPE | VINYL lay flat on a deck
   over 400 px wide, the tablet's Pedals tab, and stood up under it, so VINYL didn't run off the
   deck's edge at phone width; PHONE, as wide, needs it everywhere) */
.fx-pair.pedalboard :deep(.is-deck .mode-switch) {
	grid-template-columns: auto;
	grid-template-rows: auto auto auto;
	justify-items: center;
	row-gap: 3px;
	width: auto;
}

.fx-pair.pedalboard :deep(.is-deck :is(.ms-tape, .ms-on)) {
	grid-column: 1;
	grid-row: 1;
	justify-self: center;
}

.fx-pair.pedalboard :deep(.is-deck .ms-slot) {
	grid-column: 1;
	grid-row: 2;
	transform: rotate(90deg);
	margin: 4px 0;
}

.fx-pair.pedalboard :deep(.is-deck :is(.ms-vinyl, .ms-off)) {
	grid-column: 1;
	grid-row: 3;
	justify-self: center;
}

/* The footswitches say what they do (item 71, the maintainer's 8; way A of three mockups): ON /
   OFF printed by each treadle, as on a real pedal. Under it on the desktop's pedals, where there's
   no room over it (the arrows point up at it); over it on the phone's and the Simple view's taller
   pedals (pointing down); under the lo-fi stomp box's, whose reels are over it, and the deck's */
.fx-pair.pedalboard :deep(.footswitch::after) {
	content: "▲ ON / OFF ▲";
	position: absolute;
	left: -10px;
	right: -10px;
	bottom: -9px;
	text-align: center;
	font: 700 10px/8px var(--pt-font);
	letter-spacing: .02em;
	color: rgb(30 22 40 / .75);
	pointer-events: none;
}

.fx-pair.pedalboard :deep(.deck-pedal.is-deck .footswitch::after) {
	content: "ON/OFF";
	bottom: -9px;
	color: rgb(255 255 255 / .8);
}

.fx-pair.pl-fx :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .pump-pedal) .footswitch::after) {
	content: "▼ ON / OFF ▼";
	bottom: auto;
	top: -17px;
	left: -20px;
	right: -20px;
	font-size: 10px;
	white-space: nowrap;
}

.fx-pair.pl-fx :deep(.pump-pedal .footswitch::after) {
	content: "ON / OFF"; /* (a narrow one) */
}

.fx-pair.pl-fx :deep(.tape-pedal.is-pedal .footswitch) {
	bottom: 11px; /* (its words are under it: no room between it and the window) */
}

.fx-pair.pl-fx :deep(.tape-pedal.is-pedal .footswitch::after) {
	content: "▲ ON/OFF ▲"; /* between its two screws */
	bottom: -11px;
	letter-spacing: 0;
}

/* The phone's FX page (PR 106): the same pedals, kept tall (236 px; it has the height to
   spare at 568 × 320), with a taller treadle for a thumb, and the lo-fi pedal too (its stomp
   box, TapeEffect's `pedal` layout), whose reels or record turn in a window over its treadle */
/* (room for the little switch's words: a finger's page is taller there than the board) */
.fx-pair.pl-fx :deep(.ps-label) {
	margin-top: 2px;
	line-height: 10px;
	min-height: 20px;
}

.fx-pair.pl-fx :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal)) {
	height: 236px;
}

.fx-pair.pl-fx :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .panel-top) {
	padding-bottom: 66px;
}

.fx-pair.pl-fx :deep(:is(.delay-pedal, .drive-pedal, .reverb-pedal, .deck-pedal.is-pedal) .footswitch) {
	height: 48px;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .panel-top) {
	padding-bottom: 96px;
	grid-template-rows: auto 1fr auto;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .panel-seam) {
	display: grid;
	position: absolute;
	left: 24px;
	right: 0;
	bottom: 64px;
	height: 26px;
	background: none;
	box-shadow: none;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .deck-window) {
	display: flex;
	width: 80%;
	height: 24px;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .deck-window .reel) {
	width: 17px;
	height: 17px;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .deck-window .record) {
	width: 20px;
	height: 20px;
	margin: 0 auto;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .deck-window .tape-run) {
	margin-top: 12px;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .name-spin) {
	display: none;
}

.fx-pair.pl-fx :deep(.deck-pedal.is-pedal .effect-label) {
	height: auto;
}

/* Pump's (item 105): its window over the ON / OFF over its treadle; on the phone its words are left out (no
   room for them on so narrow a face) */
.fx-pair.pl-fx :deep(.pump-pedal.is-pedal .panel-top) {
	padding-bottom: 116px;
	grid-template-rows: auto 1fr auto;
}

.fx-pair.pl-fx :deep(.pump-pedal.is-pedal .panel-seam) {
	bottom: 80px;
}

.fx-pair.pl-fx :deep(.pump-pedal.is-pedal .footswitch) {
	left: 30px;
	width: calc(100% - 36px);
}

.fx-pair.pl-fx:not(.pv-fx) :deep(.pump-says) {
	display: none;
}

/* EFFECTS PEDALS END */

/* The Simple view's key in the top bar (the plan's item 51, a switch Simple | Full until item 71):
   a cap with the Simple view's picture, four squares; it shows the Play view (PhoneLayout.vue with
   play) */
.simple-key {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	height: 32px;
	padding: 0 12px;
	border-radius: 8px;
	font-size: 12px;
	font-weight: 700;
	white-space: nowrap;
}

.simple-key svg {
	width: 15px;
	height: 15px;
	fill: currentColor;
}

/* (its picture alone in a narrow window, for the song's name: item 110) */
@media (max-width: 767.98px) {
	.simple-key { padding: 0 8px; }

	.simple-key span {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
	}
}

/* A pattern's own pedals and mix (item 73): JUST B on the Pedals card; the Simple view's key at
   the FX page's foot, under the ambient sounds' strip (_playView.scss's .fx-foot) */
/* "not the song's", under a pedal of the pattern's own (item 102) */
.pedalboard > [data-own] { position: relative; }
.pedalboard > [data-own]::after {
	content: "not the song’s";
	position: absolute;
	z-index: 2;
	left: 50%;
	bottom: -23px;
	translate: -50% 0;
	padding: 2px 7px 3px;
	border-radius: 5px;
	background: var(--slot);
	color: var(--slot-ink);
	font: 700 8.5px/12px var(--pt-font);
	white-space: nowrap;
}
@media (max-width: 1199.98px) {
	/* (no room under them: on their top edge) */
	.pedalboard > [data-own]::after { top: -11px; bottom: auto; font-size: 11px; line-height: 13px; }
}
.own-key {
	min-width: 140px;
	min-height: 36px;
	font-size: 0.9rem;
	--hw-led: var(--slot);
}
.own-key.hw-down {
	color: var(--slot);
}
</style>
