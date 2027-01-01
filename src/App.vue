<template>
	<!-- The quick tour's place (QuickTour.vue), over the page but first in it, for the Tab key -->
	<div id="tour"></div>
	<!-- Hidden behind the "Turn your phone" screen, so nothing of it shows or scrolls there -->
	<main v-show="!phoneHint" class="container app-frame">
		<h1 class="visually-hidden">Ephemeral Wave Studio</h1>
		<!-- Theme and MIDI are in the top bar's gear (SettingsMenu.vue) since PR 92; the row above
			 the frame and the "Return to Ephemeral Wave" link under it went (the logo is that link) -->
		<div class="row">
			<div class="col-12">
				<DrumSequencer ref="synth" />
			</div>
		</div>
	</main>
	<PwaNotice />
	<!-- On a phone showing the Full view: always a way back to the phone view -->
	<button v-if="phoneOnPhone && phoneFull" type="button" class="phone-back" @click="setPhoneFull(false)">
		<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2.5" /><circle cx="18" cy="12" r="1" /></svg>
		Phone view
	</button>
	<!-- A phone held upright: the phone layout is made for landscape (usePhoneMode.ts). Its Play plays
		 the app hidden behind it -->
	<PhoneHint v-if="phoneHint" :playing="!!synth?.isPlaying" :can-play="synth?.nothingToPlay === false" @play="synth.play()"
		@full="setPhoneFull(true)" />
	<!-- What just happened, for a screen reader (src/lib/say.ts) -->
	<p class="visually-hidden" role="status" data-said>{{ said }}</p>
</template>

<script setup>
import DrumSequencer from './components/DrumSequencer.vue';
import PwaNotice from './components/PwaNotice.vue';
import PhoneHint from './components/PhoneHint.vue';
import { useTheme } from './composables/useTheme';
import { usePwa } from './composables/usePwa';
import { usePhoneMode } from './composables/usePhoneMode';
import { usePlayView } from './composables/usePlayView';
import { said } from './lib/say';
import { onMounted, ref, watchEffect } from 'vue';
// It has started: the page's words for when it can't go (index.html). They stay if the instrument isn't there
onMounted(() => { if (document.querySelector('.drum-sequencer')) document.getElementById('start')?.remove(); });
useTheme();
// Installing the app and using it offline: registers the service worker (builds only)
usePwa();
// Phone mode and the Play view: the layout covers the page, so the page itself doesn't scroll
const { active: phoneActive, hint: phoneHint, onPhone: phoneOnPhone, full: phoneFull, setFull: setPhoneFull } = usePhoneMode();
// The Play view (usePlayView.ts) covers the page too
const { active: playActive } = usePlayView();
watchEffect(() => document.documentElement.classList.toggle('phone-mode', phoneActive.value || playActive.value || phoneHint.value));
// (its messages sit over its bottom bar: _notices.scss)
watchEffect(() => document.documentElement.classList.toggle('play-view-on', playActive.value));
const synth = ref(null); // (DrumSequencer, for the upright phone's Play)
// The Phone view button showing: the page ends lower (item 74) and the messages sit over it (_notices.scss)
watchEffect(() => document.documentElement.classList.toggle('phone-back-on', phoneOnPhone.value && phoneFull.value));
</script>

<style scoped>
/* The frame fills the window, less a margin, up to 1334 px wide (1320 until item 83's gaps;
   Bootstrap's container steps between 540, 720, 960, 1140 and 1320 px, which left wide empty sides
   at in-between widths) */
.container.app-frame {
	max-width: 1334px;
	padding-left: 16px;
	padding-right: 16px;
}

@media (max-width: 575.98px) {
	.container.app-frame {
		padding-left: 12px;
		padding-right: 12px;
	}
}

/* The frame's own margin above and below (the row above it and the link under it went in PR 92) */
.container.app-frame {
	padding-top: 16px;
	padding-bottom: 16px;
}

/* The Full view in the middle of a window taller than it (item 99); it starts at the top of a shorter one.
   Under 1200 px its cards follow one another down the page, as any page's */
@media (min-width: 1200px) {
	html:not(.phone-mode) .container.app-frame {
		display: grid;
		align-content: safe center;
		min-height: 100vh;
	}
}

/* Over the guitar helper's strip (item 111, GuitarHelper.vue) the whole page can still be scrolled into sight */
html.gh-docked .container.app-frame {
	padding-bottom: calc(16px + var(--dock));
}

/* With the Phone view button over the page's corner, room under the frame, so the last cards
   scroll clear of it (item 74, note 1b) */
html.phone-back-on .container.app-frame {
	padding-bottom: calc(max(12px, env(safe-area-inset-bottom, 0px)) + 72px + var(--dock, 0px));
}

.phone-back {
	/* Above everything (the desktop's pad numbers sit at z-index 1000), and in the accent, so it
	   stands out from the page under it */
	position: fixed;
	z-index: 2500;
	right: max(12px, env(safe-area-inset-right, 0px));
	bottom: calc(max(12px, env(safe-area-inset-bottom, 0px)) + var(--dock, 0px));
	display: inline-flex;
	align-items: center;
	gap: 8px;
	padding: 11px 18px 11px 14px;
	border: 2px solid rgba(255, 255, 255, .85);
	border-radius: 999px;
	color: #fff;
	font: 700 14px/1 var(--pt-font);
	letter-spacing: .04em;
	background: linear-gradient(135deg, hsl(var(--pt-accent) 78% 56%), hsl(var(--pt-accent-2) 82% 44%));
	box-shadow: 0 8px 22px rgba(0, 0, 0, .55), 0 0 18px hsl(var(--pt-accent) 90% 60% / .55);
}

.phone-back svg {
	width: 20px;
	height: 20px;
	fill: none;
	stroke: currentColor;
	stroke-width: 2;
}
</style>
