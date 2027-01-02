<template>
	<!-- Phone mode (usePhoneMode.ts): a phone held sideways. One screen without scrolling (Play:
		 16 pads in two rows of 8, Play and tempo, four big knobs; Sound and Pattern steppers in the
		 top bar), and Sound, FX and Key a swipe or a tab away. DrumSequencer.vue passes the state
		 in `ctx` and the desktop's own panels for the other pages as slots.
		 With `play`, the Play view (usePlayView.ts, the plan's item 51, option C of three mockups):
		 the same parts laid out for a tablet or the computer's Simple, on design tokens (.pv): the
		 four machines down the side, the pads four by four, the song along the bottom. -->
	<div ref="root" class="phone-layout" :class="{ pv: play }" @pointerdown="swipeStart" @pointerup="swipeEnd" @pointercancel="swipe = null">
		<header class="pl-top">
			<!-- ☰ at the left end (the plan's item 22): its menu comes in from the left -->
			<!-- Its dot (item 84): there's work that isn't saved, and Save is in there. A title as well, which
				 a screen reader reads after the name -->
			<button type="button" class="pl-icon pl-menukey" aria-label="Menu" :title="project.unsaved ? 'This song isn’t saved yet' : 'Menu'"
				:aria-expanded="ctx.menuOpen ? 'true' : 'false'" @click="ctx.menuOpen = !ctx.menuOpen">☰<span
				v-if="project.unsaved" class="pl-unsaved" aria-hidden="true"></span></button>
			<!-- One of two small screens (item 22, the maintainer's idea, so the tabs have room for
				 their names): on the Pads page a tiny oscilloscope of what's playing, since the pads
				 are there to see; on the other pages a tiny copy of the pads (PR 73): the steps that
				 are on, in their notes' colours, the beats marked and the playing step outlined
				 (Drift's bars). Only to look at. Phone mode has Roll a song in the scope's place (item 62,
				 B of three mockups): the die, and its style's ▾ joined to it, as the Simple view's -->
			<canvas v-show="page === 'play' && play" ref="scopeEl" class="pl-scope" aria-hidden="true"></canvas>
			<div v-if="!play" v-show="page === 'play'" class="pl-songs" :class="{ 'list-open': styleList }">
				<button type="button" class="pl-song" aria-label="Roll a song" :title="songTitle" @click="ctx.rollSong(); songRolls++">
					<DiceFace :size="20" :rolls="songRolls" /><span aria-hidden="true">Song</span>
				</button>
				<StylePicker class="pl-style-btn" :rolled="ctx.songRolled" @list="(on) => styleList = on" :model-value="ctx.songStyle" @update:model-value="ctx.chooseStyle" />
			</div>
			<div v-show="page !== 'play'" class="pl-minipads" aria-hidden="true">
				<span v-for="(h, i) in minis" :key="i" class="pl-mp"
					:class="{ on: h !== null, beat: i % 4 === 0, now: drift ? Math.floor(i / (16 / ctx.drift.length)) === ctx.driftPlaying : ctx.isPlaying && i === ctx.currentStep }"
					:style="h !== null ? { '--h': h } : undefined"></span>
			</div>
			<!-- The machine the pages show (PR 118, option P of the mockups): RHY | BASS | DRUM (PR 121);
				 the Play view has its machines down the side -->
			<!-- On the FX page, where the instrument changes nothing, the pedals' switch takes its place
				 (item 73, way A of two mockups): the whole song's, or the pattern showing's own. The
				 instrument switch stays under it, unseen, so the bar keeps its size -->
			<div v-if="!play" class="pl-mwrap">
				<div class="pl-machines" :class="{ 'pl-hid': page === 'fx' }" role="radiogroup" aria-label="Instrument" :aria-hidden="page === 'fx' ? 'true' : undefined">
					<button v-for="m in MACHINES" :key="m.id" type="button" role="radio" class="pl-mkey" :data-machine="m.id"
						:class="{ on: ctx.machine === m.id }" :aria-checked="ctx.machine === m.id ? 'true' : 'false'"
						:aria-label="m.name" @click="ctx.machine = m.id"><i class="pl-mled" aria-hidden="true"></i>{{ m.short }}</button>
				</div>
				<div v-if="page === 'fx'" class="pl-machines pl-own" role="radiogroup" aria-label="These pedals play in">
					<button type="button" role="radio" class="pl-mkey" :class="{ on: !ctx.ownNow }" :aria-checked="ctx.ownNow ? 'false' : 'true'"
						@click="ctx.setJust(false)"><i class="pl-mled" aria-hidden="true"></i>SONG</button>
					<button type="button" role="radio" class="pl-mkey pl-own-slot" :class="{ on: ctx.ownNow }" :style="ctx.ownStyle" :aria-checked="ctx.ownNow ? 'true' : 'false'"
						:title="`Pattern ${ctx.showingName}'s own pedals and levels`" @click="ctx.setJust(true)"><i class="pl-mled" aria-hidden="true"></i>JUST {{ ctx.showingName }}</button>
				</div>
			</div>
			<div class="pl-tabs" role="tablist" aria-label="Pages">
				<!-- Icons (FX as its letters), the maintainer's call in item 24; a page with nothing for
					 the machine shown is hidden (item 59; greyed out until then), keeping its place,
					 and Mod and Key are last, so the tabs never move -->
				<button v-for="p in PAGES" :key="p.id" type="button" role="tab" class="pl-tab"
					:class="{ on: page === p.id, off: !pageOn(p.id) }" :aria-selected="page === p.id" :aria-label="p.label"
					:disabled="!pageOn(p.id)" :title="pageOn(p.id) ? p.label : `${p.label}: nothing for ${machineName} here`"
					@click="page = p.id"><span v-if="p.id === 'fx'" class="pl-tfx" aria-hidden="true">FX</span><svg v-else
						class="pl-ti" viewBox="0 0 24 24" aria-hidden="true"><path :d="tabIcon(p.id)" /></svg><span v-if="play && p.id !== 'fx'"
							class="pv-tw" aria-hidden="true">{{ p.label }}</span></button>
			</div>
			<!-- Play / Stop, on every page (the Play view's is along the bottom) -->
			<button v-if="!play" type="button" class="pl-go" :class="{ playing: ctx.isPlaying }" :aria-label="ctx.isPlaying ? 'Stop' : 'Play'"
				:aria-pressed="ctx.isPlaying" @click="ctx.togglePlay()">
				<svg v-if="!ctx.isPlaying" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12l10-6-10-6z" /></svg>
				<svg v-else viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" /></svg>
				<span aria-hidden="true">{{ ctx.isPlaying ? 'Stop' : 'Play' }}</span>
			</button>
			<!-- No Simple | Full here since item 71 (the maintainer, after PR 183: a child on a tablet
				 left the view by a stray tap): the Full view is the ☰ menu's tile (ProjectControls.vue),
				 and the Full view's Simple view key comes back in one tap -->
			<!-- The guitar helper's key (item 98), once it's turned on in the ☰ menu -->
			<button v-if="guitar.on" type="button" class="pl-icon pl-guitar" aria-label="Guitar helper" title="Guitar helper" :aria-expanded="ctx.guitarOpen ? 'true' : 'false'" @click="ctx.openGuitar()"><GuitarIcon /></button>
			<button type="button" class="pl-icon" aria-label="Undo" title="Undo" :disabled="!ctx.canUndo" @click="ctx.undo()">↶</button>
			<button type="button" class="pl-icon" aria-label="Redo" title="Redo" :disabled="!ctx.canRedo" @click="ctx.redo()">↷</button>
		</header>

		<!-- The Play view's four machines down the side (upright: a row along the top), each its
			 picture over its name (a tap shows it on the pads; item 60), its LED (on / off, as the
			 rail's) and Level: Stairs since item 80 (Stairs.vue), lit in the instrument's colour -->
		<aside v-if="play" class="pv-rack" role="radiogroup" aria-label="Instrument">
			<div v-for="m in ctx.railMachines" :key="m.id" class="pv-mcard" :data-machine="m.id" :class="{ on: ctx.machine === m.id, muted: m.muted }">
				<button type="button" class="pv-mled" role="switch" :class="{ lit: !m.muted }" :aria-checked="!m.muted ? 'true' : 'false'"
					:aria-label="`${m.name} on`" @click="ctx.muteMachine(m.id)"><i aria-hidden="true"></i></button>
				<button type="button" class="pv-mpick" role="radio" :aria-checked="ctx.machine === m.id ? 'true' : 'false'"
					@click="ctx.machine = m.id"><MachinePicture class="pv-mpic" :machine="m.id" /><b>{{ m.name }}</b></button>
				<Stairs class="pv-mlevel" :level="m.level" :label="`${m.name} level`" @level="(v: number) => ctx.setMachineLevel(m.id, v)" />
			</div>
		</aside>

		<!-- The Play view's pages in a ring of the instrument's colour (item 72: its data-machine) -->
		<div class="pl-pages" :data-machine="play ? ctx.machine : undefined">
			<!-- Play -->
			<section v-show="page === 'play'" class="pl-frame pl-play" :class="{ 'has-box': play && !drift, 'has-waves': waves }" aria-label="Play">
				<!-- Drums (PR 121, option D1 of the mockups, D2's halves on a narrow phone): a row per
					 slot, its LED (mutes the slot) and its name (a tap picks the row: Loudness and the
					 knobs work on it), then its steps; under 700 px eight at a time, 1–8 | 9–16 -->
				<!-- Drift (the plan's item 6, part 3; option C of the mockups): the plates 3 × 2 over its
					 bars (DriftPhonePads.vue) -->
				<DriftPhonePads v-if="drift" :plates="ctx.driftPlates" :chords="ctx.drift.chords" :length="ctx.drift.length"
					:labels="ctx.driftLabels" :picked="ctx.driftPick" :playing="ctx.driftPlaying"
					:strikes="ctx.drift.strikes" :lifts="ctx.drift.lifts" :follow="ctx.drift.follow" :noRows="play" @mark="(k: 'strike' | 'lift', b: number, on: boolean) => ctx.setDriftMark(k, b, on)"
					@toggle="(b: number, k: number) => ctx.toggleDriftPlate(b, k)" @pick="(b: number) => ctx.pickDriftBar(b)" />
				<div v-else-if="drums" class="pl-drums" :class="{ narrow }" role="group" aria-label="Drum steps" @pointermove="padMove">
					<div v-if="narrow" class="pl-halves" role="radiogroup" aria-label="Steps shown">
						<button v-for="h in [0, 1]" :key="h" type="button" role="radio" class="pl-half"
							:class="{ on: half === h, now: ctx.isPlaying && Math.floor(ctx.currentStep / 8) === h }"
							:aria-checked="half === h ? 'true' : 'false'" @click="half = h">{{ h ? '9–16' : '1–8' }}</button>
					</div>
					<div v-for="(row, k) in ctx.drumRows" :key="k" class="pl-drow" :class="{ picked: k === ctx.drumPick }"
						:style="{ '--h': ctx.drumHues[k], ...onLit(ctx.drumHues[k]) }" role="group" :aria-label="`${ctx.drumNames[k]} steps`">
						<div class="pl-dhead">
							<button type="button" class="pl-dled" :class="{ lit: !ctx.drumSlots[k].muted }" role="switch"
								:aria-checked="!ctx.drumSlots[k].muted ? 'true' : 'false'" :aria-label="`${ctx.drumNames[k]} on`"
								@click="ctx.toggleDrumMute(k)"><i aria-hidden="true"></i></button>
							<button type="button" class="pl-dname" :aria-pressed="k === ctx.drumPick ? 'true' : 'false'"
								:aria-label="`Pick ${ctx.drumNames[k]}`" @click="ctx.drumPick = k">{{ ctx.drumNames[k] }}</button>
							<!-- The Simple view's: how loud a drum is, under its name (item 97), as an instrument's is under its -->
							<Stairs v-if="play" class="pl-dlevel" :level="ctx.drumKnobs[k].level" :label="`${ctx.drumNames[k]} level`"
								@level="(v: number) => { ctx.drumKnobs[k].level = v; }" />
						</div>
						<button v-for="i in shownSteps" :key="i" type="button" class="pl-dcell"
							:class="{ on: row.steps[i], beat: i % 4 === 0, now: ctx.isPlaying && i === ctx.currentStep, dim: ctx.drumSlots[k].muted, chancy: row.steps[i] && (row.ghosts[i] || row.chances[i] < 100), full: row.steps[i] && !row.ghosts[i] && row.chances[i] >= 100 && (row.velocities[i] ?? 1) > .85 }"
							:style="row.steps[i] ? { '--v': `${Math.round((row.ghosts[i] ? GHOST_VEL : (row.velocities[i] ?? 1)) * 100)}%` } : undefined"
							:aria-pressed="row.steps[i] ? 'true' : 'false'" :aria-label="`${ctx.drumNames[k]}, step ${i + 1}`"
							:data-r="k" :data-i="i" :tabindex="i === drumStop(+k) ? 0 : -1" @focus="drumAt[+k] = i" @pointerdown="padDown(i, $event, +k)"
							@click.prevent="isPlainClick($event) && tapPad(+k, i)" @contextmenu.prevent="openHeld(+k, i)"
							@keydown="padKeys($event, i, +k)"><span class="pl-dfill"></span><span class="pl-dnum">{{ i + 1 }}</span>
							<DrumMarks v-if="row.steps[i]" :repeats="row.repeats[i]" :chance="row.chances[i]" :every="row.every[i]" :ghost="row.ghosts[i]"
								:vel="row.velocities[i] ?? 1" :seed="+k * 31 + i" /></button>
					</div>
				</div>
				<!-- The Synth's and Bass's pads (the plan's item 42, option P1 of two mockups): a switch down
					 the left side picks one of the machine's rows (Accent, Slide, and Noise or Tie), shown as
					 a strip under each row of 8 pads (StepStrips, the desktop's), a finger drawn along it
					 painting it; the pads show all of them as marks: › an accent, ⤳ a slide, ═ a tie, specks
					 for noise. The Play view's switch is a brush instead (item 60, option A of three): Notes
					 or a row, then the pads tapped; no strips -->
				<div v-else class="pl-pads" role="group" aria-label="Steps" @pointermove="padMove">
					<div class="pl-lanes" role="radiogroup" :aria-label="play ? 'Brush' : bass ? 'Bass rows' : 'Synth rows'">
						<!-- The brush: Notes first (a tap turns a pad on or off), then the rows (a tap sets the row on the pad) -->
						<button v-if="play" type="button" role="radio" class="pl-lane pl-lnotes" :class="{ on: !brushRow }"
							:aria-checked="!brushRow ? 'true' : 'false'" aria-label="Notes" @click="brush = 'notes'">
							<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="1.5" y="1.5" width="11" height="11" rx="3" /></svg>
							<span>NOTES</span>
						</button>
						<button v-for="l in rowKeys" :key="l.id" type="button" role="radio" class="pl-lane" :class="[l.kind, { on: laneOn(l.id) }]"
							:aria-checked="laneOn(l.id) ? 'true' : 'false'" :aria-label="l.label" @click="pickLane(l.id)">
							<svg v-if="l.kind === 'accent'" viewBox="0 0 12 10" aria-hidden="true"><path d="M2 1 L10 5 L2 9" /></svg>
							<svg v-else-if="l.kind === 'slide'" viewBox="0 0 24 12" aria-hidden="true"><path d="M2 10 C 9 10, 13 3, 20 3" /><path d="M16 0 L21 3 L16 6" /></svg>
							<svg v-else-if="l.kind === 'tie'" viewBox="0 0 24 12" aria-hidden="true"><path class="thick" d="M3 6 L21 6" /></svg>
							<svg v-else viewBox="0 0 18 10" aria-hidden="true"><circle v-for="(d, k) in SPECKS" :key="k" :cx="d[0]" :cy="d[1]" :r="d[2]" /></svg>
							<span>{{ l.short }}</span>
						</button>
					</div>
					<button v-for="(on, i) in (lane.steps as boolean[])" :key="i" type="button" class="pl-pad"
						:class="{ on, beat: i % 4 === 0, now: ctx.isPlaying && i === ctx.currentStep }"
						:aria-pressed="isOn(-1, i)" :aria-label="padLabel(i)" :data-i="i"
						:style="[on ? padStyle(i) : {}, padPlace(i)]"
						:tabindex="i === padAt ? 0 : -1" @focus="padAt = i" @pointerdown="padDown(i, $event)"
						@click.prevent="isPlainClick($event) && tapPad(-1, i)" @contextmenu.prevent="openHeld(-1, i)" @keydown="padKeys($event, i)">
						<span class="pl-num">{{ i + 1 }}</span>
						<span v-if="on && !bass && ctx.noiseOn && (ctx.noiseMask[i] ?? true)" class="pl-noise" :style="{ '--tint': ctx.noiseTint }" aria-hidden="true"></span>
						<svg v-if="on && rowValues.accents[i]" class="pl-acc" viewBox="0 0 12 10" aria-hidden="true"><path d="M2 1 L10 5 L2 9" /></svg>
						<span v-if="bass && lane.ties[i]" class="pl-link" title="Held through the next step">═</span>
						<span v-else-if="on && rowValues.slides[i] && lane.steps[(i + 1) % lane.steps.length]" class="pl-link" title="Slides into the next note">⤳</span>
						<span v-if="on && !bass && (ctx.inst.ratchets?.[i] ?? 1) > 1" class="pl-rat">×{{ ctx.inst.ratchets[i] }}{{ ctx.inst.repeatNotes?.[i] === 'up' ? '↑' : ctx.inst.repeatNotes?.[i] === 'down' ? '↓' : '' }}</span>
						<span v-if="on" class="pl-fill"></span>
						<span class="pl-wave" :class="{ off: !on }" :data-wave="padWave(i)"><WaveIcon :wave="padWave(i)" /></span>
						<!-- Every (item 75): a drum step's squares along the pad's foot, the bar it plays on lit
							 (set from the Full view's ⋮; setting it here comes with item 62) -->
						<span v-if="padEvery(i)" class="pl-ev" :class="{ off: !on }" aria-hidden="true"><i v-for="(lit, m) in padEvery(i)" :key="m" :class="{ lit }"></i></span>
						<span v-if="on" class="pl-note" :class="{ ev: !!padEvery(i) }">{{ ctx.noteName(lane.pitches[i]) }}</span>
						<!-- The brush's mark (item 60): faint on every pad, solid where its row is set -->
						<span v-if="brushRow" class="pl-bmark" :class="[brushRow.kind, { set: rowValues[brushRow.id][i] }]" aria-hidden="true">
							<svg v-if="brushRow.kind === 'accent'" viewBox="0 0 12 10"><path d="M2 1 L10 5 L2 9" /></svg>
							<svg v-else-if="brushRow.kind === 'slide'" viewBox="0 0 24 12"><path d="M2 10 C 9 10, 13 3, 20 3" /><path d="M16 0 L21 3 L16 6" /></svg>
							<svg v-else-if="brushRow.kind === 'tie'" viewBox="0 0 24 12"><path d="M3 6 L21 6" /></svg>
							<svg v-else viewBox="0 0 18 10"><circle v-for="(d, k) in SPECKS" :key="k" :cx="d[0]" :cy="d[1]" :r="d[2] * 1.3" /></svg>
						</span>
					</button>
					<template v-if="!play">
						<StepStrips v-for="h in padRows" :key="h" class="pl-strips" :style="{ gridRow: h * 2 + 2 }" compact
							:rows="rowKeys" :only="rowShown" :values="rowValues" :steps="lane.steps" :pitches="lane.pitches"
							:carried="bass ? bassCarried : undefined" :noiseOn="ctx.noiseOn" :noiseTint="ctx.noiseTint"
							:cols="padCols" :from="h * padCols" :to="h * padCols + padCols" @set="setRow" />
					</template>
				</div>
				<div class="pl-side">
					<!-- The machine shown's channel strip (the plan's item 23, option B of three mockups), in the
						 same place on every machine: its LED (on / off, as the rail's), Level and meter. Not in
						 the Play view since item 72 (the maintainer's note 8, way A of three): its machine's card
						 on the left has the same LED and Level -->
					<div v-if="!play" class="pl-strip" role="group" :aria-label="`${ctx.strip.name} channel`">
						<button type="button" class="pl-sled" role="switch" :class="{ lit: !ctx.strip.muted }"
							:aria-checked="!ctx.strip.muted ? 'true' : 'false'" :aria-label="`${ctx.strip.name} on`"
							@click="ctx.toggleStrip()"><i aria-hidden="true"></i><span>{{ ctx.strip.name }}</span></button>
						<input type="range" class="pl-fader" min="0" max="1" step="0.01" :value="ctx.strip.level"
							:aria-label="`${ctx.strip.name} level`" :aria-valuetext="`${Math.round(ctx.strip.level * 100)}%`"
							@input="ctx.setStripLevel(+($event.target as HTMLInputElement).value)" />
						<LevelMeter class="pl-smeter" :read="ctx.stripMeter" :active="ctx.viewActive" :label="`${ctx.strip.name} level meter`" />
						<span class="pl-slv" aria-hidden="true">{{ Math.round(ctx.strip.level * 100) }}</span>
					</div>
					<!-- Phone mode (item 112): Sound and Pattern share a row, a tap on a name lists the six, and a dice
						 in each. Until then Sound had the row, with arrows at its ends, and the pattern presets were in Edit -->
					<div v-if="!play" class="pl-p-sound pl-presets">
						<div v-for="h in halves" :key="h.id" class="pl-preset" :data-kind="h.id">
							<button type="button" class="pl-hname" aria-haspopup="dialog" :aria-label="`All ${h.id}s`" @click="list = h.id"><span class="pl-cap" aria-hidden="true">{{ h.id }} ▾</span><b>{{ h.name }}</b></button>
							<button type="button" class="pl-dice" :aria-label="`Random ${h.id}`" :title="`Random ${h.id}`" @click="h.roll()">
								<DiceFace :size="30" :rolls="h.rolls" :start="h.start" song />
							</button>
						</div>
					</div>
					<!-- The Play view's: step through the six, a tap on the name lists them, a dice -->
					<div v-else class="pl-pick pl-p-sound">
						<div class="pl-stepper" role="group" aria-label="Sound">
							<button type="button" class="pl-arr" aria-label="Previous sound" @click="stepSound(-1)">◂</button>
							<button type="button" class="pl-val" aria-label="All sounds" @click="list = 'sound'"><span class="pl-cap" aria-hidden="true">Sound</span>{{ soundName }}</button>
							<button type="button" class="pl-arr" aria-label="Next sound" @click="stepSound(1)">▸</button>
						</div>
						<button type="button" class="pl-dice" aria-label="Random sound" title="Random sound" @click="rollSound(); soundRolls++">
							<DiceFace :size="30" :rolls="soundRolls" song />
						</button>
					</div>
					<!-- Phone mode (item 62, B of three mockups): the patterns A–F, a tap switching at the bar
						 while playing, as the rail's, then Loop | Song: the pattern tapped over and over, or the
						 whole song, and SONG tapped again opens the song, to build it (item 112). The Play view has
						 A–F along the bottom, and its pattern presets here -->
					<div v-if="!play" class="pl-p-pattern pl-songrow">
						<div class="pl-slots" role="radiogroup" aria-label="Pattern">
							<button v-for="(n, i) in ctx.slotNames" :key="n" type="button" role="radio" class="pl-slot"
								:class="{ on: ctx.currentSlot === i, queued: ctx.queuedSlot === i, empty: !ctx.slots[i]?.filled }" :aria-checked="ctx.currentSlot === i ? 'true' : 'false'"
								:style="slotColour(Number(i))" :aria-label="`Pattern ${n}`" @click="ctx.chooseSlot(i)">{{ n }}</button>
						</div>
						<LoopSong look="phone" v-bind="loopSong" @pick="ctx.pickSong" @build="openSongSheet" />
					</div>
					<div v-else class="pl-pick pl-p-pattern">
						<div class="pl-stepper" role="group" aria-label="Pattern">
							<button type="button" class="pl-arr" aria-label="Previous pattern" @click="stepPattern(-1)">◂</button>
							<button type="button" class="pl-val" aria-label="All patterns" @click="list = 'pattern'"><span class="pl-cap" aria-hidden="true">Pattern</span>{{ patternName }}</button>
							<button type="button" class="pl-arr" aria-label="Next pattern" @click="stepPattern(1)">▸</button>
						</div>
						<button type="button" class="pl-dice" aria-label="Random pattern" title="Random pattern" @click="rollPattern(); patternRolls++">
							<DiceFace :size="30" :rolls="patternRolls" :start="3" song />
						</button>
					</div>
					<!-- Tempo and swing (the Play view's are along the bottom), then Edit -->
					<div class="pl-pick pl-p-time">
						<!-- Item 72 (note 17): − / + run while held, the number drags up or down, and tapped
							 opens the tempo's dial (TempoDial.vue), as the Simple view's -->
						<div v-if="!play" class="pl-mini" role="group" aria-label="Tempo">
							<button type="button" aria-label="Tempo −1" v-bind="hold(() => setTempo(ctx.tempo - 1))">−</button>
							<button type="button" class="pl-tempo-num" :aria-label="tempoNumLabel" v-bind="drag(() => ctx.tempo, setTempo, openDial)"><b>{{ ctx.tempo }}</b> BPM</button>
							<button type="button" aria-label="Tempo +1" v-bind="hold(() => setTempo(ctx.tempo + 1))">+</button>
						</div>
						<!-- Swing (PR 73): − / + in 5 % steps since item 72 (and the triplet swing), 0 to 50 %;
							 its number tapped opens Swing and Feel (item 87, SwingFeel.vue) -->
						<div v-if="!play" class="pl-mini" role="group" aria-label="Swing">
							<button type="button" aria-label="Less swing" v-bind="hold(() => stepSwing(-1))">−</button>
							<button type="button" class="pl-swing-num" aria-haspopup="dialog" :aria-label="swingNumLabel" :title="swingNumLabel" @click="openFeel"><b>{{ Math.round(ctx.swing * 100) }}%</b> Swing</button>
							<button type="button" aria-label="More swing" v-bind="hold(() => stepSwing(1))">+</button>
						</div>
						<!-- Edit (item 23): Oct, Note, Shift, Reverse and Loudness (Drift: Bars and Copy) in a sheet; in
							 phone mode the way to the song too (item 112) -->
						<button type="button" class="pl-mini pl-edit" aria-haspopup="dialog"
							:title="`${drift ? 'Bars and Copy' : 'Octave, note, Shift, Reverse and loudness'}${play ? '' : ', and the song'}`" @click="list = 'edit'">Edit</button>
					</div>
					<!-- The Play view's box under Edit, the instrument's own: the Synth's waves (item 51, part 2;
						 DrumSequencer's #padwaves), and since item 97 Bass's Saw, Square and Sub and a key for
						 each drum -->
					<div v-if="waves" class="pl-wavecol"><slot name="padwaves" /></div>
					<BassWaves v-else-if="play && bass" class="pl-wavecol" data-machine="bass" :sound="ctx.bass" />
					<DrumKeys v-else-if="play && drums" class="pl-wavecol" :drums="ctx.drums" :kit="ctx.drumKit" :drummer="ctx.drummerState" :names="ctx.drumNames" :hues="ctx.drumHues"
						:picked="ctx.drumPick" @pick="ctx.hearDrum" />
					<!-- Drift: the X/Y pad in the knobs' place (the filter across, the spread up), as the
						 Solar 42F's joystick; Attack and Release are on the Sound page -->
					<div v-if="drift" class="pl-macros pl-xybox"><DriftXYPad class="pl-xy" :drift="ctx.drift" :motionView="ctx.driftMotionView" /></div>
					<!-- The instrument's knobs (macros), its four; Drums' are the picked row's: its name (phone
						 mode), Tune, Decay and Level, in the Play view Tune and Decay in the drum's colour, then
						 its hit and Snap -->
					<div v-else class="pl-macros" :class="{ 'pl-dmacros': drums }" :style="drums ? { '--h': ctx.drumHues[ctx.drumPick] } : undefined"
						:role="play && drums ? 'group' : undefined" :aria-label="play && drums ? ctx.drumNames[ctx.drumPick] : undefined">
						<div v-if="drums && !play" class="pl-macro pl-dpicked"><span class="pl-cap">Row</span><b>{{ ctx.drumNames[ctx.drumPick] }}</b></div>
						<div v-for="m in macros" :key="`${ctx.machine}:${m.label}`" class="pl-macro">
							<Knob v-model="m.of[m.key]" :label="m.label" v-bind="m.turn" size="small" :value-text="(m.say ?? m.text)(m.of[m.key])" />
							<span class="pl-mv">{{ m.text(m.of[m.key]) }}</span>
						</div>
						<DrumHit v-if="drums && play" :drums="ctx.drums" :picked="ctx.drumPick" @hear="ctx.hearDrum(ctx.drumPick)" />
					</div>
				</div>
			</section>

			<section v-show="page === 'sound'" class="pl-frame pl-page" aria-label="Sound"><slot name="sound" /></section>
			<section v-show="page === 'mod'" class="pl-frame pl-page" aria-label="Mod"><slot name="mod" /></section>
			<section v-show="page === 'fx'" class="pl-frame pl-page pl-fxframe" aria-label="FX">
				<PedalSends v-if="play" class="pv-sends" :machines="ctx.railMachines" @pedals="ctx.setMachinePedals" /><slot name="fx" /></section>
			<section v-show="page === 'key'" class="pl-frame pl-page pl-keyframe" aria-label="Key"><slot name="key" /></section>
		</div>

		<!-- The Play view's transport along the bottom, on every page: Play, Roll a song, tempo and swing,
			 the patterns A–F (a tap switches at the bar while playing, as the rail's), and the song's
			 chain, the cell playing lit -->
		<footer v-if="play" class="pv-transport">
			<button type="button" class="pv-play" :class="{ playing: ctx.isPlaying }" :aria-label="ctx.isPlaying ? 'Stop' : 'Play'"
				:aria-pressed="ctx.isPlaying" @click="ctx.togglePlay()">
				<svg v-if="!ctx.isPlaying" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12l10-6-10-6z" /></svg>
				<svg v-else viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" /></svg>
				<span aria-hidden="true">{{ ctx.isPlaying ? 'Stop' : 'Play' }}</span>
			</button>
			<!-- What Play plays (item 92; look A of two): the pattern showing over and over, or the song -->
			<LoopSong look="simple" v-bind="loopSong" @pick="ctx.pickSong" />
			<!-- Roll a song and, joined to it, its style's ▾ (item 64, StylePicker.vue): one key -->
			<div class="pv-songs" :class="{ 'list-open': styleList }">
				<button type="button" class="pv-song" aria-label="Roll a song" :title="songTitle" @click="ctx.rollSong(); songRolls++">
					<DiceFace :size="34" :rolls="songRolls" /><span class="pv-sw" aria-hidden="true">Roll a song<b v-if="songUnder" class="pv-style">{{ songUnder }}</b></span>
				</button>
				<StylePicker class="pv-style-btn" big @list="(on) => styleList = on" :model-value="ctx.songStyle" @update:model-value="ctx.chooseStyle" />
			</div>
			<!-- Tempo and swing (item 72, note 17): − / + run while held, faster the longer; the
				 number drags up or down, and tapped opens the dial of common tempos (TempoDial.vue);
				 swing in 5 % steps, its number tapped Swing and Feel (item 87, SwingFeel.vue) -->
			<div class="pv-num" role="group" aria-label="Tempo">
				<button type="button" aria-label="Tempo −1" v-bind="hold(() => setTempo(ctx.tempo - 1))">−</button>
				<button type="button" class="pv-tempo-num" :aria-label="tempoNumLabel" v-bind="drag(() => ctx.tempo, setTempo, openDial)"><b>{{ ctx.tempo }}</b><small>BPM</small></button>
				<button type="button" aria-label="Tempo +1" v-bind="hold(() => setTempo(ctx.tempo + 1))">+</button>
			</div>
			<div class="pv-num" role="group" aria-label="Swing">
				<button type="button" aria-label="Less swing" v-bind="hold(() => stepSwing(-1))">−</button>
				<button type="button" class="pv-swing-num" aria-haspopup="dialog" :aria-label="swingNumLabel" :title="swingNumLabel" @click="openFeel"><b>{{ Math.round(ctx.swing * 100) }}%</b><small>Swing</small></button>
				<button type="button" aria-label="More swing" v-bind="hold(() => stepSwing(1))">+</button>
			</div>
			<!-- Patterns A–F, each in its colour (item 70, look B: lit keys) -->
			<div class="pv-slots" role="radiogroup" aria-label="Pattern">
				<span class="pv-cap">Pattern</span>
				<button v-for="(n, i) in ctx.slotNames" :key="n" type="button" role="radio" class="pv-slot"
					:class="{ on: ctx.currentSlot === i, queued: ctx.queuedSlot === i, empty: !ctx.slots[i]?.filled }" :aria-checked="ctx.currentSlot === i ? 'true' : 'false'"
					:style="slotColour(Number(i))" :aria-label="`Pattern ${n}`" @click="ctx.chooseSlot(i)">{{ n }}</button>
			</div>
			<!-- The song (item 53): its 16 cells in two rows, each with its ×N above ×1, dim while Play
				 loops the pattern showing (Loop | Song beside Play since item 92; a Song key here until
				 then); a tap on them opens the Song sheet, to build it -->
			<div class="pv-chain" :class="{ off: !ctx.chainOn }">
				<button type="button" class="pv-cells" aria-haspopup="dialog" :aria-label="`${chainLabel}. Build the song`" title="Build the song" @click="openSongSheet">
					<i v-for="(c, i) in ctx.chain" :key="i" aria-hidden="true" :class="{ now: i === ctx.chainPlaying, filled: c != null }" :style="slotColour(c)">{{ c == null ? '' : ctx.slotNames[c] }}<sub v-if="c != null && (ctx.chainRepeats[i] ?? 1) > 1">×{{ ctx.chainRepeats[i] }}</sub></i>
				</button>
			</div>
		</footer>

		<!-- The Song sheet (item 62, the brush: B of three mockups): a pattern picked above, then a cell
			 tapped puts it there, or takes it out where it's there already; a cell held steps its ×N
			 (×1, ×2, ×4, ×8). The pattern picked is only the brush: what plays doesn't change. Song,
			 beside it, plays the song. The Simple view's; phone mode's is smaller, with Copy and the ambient
			 sounds (PhoneSongSheet.vue, item 112) -->
		<template v-if="songSheet && !play">
			<div class="pl-scrim" @click="songSheet = false"></div>
			<PhoneSongSheet :ctx="ctx" @close="songSheet = false" />
		</template>
		<template v-if="songSheet && play">
			<div class="pl-scrim" @click="songSheet = false"></div>
			<div class="pl-sheet pv-songsheet" role="dialog" aria-modal="true" aria-label="Build the song">
				<div class="pl-ehead"><span class="pl-cap">Build the song</span>
					<button type="button" class="pl-icon" aria-label="Close" title="Close" @click="songSheet = false">✕</button></div>
				<div class="pv-ss-top">
					<div class="pv-ss-pats" role="radiogroup" aria-label="The pattern a tap puts in">
						<button v-for="(n, i) in ctx.slotNames" :key="n" type="button" role="radio" class="pv-slot"
							:class="{ on: brushSlot === i, empty: !ctx.slots[i]?.filled }" :aria-checked="brushSlot === i ? 'true' : 'false'"
							:style="slotColour(Number(i))" :aria-label="`Pattern ${n}`" @click="brushSlot = +i">{{ n }}</button>
					</div>
					<LoopSong look="simple" v-bind="loopSong" @pick="ctx.pickSong" />
				</div>
				<!-- (No ▶ in a cell since item 99, the maintainer: "it's confusing". Item 80's jumps are the
					 Full view's: SongDisplay.vue) -->
				<div class="pv-ss-cells" :class="{ off: !ctx.chainOn }">
					<button v-for="(c, i) in ctx.chain" :key="i" type="button" class="pv-ss-cell" :aria-label="cellLabel(+i)"
						:class="{ now: i === ctx.chainPlaying, filled: c != null, brush: c === brushSlot }" :style="slotColour(c)"
						@pointerdown="cellDown(+i)" @pointerup="cellUp" @pointerleave="cellUp" @pointercancel="cellUp" @click="cellTap(+i)"
						@keydown.up.prevent="c != null && ctx.stepRepeat(+i)"
						@contextmenu.prevent>{{ c == null ? '+' : ctx.slotNames[c] }}<sub v-if="c != null && (ctx.chainRepeats[i] ?? 1) > 1">×{{ ctx.chainRepeats[i] }}</sub></button>
				</div>
				<p class="pv-ss-how">Tap a cell to put {{ ctx.slotNames[brushSlot] }} there, again to take it out. Hold a cell for ×2, ×4, ×8.</p>
			</div>
		</template>
		<!-- All six sounds or patterns (a tap on the stepper's name), or Loudness's shapes -->
		<div v-if="list" class="pl-scrim" @click="list = null"></div>
		<!-- The tempo's dial (item 72, note 17): the tempo's number tapped -->
		<template v-if="dialOpen">
			<div class="pl-scrim" @click="dialOpen = false"></div>
			<TempoDial :tempo="ctx.tempo" :tapLabel="ctx.tapLabel" :tapCount="ctx.tapCount"
				@update:tempo="setTempo" @tap="ctx.tapTempo()" @close="dialOpen = false" />
		</template>
		<template v-if="feelOpen">
			<div class="pl-scrim" @click="feelOpen = false"></div>
			<SwingFeel :swing="ctx.swing" :feel="ctx.feel" @update:swing="(v: number) => { ctx.swing = v; }"
				@update:feel="(v: number) => { ctx.feel = v; }" @close="feelOpen = false" />
		</template>
		<!-- Edit (the plan's item 23): what the Pads page had on a row of small buttons, in big ones.
			 It stays open, for Oct or Shift pressed a few times; ✕ or a tap outside closes it -->
		<div v-if="list === 'edit'" class="pl-sheet pl-editsheet" role="dialog" aria-modal="true" :aria-label="drift ? 'Edit the bars' : 'Edit the pattern'">
			<!-- Phone mode's has the way to the song too (item 112), in words: on the Pads page it's SONG pressed again -->
			<div class="pl-ehead">
				<span class="pl-cap">{{ drift ? 'Bars' : 'Octave and note' }}</span>
				<button v-if="!play" type="button" class="pt-btn pl-build" aria-haspopup="dialog" @click="list = null; openSongSheet()">Build the song</button>
				<button type="button" class="pl-icon" aria-label="Close" title="Close" @click="list = null">✕</button>
			</div>
			<template v-if="drift">
				<div class="pl-erow" role="radiogroup" aria-label="Drift bars">
					<button v-for="n in [4, 8]" :key="n" type="button" role="radio" class="pt-btn"
						:aria-checked="!ctx.drift.follow && ctx.drift.length === n ? 'true' : 'false'" :aria-label="`${n} bars`"
						@click="ctx.drift.length = n; ctx.drift.follow = false">{{ n }} bars</button>
					<!-- Following the patterns (item 53): a bar for each of A–F (A–D until item 70) -->
					<button type="button" role="radio" class="pt-btn" :aria-checked="ctx.drift.follow ? 'true' : 'false'"
						aria-label="A–F: a bar for each pattern" @click="ctx.drift.length = DRIFT_FOLLOW_LENGTH; ctx.drift.follow = true">A–F</button>
				</div>
				<span class="pl-cap">Copy</span>
				<div class="pl-erow">
					<button type="button" class="pt-btn" :disabled="ctx.driftPick + 1 >= ctx.drift.length"
						:aria-label="`Copy → ${Math.min(ctx.driftPick + 2, ctx.drift.length)}`"
						:title="ctx.driftPick + 1 >= ctx.drift.length ? 'The last bar: nothing after it to copy into'
							: `Bar ${ctx.driftPick + 1}'s chord into bar ${ctx.driftPick + 2}, then edit that one`"
						@click="ctx.copyDriftBar()">Bar {{ ctx.driftPick + 1 }} → bar {{ Math.min(ctx.driftPick + 2, ctx.drift.length) }}</button>
				</div>
			</template>
			<template v-else>
				<div class="pl-erow" role="group" aria-label="Octave and note">
					<button type="button" class="pt-btn" aria-label="Octave down" title="Every pad an octave down" :disabled="drums" @click="ctx.octave(-1)">↓ Oct</button>
					<button type="button" class="pt-btn" aria-label="Octave up" title="Every pad an octave up" :disabled="drums" @click="ctx.octave(1)">Oct ↑</button>
					<!-- A note along the key's scale (item 87) -->
					<button type="button" class="pt-btn" aria-label="Note down" title="Every pad one note down the scale" :disabled="drums" @click="ctx.noteStep(-1)">▾ Note</button>
					<button type="button" class="pt-btn" aria-label="Note up" title="Every pad one note up the scale" :disabled="drums" @click="ctx.noteStep(1)">Note ▴</button>
				</div>
				<span class="pl-cap">Move</span>
				<div class="pl-erow" role="group" aria-label="Shift and reverse">
					<button type="button" class="pt-btn" aria-label="Shift earlier" title="Shift earlier: every step one to the left" @click="ctx.move('left')">◂ Shift</button>
					<button type="button" class="pt-btn" aria-label="Reverse" title="The pattern backwards" @click="ctx.move('reverse')">⇄ Reverse</button>
					<button type="button" class="pt-btn" aria-label="Shift later" title="Shift later: every step one to the right" @click="ctx.move('right')">Shift ▸</button>
				</div>
				<span class="pl-cap">Loudness</span>
				<div class="pl-erow pl-ehum" role="group" aria-label="Loudness of the steps"
					title="Shape the steps' loudness (the Filter's VEL switch needs softer steps)">
					<button v-for="v in VELOCITY_SHAPES" :key="v.id" type="button" class="pt-btn" :class="{ 'pt-danger': v.id === 'reset' }"
						@click="shapeLoudness(v.id)">{{ v.label }}</button>
				</div>
			</template>
		</div>
		<div v-else-if="list === 'sound' || list === 'pattern'" class="pl-sheet pl-list" role="dialog" aria-modal="true" :aria-label="list === 'sound' ? 'Sounds' : 'Patterns'">
			<button v-for="p in (list === 'sound' ? ctx.presets : ctx.patterns)" :key="p.id" type="button" class="pt-btn"
				:aria-pressed="(list === 'sound' ? ctx.activePresetId : ctx.activePatternId) === p.id"
				@click="list === 'sound' ? chooseSound(p.id) : choosePattern(p.id); list = null">{{ p.label }}</button>
		</div>

		<!-- A held pad: its note (the key's scale over two octaves), velocity and repeats -->
		<div v-if="held !== null" class="pl-scrim" @click="held = null"></div>
		<!-- A held drum step (PR 121): its velocity -->
		<div v-if="held !== null && heldRow >= 0" class="pl-sheet pl-picker" role="dialog" aria-modal="true" :aria-label="`${ctx.drumNames[heldRow]}, step ${held + 1}`">
			<div class="pl-row">
				<span class="pl-cap pl-grow">{{ ctx.drumNames[heldRow] }} · Step {{ held + 1 }}</span>
				<button type="button" class="pt-btn pl-small" @click="setOn(heldRow, held, false); held = null">Off</button>
				<button type="button" class="pt-btn pl-small" @click="held = null">Done</button>
			</div>
			<div class="pl-row">
				<label class="pl-cap" for="pl-dvel">Velocity</label>
				<input id="pl-dvel" class="pl-vel" type="range" min="0.05" max="1" step="0.01"
					:value="ctx.drumRows[heldRow].velocities[held]" @input="ctx.setDrumVelocity(heldRow, held, +($event.target as HTMLInputElement).value)">
			</div>
			<!-- Its variations (the plan's item 34): repeats with Ghost, Chance (greyed out for a ghost,
			     which plays half the time) and Every; each turns it on -->
			<template v-if="ctx.drumVar">
				<div class="pl-row pl-dv" role="group" aria-label="Repeats">
					<span class="pl-cap">Repeats</span>
					<button v-for="n in [1, 2, 3, 4]" :key="n" type="button" class="sp-key pl-dk" :class="{ on: heldVar.repeats === n }"
						:aria-pressed="heldVar.repeats === n" @click="ctx.setDrumVar(heldRow, held, { repeats: n })">×{{ n }}</button>
					<button type="button" class="hw-cap hw-cap-sm hw-led-left pl-dghost" :class="{ on: heldVar.ghost }" :aria-pressed="heldVar.ghost"
						title="Ghost: a soft hit (30 %) that plays half the time" @click="ctx.setDrumVar(heldRow, held, { ghost: !heldVar.ghost })">Ghost</button>
				</div>
				<div class="pl-row pl-dv" role="group" aria-label="Chance">
					<span class="pl-cap">Chance</span>
					<button v-for="c in [100, 75, 50, 25]" :key="c" type="button" class="sp-key pl-dk" :class="{ on: heldVar.chance === c }"
						:aria-pressed="heldVar.chance === c" :disabled="heldVar.ghost" @click="ctx.setDrumVar(heldRow, held, { chance: c })">{{ c }}%</button>
				</div>
				<div class="pl-row pl-dv" role="group" aria-label="Every">
					<span class="pl-cap">Every</span>
					<button v-for="e in EVERY" :key="e.id" type="button" class="sp-key pl-dk pl-dbars" :class="{ on: heldVar.every === e.id }"
						:aria-pressed="heldVar.every === e.id" :aria-label="e.long" @click="ctx.setDrumVar(heldRow, held, { every: e.id })"><i v-for="(lit, m) in e.dots" :key="m" :class="{ lit }"></i></button>
				</div>
			</template>
		</div>
		<div v-if="held !== null && heldRow < 0" class="pl-sheet pl-picker" role="dialog" aria-modal="true" :aria-label="`Step ${held + 1}`">
			<div class="pl-row">
				<span class="pl-cap pl-grow">Step {{ held + 1 }} · {{ scaleText }}</span>
				<button type="button" class="pt-btn pl-small" @click="setStepOn(held, false); held = null">Off</button>
				<button type="button" class="pt-btn pl-small" @click="held = null">Done</button>
			</div>
			<div class="pl-notes">
				<button v-for="n in pickerNotes" :key="n.hz" type="button" class="pl-n"
					:class="{ cur: lane.steps[held] && Math.abs(n.hz - lane.pitches[held]) < 0.5 }"
					:style="{ '--h': ctx.hue(n.hz) }" @click="pickNote(held, n.hz)">{{ n.name }}</button>
			</div>
			<div class="pl-row">
				<label class="pl-cap" :for="`pl-vel`">Velocity</label>
				<input id="pl-vel" class="pl-vel" type="range" min="0.05" max="1" step="0.01"
					:value="lane.velocities[held]" @input="setVelocity(held, +($event.target as HTMLInputElement).value)">
				<!-- The Synth's repeats (Bass's Accent, Slide and Tie went with the plan's item 42: the row
					 switch beside the pads reaches them, as the Synth's rows) -->
				<template v-if="!bass">
				<span class="pl-cap">Repeats</span>
				<button v-for="r in [1, 2, 3, 4]" :key="r" type="button" class="pt-btn pl-small"
					:aria-pressed="(ctx.inst.ratchets?.[held] ?? 1) === r" @click="setRatchet(held, r)">×{{ r }}</button>
				<!-- What the repeats play: a tap goes Same → Up → Down (the key's chord) -->
				<button v-if="ctx.inst.repeatNotes" type="button" class="pt-btn pl-small"
					:aria-label="`Repeat notes: ${notesName(held)}`" :disabled="(ctx.inst.ratchets?.[held] ?? 1) < 2"
					title="What the repeats play: the pad's note, or up or down the key's chord"
					@click="cycleNotes(held)">{{ notesName(held) }}</button>
				</template>
			</div>
		</div>

		<!-- The menu (the plan's item 22, option C of three mockups): the whole screen, laid out by
			 ProjectControls, which DrumSequencer moves in here (its `menu` prop): the name, Save and
			 ✕; the actions as tiles over the theme; the saved projects beside them. In the Simple view
			 a sheet over the app (item 85): a tap beside it closes it -->
		<div v-show="ctx.menuOpen" class="pl-menu" role="dialog" aria-modal="true" aria-label="Menu" @click="menuTap">
			<div id="phone-menu-slot"></div>
		</div>
	</div>
</template>

<script setup lang="ts">
import DiceFace from './DiceFace.vue';
import StylePicker from './StylePicker.vue';
import LoopSong from './LoopSong.vue';
import { useProjectStore } from '../stores/projectStore';
import { styleById } from '../lib/styles/styles';
import { rolledUnder } from '../lib/styles/rolled';
import { ref, reactive, computed, provide, watch, onMounted, onBeforeUnmount, useSlots, defineAsyncComponent } from 'vue';
import Knob from './Knob.vue';
import DriftXYPad from './DriftXYPad.vue';
import LevelMeter from './LevelMeter.vue';
import { everyViewFrame, themeVersion, watchOnScreen, type OnScreen } from '../lib/viewClock';
import WaveIcon from './WaveIcon.vue';
import { SCALES, CHROMATIC, NOTE_TO_SEMITONE, midiToFreq, freqToMidiExact } from '../lib/melody/theory';
import { VELOCITY_SHAPES, velocityShape, type VelocityShapeId } from '../lib/patterns/velocityShapes';
import { chainText, slotColour } from '../lib/patterns/slots';
import { paleHue } from '../lib/padColour';
import { TRIPLET_SWING, nextStop } from '../lib/knobDetents';
import { feelText, SWING_STEPS, MIN_BPM, MAX_BPM } from '../lib/tempoKeys';
import { useHoldRepeat } from '../composables/useHoldRepeat';
import { useLayer } from '../composables/useLayer';
import { useSongBrush } from '../composables/useSongBrush';
import { arrowTo, isPlainClick } from '../lib/press';
import { count } from '../lib/analytics';
import { DRUM_RANGES, GHOST_VEL, everyBars } from '../audio/drums';
import { EVERY } from './everyChoices';
import DrumMarks from './DrumMarks.vue';
import StepStrips, { type StripRow } from './StepStrips.vue';
import MachinePicture from './MachinePicture.vue';
import Stairs from './Stairs.vue';
import GuitarIcon from './GuitarIcon.vue';
import { guitar } from '../composables/useGuitar';
import { bassPlan } from '../audio/bass';
import { toggleBassFlag } from '../lib/machines/bass';
import { DRIFT_FOLLOW_LENGTH } from '../lib/machines/drift';
// The tempo's dial, a chunk of its own: fetched when first opened (the main chunk was at Vite's
// 800 kB limit: docs/checks.md)
const TempoDial = defineAsyncComponent(() => import('./TempoDial.vue'));
const SwingFeel = defineAsyncComponent(() => import('./SwingFeel.vue')); // (likewise)
const PhoneSongSheet = defineAsyncComponent(() => import('./PhoneSongSheet.vue'));
// Drift's pads too (item 83): fetched as this layout shows, so they're there before Drift is picked
const loadDriftPhonePads = () => import('./DriftPhonePads.vue');
const DriftPhonePads = defineAsyncComponent(loadDriftPhonePads);
onMounted(() => { loadDriftPhonePads().catch(() => { /* asked for again when Drift is picked */ }); });
// The Simple view's own parts (item 97): one chunk (simple/parts.ts)
const simplePart = (name: 'BassWaves' | 'DrumHit' | 'DrumKeys' | 'PedalSends') => defineAsyncComponent(() => import('./simple/parts').then((m) => m[name] as any));
const BassWaves = simplePart('BassWaves'), DrumHit = simplePart('DrumHit'), DrumKeys = simplePart('DrumKeys'), PedalSends = simplePart('PedalSends');

// play: the Play view (usePlayView.ts), else phone mode
const props = defineProps<{ ctx: any; play?: boolean }>();
const project = useProjectStore(); // (only whether it's saved: the ☰'s dot)
const ctx = props.ctx;
// The machine shown (PR 118): its lane is what the pads, the tiny pads, the hold sheet and
// Loudness read and write (Rhythm's synth lane, or Bass's); repeats are Rhythm's only
const bass = computed(() => ctx.machine === 'bass');
// Drums (PR 121): its rows instead of the pads; `lane` is then its picked row (Loudness)
const drums = computed(() => ctx.machine === 'drums');
// A pad's wave, printed on it as on the desktop's pads (the plan's item 27): Bass's pads all play its
// wave, the Synth's each their own
function padWave(i: number): string {
	if (bass.value) return ctx.bass.wave === 'square' ? 'square' : 'sawtooth';
	return ctx.inst.waveforms?.[i] ?? 'sine';
}
// Drift (part 3): its plates and bars instead of the pads, Bars and Copy, the X/Y pad
const drift = computed(() => ctx.machine === 'drift');
const lane = computed<any>(() => ctx.lane);
// A Synth or Bass pad's Every (item 75): its squares, null for every bar
const padEvery = (i: number) => everyBars(lane.value?.every?.[i]);
// The knobs under the pads' keys, each machine's: what each turns, and how its value reads
type Macro = { label: string; of: any; key: string; turn: Record<string, unknown>; text: (v: number) => string; say?: (v: number) => string };
const pct = (v: number) => `${Math.round(v * 100)}%`, ms = (v: number) => `${Math.round(v)} ms`, st = (v: number) => `${v > 0 ? '+' : ''}${v} st`;
const share = { min: 0, max: 1, step: 0.01 };
const drumTurn = (k: keyof typeof DRUM_RANGES) => ({ min: DRUM_RANGES[k][0], max: DRUM_RANGES[k][1], step: k === 'tune' ? 1 : 0.01, bipolar: k === 'tune' });
const MACROS: Record<string, Omit<Macro, 'of'>[]> = {
	rhythm: [
		{ label: 'Decay', key: 'decayMs', turn: { min: 50, max: 2000, step: 1, taper: 'log' }, text: ms },
		{ label: 'Tone', key: 'cutoff', turn: { min: 100, max: 10000, step: 1, taper: 'log' }, text: hzText },
		{ label: 'Sweep', key: 'sweep', turn: { min: -48, max: 48, step: 1, bipolar: true }, text: st },
		{ label: 'Space', key: 'space', turn: share, text: pct },
	],
	bass: [
		{ label: 'Cutoff', key: 'cutoff', turn: { min: 40, max: 4000, step: 1, taper: 'log' }, text: hzText },
		{ label: 'Reso', key: 'resonance', turn: share, text: pct },
		{ label: 'Env', key: 'envAmount', turn: { min: 0, max: 5, step: 0.1 }, text: (v) => `+${v.toFixed(1)} oct`, say: (v) => `+${v.toFixed(1)} octaves` },
		{ label: 'Decay', key: 'decayMs', turn: { min: 30, max: 2000, step: 1, taper: 'log' }, text: ms },
	],
	// (how loud a drum is isn't a knob in the Play view: its stairs are under its name)
	drums: [
		{ label: 'Tune', key: 'tune', turn: drumTurn('tune'), text: st },
		{ label: 'Decay', key: 'decay', turn: drumTurn('decay'), text: pct },
		{ label: 'Level', key: 'level', turn: drumTurn('level'), text: pct },
	],
};
const macros = computed<Macro[]>(() => (MACROS[ctx.machine] ?? []).filter((m) => !(props.play && m.key === 'level')).map((m) => ({ ...m, of: drums.value ? ctx.drumSlot : bass.value ? ctx.bass : ctx })));
// The Play view's wave column (the Synth's only): the #padwaves slot under Edit
const slots = useSlots();
const waves = computed(() => !!props.play && !!slots.padwaves && !drift.value && !drums.value && !bass.value);

// The tiny pads: each step's colour, or null while it's off (Drums: its first unmuted row that's on)
const minis = computed<(number | null)[]>(() => {
	// Drift: its bars across the 16 (each bar 16 / length of them), in its lowest plate's colour
	if (drift.value) {
		const n = ctx.drift.length, per = 16 / n;
		return Array.from({ length: 16 }, (_, i) => {
			const k = (ctx.drift.chords[Math.floor(i / per)] ?? []).findIndex((on: boolean) => on);
			return k < 0 ? null : ctx.driftPlates[k].hue;
		});
	}
	if (drums.value) {
		const rows = ctx.drumRows as { steps: boolean[] }[];
		return (rows[0]?.steps ?? []).map((_, i) => {
			const k = rows.findIndex((r, j) => r.steps[i] && !ctx.drumSlots[j]?.muted);
			return k < 0 ? null : ctx.drumHues[k];
		});
	}
	return (lane.value.steps as boolean[]).map((on, i) => (on ? ctx.hue(lane.value.pitches[i]) : null));
});

// Drums' steps on a narrow phone (under 700 px): eight at a time, 1–8 | 9–16
const narrowQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(max-width: 699.98px)') : null;
const narrow = ref(!!narrowQuery?.matches);
const onNarrow = (e: MediaQueryListEvent) => { narrow.value = e.matches; };
onMounted(() => narrowQuery?.addEventListener('change', onNarrow));
onBeforeUnmount(() => narrowQuery?.removeEventListener('change', onNarrow));
const half = ref(0);
const shownSteps = computed(() => {
	const n = (ctx.drumRows?.[0]?.steps.length ?? 16) as number;
	const all = Array.from({ length: n }, (_, i) => i);
	return narrow.value ? all.slice(half.value * 8, half.value * 8 + 8) : all;
});

// The desktop's panels shown here again must not take MIDI learn's links from the desktop's
provide('noMidiLearn', true);

const MACHINES = [
	{ id: 'rhythm', name: 'Synth', short: 'SYN' }, // "Rhythm" and RHY until PR 136
	{ id: 'bass', name: 'Bass', short: 'BASS' },
	{ id: 'drums', name: 'Drums', short: 'DRUM' },
	{ id: 'drift', name: 'Drift', short: 'DRIFT' },
] as const;
// The rows beside the pads (the plan's item 42, option P1): the switch picks the one shown under
// each row of 8 pads (not saved; Accent at first, and on a machine without the row picked)
const SPECKS = [[2, 3, 0.9], [6, 7, 0.8], [9, 2, 1], [12, 6, 0.8], [15, 3, 0.9], [4, 9, 0.7], [11, 9, 0.7], [16, 8, 0.6], [7, 4, 0.6]];
const SYNTH_ROWS: StripRow[] = [
	{ id: 'accents', label: 'Accent', short: 'ACC', kind: 'accent' },
	{ id: 'slides', label: 'Slide', short: 'SLIDE', kind: 'slide' },
	{ id: 'noise', label: 'Noise', short: 'NOISE', kind: 'noise' },
];
const BASS_ROWS: StripRow[] = [
	{ id: 'accents', label: 'Accent', short: 'ACC', kind: 'accent' },
	{ id: 'slides', label: 'Slide', short: 'SLIDE', kind: 'slide' },
	{ id: 'ties', label: 'Tie', short: 'TIE', kind: 'tie' },
];
const rowKeys = computed(() => (bass.value ? BASS_ROWS : SYNTH_ROWS));
const rowPick = ref('accents');
const rowShown = computed(() => (rowKeys.value.some((k) => k.id === rowPick.value) ? rowPick.value : 'accents'));
const rowValues = computed<Record<string, boolean[]>>(() => (bass.value
	? { accents: lane.value.accents, slides: lane.value.slides, ties: lane.value.ties }
	: ctx.synthStripValues));
function setRow(id: string, i: number, on: boolean) {
	if (bass.value) toggleBassFlag(lane.value, id as 'accents' | 'slides' | 'ties', i, on);
	else ctx.setSynthStrip(id, i, on);
}
// The steps a Bass note carries into (tied or slid into): their keys aren't dimmed
const bassCarried = computed(() => {
	const n = lane.value.steps.length;
	const c = Array(n).fill(false);
	if (!bass.value) return c;
	bassPlan(lane.value, n).forEach((h) => { if (h) for (let k = 1; k < h.steps; k++) c[(h.step + k) % n] = true; });
	return c;
});
// Each pad's place: two rows of 8 beside the switch, each over its strip; the Play view's four
// rows of 4, a beat a row (item 51)
const padCols = computed(() => (props.play ? 4 : 8));
// The Play view's brush (item 60, option A of three, the maintainer's 4b: "it would seem that
// you'd click one of those and then touch a pad"): Notes, or one of the rows picked beside the
// pads, then the pads tapped, a tap (or a finger drawn across them) setting what's picked. Not
// saved; Notes at first, and on a machine without the row picked (Noise on Bass, Tie on the Synth)
const brush = ref('notes');
const brushRow = computed(() => (props.play ? rowKeys.value.find((k) => k.id === brush.value) ?? null : null));
const laneOn = (id: string) => (props.play ? brushRow.value?.id === id : rowShown.value === id);
function pickLane(id: string) {
	if (props.play) brush.value = id;
	else rowPick.value = id;
}
// Phone mode's strips: one under each row of 8 pads (the Play view has none since item 60)
const padRows = [0, 1];
function padPlace(i: number) {
	return { gridColumn: (i % padCols.value) + 2, gridRow: Math.floor(i / padCols.value) * (props.play ? 1 : 2) + 1 };
}
const songRolls = ref(0);
// The style Roll a song and every die roll in (item 64): its short name under the key's words
const songStyle = computed(() => styleById(ctx.songStyle));
// Under its words: the kind it rolled ("Gaze", item 92), or the style picked for the next one
const songUnder = computed(() => rolledUnder(ctx.songRolled, ctx.songStyle));
const songTitle = computed(() => `Roll a song${songStyle.value ? ` in ${songStyle.value.name}` : ''}: every instrument's sound and pattern, and a song from them`);
// Loop | Song (item 92, LoopSong.vue): beside Play, in the Song sheet, and beside phone mode's A–F
const loopSong = computed(() => ({ on: ctx.chainOn, pattern: ctx.slotNames[ctx.currentSlot] ?? '', bars: ctx.songBars, bar: ctx.songBarNow,
	order: chainText(ctx.chain, ctx.chainRepeats, ctx.slotNames) }));
// The song's chain, read out: "Song: A×4 B C×2, 7 bars", or "Song off"
const chainLabel = computed(() => (ctx.chainOn && ctx.songBars
	? `Song: ${chainText(ctx.chain, ctx.chainRepeats, ctx.slotNames)}, ${ctx.songBars} bars`
	: 'Song off'));

// Mod and Key last (item 59, the maintainer's call): a page with nothing for the machine shown
// is hidden, and at the end its going moves no other tab. Pads, Sound, Mod, FX, Key until then,
// the greyed-out tabs in the middle.
const PAGES = [
	{ id: 'play', label: 'Pads' },
	{ id: 'sound', label: 'Sound' },
	{ id: 'fx', label: 'FX' },
	{ id: 'key', label: 'Key' },
	{ id: 'mod', label: 'Mod' },
] as const;
type PageId = typeof PAGES[number]['id'];
const page = ref<PageId>('play');
// The tabs' icons (the plan's item 22; alone since item 24): four squares, a sine, a patch cable
// (Mod: option A of three, the LFO card's patch bay; a triangle wave until then), keys
const TAB_ICONS: Record<PageId, string> = {
	play: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
	sound: 'M2 12c3-8 6-8 10 0s7 8 10 0',
	mod: 'M4 3v3M8 3v3M3 6h6v4H3zM6 10c0 6 12 0 12 7M15 17h6v4h-6z',
	fx: '',
	key: 'M3 5h18v14H3zM7.5 12v7M12 12v7M16.5 12v7M6 5v7h3V5M10.5 5v7h3V5M15 5v7h3V5',
};
const tabIcon = (id: PageId) => TAB_ICONS[id];
// Which pages have something for the machine shown (the plan's item 24): Mod, the Synth's LFO and
// Noise, or Drift's Motion and Pulse (nothing for Bass or Drums); Key, every machine but Drums
const pageOn = (id: PageId) => (id === 'mod' ? ctx.machine === 'rhythm' || ctx.machine === 'drift' : id === 'key' ? ctx.machine !== 'drums' : true);
const machineName = computed(() => ({ rhythm: 'Synth', bass: 'Bass', drums: 'Drums', drift: 'Drift' } as Record<string, string>)[ctx.machine] ?? '');
// A machine picked while its page is hidden goes to Sound
watch(() => ctx.machine, () => { if (!pageOn(page.value)) page.value = 'sound'; });
// Where the quick tour's next thing is (once the instrument it needs is shown, or the watch above goes to Sound)
watch(() => ctx.pageAsked, (to) => { page.value = to.page; });
// Leaving phone mode closes the menu, so it's shut when phone mode comes back
onBeforeUnmount(() => { ctx.menuOpen = false; });
const list = ref<null | 'sound' | 'pattern' | 'edit'>(null);

const styleList = ref(false); // Roll a song's style list, open over the pads (StylePicker.vue)
// The Song sheet (item 62): the brush (useSongBrush.ts) starts as the pattern showing, each time it
// opens; phone mode's is a component of its own
const songSheet = ref(false);
const { brush: brushSlot, cellLabel, cellDown, cellUp, cellTap } = useSongBrush(ctx);
function openSongSheet() {
	brushSlot.value = ctx.currentSlot;
	songSheet.value = true;
	count('song/sheet');
}
// Tempo and swing (item 72, note 17; src/lib/tempoKeys.ts): − / + run while held, the tempo's
// number drags up or down and, tapped, opens the dial of common tempos; swing in 5 % steps
const { hold, drag } = useHoldRepeat();
const setTempo = (v: number) => { ctx.tempo = Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(v))); };
const stepSwing = (dir: 1 | -1) => { ctx.swing = nextStop(ctx.swing, SWING_STEPS, dir); };
const tempoNumLabel = computed(() => `Tempo ${ctx.tempo} BPM: tap for common tempos, drag up or down to change`);
const dialOpen = ref(false);
function openDial() {
	dialOpen.value = true;
	count('tool/tempo_dial');
}
const swingNumLabel = computed(() => `Swing ${Math.round(ctx.swing * 100)}%${ctx.swing === TRIPLET_SWING ? ' (triplet)' : ''}, feel ${feelText(ctx.feel)}: tap to change both`);
const feelOpen = ref(false);
function openFeel() { feelOpen.value = true; }
// Loudness (Humanize until item 87): a velocity shape for all 16 steps, one undo step
function shapeLoudness(id: VelocityShapeId) { lane.value.velocities = velocityShape(id, lane.value.velocities.length); }

// Swipe left or right between pages (not from a knob, a slider, an open sheet or a card's screen
// that took the drag: item 25's Sound page)
let swipe: null | { x: number; y: number } = null;
function swipeStart(e: PointerEvent) {
	const t = e.target as HTMLElement;
	swipe = t.closest('[role="slider"], input, .pl-sheet, .tempo-dial, .pl-tempo-num, .pv-tempo-num, .pl-menu, .pl-pads, .pl-drums, .pl-drift, .df-xy, .sp-pad[data-held], .swing-feel') ? null : { x: e.clientX, y: e.clientY };
}
function swipeEnd(e: PointerEvent) {
	if (!swipe) return;
	const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
	swipe = null;
	if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) / 2) return;
	// The next page that has something for the machine shown (a hidden tab is skipped)
	const step = dx < 0 ? 1 : -1;
	for (let i = PAGES.findIndex((p) => p.id === page.value) + step; i >= 0 && i < PAGES.length; i += step) {
		if (pageOn(PAGES[i].id)) { page.value = PAGES[i].id; break; }
	}
}

// Sounds and Patterns: step through the six, or a dice
const soundRolls = ref(0), patternRolls = ref(0); // the dice's tumbles (DiceFace.vue, item 50)
const lastSound = ref(-1);
const lastPattern = ref(-1);
// "Random" belongs to the machine whose dice rolled it, not the next one shown
watch(() => ctx.machine, () => { lastSound.value = -1; lastPattern.value = -1; });
// Rolled after a die or Roll a song while it's still what was rolled, as the desktop's (item 50;
// phone mode too since item 62, "Random" and only after its own die before)
const soundName = computed(() => {
	const p = ctx.presets.find((x: any) => x.id === ctx.activePresetId);
	if (p) return p.label;
	if (ctx.rolled('sound')) return 'Rolled';
	return '—';
});
const patternName = computed(() => {
	const p = ctx.patterns.find((x: any) => x.id === ctx.activePatternId);
	if (p) return p.label;
	if (ctx.rolled('pattern')) return 'Rolled';
	// Drift's bars that aren't a progression: your own, or nothing held yet
	if (drift.value) return (ctx.drift.chords as boolean[][]).slice(0, ctx.drift.length).some((r) => r.some(Boolean)) ? 'Own' : 'None';
	return '—';
});
function chooseSound(id: string) {
	lastSound.value = ctx.presets.findIndex((p: any) => p.id === id);
	ctx.choosePreset(id);
}
function choosePattern(id: string) {
	lastPattern.value = ctx.patterns.findIndex((p: any) => p.id === id);
	ctx.choosePattern(id);
}
function stepSound(d: number) {
	const cur = ctx.presets.findIndex((p: any) => p.id === ctx.activePresetId);
	const from = cur >= 0 ? cur : lastSound.value;
	const n = ctx.presets.length;
	chooseSound(ctx.presets[((from < 0 ? (d > 0 ? -1 : 0) : from) + d + n) % n].id);
}
function stepPattern(d: number) {
	const cur = ctx.patterns.findIndex((p: any) => p.id === ctx.activePatternId);
	const from = cur >= 0 ? cur : lastPattern.value;
	const n = ctx.patterns.length;
	choosePattern(ctx.patterns[((from < 0 ? (d > 0 ? -1 : 0) : from) + d + n) % n].id);
}
function rollSound() { ctx.randomSound(); }
function rollPattern() { ctx.randomPattern(); }
// Phone mode's row of the two (item 112)
const halves = computed(() => [
	{ id: 'sound' as const, name: soundName.value, rolls: soundRolls.value, start: undefined, roll: () => { rollSound(); soundRolls.value++; } },
	{ id: 'pattern' as const, name: patternName.value, rolls: patternRolls.value, start: 3, roll: () => { rollPattern(); patternRolls.value++; } },
]);

// Pads: a tap turns a step on or off; a hold (400 ms) opens its note; a finger drawn across
// pads paints them all the way the first one went (on, or off), as a drag does on the desktop.
// A touch keeps sending its moves to the pad it began on, so that pad lets go of it.
const HOLD_MS = 400;
// A drum step is a row's (r ≥ 0); the other machines' pads have r = −1. Painting stays in its row.
const held = ref<number | null>(null);
const heldRow = ref(-1);
// A held drum step's variations (item 34), and its Every as squares (which bar of 2 or 4)
const heldVar = computed(() => (held.value !== null && heldRow.value >= 0 ? ctx.drumVar(heldRow.value, held.value) : { repeats: 1, chance: 100, every: 'all', ghost: false, velocity: 1 }));
let holdTimer: ReturnType<typeof setTimeout> | null = null;
let press: null | { r: number; i: number; x: number; y: number; held: boolean; paint: boolean | null; last: number } = null;
// A pad's state: its note, or with a row's brush (the Play view, item 60) that row on its step
const isOn = (r: number, i: number) => !!(r >= 0 ? ctx.drumRows[r].steps[i]
	: brushRow.value ? rowValues.value[brushRow.value.id][i] : lane.value.steps[i]);
function setOn(r: number, i: number, on: boolean) {
	if (r >= 0) ctx.setDrumStep(r, i, on);
	else if (brushRow.value) setRow(brushRow.value.id, i, on);
	else setStepOn(i, on);
}
// A tap on a pad: a finger's or a mouse's press that didn't move, Enter, or a plain click (a
// screen reader's: src/lib/press.ts)
function tapPad(r: number, i: number) {
	const on = !isOn(r, i);
	setOn(r, i, on);
	// The Play view: a step turned on while stopped plays its sound (item 51); not a row brushed
	if (props.play && on && !drift.value && (r >= 0 || !brushRow.value)) ctx.tapStep(i, r);
}
// A pad's own sheet: a hold, and for the keyboard and the mouse its menu key or a right-click
function openHeld(r: number, i: number) {
	padCancel();
	heldRow.value = r;
	held.value = i;
}
// The pads are one Tab stop, and each drum row one (item 86, as the Full view's): the arrow keys,
// Home and End go along, Enter taps, ↑ and ↓ set a lit one's velocity
const padAt = ref(0);
const drumAt = reactive<Record<number, number>>({});
const drumStop = (r: number) => (shownSteps.value.includes(drumAt[r]) ? drumAt[r] : shownSteps.value[0]);
function padKeys(e: KeyboardEvent, i: number, r = -1) {
	const shown = r >= 0 ? shownSteps.value : [0, lane.value.steps.length - 1];
	const to = arrowTo(e, i, shown[0], shown[shown.length - 1]);
	const d = e.altKey || e.ctrlKey || e.metaKey ? 0 : e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
	if (to == null && !d && e.key !== 'Enter') return;
	e.preventDefault();
	if (to != null) (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`button[data-i="${to}"]`)?.focus();
	else if (!d) { if (!e.repeat) tapPad(r, i); }
	else if (r >= 0 ? ctx.drumRows[r].steps[i] : lane.value.steps[i]) {
		const from = (r >= 0 ? ctx.drumRows[r].velocities[i] : lane.value.velocities[i]) ?? 1;
		const v = Math.round(Math.min(1, Math.max(0.05, from + d * (e.shiftKey ? 0.25 : 0.05))) * 100) / 100;
		if (r >= 0) ctx.setDrumVelocity(r, i, v); else setVelocity(i, v);
	}
}
function padDown(i: number, e: PointerEvent, r = -1) {
	if (e.button !== 0) return;
	(e.target as Element).releasePointerCapture?.(e.pointerId);
	press = { r, i, x: e.clientX, y: e.clientY, held: false, paint: null, last: i };
	holdTimer = setTimeout(() => {
		if (!press || press.paint !== null) return;
		press.held = true;
		heldRow.value = r;
		held.value = i;
		navigator.vibrate?.(10);
	}, HOLD_MS);
	window.addEventListener('pointerup', padUp);
	window.addEventListener('pointercancel', padCancel);
}
function padMove(e: PointerEvent) {
	if (!press || press.held) return;
	if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) stopHold();
	const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pl-pad, .pl-dcell') as HTMLElement | null;
	const i = el ? Number(el.dataset.i) : -1;
	const r = el?.dataset.r != null ? Number(el.dataset.r) : -1;
	if (i < 0 || i === press.last || r !== press.r) return;
	if (press.paint === null) {
		press.paint = !isOn(press.r, press.i);
		setOn(press.r, press.i, press.paint);
	}
	press.last = i;
	if (isOn(r, i) !== press.paint) setOn(r, i, press.paint);
}
function padUp() {
	stopHold();
	if (press && !press.held && press.paint === null) tapPad(press.r, press.i);
	padCancel();
}
function stopHold() {
	if (holdTimer) clearTimeout(holdTimer);
	holdTimer = null;
}
function padCancel() {
	stopHold();
	press = null;
	window.removeEventListener('pointerup', padUp);
	window.removeEventListener('pointercancel', padCancel);
}
onBeforeUnmount(padCancel);

// The tiny oscilloscope: the output's waveform, started at a rising zero crossing so it stands
// still on a steady note, in the theme's accent (the canvas's CSS colour). On the views' clock
// (30 times a second, src/lib/viewClock.ts; every frame until item 54) while something sounds
// and it shows; at rest a flat line, drawn again only when its size or colour changes.
const scopeEl = ref<HTMLCanvasElement | null>(null);
let scopeData: Float32Array<ArrayBuffer> | null = null;
let scopeColour = '';
let scopeTheme = -1;
let scopeFlat = '';
let scopeScreen: OnScreen | null = null;
let stopScope = () => { };
// False at rest (the flat line up) or out of sight: the views' clock can stop
function drawScope() {
	const c = scopeEl.value;
	const an = ctx.analyser as AnalyserNode | null;
	if (!c || !an || !c.clientWidth || (scopeScreen && !scopeScreen.on())) return false;
	const dpr = window.devicePixelRatio || 1;
	const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
	if (scopeTheme !== themeVersion()) { scopeTheme = themeVersion(); scopeColour = getComputedStyle(c).color; }
	const on = ctx.viewActive();
	const key = `${w}x${h}|${scopeColour}`;
	if (!on && scopeFlat === key) return false;
	scopeFlat = on ? '' : key;
	if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
	if (!scopeData || scopeData.length !== an.fftSize) scopeData = new Float32Array(an.fftSize);
	if (on) an.getFloatTimeDomainData(scopeData);
	else scopeData.fill(0);
	const d = scopeData;
	let start = 0;
	for (let i = 1; i < d.length / 2; i++) if (d[i - 1] < 0 && d[i] >= 0) { start = i; break; }
	const n = Math.floor(d.length / 2);
	const g = c.getContext('2d')!;
	g.clearRect(0, 0, w, h);
	g.strokeStyle = scopeColour;
	g.lineWidth = 1.5 * dpr;
	g.lineJoin = 'round';
	g.beginPath();
	for (let k = 0; k < n; k++) {
		const v = Math.max(-1, Math.min(1, d[start + k] * 1.6));
		const x = (k / (n - 1)) * w, y = h / 2 - v * (h / 2 - 2 * dpr);
		if (k) g.lineTo(x, y); else g.moveTo(x, y);
	}
	g.stroke();
	return on;
}
onMounted(() => {
	if (scopeEl.value) scopeScreen = watchOnScreen(scopeEl.value);
	stopScope = everyViewFrame(drawScope);
});
onBeforeUnmount(() => { stopScope(); scopeScreen?.stop(); });

const replace = (arr: any[], i: number, v: any) => arr.map((x, j) => (j === i ? v : x));
function setStepOn(i: number, on: boolean) { lane.value.steps = replace(lane.value.steps, i, on); }
function setVelocity(i: number, v: number) { lane.value.velocities = replace(lane.value.velocities, i, v); }
function setRatchet(i: number, r: number) {
	const cur = ctx.inst.ratchets ?? Array(lane.value.steps.length).fill(1);
	ctx.inst.ratchets = replace(cur, i, r);
}
const NOTES_CYCLE = ['same', 'up', 'down'] as const;
const NOTES_NAME: Record<string, string> = { same: 'Same', up: 'Up ↑', down: 'Down ↓' };
function notesName(i: number) { return NOTES_NAME[ctx.inst.repeatNotes?.[i]] ?? 'Same'; }
function cycleNotes(i: number) {
	const cur = NOTES_CYCLE.indexOf(ctx.inst.repeatNotes?.[i] ?? 'same');
	ctx.inst.repeatNotes = replace(ctx.inst.repeatNotes, i, NOTES_CYCLE[(Math.max(0, cur) + 1) % 3]);
}
function pickNote(i: number, hz: number) {
	lane.value.pitches = replace(lane.value.pitches, i, hz);
	if (!lane.value.steps[i]) setStepOn(i, true);
	ctx.auditionPad(i, hz); // as the pad plays it (its wave, noise, repeats), only while stopped
}

// The notes offered for a held pad: the Melody Maker's key and scale (every semitone with no
// scale), 16 of them around the pad's own note, within the pads' range
const scaleSteps = computed<readonly number[]>(() =>
	ctx.keyScale && ctx.keyScale !== 'none' ? (SCALES as any)[ctx.keyScale] : CHROMATIC);
const scaleText = computed(() => `${ctx.keyRoot} ${ctx.keyScaleLabel}`);
const pickerNotes = computed(() => {
	if (held.value === null) return [];
	const root = NOTE_TO_SEMITONE[ctx.keyRoot] ?? 9;
	const center = Math.round(freqToMidiExact(lane.value.pitches[held.value] || 220));
	const all: number[] = [];
	for (let m = center - 24; m <= center + 24; m++) {
		const hz = midiToFreq(m);
		if (hz < ctx.minHz - 0.01 || hz > ctx.maxHz + 0.01) continue;
		if (scaleSteps.value.includes((((m - root) % 12) + 12) % 12)) all.push(m);
	}
	// 16 notes, the pad's own as near the middle as the range allows
	let at = all.findIndex((m) => m >= center);
	if (at < 0) at = all.length;
	const start = Math.max(0, Math.min(all.length - 16, at - 7));
	return all.slice(start, start + 16).map((m) => ({ hz: midiToFreq(m), name: ctx.noteName(midiToFreq(m)) }));
});

function padStyle(i: number) {
	const h = ctx.hue(lane.value.pitches[i]);
	return { '--h': h, '--v': `${Math.round((lane.value.velocities[i] ?? 1) * 100)}%`, ...onLit(h) };
}
// What's written on a lit pad or drum step (item 85): white with a dark edge, or dark on a pale colour
function onLit(h: number) {
	return paleHue(h) ? { '--on-lit': '#160a26', '--on-lit-edge': 'transparent' } : { '--on-lit': '#fff', '--on-lit-edge': `hsl(${h} 70% 14%)` };
}
function padLabel(i: number) {
	if (brushRow.value) return `${brushRow.value.label} on step ${i + 1}`;
	return lane.value.steps[i] ? `Step ${i + 1}, ${ctx.noteName(lane.value.pitches[i])}` : `Step ${i + 1}`;
}
// Each sheet, and the menu, takes the keyboard: Tab stays in, Escape closes it, and the focus goes
// back to what opened it (item 86; useLayer.ts). The dial has its own (TempoDial.vue)
const root = ref<HTMLElement | null>(null);
const sheet = (sel: string) => () => root.value?.querySelector<HTMLElement>(sel);
useLayer(() => props.play && songSheet.value, sheet('.pv-songsheet'), () => { songSheet.value = false; });
useLayer(list, sheet('.pl-editsheet, .pl-list'), () => { list.value = null; });
useLayer(() => held.value !== null, sheet('.pl-picker'), () => { held.value = null; });
useLayer(() => ctx.menuOpen, sheet('.pl-menu'), () => { ctx.menuOpen = false; });

// The Simple view's menu is a sheet: a tap on the dimmed app beside it closes it. The way the tap
// came, not its target's parents now: Save's words are others by the time it gets here, and the ones
// that were tapped are nowhere
function menuTap(e: MouseEvent) {
	if (props.play && !e.composedPath().some((n) => (n as Element).classList?.contains('pc-pm'))) ctx.menuOpen = false;
}
function hzText(hz: number) {
	return hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${Math.round(hz)} Hz`;
}
</script>

<style scoped>
.phone-layout {
	--pp-sat: 82%;
	--pp-lit: 58%;
	--pl-now: #fff;
	position: fixed;
	inset: 0;
	z-index: 50;
	display: flex;
	flex-direction: column;
	gap: 6px;
	padding: 6px max(10px, env(safe-area-inset-right, 0px)) max(8px, env(safe-area-inset-bottom, 0px)) max(10px, env(safe-area-inset-left, 0px));
	background: var(--pt-page);
	color: var(--pt-text);
	font-family: var(--pt-font);
	touch-action: manipulation;
	user-select: none;
	-webkit-user-select: none;
	-webkit-touch-callout: none;
}

/* The machine switch (PR 118): two keys, the chosen one lit */
.pl-machines {
	display: flex;
	gap: 2px;
	padding: 2px;
	border-radius: 9px;
	background: rgba(0, 0, 0, .35);
	flex: none;
}

.pl-mkey {
	display: flex;
	align-items: center;
	gap: 4px;
	height: 30px;
	padding: 0 7px;
	border: 0;
	border-radius: 7px;
	font: 700 10px var(--pt-font);
	letter-spacing: .05em;
	color: color-mix(in oklab, var(--pt-text, #fff), transparent 12%);
	background: rgba(255, 255, 255, .05);
}

.pl-mkey.on {
	color: var(--pt-text, #fff);
	background: rgba(255, 255, 255, .15);
	box-shadow: inset 0 0 0 1px var(--hw-led, #5dffb0);
}

.pl-mled {
	width: 6px;
	height: 6px;
	border-radius: 50%;
	background: var(--hw-led-off, #2c3a33);
}

/* The FX page's SONG | JUST B (item 73), over the instrument switch it stands in for */
.pl-mwrap { position: relative; display: flex; flex: none; }
.pl-hid { visibility: hidden; }
.pl-own { position: absolute; inset: 0; }
.pl-own .pl-mkey { flex: 1 1 0; justify-content: center; white-space: nowrap; }
.pl-own-slot.on { --hw-led: var(--slot); color: var(--slot); }

.pl-mkey.on .pl-mled {
	background: var(--hw-led, #5dffb0);
	box-shadow: 0 0 5px var(--hw-led, #5dffb0);
}

/* A tab's icon, alone since item 24 (the maintainer's call; its name beside it on larger phones
   from item 22, first letters before that, which told a newcomer nothing): 20 px, the tabs sharing
   the bar's room (about 36 × 34 px each at 568 px wide, 78 at 844); FX its letters */
.pl-tab {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	flex: 1 1 0 !important;
}

.pl-ti {
	flex: none;
	width: 20px;
	height: 20px;
	fill: none;
	stroke: currentColor;
	stroke-width: 1.8;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.pl-tfx {
	font: 800 14px/1 var(--pt-font);
	letter-spacing: .04em;
}

/* Nothing for the machine shown */
.pl-tab:disabled {
	opacity: .28;
}

/* The Synth's and Bass's rows (the plan's item 42, option P1 of two mockups): the switch down the
   pads' left side, a recessed strip whose keys draw their row (the desktop strips' look); under
   each row of 8 pads that row's strip (StepStrips; the grid is with .pl-pads, below) */
.pl-lanes {
	grid-column: 1;
	grid-row: 1 / -1;
	display: flex;
	flex-direction: column;
	gap: 3px;
	padding: 3px;
	border-radius: 8px;
	background: linear-gradient(180deg, var(--well-hi, #0b0a12), var(--well-lo, #15131f));
	box-shadow: inset 0 1px 3px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .06);
}

.pl-lane {
	flex: 1;
	min-height: 0;
	border: 0;
	border-radius: 6px;
	padding: 0;
	background: transparent;
	color: rgba(255, 255, 255, .5);
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 4px;
	font: 700 10px/1 var(--pt-font);
}

.pl-lane.on {
	background: rgba(255, 255, 255, .07);
	color: var(--hw-led, #5dffb0);
	box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-led, #5dffb0) 45%, transparent);
}

.pl-lane:focus-visible {
	outline: 2px solid var(--pt-ring);
	outline-offset: -2px;
}

.pl-lane svg {
	width: 18px;
	height: 11px;
	overflow: visible;
}

.pl-lane.on svg {
	filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0));
}

.pl-lane path {
	fill: none;
	stroke: currentColor;
	stroke-width: 2;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.pl-lane path.thick {
	stroke-width: 4;
}

.pl-lane circle {
	fill: currentColor;
}

.pl-strips {
	grid-column: 2 / -1;
	min-width: 0;
}

/* The marks on a pad: › an accent (the Synth's and Bass's alike; Bass's ACC badge until item 42),
   above the note's name; specks for the Synth's noise */
.pl-acc {
	position: absolute;
	left: 7px;
	bottom: 29px;
	z-index: 3;
	width: 12px;
	height: 11px;
	color: var(--hw-led, #5dffb0);
	filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0)) drop-shadow(0 1px 0 rgba(0, 0, 0, .6));
	pointer-events: none;
}

.pl-acc path {
	fill: none;
	stroke: currentColor;
	stroke-width: 2.4;
	stroke-linecap: round;
	stroke-linejoin: round;
}

.pl-noise {
	position: absolute;
	inset: 0;
	z-index: 0;
	border-radius: inherit;
	pointer-events: none;
	opacity: .35;
	background-image:
		radial-gradient(circle at 20% 30%, var(--tint) 1px, transparent 1.4px),
		radial-gradient(circle at 70% 60%, var(--tint) 1px, transparent 1.4px),
		radial-gradient(circle at 45% 80%, var(--tint) .9px, transparent 1.3px);
	background-size: 7px 7px, 9px 6px, 6px 9px;
}

/* ⤳ a slide into the next step, ═ a tie, above the note's name */

.pl-link {
	position: absolute;
	right: 4px;
	bottom: 26px;
	z-index: 3;
	min-width: 22px;
	padding: 0 3px;
	border-radius: 5px;
	background: rgba(0, 0, 0, .55);
	font: 700 13px/1.15 var(--pt-font);
	text-align: center;
	color: #5dffb0; /* (the dark themes' LED: Sunrise's green is too dark on this chip) */
	pointer-events: none;
}

/* The machine keys: no LEDs under 900 px, so four fit (PR 121 took them off under 600 for
   three; Drift, part 3, made it four); under 640 (600 until PR 134) tighter keys and a narrower
   scope */
@media (max-width: 899.98px) {
	.pl-mled { display: none; }
	.pl-mkey { padding: 0 6px; }
}

@media (max-width: 639.98px) {
	.pl-mkey { padding: 0 3px; letter-spacing: 0; }
}

/* Drift's X/Y pad, filling the knobs' box */
.pl-macros.pl-xybox {
	grid-template-columns: minmax(0, 1fr);
	grid-template-rows: minmax(0, 1fr);
	place-items: stretch;
}

.pl-xy {
	min-height: 0;
}

/* Drums' rows (PR 121): its LED and name, then its steps */
.pl-drums {
	display: flex;
	flex-direction: column;
	gap: 5px;
	min-height: 0;
	min-width: 0;
}

.pl-halves {
	display: flex;
	gap: 2px;
	align-self: flex-end;
	padding: 2px;
	border-radius: 8px;
	background: rgba(0, 0, 0, .3);
	flex: none;
}

.pl-half {
	height: 22px;
	padding: 0 10px;
	border: 0;
	border-radius: 6px;
	font: 700 10px var(--pt-font);
	color: var(--pt-text-dim, #cbbde6);
	background: transparent;
}

.pl-half.on {
	color: var(--pt-text, #fff);
	background: rgba(255, 255, 255, .15);
	box-shadow: inset 0 0 0 1px var(--hw-led, #5dffb0);
}

/* The half the playing step is in: a dot after its name */
.pl-half.now::after {
	content: "";
	display: inline-block;
	width: 5px;
	height: 5px;
	margin-left: 5px;
	border-radius: 50%;
	vertical-align: middle;
	background: var(--pl-now);
}

.pl-drow {
	flex: 1;
	min-height: 0;
	display: grid;
	grid-template-columns: 74px repeat(16, minmax(0, 1fr));
	gap: 3px;
}

.pl-drums.narrow .pl-drow {
	grid-template-columns: 74px repeat(8, minmax(0, 1fr));
	gap: 5px;
}

.pl-dhead {
	display: flex;
	align-items: stretch;
	min-width: 0;
	border-radius: 7px;
	background: var(--pt-inset);
	box-shadow: inset 3px 0 0 hsl(var(--h) 80% 60%);
}

.pl-drow.picked .pl-dhead {
	box-shadow: inset 3px 0 0 hsl(var(--h) 80% 60%), inset 0 0 0 1px hsl(var(--h) 80% 60% / .8);
}

.pl-dled {
	flex: none;
	width: 22px;
	display: grid;
	place-items: center;
	padding: 0 0 0 3px;
	border: 0;
	background: none;
}

.pl-dled i {
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: var(--hw-led-off, #2c3a33);
}

.pl-dled.lit i {
	background: var(--hw-led, #5dffb0);
	box-shadow: 0 0 5px var(--hw-led, #5dffb0);
}

.pl-dname {
	flex: 1;
	min-width: 0;
	padding: 0 4px 0 0;
	border: 0;
	background: none;
	text-align: left;
	font: 700 10px var(--pt-font);
	color: hsl(var(--h) 85% 72%);
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.pl-dcell {
	position: relative;
	overflow: hidden;
	min-width: 0;
	padding: 0;
	border: 0;
	border-radius: 5px;
	/* The desktop's rubber (PR 127): on a 2 px lip, sinking while held */
	background:
		radial-gradient(120% 70% at 50% 0%, rgba(255, 255, 255, .09), transparent 60%),
		linear-gradient(180deg, var(--pad-hi, #363142) 0%, var(--pad-lo, #27232f) 100%);
	box-shadow: 0 2px 0 var(--pad-lip, #15121c), inset 0 1px 0 rgba(255, 255, 255, .12);
	touch-action: none;
	transition: transform 70ms ease-out;
}

.pl-dcell.beat {
	background:
		radial-gradient(120% 70% at 50% 0%, rgba(255, 255, 255, .12), transparent 60%),
		linear-gradient(180deg, var(--pad-beat-hi, #423c50) 0%, var(--pad-beat-lo, #2f2a3a) 100%);
}

.pl-dcell:active {
	transform: translateY(2px);
	box-shadow: inset 0 2px 3px rgba(0, 0, 0, .45);
}

.pl-dcell.dim {
	opacity: .45;
}

.pl-dfill {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	height: 0;
}

.pl-dcell.chancy .pl-dfill {
	opacity: .3;
}

.pl-dcell :deep(.dm-x) {
	left: auto;
	right: 2px;
	top: 2px;
	font-size: 10px;
	line-height: 11px;
}

.pl-dcell.on .pl-dfill {
	height: var(--v, 100%);
	background: linear-gradient(180deg, hsl(var(--h) var(--pp-sat) var(--pp-lit)), hsl(var(--h) var(--pp-sat) calc(var(--pp-lit) - 12%)));
}

.pl-dcell.now {
	outline: 2px solid var(--pl-now);
	outline-offset: -2px;
	filter: brightness(1.3);
}

/* Step numbers on the 8-step halves only, where they say which half shows */
.pl-dnum {
	display: none;
}

.pl-drums.narrow .pl-dnum {
	display: block;
	position: absolute;
	top: 2px;
	left: 4px;
	z-index: 1;
	font-size: 10px;
	line-height: 1.2;
	color: var(--pt-muted);
}

.pl-dcell.on .pl-dnum {
	color: rgba(255, 255, 255, .8);
}

.theme-sunrise .pl-dcell.on .pl-dnum {
	color: rgb(43 37 65 / .8);
}

/* A loud step's fill reaches its number */
.pl-dcell.full .pl-dnum,
.theme-sunrise .pl-dcell.full .pl-dnum {
	color: var(--on-lit);
}

/* The picked row's name, before its knobs */
.pl-dpicked {
	align-content: center;
	gap: 2px;
	min-width: 0;
	max-width: 100%;
}

.pl-dpicked b {
	font-size: 11px;
	color: hsl(var(--h) 85% 72%);
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	max-width: 100%;
}

.pl-mini button:disabled {
	opacity: .35;
}

/* top bar */
.pl-top {
	display: flex;
	align-items: center;
	gap: 5px;
	height: 34px;
	flex: none;
}

/* The tiny pads: two rows of eight, as on the Pads page, on the scope's screen */
.pl-minipads {
	flex: none;
	display: grid;
	grid-template-columns: repeat(8, 6px);
	grid-template-rows: repeat(2, 1fr);
	gap: 2px;
	height: 30px;
	padding: 3px 4px;
	border-radius: 7px;
	background: var(--nac-lcd-bg, #0f141b);
	box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08), inset 0 0 8px rgba(0, 0, 0, .5);
	pointer-events: none;
}

.pl-mp {
	border-radius: 2px;
	background: rgba(255, 255, 255, .1);
}

/* Each beat's first step a little brighter, as the Pads page marks them */
.pl-mp.beat {
	background: rgba(255, 255, 255, .22);
}

.pl-mp.on {
	background: hsl(var(--h) var(--pp-sat, 85%) var(--pp-lit, 60%));
}

.pl-mp.now {
	box-shadow: 0 0 0 1.5px #fff;
}

/* The mini scope and pads: each theme's screen colours (the machine rail's are its own) */

.theme-analog .pl-minipads { background: #1a1208; }
.theme-analog .pl-scope { background: #1a1208; color: #ffb547; }

.theme-synthwave .pl-minipads { background: #2a0f52; }
.theme-synthwave .pl-scope { background: #2a0f52; color: #f3c6ff; }

.pl-scope {
	width: 64px;
	height: 30px;
	flex: none;
	border-radius: 7px;
	background: var(--nac-lcd-bg, #0f141b);
	box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08), inset 0 0 8px rgba(0, 0, 0, .5);
	color: var(--nac-scope-trace, hsl(var(--pt-accent) 85% 68%));
}

/* The tabs take the room the bar has left (PR 134: they were as wide as their names, and from 720
   to 834 px wide, where the full names came back, the bar ran off the screen with Undo, Redo and
   ☰). A container, so they switch to their first letters when that room is too narrow for the
   full names, whatever the screen's width */
.pl-tabs {
	flex: 1 1 auto;
	min-width: 0;
	container: pl-tabs / inline-size;
	display: flex;
	justify-content: space-between;
	gap: 3px;
	padding: 3px;
	border-radius: 11px;
	background: var(--pt-inset);
	box-shadow: inset 0 0 0 1px var(--pt-hairline);
}
/* A page with nothing for the machine shown keeps its place, unseen (item 59) */
.pl-tab.off { visibility: hidden; }

.pl-tab {
	border: 0;
	background: transparent;
	color: var(--pt-header-fg);
	opacity: .75;
	font: inherit;
	font-size: 11px;
	letter-spacing: .04em;
	text-transform: uppercase;
	/* 4 px a side (12 until item 22): the tabs share whatever room there is, so they're no
	   smaller to tap, and the names fit on every phone */
	padding: 7px 4px;
	flex: 1 1 auto;
	min-width: 0;
	border-radius: 8px;
}

/* The chosen tab: filled, outlined in the accent, like a pressed segment */
.pl-tab.on {
	opacity: 1;
	font-weight: 700;
	background: hsl(var(--pt-accent) 70% 50% / .28);
	color: var(--pt-text);
	box-shadow: inset 0 0 0 1px hsl(var(--pt-accent) 75% 60% / .8);
}

/* Play / Stop in the top bar */
.pl-go {
	flex: none;
	display: inline-flex;
	align-items: center;
	gap: 5px;
	height: 32px;
	padding: 0 12px 0 9px;
	border: 0;
	border-radius: 9px;
	font: inherit;
	font-size: 12px;
	font-weight: 700;
	letter-spacing: .06em;
	text-transform: uppercase;
}

/* Play is the Full view's (item 85; TransportKeys.vue): dark rubber lit in the green of its own LED, down
   and brighter while it plays. A pink one until then, the colour of what makes something. In Sunrise a
   white cap, ringed. (The Simple view's is solid green: .pv-play) */
.pl-go {
	color: var(--hw-led);
	background: linear-gradient(var(--key-hi, #3a3842), var(--key-mid, #2a2831) 60%, var(--key-lo, #24222a));
	box-shadow: 0 3px 0 var(--key-lip, #121016), 0 4px 8px rgb(0 0 0 / .4), inset 0 1px 0 rgb(255 255 255 / .12),
		inset 0 0 0 1.5px color-mix(in oklab, var(--hw-led) 65%, transparent),
		0 0 14px color-mix(in oklab, var(--hw-led) 26%, transparent);
	transition: translate .06s, box-shadow .06s;
}

.pl-go:active,
.pl-go.playing {
	translate: 0 2px;
	box-shadow: 0 1px 0 #121016, inset 0 0 0 2px var(--hw-led), 0 0 20px color-mix(in oklab, var(--hw-led) 45%, transparent);
}

.theme-sunrise .pl-go {
	background: linear-gradient(#fff, #f3eef9);
	box-shadow: 0 3px 0 #c9bfd9, 0 5px 10px rgb(60 40 90 / .16), inset 0 0 0 2px var(--hw-led);
}

.theme-sunrise .pl-go:active,
.theme-sunrise .pl-go.playing {
	box-shadow: 0 1px 0 #c9bfd9, inset 0 0 0 2px var(--hw-led), 0 0 0 3px color-mix(in oklab, var(--hw-led) 25%, transparent);
}

.pl-go svg {
	width: 16px;
	height: 16px;
	fill: currentColor;
}

/* A spacer (the hold sheets' captions) */
.pl-grow {
	flex: 1;
	min-width: 0;
}

.pl-stepper {
	display: flex;
	align-items: center;
	height: 32px;
	border-radius: 9px;
	background: var(--pt-panel);
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
}

.pl-cap {
	font-size: 10px;
	letter-spacing: .08em;
	text-transform: uppercase;
	color: var(--pt-muted);
}

.pl-arr,
.pl-val {
	border: 0;
	background: transparent;
	color: inherit;
	font: inherit;
	height: 100%;
}

.pl-arr {
	color: hsl(var(--pt-accent) 75% 62%);
	padding: 0 6px;
	font-size: 12px;
}

/* The name, its caption (Sound, Pattern) small above it */
.pl-val {
	display: grid;
	align-content: center;
	line-height: 1.1;
	font-weight: 700;
	font-size: 12px;
	width: 64px;
	color: var(--pt-text);
	padding: 0;
	white-space: nowrap;
}

.pl-val .pl-cap {
	font-size: 10px;
	line-height: 1;
	font-weight: 400;
}

.pl-icon {
	width: 32px;
	height: 32px;
	border-radius: 9px;
	flex: none;
	display: grid;
	place-items: center;
	background: var(--pt-panel);
	color: var(--pt-text);
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
	font-size: 15px;
	padding: 0;
}

.pl-guitar {
	color: var(--hw-led);
}

.pl-icon:disabled {
	opacity: .4;
}

/* The dot of work that isn't saved, Save's own colour (ProjectControls' .pc-dot), ringed so it shows on
   Sunrise's white key too */
.pl-menukey {
	position: relative;
}

.pl-unsaved {
	position: absolute;
	top: 3px;
	right: 3px;
	width: 9px;
	height: 9px;
	border: 1.5px solid #4a3200;
	border-radius: 50%;
	background: #ffd166;
}

/* The dice (item 50): the die is the button, centred in a row's height; it sinks a pixel when pressed */
.pl-dice {
	flex: none;
	width: 32px;
	height: 32px;
	display: grid;
	place-items: center;
	padding: 0;
	border: 0;
	background: none;
	color: var(--pt-text);
}

.pl-dice:active {
	transform: translateY(1px);
}

/* pages */
.pl-pages {
	flex: 1;
	min-height: 0;
	display: flex;
}

.pl-frame {
	flex: 1;
	min-width: 0;
	min-height: 0;
	border-radius: 14px;
	padding: 8px;
	background: linear-gradient(145deg, var(--pt-surface-1), var(--pt-surface-2));
	box-shadow: inset 0 0 5px rgba(0, 0, 0, .35), 0 8px 20px rgba(0, 0, 0, .35);
}

.pl-page {
	overflow-y: auto;
	overscroll-behavior: contain;
}

.pl-play {
	display: grid;
	grid-template-columns: minmax(0, 1fr) 236px;
	gap: 8px;
}

.pl-pads {
	display: grid;
	/* the rows' switch, then 8 pads; each row of pads over its strip (the plan's item 42) */
	grid-template-columns: 38px repeat(8, minmax(0, 1fr));
	grid-template-rows: minmax(0, 1fr) 26px minmax(0, 1fr) 26px;
	gap: 5px;
	min-height: 0;
}

@media (max-height: 325px) {
	.pl-pads { grid-template-rows: minmax(0, 1fr) 24px minmax(0, 1fr) 24px; }
	.pl-pads :deep(.rs-strip) { grid-auto-rows: 24px; }
}

/* A narrow pad (under 700 px wide): a narrower switch; the number and the beat's dot apart, the
   wave under them (they touched at 568 px), the accent's › in the middle */
@media (max-width: 699.98px) {
	.pl-pads { grid-template-columns: 36px repeat(8, minmax(0, 1fr)); column-gap: 4px; }
	.pl-pads .pl-num { left: 4px; }
	.pl-pads .pl-pad.beat::after { right: 3px; }
	.pl-pads .pl-wave { top: 17px; }
	.pl-pads .pl-pad.now .pl-wave { top: 22px; }
	.pl-pads .pl-acc { left: 50%; transform: translateX(-50%); }
}

.pl-pad {
	position: relative;
	overflow: hidden;
	border: 0;
	padding: 0;
	border-radius: 8px;
	/* The desktop's rubber (PR 127): standing on a 3 px lip, sinking while held */
	background:
		radial-gradient(120% 70% at 50% 0%, rgba(255, 255, 255, .10), transparent 60%),
		linear-gradient(180deg, var(--pad-hi, #3a3546) 0%, var(--pad-mid, #2a2634) 55%, var(--pad-lo, #24202d) 100%);
	box-shadow: 0 3px 0 var(--pad-lip, #15121c), 0 5px 8px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .16);
	/* Item 54: the shadow eases only into a press, not into and out of the playing step (.now,
	   which changes it too: two pads drawn again on every frame of 70 ms at every step), and each
	   pad is a layer of its own, so the playing step's brightening (a filter) doesn't draw the
	   pads again. Together they took the tablet's drawing while playing from 52 % to 25 % (every
	   thread, docs/checks.md, "Measuring how hard the page works"). */
	transition: transform 70ms ease-out;
	will-change: filter;
	color: #fff;
	font: inherit;
	display: flex;
	align-items: flex-end;
	justify-content: center;
	touch-action: none;
}

.pl-pad:active {
	transform: translateY(3px);
	box-shadow: 0 0 0 var(--pad-lip, #15121c), inset 0 2px 4px rgba(0, 0, 0, .45);
	transition: transform 70ms ease-out, box-shadow 70ms ease-out;
}

.pl-pad.beat::after {
	content: "";
	position: absolute;
	top: 5px;
	right: 6px;
	width: 4px;
	height: 4px;
	border-radius: 50%;
	background: currentColor;
	opacity: .35;
	z-index: 1;
}

/* The playing step: a thick bright outline, a glowing bar along its top, and its colour
   brightened, so it shows on a full pad as well as on an empty one */
.pl-pad.now {
	outline: 3px solid var(--pl-now);
	outline-offset: -3px;
	box-shadow: 0 0 16px var(--pl-now);
	filter: brightness(1.3) saturate(1.1);
}

.pl-pad.now .pl-num,
.pl-pad.now .pl-rat {
	top: 8px;
}

.pl-pad.now::before {
	content: "";
	position: absolute;
	left: 0;
	right: 0;
	top: 0;
	height: 6px;
	z-index: 2;
	background: var(--pl-now);
	box-shadow: 0 0 10px var(--pl-now);
}

.pl-num {
	position: absolute;
	top: 3px;
	left: 6px;
	font-size: 10px;
	z-index: 1;
	color: var(--pt-muted);
}

.pl-pad.on .pl-num {
	color: rgba(255, 255, 255, .8);
}

.pl-rat {
	position: absolute;
	top: 3px;
	right: 4px;
	z-index: 1;
	font-size: 10px;
	line-height: 1.3;
	font-weight: 700;
	padding: 1px 3px;
	border-radius: 4px;
	background: rgba(0, 0, 0, .45);
	color: #fff;
}

/* Every (item 75): a drum step's squares along the pad's foot, under its note's name (raised over
   them); dimmer on a pad that's off */
.pl-ev {
	position: absolute;
	left: 50%;
	bottom: 3px;
	transform: translateX(-50%);
	z-index: 1;
	display: flex;
	gap: 2px;
	pointer-events: none;
}

.pl-ev i {
	width: 4px;
	height: 4px;
	border-radius: 1px;
	background: rgba(255, 255, 255, .3);
	box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .25);
}

.pl-ev i.lit { background: #fff; box-shadow: 0 0 3px rgba(255, 255, 255, .8); }
.pl-ev.off { opacity: .45; }
.pl-note.ev { margin-bottom: 9px; }

.pl-fill {
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	height: var(--v);
	background: linear-gradient(180deg, hsl(var(--h) var(--pp-sat) var(--pp-lit) / .55), hsl(var(--h) var(--pp-sat) var(--pp-lit) / .9) 30%, hsl(var(--h) var(--pp-sat) calc(var(--pp-lit) - 12%)));
	box-shadow: 0 -6px 10px hsl(var(--h) var(--pp-sat) var(--pp-lit) / .35); /* the light inside the rubber */
}

/* The pad's wave, printed on the rubber in its wave's colour (the desktop's .wave-badge), between the
   number and the note's name; dimmer on a pad that's off */
.pl-wave {
	position: absolute;
	top: 4px;
	left: 50%;
	transform: translateX(-50%);
	z-index: 1;
	line-height: 0;
	color: #7bd0ff;
	opacity: .9;
	pointer-events: none;
	filter: drop-shadow(0 1px 0 rgba(0, 0, 0, .6));
}

.pl-wave :deep(.wave-ico) { width: 11px; height: 11px; display: block; }
.pl-wave.off { opacity: .45; }
.pl-pad.now .pl-wave { top: 9px; }
.pl-wave[data-wave="triangle"] { color: #b47aff; }
.pl-wave[data-wave="sawtooth"] { color: #ffd06b; }
.pl-wave[data-wave="square"] { color: #a2f5a6; }
.pl-wave[data-wave="pulse"] { color: #ff7eb3; }
.pl-wave[data-wave="organ"] { color: #ffb86b; }
.pl-wave[data-wave="hollow"] { color: #7cf3c9; }
.pl-wave[data-wave="glass"] { color: #e6c6ff; }
.pl-wave[data-wave="sample"] { color: #fff; }

.pl-note {
	position: relative;
	z-index: 1;
	font-size: 11px;
	font-weight: 700;
	margin-bottom: 5px;
	color: var(--on-lit);
	text-shadow: 0 1px 2px var(--on-lit-edge);
}

.pl-side {
	display: grid;
	grid-template-rows: auto auto auto auto minmax(0, 1fr);
	gap: 6px;
	min-height: 0;
}

.pl-pick {
	display: flex;
	align-items: center;
	gap: 5px;
	min-width: 0;
}

.pl-pick > .pl-stepper,
.pl-pick > .pl-mini {
	flex: 1;
	min-width: 0;
}

.pl-pick .pl-val {
	flex: 1;
	width: auto;
	min-width: 0;
}

.pl-mini {
	display: grid;
	grid-template-columns: 28px 1fr 28px;
	align-items: center;
	gap: 2px;
	height: 27px;
	border-radius: 8px;
	background: var(--pt-inset);
	font-size: 10px;
	text-align: center;
	color: var(--pt-muted);
	white-space: nowrap;
}

.pl-mini b {
	font-size: 14px;
	color: var(--pt-text);
}

.pl-mini button {
	height: 27px;
	border: 0;
	border-radius: 8px;
	background: transparent;
	color: var(--pt-text);
	font-size: 15px;
	padding: 0;
}

.pl-macros {
	display: grid;
	/* One line of four since PR 73, which added a row of steppers above */
	grid-template-columns: repeat(4, minmax(0, 1fr));
	place-items: center;
	background: var(--pt-inset);
	border-radius: 10px;
	padding: 4px;
	min-height: 0;
}

.pl-macro {
	display: grid;
	justify-items: center;
	gap: 0;
}

.pl-mv {
	font-size: 10px;
	color: var(--pt-text);
}

/* sheets: the stepper's list, the held pad, the menu */
.pl-scrim {
	position: fixed;
	inset: 0;
	z-index: 60;
	background: rgba(5, 2, 15, .5);
}

.pl-sheet {
	position: fixed;
	z-index: 61;
	left: 50%;
	top: 50%;
	transform: translate(-50%, -50%);
	width: min(620px, calc(100vw - 40px));
	max-height: calc(100vh - 24px);
	overflow-y: auto;
	padding: 10px;
	border-radius: 14px;
	background: var(--pt-panel);
	color: var(--pt-text);
	border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 40%);
	box-shadow: 0 10px 30px rgba(0, 0, 0, .55);
	display: grid;
	gap: 8px;
}

/* A held drum step's variations (item 34): keys a finger can hit */
.pl-dv { gap: 6px; }
.pl-dv .pl-cap { width: 64px; flex: none; }
.pl-dk { flex: 1; height: 40px !important; font-size: .8rem !important; }
.pl-dghost { height: 40px; padding-inline: 12px; margin-left: 6px; text-transform: uppercase; font-size: .72rem; }
.pl-dbars { display: flex; align-items: center; justify-content: center; gap: 3px; }
.pl-dbars i { width: 7px; height: 7px; border-radius: 1px; box-shadow: inset 0 0 0 1px currentColor; opacity: .7; }
.pl-dbars i.lit { background: currentColor; opacity: 1; }
.pl-dk:disabled { opacity: .4; }
@media (max-height: 340px) { .pl-dk, .pl-dghost { height: 32px !important; } }

.pl-list {
	width: min(420px, calc(100vw - 40px));
	grid-template-columns: repeat(3, 1fr);
}

.pl-row {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
}

.pl-small {
	min-height: 30px;
	padding: 4px 10px;
}

.pt-btn[aria-pressed="true"] {
	box-shadow: 0 0 0 2px hsl(var(--pt-accent) 90% 60% / .35), 0 0 12px var(--pt-btn-glow);
	font-weight: 700;
}

.pl-notes {
	display: grid;
	grid-template-columns: repeat(8, 1fr);
	gap: 5px;
}

.pl-n {
	height: 38px;
	border: 0;
	border-radius: 7px;
	font: inherit;
	font-size: 12px;
	font-weight: 700;
	color: #fff;
	text-shadow: 0 1px 2px rgba(0, 0, 0, .5);
	background: hsl(var(--h) var(--pp-sat) calc(var(--pp-lit) - 6%));
}

.pl-n.cur {
	outline: 3px solid var(--pt-text);
	outline-offset: -3px;
}

.pl-vel {
	flex: 1;
	min-width: 120px;
	accent-color: hsl(var(--pt-accent) 75% 55%);
}

/* The menu (the plan's item 22, option C): the whole screen, over the top bar; ProjectControls
   lays it out (its PHONE MENU). Until then a panel from the left with the File bar in it, whose
   File menu was a menu in a menu */
.pl-menu {
	position: fixed;
	z-index: 61;
	inset: 0;
	padding: 8px max(12px, env(safe-area-inset-right, 0px)) max(10px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px));
	background: var(--pt-panel);
	color: var(--pt-text);
}

#phone-menu-slot,
.pl-menu :deep(.ds-topbar) {
	height: 100%;
	margin: 0;
	padding: 0;
	border: 0;
	background: none;
	box-shadow: none;
}


/* The Pads page's right-hand column (the plan's item 23, option B of three mockups): the
   machine's channel strip, Sound, Pattern, then Tempo, Swing and Edit, as rows 44 px tall (40 on
   a phone 320 px tall; a finger wants about 44), the knobs in what's left. Until then 30 and
   27 px rows with 19 to 28 px buttons, Oct, Shift, Reverse and Humanize (Loudness since) on a row of their own
   (now in the Edit sheet), and no strip */
.pl-play {
	--row: 44px;
	grid-template-columns: minmax(0, 1fr) 260px;
	grid-template-rows: repeat(4, var(--row)) minmax(0, 1fr);
	grid-template-areas: "pads strip" "pads sound" "pads pattern" "pads time" "pads macros";
	row-gap: 6px;
}

@media (max-height: 325px) {
	.pl-play { --row: 40px; }
}

.pl-side { display: contents; }
.pl-play > :first-child { grid-area: pads; min-height: 0; }
.pl-strip { grid-area: strip; }
.pl-p-sound { grid-area: sound; }
.pl-p-pattern { grid-area: pattern; }
.pl-p-time { grid-area: time; }
.pl-play .pl-macros { grid-area: macros; }

.pl-play .pl-pick { height: var(--row); }
.pl-play .pl-stepper,
.pl-play .pl-mini,
.pl-play .pl-mini button { height: var(--row); }
.pl-play .pl-dice { width: var(--row); height: var(--row); }
.pl-play .pl-arr { display: block; width: 40px; font-size: 16px; padding: 0; }
.pl-play .pl-val { flex: 1; width: auto; min-width: 0; }
.pl-play .pl-mini { grid-template-columns: 34px minmax(0, 1fr) 34px; font-size: 10px; line-height: 1.1; white-space: normal; }
.pl-play .pl-mini button { font-size: 18px; }
/* The tempo's number (item 72): a key to drag up or down, or tap for the dial; the swing's (item 87),
   to tap for Swing and Feel */
.pl-mini :is(.pl-tempo-num, .pl-swing-num) {
	min-width: 0;
	font-size: 10px;
	color: var(--pt-muted);
	white-space: nowrap;
	user-select: none;
	-webkit-user-select: none;
}
.pl-mini .pl-tempo-num { touch-action: none; cursor: ns-resize; }
.pl-play .pl-mini :is(.pl-tempo-num, .pl-swing-num) { font-size: 10px; line-height: 1.1; white-space: normal; }
.pl-play .pl-mini :is(.pl-tempo-num, .pl-swing-num) b { display: block; font-size: 14px; }
/* − / + run while held: no text picked, no menu on a long press */
.pl-mini button, .pv-num button { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: manipulation; }
.pl-p-time > .pl-mini { flex: 1 1 0; }

.pl-mini.pl-edit {
	flex: 0 0 48px;
	display: grid;
	grid-template-columns: minmax(0, 1fr); /* over .pl-mini's − number + */
	place-items: center;
	border: 0;
	padding: 0;
	font: 700 11px var(--pt-font);
	letter-spacing: .04em;
	color: var(--pt-text);
}

/* The pages' small toggles (Scatter, VEL, Snap...) 18 px tall for a finger, in every theme */
.phone-layout:not(.pv) :deep(:is(.pill-switch, .sp-pill)) { line-height: 14px; }

/* The four knobs (or Drift's X/Y pad) in what's left: smaller on a short phone */
.pl-play .pl-macros { padding: 2px 4px; overflow: hidden; }
.pl-play .pl-macro { font-size: 10px; }
.pl-play .pl-macro :deep(.knob-wrapper),
.pl-play .pl-macro :deep(.knob-container) { transform: scale(var(--ks, 1)); transform-origin: center; }
.pl-play .pl-macro :deep(.knob-label) { font-size: calc(10px / var(--ks, 1)); } /* 10 px, scaled or not */

@media (max-height: 360px) {
	.pl-play .pl-macros { --ks: .82; }
	.pl-play .pl-mv { font-size: 10px; line-height: 13.5px; margin-top: -4px; }
}

/* The channel strip: the machine's LED and name (a tap turns it on or off), Level, the meter */
.pl-strip {
	display: flex;
	align-items: center;
	gap: 6px;
	padding-right: 6px;
	border-radius: 10px;
	background: var(--pt-inset);
	box-shadow: inset 0 0 0 1px var(--pt-hairline);
	min-width: 0;
}

.pl-sled {
	flex: none;
	display: flex;
	align-items: center;
	gap: 6px;
	height: 100%;
	padding: 0 10px;
	border: 0;
	border-radius: 10px;
	background: var(--pt-panel);
	color: var(--pt-text);
	font: 700 11px var(--pt-font);
	letter-spacing: .06em;
	text-transform: uppercase;
}

.pl-sled i {
	width: 9px;
	height: 9px;
	border-radius: 50%;
	background: var(--hw-led-off, #233);
	box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .4);
}

/* The name as wide as the longest (SYNTH, DRUMS, DRIFT), so the slider after it stays put when the
   machine changes (BASS is a letter shorter) */
.pl-sled span {
	min-width: calc(5ch + 0.3em);
	text-align: left;
}

.pl-sled.lit i {
	background: var(--hw-led, #6fe3b4);
	box-shadow: 0 0 6px var(--hw-led, #6fe3b4);
}

/* Its own track and dot: the browser's slider, stretched to the row's height, drew its dot above
   the track on an iPhone */
.pl-fader {
	flex: 1 1 auto;
	min-width: 40px;
	height: 100%;
	margin: 0;
	padding: 0;
	background: none;
	-webkit-appearance: none;
	appearance: none;
	cursor: pointer;
	--fill: hsl(var(--pt-accent) 75% 60%);
}

.pl-fader::-webkit-slider-runnable-track {
	height: 6px;
	border-radius: 3px;
	background: var(--hw-led-off, #233);
	box-shadow: inset 0 1px 2px rgba(0, 0, 0, .6);
}

.pl-fader::-moz-range-track {
	height: 6px;
	border-radius: 3px;
	background: var(--hw-led-off, #233);
	box-shadow: inset 0 1px 2px rgba(0, 0, 0, .6);
}

.pl-fader::-moz-range-progress {
	height: 6px;
	border-radius: 3px;
	background: var(--fill);
}

.pl-fader::-webkit-slider-thumb {
	-webkit-appearance: none;
	appearance: none;
	width: 20px;
	height: 20px;
	margin-top: -7px; /* (6 − 20) / 2: centred on the track */
	border: 0;
	border-radius: 50%;
	background: radial-gradient(circle at 40% 35%, #f4f4f6, #b9b9c2 70%, #8d8d96);
	box-shadow: 0 1px 3px rgba(0, 0, 0, .6), inset 0 0 0 1px rgba(0, 0, 0, .25);
}

.pl-fader::-moz-range-thumb {
	width: 20px;
	height: 20px;
	border: 0;
	border-radius: 50%;
	background: radial-gradient(circle at 40% 35%, #f4f4f6, #b9b9c2 70%, #8d8d96);
	box-shadow: 0 1px 3px rgba(0, 0, 0, .6), inset 0 0 0 1px rgba(0, 0, 0, .25);
}

.pl-fader:focus-visible {
	outline: 2px solid var(--pt-ring);
	outline-offset: 2px;
	border-radius: 6px;
}

.pl-smeter { flex: none; }

.pl-slv {
	flex: none;
	width: 24px;
	font: 700 11px var(--pt-font);
	text-align: right;
	color: var(--pt-muted);
}

/* The Edit sheet: big buttons with their names */
.pl-editsheet { width: min(520px, calc(100vw - 40px)); gap: 6px; }
.pl-ehead { display: flex; align-items: center; justify-content: space-between; }
.pl-erow { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 6px; }
.pl-erow .pt-btn { min-height: 44px; }
/* Loudness's six on one line where they fit (item 62: Edit holds the pattern presets too, and at
   568 × 320 a second line ran off the screen) */
.pl-ehum { grid-auto-flow: row; grid-template-columns: repeat(auto-fit, minmax(72px, 1fr)); }

/* One small screen in the top bar, the scope or the tiny pads, as wide as each other, so the bar
   doesn't move when the page changes (the scope was 64, 48 or 32 px wide, the tiny pads 70) */
.pl-top .pl-scope,
.pl-top .pl-minipads { width: 70px; box-sizing: border-box; }

/* Phone mode's songs (item 62, B of three mockups). Roll a song in the scope's place and size, a
   key ringed in the accent with its style's ▾ joined to it, as the Simple view's; the list scrolls
   where the screen is shorter than it */
.pl-songs {
	flex: none;
	display: flex;
	align-items: stretch;
	width: 70px;
	height: 30px;
	box-sizing: border-box;
	border-radius: 8px;
	background: var(--pt-panel);
	color: var(--pt-text);
	box-shadow: inset 0 0 0 1.5px hsl(var(--pt-accent) 80% 62%);
}
.pl-songs.list-open { position: relative; z-index: 60; }
.pl-songs:has(> .pl-song:active),
.pl-songs:has(.sp-btn:active) { transform: translateY(1px); }
.pl-song {
	flex: 1;
	min-width: 0;
	display: inline-flex;
	align-items: center;
	gap: 3px;
	padding: 0 2px 0 4px;
	border: 0;
	border-radius: 8px 0 0 8px;
	background: none;
	color: inherit;
	font: 700 10px var(--pt-font);
	text-transform: uppercase;
}
.pl-style-btn {
	width: 18px;
	border-radius: 0 8px 8px 0;
	box-shadow: inset 1.5px 0 0 color-mix(in oklab, var(--pt-text) 16%, transparent);
}
.pl-songs :deep(.sp-list) { max-height: calc(100vh - 52px); overflow-y: auto; }
/* The Pads page's row: A–F in a well, each in its colour (item 70's lit keys), then Loop | Song */
.pl-songrow { display: flex; align-items: stretch; gap: 5px; height: var(--row); min-width: 0; }
.pl-slots { flex: 1; min-width: 0; display: flex; gap: 3px; padding: 2px; border-radius: 9px; background: var(--pt-inset); }
.pl-slot {
	flex: 1 1 0;
	min-width: 0;
	padding: 0;
	border: 0;
	border-radius: 6px;
	color: var(--pt-text);
	font: 700 13px var(--pt-font);
	box-shadow: 0 2px 0 rgba(0, 0, 0, .35);
}
.pl-slot.empty { color: color-mix(in oklab, var(--pt-text), transparent 45%); }
/* A key that isn't showing, here and in the Simple view: the rail's own mix (.mr-slot in
   MachineRail.vue; the washes in _themes.scss), so a pattern is one colour in every view. In
   Sunrise a wash on white */
.pl-slot,
.pv-slot { background: linear-gradient(color-mix(in oklab, var(--slot) 52%, var(--slot-wash)), color-mix(in oklab, var(--slot) 42%, var(--slot-wash-2))); }
.pl-slot.empty,
.pv-slot.empty { background: linear-gradient(color-mix(in oklab, var(--slot) 18%, var(--slot-wash)), color-mix(in oklab, var(--slot) 12%, var(--slot-wash-2))); }
.theme-sunrise .pl-slot,
.theme-sunrise .pv-slot { background: color-mix(in oklab, var(--slot) 32%, #fff); }
.theme-sunrise .pl-slot.empty,
.theme-sunrise .pv-slot.empty { background: color-mix(in oklab, var(--slot) 10%, #fff); }
.pl-slot.on,
.theme-sunrise .pl-slot.on { background: var(--slot); color: var(--slot-ink); box-shadow: 0 2px 0 rgba(0, 0, 0, .35), 0 0 10px color-mix(in oklch, var(--slot), transparent 45%); }
.pl-slot.queued { box-shadow: 0 2px 0 rgba(0, 0, 0, .35), inset 0 0 0 2px var(--hw-led); }
.pl-slot:active { transform: translateY(1px); }
/* Sound and Pattern, a half each (item 112): the name, which opens its list, and its dice in one box */
.pl-presets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; min-width: 0; }
.pl-preset { min-width: 0; height: var(--row); display: flex; align-items: center; border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 40%); border-radius: 10px; background: var(--pt-inset); }
.pl-hname { flex: 1; min-width: 0; height: 100%; display: grid; align-content: center; justify-items: start; gap: 1px; padding: 0 0 0 9px; border: 0; background: none; color: var(--pt-text); font: 700 13px/1.1 var(--pt-font); text-align: left; }
.pl-hname .pl-cap { white-space: nowrap; letter-spacing: .04em; }
.pl-hname b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 700; }
.pl-preset .pl-dice { flex: none; width: 42px; height: 100%; }
/* Edit's way to the song, a finger tall */
.pl-build { margin-left: auto; margin-right: 8px; height: 44px; padding: 0 16px; }

/* Small phones (an iPhone SE is 667 px wide sideways; the first one 568). Last in the file, so
   they win over the rules they change (until PR 73 they came first, and the 720 px ones never
   applied) */

/* Play's word: under 640 px (600 until PR 134, which left the tabs 36 px short at 604) */
@media (max-width: 639.98px) {
	.pl-go span {
		display: none;
	}
}

@media (max-width: 600px) {
	.pl-arr {
		display: none;
	}
}


/* The Play view (usePlayView.ts, the plan's item 51, option C): the same parts for a tablet or
   the computer's Simple, on design tokens from their first line: six type sizes (nothing under
   10 px), a 4 px spacing grid, three radii, three elevations, and the theme's colours mixed in
   OKLCH. The four machines down the side, the pages beside them, the transport along the bottom.
   Phone mode keeps its own sizes; the Full view comes onto the tokens in v3. */
.pv {
	--fs-1: 10px;  /* captions */
	--fs-2: 12px;  /* keys' words */
	--fs-3: 14px;  /* names and values */
	--fs-4: 16px;  /* Play, the steppers */
	--fs-5: 20px;  /* numbers */
	--fs-6: 28px;  /* the largest */
	--sp-1: 4px;
	--sp-2: 8px;
	--sp-3: 12px;
	--sp-4: 16px;
	--sp-5: 24px;
	--r-1: 6px;    /* keys and cells */
	--r-2: 12px;   /* pads and controls */
	--r-3: 20px;   /* panels */
	--e-1: 0 2px 0 oklch(0% 0 0 / .5), inset 0 1px 0 oklch(100% 0 0 / .1);   /* a key, raised */
	--e-2: 0 8px 24px oklch(0% 0 0 / .35);                                    /* a panel */
	--e-3: 0 20px 56px oklch(0% 0 0 / .6);                                    /* a sheet */
	--c-accent: hsl(var(--pt-accent) 78% 58%);
	--c-accent-soft: color-mix(in oklch, var(--c-accent) 30%, transparent);
	--c-led: var(--hw-led, #5dffb0);
	--c-led-soft: color-mix(in oklch, var(--c-led) 20%, transparent);
	--c-panel: color-mix(in oklch, var(--pt-surface-1) 55%, var(--pt-surface-2));
	--c-well: color-mix(in oklch, var(--c-panel) 45%, oklch(12% .02 290));
	--c-key: color-mix(in oklch, var(--c-panel) 88%, oklch(100% 0 0));
	--c-line: color-mix(in oklch, var(--pt-text) 14%, transparent);
	--c-text: var(--pt-text);
	--c-muted: color-mix(in oklch, var(--pt-text) 62%, var(--c-panel));
	--touch: 44px;
	--row: 56px;
	--knob: 76px;
	display: grid;
	grid-template-columns: 210px minmax(0, 1fr);
	grid-template-rows: auto minmax(0, 1fr) auto;
	grid-template-areas: "top top" "rack pages" "foot foot";
	gap: var(--sp-3);
	padding: var(--sp-3) var(--sp-4);
	font-family: var(--pt-font);
	font-size: var(--fs-3);
}
@media (min-height: 940px) and (orientation: landscape) {
	.pv { --knob: 100px; }
}
/* Analog's (item 89): mixed in oklch, as the others' are, its warm greys go round the hues and come out mauve */
.theme-analog .pv {
	--c-panel: color-mix(in oklab, var(--pt-surface-1) 55%, var(--pt-surface-2));
	--c-well: color-mix(in oklab, var(--c-panel) 45%, var(--well-hi));
	--c-key: color-mix(in oklab, var(--c-panel) 88%, #fff);
	--c-muted: color-mix(in oklab, var(--pt-text) 62%, var(--c-panel));
}
/* A short window (item 86: 200 % zoom leaves about 960 × 470): the layout stays as tall as in 560 px,
   the lowest it's made for, and scrolls */
@media (max-height: 559.98px) {
	.pv { overflow-y: auto; grid-template-rows: auto minmax(412px, 1fr) auto; }
	.pv-songs :deep(.sp-list) { max-height: calc(100vh - 100px); overflow-y: auto; }
}

.pv .pl-top { grid-area: top; height: auto; min-height: var(--touch); gap: var(--sp-2); }
.pv .pl-pages { grid-area: pages; }
.pv .pv-transport { grid-area: foot; }

/* The top bar's keys: a finger's size, words beside the icons (only their icons where they're
   short of room) */
.pv .pl-icon { width: var(--touch); height: var(--touch); border-radius: var(--r-2); font-size: var(--fs-5); background: var(--c-key); border: 0; box-shadow: var(--e-1); }
.pv .pl-unsaved { top: 6px; right: 6px; width: 11px; height: 11px; }
.pv .pl-tabs { padding: var(--sp-1); gap: var(--sp-1); border-radius: var(--r-2); background: var(--c-well); box-shadow: none; }
.pv .pl-tab { height: 40px; padding: 0 var(--sp-2); gap: var(--sp-2); border-radius: var(--r-1); font: 700 var(--fs-2) var(--pt-font); letter-spacing: .06em; opacity: .8; }
.pv .pl-tab.on { background: var(--c-accent-soft); box-shadow: inset 0 0 0 1px var(--c-accent); opacity: 1; }
.pv .pl-ti { width: 22px; height: 22px; }
.pv .pl-tfx { font-size: var(--fs-4); }
@container pl-tabs (max-width: 460px) {
	.pv-tw { display: none; }
}
.pv .pl-scope,
.pv .pl-minipads { height: var(--touch); width: 96px; border-radius: var(--r-2); }
.pv .pl-minipads { grid-template-columns: repeat(8, 1fr); padding: 6px; gap: 3px; }

/* The pages' frame */
.pv .pl-frame { border-radius: var(--r-3); padding: var(--sp-3); background: var(--c-panel); box-shadow: var(--e-2), inset 0 0 0 1px var(--c-line); }
/* Whose page it is (item 72, the maintainer's 6d and 6g, way B of three): a ring round the page
   in the instrument's colour (Synth blue, Bass yellow, Drums salmon, Drift mint: --mc from
   .pl-pages' data-machine, _themes.scss), drawn outside the frame in the gap round it, so nothing
   inside loses room; FX's a pedalboard's charcoal and Key's lilac, as they are everyone's */
.pv .pl-frame { box-shadow: 0 0 0 6px var(--mc), 0 0 0 8px color-mix(in oklch, var(--mc), black 25%), var(--e-2), inset 0 0 0 1px var(--c-line); }
.pv .pl-frame.pl-fxframe { box-shadow: 0 0 0 6px #3a3545, 0 0 0 8px #24202d, var(--e-2), inset 0 0 0 1px var(--c-line); }
.theme-analog .pv .pl-frame.pl-fxframe { box-shadow: 0 0 0 6px var(--pad-hi), 0 0 0 8px var(--pad-lo), var(--e-2), inset 0 0 0 1px var(--c-line); }
.pv .pl-frame.pl-keyframe { box-shadow: 0 0 0 6px #9a86d0, 0 0 0 8px #6f5ca8, var(--e-2), inset 0 0 0 1px var(--c-line); }

/* The Pads page: the pads four by four (a beat a row), the brush beside them (item 60; no strips);
   then the machine's column */
/* No channel strip (item 72, note 8): the steppers a row up, the knobs given the room */
.pv .pl-play {
	--row: 56px;
	grid-template-columns: minmax(0, 1fr) 320px;
	grid-template-rows: repeat(3, var(--row)) minmax(0, 1fr);
	grid-template-areas: "pads sound" "pads pattern" "pads time" "pads macros";
	column-gap: var(--sp-3);
	row-gap: var(--sp-2);
}
.pv .pl-pads { gap: var(--sp-2); grid-template-columns: 52px repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); }
.pv .pl-pad { border-radius: var(--r-2); }
/* Each beat's first pad (1, 5, 9 and 13) framed, on a deeper lip (item 72, the maintainer's note
   19, way A of three; until then a faint dot): a light edge in the dark themes, an ink one in
   Sunrise (_sunrise.scss). The Drums' beat steps the same. The playing step and a press as
   every pad's */
.pv .pl-pad.beat { box-shadow: inset 0 0 0 2px rgb(255 255 255 / .34), 0 3px 0 #0b0910, 0 5px 8px rgba(0, 0, 0, .45); }
.pv .pl-pad.beat::after { display: none; }
.pv .pl-pad.beat:active { box-shadow: inset 0 0 0 2px rgb(255 255 255 / .34), inset 0 2px 4px rgba(0, 0, 0, .45); }
.pv .pl-pad.beat.now { box-shadow: 0 0 16px var(--pl-now); }
.pv .pl-dcell.beat { box-shadow: inset 0 0 0 2px rgb(255 255 255 / .3), 0 2px 0 #0b0910; }
.pv .pl-dcell.beat:active { box-shadow: inset 0 0 0 2px rgb(255 255 255 / .3), inset 0 2px 3px rgba(0, 0, 0, .45); }
.pv .pl-num { font-size: var(--fs-1); top: 6px; left: 8px; }
.pv .pl-note { font-size: var(--fs-3); margin-bottom: var(--sp-2); }
.pv .pl-wave { top: 6px; }
.pv .pl-wave :deep(.wave-ico) { width: 14px; height: 14px; }
.pv .pl-rat { font-size: var(--fs-1); }
.pv .pl-lanes { border-radius: var(--r-2); padding: var(--sp-1); gap: var(--sp-1); }
.pv .pl-lane { font-size: var(--fs-1); border-radius: var(--r-1); gap: var(--sp-1); }
.pv .pl-lane svg { width: 22px; height: 14px; }
.pl-lnotes rect { fill: none; stroke: currentColor; stroke-width: 2; }
/* The brush's mark on every pad (item 60): faint and dashed, solid white where its row is set */
.pl-bmark { position: absolute; inset: 0; z-index: 3; display: grid; place-items: center; pointer-events: none; }
.pl-bmark svg { width: 46%; max-width: 72px; height: 46%; max-height: 52px; overflow: visible; }
.pl-bmark path { fill: none; stroke: color-mix(in oklch, var(--c-text) 30%, transparent); stroke-width: 2.4; stroke-dasharray: 3 3; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.pl-bmark circle { fill: color-mix(in oklch, var(--c-text) 24%, transparent); }
.pl-bmark.set path { stroke: #fff; stroke-width: 5; stroke-dasharray: none; filter: drop-shadow(0 0 1px rgb(20 16 34)) drop-shadow(0 1px 1.5px rgb(20 16 34 / .9)); }
.pl-bmark.set circle { fill: #fff; filter: drop-shadow(0 0 1px rgb(20 16 34)); }
.pv .pl-dname { font-size: 18px; }
/* How loud a drum is, under its name (item 97): the same stairs as an instrument's, in its colour */
.pv .pl-dhead { display: grid; grid-template-columns: 24px minmax(0, 1fr); grid-template-rows: minmax(20px, 1fr) minmax(0, 44px); }
.pv .pl-dhead .pl-dlevel { --stair-on: hsl(var(--h) 80% 58%); grid-column: 1 / -1; height: auto; margin: 0 2px 2px 5px; }
.theme-sunrise .pv .pl-dhead .pl-dlevel { --stair-on: hsl(var(--h) 75% 44%); --stair-off: hsl(var(--h) 40% 50% / .24); }
.pv .pl-drow { grid-template-columns: 110px repeat(16, minmax(0, 1fr)); grid-template-rows: minmax(0, 1fr); gap: var(--sp-1); }
.pv .pl-dcell { border-radius: var(--r-1); }
.pv .pl-dcell :deep(.dm-x),
.pv .pl-drums.narrow .pl-dnum { font-size: var(--fs-1); }
.pv .pl-drums { gap: var(--sp-2); }
/* Each drum on a panel of its own colour, its pads that are off a shade of it, the beats' a shade
   stronger (item 103, the maintainer's note 4 after PR 224, look A of three: "when they're off, it's just a
   bunch of pads that blend together"). The one picked has a stronger ring */
.pv .pl-drow {
	--d-panel: color-mix(in oklab, hsl(var(--h) 75% 45%) 26%, var(--c-well));
	--d-ring: inset 0 0 0 2px hsl(var(--h) 55% 60% / .34);
	padding: 6px 6px 8px;
	border-radius: var(--r-2);
	background: var(--d-panel);
	box-shadow: var(--d-ring);
}
.pv .pl-drow.picked { --d-ring: inset 0 0 0 3px hsl(var(--h) 80% 64%); }
.pv .pl-drow .pl-dhead { background: none; box-shadow: none; }
.pv .pl-dcell { --pad-tone: hsl(var(--h) 72% 46%); background: linear-gradient(180deg, color-mix(in oklab, var(--pad-tone) 24%, var(--pad-hi, #363142)), color-mix(in oklab, var(--pad-tone) 24%, var(--pad-lo, #27232f))); }
.pv .pl-dcell.beat { background: linear-gradient(180deg, color-mix(in oklab, var(--pad-tone) 46%, var(--pad-beat-hi, #423c50)), color-mix(in oklab, var(--pad-tone) 46%, var(--pad-beat-lo, #2f2a3a))); }
.theme-sunrise .pv .pl-drow { --d-panel: hsl(var(--h) 70% 86%); --d-ring: inset 0 0 0 2px hsl(var(--h) 45% 66%); }
.theme-sunrise .pv .pl-drow.picked { --d-ring: inset 0 0 0 3px hsl(var(--h) 72% 40%); }
.theme-sunrise .pv .pl-drow .pl-dname { color: hsl(var(--h) 80% 24%); }
/* Sideways, each drum in two lines of eight, 1–8 over 9–16, its name down the left of both, each
   step numbered (item 72, the maintainer's 6f and note 10, way A of three: 16 across, the steps
   were slivers about 24 × 150 px on an iPad). Upright the 16 across are already a good shape */
@media (orientation: landscape) {
	.pv .pl-drums:not(.narrow) { gap: var(--sp-3); }
	.pv .pl-drums:not(.narrow) .pl-drow { grid-template-columns: 110px repeat(8, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); }
	.pv .pl-drums:not(.narrow) .pl-dhead { grid-row: 1 / 3; }
	.pv .pl-drums:not(.narrow) .pl-dnum { display: block; position: absolute; top: 3px; left: 6px; z-index: 1; font-size: var(--fs-1); color: var(--pt-muted); }
}
/* Drift's plates, bars and rows (DriftPhonePads.vue) and its X/Y pad: their captions at the
   scale's smallest, 10 px (phone mode keeps its 7–9 px) */
.pv :deep(.pdr-deg),
.pv :deep(.pdr-name small),
.pv :deep(.pdr-half),
.pv :deep(.pdr-bn),
.pv :deep(.pdr-row),
.pv :deep(.pdr-key),
.pv :deep(.pdr-oct),
.pv :deep(.pdr-bar .pdr-chord.empty),
.pv :deep(.pdr-bar.picked .pdr-chord.empty),
.pv :deep(.df-xy-lab) { font-size: var(--fs-1); }
.pv :deep(.df-xy-lab) { line-height: normal; }

/* The machine's column: the Sound and Pattern steppers with their dice, and Edit (tempo and swing are along the bottom; its strip went in
   item 72, its card on the left has the same LED and Level) */
.pv .pl-fader::-webkit-slider-thumb { width: 28px; height: 28px; margin-top: -11px; }
.pv .pl-stepper { border-radius: var(--r-2); background: var(--c-key); border: 0; box-shadow: var(--e-1); }
.pv .pl-play .pl-arr { width: var(--touch); font-size: var(--fs-4); }
.pv .pl-play .pl-val { font-size: var(--fs-4); gap: 2px; }
.pv .pl-val .pl-cap,
.pv .pl-cap { font-size: var(--fs-1); letter-spacing: .12em; }
.pv .pl-play .pl-dice { width: var(--row); height: var(--row); }
.pv .pl-play .pl-dice :deep(.dice) { --d: 40px !important; }
.pv .pl-mini.pl-edit { flex: 1; border-radius: var(--r-2); font-size: var(--fs-2); background: var(--c-key); box-shadow: var(--e-1); }
.pv .pl-play .pl-macros { border-radius: var(--r-2); background: var(--c-well); padding: var(--sp-2); gap: var(--sp-2); }
.pv .pl-play .pl-macros.pl-xybox { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); }
.pv .pl-macro { gap: var(--sp-1); }
.pv .pl-macro :deep(.knob-wrapper.knob-small) { width: var(--knob); }
.pv .pl-macro :deep(.knob-label) { font-size: var(--fs-2) !important; letter-spacing: .04em; }
.pv .pl-mv { font-size: var(--fs-3); }
/* The instrument's own box under Edit (item 97): the Synth's waves (DrumSequencer's #padwaves, styled in
   _playView.scss), Bass's Saw, Square and Sub, a key for each drum (simple/); then its four knobs, one
   size in one place on all three, a row of them as low as they are, so the box has the rest. Drums'
   two are ringed in the picked drum's colour, its hit and Snap beside them. (Until then the Synth's four
   were 60 px in a row under its waves, Bass's and Drums' 76 px filling the column.) Drift's X/Y pad has
   both places */
.pl-wavecol { grid-area: waves; min-width: 0; min-height: 0; }
.pv .pl-play.has-box {
	--knob: 68px;
	--knobs-h: 124px;
	grid-template-rows: repeat(3, var(--row)) minmax(0, 1fr) var(--knobs-h);
	grid-template-areas: "pads sound" "pads pattern" "pads time" "pads waves" "pads macros";
}
.pv .pl-play.has-box .pl-macros { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: minmax(0, 1fr); padding: var(--sp-1) var(--sp-2); gap: var(--sp-1); }
.pv .pl-play .pl-dmacros {
	--knob-arc-start: hsl(var(--h) 80% 58%);
	--knob-arc-end: hsl(var(--h) 80% 58%);
	box-shadow: inset 0 0 0 2px hsl(var(--h) 80% 58%);
}
.theme-sunrise .pv .pl-play .pl-dmacros { --knob-arc-start: hsl(var(--h) 75% 42%); --knob-arc-end: hsl(var(--h) 75% 42%); box-shadow: inset 0 0 0 2px hsl(var(--h) 75% 42%); }
.pv .pl-dmacros > :last-child { grid-column: span 2; }
/* A tall screen sideways (940 px and up): the knobs two by two, bigger, a drum's hit and Snap under its two */
@media (min-height: 940px) and (orientation: landscape) {
	.pv .pl-play.has-box { --knob: 84px; --knobs-h: 276px; }
	.pv .pl-play.has-box .pl-macros { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); }
	.pv .pl-dmacros > :last-child { grid-template-columns: minmax(0, 1fr) 104px; padding: 0 var(--sp-3); --touch: 56px; }
}
/* Under 760 px tall (an iPad's Safari, sideways): a little less for each, so the waves keep a finger's height */
@media (max-height: 759.98px) and (orientation: landscape) {
	.pv .pl-play.has-box { --row: 52px; --knob: 60px; --knobs-h: 108px; }
}
/* A small tablet sideways (under 700 px tall): the knobs smaller; with the Synth's waves there's no
   room for them as well: the waves take their place (the same four are on the Sound and FX pages:
   Decay, Tone, Sweep, Space) */
@media (max-height: 699.98px) and (orientation: landscape) {
	.pv { --knob: 52px; }
	.pv .pl-play.has-box { --knob: 48px; --knobs-h: 96px; }
	.pv .pl-play.has-waves { grid-template-rows: repeat(3, var(--row)) minmax(0, 1fr); grid-template-areas: "pads sound" "pads pattern" "pads time" "pads waves"; }
	.pv .pl-play.has-waves .pl-macros { display: none; }
	.pv .pl-dmacros > :last-child { --touch: 40px; gap: var(--sp-1); }
}

/* The four machines down the side: each a card, its picture over its name (MachinePicture.vue;
   item 60, option B of three, the maintainer's 4), its LED beside its Level along the bottom; lit
   while it's the one on the pads */
.pv-rack { grid-area: rack; display: grid; grid-auto-rows: minmax(0, 1fr); gap: var(--sp-2); min-height: 0; }
.pv-mcard {
	display: grid;
	grid-template-columns: var(--touch) minmax(0, 1fr);
	grid-template-rows: minmax(0, 1fr) auto;
	grid-template-areas: "pick pick" "led level";
	align-items: center;
	gap: var(--sp-1) var(--sp-1);
	padding: var(--sp-2);
	border-radius: var(--r-3);
	background: var(--c-panel);
	box-shadow: var(--e-2), inset 0 0 0 1px var(--c-line);
	min-height: 0;
}
.pv-mcard.on { box-shadow: var(--e-2), inset 0 0 0 2px var(--c-led); background: color-mix(in oklch, var(--c-panel) 85%, var(--c-led)); }
.pv-mled { grid-area: led; width: var(--touch); height: var(--touch); display: grid; place-items: center; border: 0; border-radius: var(--r-2); background: var(--c-key); box-shadow: var(--e-1); }
.pv-mled:active { transform: translateY(2px); }
.pv-mled i { width: 10px; height: 10px; border-radius: 50%; background: var(--hw-led-off, #2c3a33); }
.pv-mled.lit i { background: var(--c-led); box-shadow: 0 0 6px var(--c-led); }
/* The picture at most 88 px tall, with its name under it in the middle of the card (item 88, the
   maintainer's note 9 after PR 211: on a large screen it filled the card, about 120 px tall) */
.pv-mpick {
	grid-area: pick;
	display: grid;
	grid-template-rows: minmax(0, 88px) auto;
	align-content: center;
	justify-items: center;
	gap: var(--sp-1);
	min-width: 0;
	height: 100%;
	min-height: 0;
	padding: var(--sp-1) 0 0;
	border: 0;
	background: none;
	color: var(--c-text);
}
.pv-mpick b { font: 700 max(16px, var(--fs-2)) var(--pt-font); letter-spacing: .06em; text-transform: uppercase; }
.pv-mpic { width: 100%; height: 100%; min-height: 0; }
.pv-mcard.muted .pv-mpic { opacity: .45; filter: grayscale(.6); }
.pv-mlevel { grid-area: level; }
/* Sideways and under 700 px tall (a small tablet): the picture beside its name, not a sliver over it */
@media (orientation: landscape) and (max-height: 699.98px) {
	.pv-mpick { grid-template-rows: minmax(0, 1fr); grid-auto-flow: column; justify-content: center; align-items: center; gap: var(--sp-2); padding: 0; }
	.pv-mpic { width: auto; aspect-ratio: 3 / 2; }
}

/* The transport along the bottom: Play, Roll a song, tempo, swing, the patterns and the song */
.pv-transport {
	container: pv-foot / inline-size;
	display: flex;
	align-items: center;
	gap: var(--sp-3);
	min-height: 72px;
	padding: var(--sp-2) var(--sp-3);
	border-radius: var(--r-3);
	background: var(--c-panel);
	box-shadow: var(--e-2), inset 0 0 0 1px var(--c-line);
}
/* The view's largest key (item 99, look B of three; the maintainer: "needs to stand out more"): solid in
   the green of Play's LED, and as wide as the instruments' cards over it */
.pv-play {
	--go: var(--hw-led);
	--go-lip: color-mix(in oklab, var(--go), #000 60%);
	flex: none;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: var(--sp-3);
	width: 198px; /* (a card is 210, and the foot's padding 12) */
	height: var(--row);
	padding: 0;
	border: 0;
	border-radius: var(--r-2);
	color: #06251a;
	background: linear-gradient(color-mix(in oklab, var(--go), #fff 22%), color-mix(in oklab, var(--go), #000 10%));
	box-shadow: 0 4px 0 var(--go-lip), 0 7px 14px rgb(0 0 0 / .35), inset 0 1px 0 rgb(255 255 255 / .45);
	font: 700 25px var(--pt-font);
	letter-spacing: .08em;
	text-transform: uppercase;
	transition: translate .06s, box-shadow .06s;
}
.pv-play:active,
.pv-play.playing {
	translate: 0 3px;
	box-shadow: 0 1px 0 var(--go-lip), inset 0 2px 5px rgb(0 0 0 / .3), 0 0 0 3px color-mix(in oklab, var(--go) 35%, transparent);
}
.theme-sunrise .pv-play {
	color: #fff;
	background: linear-gradient(#17a067, #0b7c4c);
	--go: #0f8a56;
}
.pv-play svg { width: 34px; height: 34px; fill: currentColor; }
.pv-songs:has(> .pv-song:active),
.pv-songs:has(.sp-btn:active),
.pv-slot:active { transform: translateY(2px); }
/* Roll a song: the big die, its words beside it, ringed in the accent (what makes something);
   the style's ▾ in the same key past a groove, the style lit under the words (item 64) */
.pv-songs {
	flex: none;
	display: flex;
	align-items: stretch;
	height: var(--row);
	border-radius: var(--r-2);
	background: var(--c-key);
	color: var(--c-text);
	box-shadow: var(--e-1), inset 0 0 0 2px var(--c-accent);
}
.pv-song {
	display: inline-flex;
	align-items: center;
	gap: var(--sp-2);
	padding: 0 var(--sp-2);
	border: 0;
	border-radius: var(--r-2) 0 0 var(--r-2);
	background: none;
	color: inherit;
	font: 700 var(--fs-3) var(--pt-font);
	letter-spacing: .06em;
	text-transform: uppercase;
	text-align: left;
}
/* (never wider than the words over it: a long one is cut) */
.pv-style { display: block; width: 0; min-width: 100%; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: .8em; color: var(--c-led); }
/* Lifted over the pages while the style's list is open (item 67): a key pressed is a layer of
   its own (its transform), which drew the list under what's beside it */
.pv-songs.list-open { position: relative; z-index: 60; }
.pv-style-btn {
	width: 30px;
	border-radius: 0 var(--r-2) var(--r-2) 0;
	box-shadow: inset 1.5px 0 0 color-mix(in oklab, var(--c-text) 16%, transparent);
}
.pv-num {
	flex: none;
	display: grid;
	grid-template-columns: var(--touch) auto var(--touch);
	align-items: center;
	height: var(--row);
	border-radius: var(--r-2);
	background: var(--c-well);
}
.pv-num button { height: 100%; border: 0; background: none; color: var(--c-text); font-size: var(--fs-5); }
.pv-num :is(.pv-tempo-num, .pv-swing-num) { display: grid; justify-items: center; align-content: center; min-width: 56px; padding: 0; font-size: inherit; line-height: 1.1; }
.pv-num .pv-tempo-num { touch-action: none; cursor: ns-resize; }
.pv-num b { font-size: var(--fs-5); }
.pv-num small { font-size: var(--fs-1); letter-spacing: .12em; text-transform: uppercase; color: var(--c-muted); }
.pv-cap { font-size: var(--fs-1); letter-spacing: .12em; text-transform: uppercase; color: var(--c-muted); }
.pv-slots,
.pv-chain { display: flex; align-items: center; gap: var(--sp-1); height: var(--row); padding: 0 var(--sp-2); border-radius: var(--r-2); background: var(--c-well); }
.pv-slots .pv-cap { margin-right: var(--sp-1); }

/* Six keys since item 70, each in its pattern's colour (look B, "lit keys"): a wash of it
   (fainter while empty), the one showing lit in it, its letter dark. 36 px wide (still a finger's
   height) where four were the touch size */
.pv-slot { width: 36px; height: var(--touch); border: 0; border-radius: var(--r-1); color: var(--c-text); font: 700 var(--fs-4) var(--pt-font); box-shadow: var(--e-1); }
.pv-slot.empty { color: color-mix(in oklab, var(--c-text), transparent 45%); }
.pv-slot.on,
.theme-sunrise .pv-slot.on { background: var(--slot); color: var(--slot-ink); box-shadow: var(--e-1), 0 0 12px color-mix(in oklch, var(--slot), transparent 45%); }
.pv-slot.queued { box-shadow: var(--e-1), inset 0 0 0 2px var(--c-led); }
.pv-chain { flex: 1; min-width: 0; }
.pv-cells i { flex: 1; display: grid; place-items: center; height: 36px; border-radius: var(--r-1); font: 700 var(--fs-2) var(--pt-font); font-style: normal; background: oklch(100% 0 0 / .05); color: var(--c-text); }
.pv-cells i.filled { background: color-mix(in oklch, var(--slot) 32%, transparent); }
.theme-sunrise .pv-cells i { border-radius: 5px; } /* keys, not eggs, with this theme's rounder corners */
/* Play loops the pattern showing: the song waits, dim (item 92) */
.pv-chain.off .pv-cells i { opacity: .38; }
/* The cell playing: lit in its pattern's colour, outlined in the LEDs' (item 70) */
.pv-cells i.now { background: var(--slot); color: var(--slot-ink); box-shadow: inset 0 0 0 2px var(--c-led); opacity: 1; }
/* The song's 16 cells, two rows of eight */
.pv-cells { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 3px; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.pv-cells:focus-visible { outline: 2px solid var(--c-led); outline-offset: 3px; border-radius: var(--r-1); }
/* The Song sheet (item 62): the patterns (the brush) and Song, the 16 cells in two rows, a how-to */
.pv-songsheet { width: min(900px, calc(100vw - 80px)); height: min(440px, calc(100vh - 160px)); grid-template-rows: auto auto minmax(0, 1fr) auto; }
.pv .pv-songsheet { padding: var(--sp-3); border-radius: var(--r-3); background: var(--c-panel); color: var(--c-text); border: 0; box-shadow: var(--e-2), inset 0 0 0 1px var(--c-line); }
.pv-ss-top { display: flex; align-items: stretch; gap: var(--sp-2); }
.pv-ss-pats { flex: 1; min-width: 0; display: flex; gap: var(--sp-1); }
.pv-ss-pats .pv-slot { flex: 1; width: auto; }
.pv-ss-cells { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: var(--sp-1); min-height: 0; }
.pv-ss-cell {
	display: grid;
	grid-auto-flow: column;
	place-content: center;
	align-items: baseline;
	padding: 0;
	border: 0;
	border-radius: var(--r-1);
	background: oklch(100% 0 0 / .05);
	color: var(--c-muted);
	font: 400 var(--fs-5) var(--pt-font);
	box-shadow: inset 0 0 0 1px var(--c-line);
	user-select: none;
	-webkit-user-select: none;
	-webkit-touch-callout: none;
	touch-action: manipulation;
}
.pv-ss-cell.filled { background: color-mix(in oklch, var(--slot) 34%, transparent); color: var(--c-text); font-weight: 700; box-shadow: none; }
.pv-ss-cell.brush { box-shadow: inset 0 0 0 2px color-mix(in oklch, var(--slot), var(--c-text) 25%); }
.pv-ss-cell sub { font-size: var(--fs-1); vertical-align: baseline; opacity: .8; }
.pv-ss-cells.off .pv-ss-cell.filled { opacity: .7; }
.pv-ss-cells .pv-ss-cell.now,
.theme-sunrise .pv-ss-cell.now { background: var(--slot); color: var(--slot-ink); box-shadow: inset 0 0 0 2px var(--c-led); opacity: 1; }
.pv-ss-cell:active { transform: translateY(1px); }
.pv-ss-how { margin: 0; font-size: var(--fs-2); color: var(--c-muted); }
.theme-sunrise .pv-ss-cell { background: color-mix(in oklch, var(--c-text) 4%, transparent); }
.theme-sunrise .pv-ss-cell.filled { background: color-mix(in oklch, var(--slot) 34%, transparent); }
.pv-chain .pv-cells i { height: 21px; display: flex; align-items: baseline; justify-content: center; line-height: 21px; font-size: var(--fs-1); }
.pv-chain .pv-cells i sub { font-size: 8px; vertical-align: baseline; opacity: .75; }

/* Short of room along the bottom (a tablet, under about 1340 px since item 99's wide Play): the
   patterns lose their caption and tempo and swing their room, then Roll a song its words, then the
   patterns' keys are thinner, so the song's cells stay readable (16 px or more, with a few to spare:
   CI's Chromium sets the words a little wider) */
@media (orientation: landscape) {
	@container pv-foot (max-width: 1400px) {
		.pv-slots .pv-cap { display: none; }
		.pv-num { grid-template-columns: 38px auto 38px; }
		.pv-transport .ls { --ls-side: 50px; }
	}
	/* − and + stay 48 px or more tall. Tempo's and swing's words are about 40 px: 44 still keeps
	   "300" and "Swing" from moving */
	@container pv-foot (max-width: 1230px) {
		.pv-num { grid-template-columns: 27px auto 27px; }
		.pv-num :is(.pv-tempo-num, .pv-swing-num) { min-width: 44px; }
		.pv-transport .ls { --ls-side: 46px; }
		.pv-slots { gap: 3px; padding: 0 6px; }
		.pv-slot { width: 34px; }
		.pv-chain { padding: 0 var(--sp-1); }
		.pv-chain .pv-cells { gap: 2px; }
	}
	@container pv-foot (max-width: 1110px) {
		.pv-sw { display: none; }
		.pv-song { padding: 0 var(--sp-2); }
	}
	@container pv-foot (max-width: 1010px) {
		.pv-slots { gap: 2px; }
		.pv-slot { width: 30px; }
		.pv-transport .ls { --ls-side: 44px; --ls-bars: none; }
	}
	@container pv-foot (max-width: 960px) {
		.pv-play { width: 176px; }
	}
	@container pv-foot (max-width: 940px) {
		.pv-play { width: 132px; }
	}
}
/* Narrower still: the transport's gaps smaller, for the same cells */
@media (orientation: landscape) and (max-width: 1300px) {
	.pv-transport { gap: var(--sp-2); }
}
@media (orientation: landscape) and (max-width: 1040px) {
	.pv-transport { padding: var(--sp-2); }
}

/* Upright: stacked. The top bar in two rows (the tabs under), the machines in a row over the
   pages, the pads over the machine's column, its four knobs in a row */
@media (orientation: portrait) {
	.pv {
		--knob: 64px;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto auto minmax(0, 1fr) auto;
		grid-template-areas: "top" "rack" "pages" "foot";
	}
	.pv .pl-top { flex-wrap: wrap; row-gap: var(--sp-2); }
	.pv .pl-tabs { order: 5; flex: 1 1 100%; }
	.pv .pl-scope,
	.pv .pl-minipads { margin-right: auto; }
	/* The cards 136 px tall (98 before their pictures), so the pads keep most of their height */
	.pv-rack { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 136px; }
	.pv .pl-play {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) repeat(3, var(--row));
		grid-template-areas: "pads pads" "sound macros" "pattern macros" "time macros";
	}
	/* The instrument's own box: a row across, under the pads */
	.pv .pl-play.has-box {
		--knob: 72px;
		grid-template-rows: minmax(0, 1fr) auto repeat(3, var(--row));
		grid-template-areas: "pads pads" "waves waves" "sound macros" "pattern macros" "time macros";
	}
	.pv-transport { flex-wrap: wrap; }
	.pv-chain { flex: 1 1 0; }
	/* Play, Loop | Song, Roll a song, tempo and swing on one line, the patterns and the song under
	   them (item 92) */
	.pv-transport { column-gap: var(--sp-2); }
	/* (Play takes the room its line has, up to a card's width) */
	.pv-play { flex: 1 1 198px; width: auto; max-width: 198px; }
	@container pv-foot (max-width: 800px) {
		.pv-play { flex-basis: 100px; }
		.pv-num { grid-template-columns: 34px auto 34px; }
		.pv-num :is(.pv-tempo-num, .pv-swing-num) { min-width: 44px; }
		.pv-transport .ls { --ls-side: 50px; }
	}
	@container pv-foot (max-width: 640px) {
		.pv-num { grid-template-columns: 30px auto 30px; }
		.pv-transport .ls { --ls-side: 44px; --ls-bars: none; }
	}
	/* A small tablet upright (under 640 px across): Roll a song its die; the six patterns' keys
	   30 px (item 70), as along a short bottom */
	@container pv-foot (max-width: 640px) {
		.pv-sw { display: none; }
		.pv-song { padding: 0 var(--sp-2); }
		.pv-slots { gap: 2px; }
		.pv-slot { width: 30px; }
		.pv-slots .pv-cap { display: none; }
	}
}
/* A size cap on wide screens (item 60, option A of two, the maintainer's 4c: "the entire app
   stretches across it, making everything huge"): from 1440 × 960 the frame stops growing (top
   bar, machines, pages and transport together) and sits in the middle, the theme's page around
   it. Under that nothing changes (a tablet, a laptop). Upright, from 1100 × 1440 */
@media (orientation: landscape) and (min-width: 1440px) {
	.pv { padding: max(var(--sp-3), calc((100vh - 960px) / 2)) max(var(--sp-4), calc((100vw - 1440px) / 2)); }
}
@media (orientation: portrait) and (min-height: 1440px) {
	.pv { padding: max(var(--sp-3), calc((100vh - 1440px) / 2)) max(var(--sp-4), calc((100vw - 1100px) / 2)); }
}
/* Upright and under 1100 px tall: smaller knobs and lower keys, so the pads keep a finger's height
   (until item 97 the Synth's four were left out here) */
@media (orientation: portrait) and (max-height: 1099.98px) {
	.pv .pl-play.has-box { --knob: 56px; --row: 48px; }
	.pv .pl-play .pl-mv { font-size: var(--fs-2); white-space: nowrap; }
}
@media (orientation: portrait) and (max-width: 699.98px) {
	.pv .pl-play.has-box { --row: 44px; }
	.pv .pl-dmacros > :last-child { --touch: 40px; }
}
</style>
