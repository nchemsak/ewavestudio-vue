<!-- src/components/SettingsMenu.vue -->
<!-- The top bar's gear (PR 92, option A of three mockups): it opens Theme and MIDI, which were in
     a row above the frame, and since item 98 Extras (the guitar helper's switch). An LED on the gear shows a MIDI controller is chosen. Under 576 px,
     where the logo (the link back to the main site) is hidden, the panel has that link instead.
     The panel stays mounted while closed (v-show): MidiToolbar ends MIDI learn when it's
     unmounted, and learn mode closes the panel so the knobs can be clicked. -->
<template>
    <div class="sm" :class="{ open }" ref="wrap">
        <button type="button" class="sm-btn hw-cap" :class="{ 'hw-down': open }" aria-label="Settings"
            title="Theme, MIDI and extras" aria-haspopup="dialog" :aria-expanded="open ? 'true' : 'false'" @click="open = !open">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                <circle cx="12" cy="12" r="3" />
            </svg>
            <span v-if="midi?.selectedId" class="sm-dot" aria-hidden="true"></span>
        </button>

        <div v-if="open && !learn.state.learning" class="sm-dim" aria-hidden="true" @click="open = false"></div>
        <div v-show="open" ref="panel" class="sm-panel" role="dialog" aria-label="Settings">
            <div class="sm-cap">Theme</div>
            <ThemeToggle />
            <div class="sm-rule"></div>
            <MidiToolbar v-if="midi?.supported" :midi="midi" />
            <template v-else>
                <div class="sm-cap">MIDI Controller</div>
                <div class="sm-note">This browser has no Web MIDI (Chrome and Edge have it).</div>
            </template>
            <!-- Extras: off until someone wants them. The guitar helper (item 98): on, its key is in the top bar. In a small
                 window, whose top bar has no room for one, its switch shows and hides it (item 120: "without the extra
                 step of activating the button and then turning it on") -->
            <div class="sm-rule"></div>
            <div class="sm-cap">Extras</div>
            <div class="sm-extra">
                <span id="sm-guitar">Guitar helper</span>
                <button type="button" role="switch" class="hw-cap hw-led-left sm-on" :aria-checked="(small ? guitarOpen : guitar.on) ? 'true' : 'false'" aria-labelledby="sm-guitar"
                    @click="small ? showGuitar(!guitarOpen) : setGuitar({ on: !guitar.on })">{{ small ? (guitarOpen ? 'Shown' : 'Hidden') : guitar.on ? 'On' : 'Off' }}</button>
            </div>
            <div class="sm-note">{{ guitar.on && !small ? 'The guitar in the top bar opens it.' : 'The song’s chords, and where your fingers go.' }}</div>
            <!-- Under 576 px, where the logo and the top bar's "?" key are hidden: the way back to
                 the main site, and the About panel (item 56) -->
            <div class="sm-home">
                <div class="sm-rule"></div>
                <button type="button" class="sm-link sm-about" @click="open = false; emit('about')">About and help</button>
                <a class="sm-link" href="/" :target="pwa.state.standalone ? '_blank' : undefined"
                    :rel="pwa.state.standalone ? 'noopener' : undefined">Return to Ephemeral Wave</a>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue';
import ThemeToggle from './ThemeToggle.vue';
import type { MidiInput } from '../composables/useMidiInput';
import { useMidiLearn } from '../composables/useMidiLearn';
import { usePwa } from '../composables/usePwa';
import { useLayer } from '../composables/useLayer';
import { guitar, setGuitar } from '../composables/useGuitar';

// (a chunk of its own, fetched at start: the panel is closed then)
const MidiToolbar = defineAsyncComponent(() => import('./MidiToolbar.vue'));
defineProps<{ midi?: MidiInput; small?: boolean; guitarOpen?: boolean }>();
const emit = defineEmits<{ about: []; guitar: [show: boolean] }>();

const pwa = usePwa();
const open = ref(false);
const wrap = ref<HTMLElement | null>(null);
const panel = ref<HTMLElement | null>(null);

// Learn mode works on the knobs under the panel: close it
const learn = useMidiLearn();
watch(() => learn.state.learning, (on) => { if (on) open.value = false; });

// (shown, it's what's wanted in sight: the panel goes)
function showGuitar(show: boolean) {
    if (show) { setGuitar({ on: true }); open.value = false; }
    emit('guitar', show);
}

// A click outside or Esc closes it; the keyboard goes in, and back to the gear (useLayer.ts)
useLayer(open, () => panel.value, () => { open.value = false; });
function onDown(e: Event) {
    if (open.value && wrap.value && !wrap.value.contains(e.target as Node)) open.value = false;
}
onMounted(() => document.addEventListener('pointerdown', onDown, true));
onUnmounted(() => document.removeEventListener('pointerdown', onDown, true));
</script>

<style scoped>
.sm {
    position: relative;
    display: inline-flex;
}

/* A cap (_hardware.scss), as tall as Undo and Redo */
.sm-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: .35rem .45rem;
    border-radius: .5rem;
    border: 1px solid transparent;
}

.sm-btn svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
}

/* A controller is chosen: the LEDs' colour */
.sm-dot {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--hw-led, #7dffb2);
    box-shadow: 0 0 6px var(--hw-led, #7dffb2);
}

/* The page behind it, dark, under the key that opened it, as behind the File menu (item 116); a click on it closes it.
   Not during MIDI learn, when the knobs behind it are what's clicked */
.sm-dim {
    position: fixed;
    inset: 0;
    z-index: 1001;
    background: rgb(5 4 6 / .62);
}

.sm.open > .sm-btn { z-index: 1002; }

.sm-panel {
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 1002;
    width: 268px;
    max-width: calc(100vw - 24px);
    padding: 12px;
    border: 1px solid var(--pt-hairline, #2b2f3b);
    border-radius: .5rem;
    background: var(--pt-panel, #171a21);
    color: var(--pt-text);
    box-shadow: 0 8px 24px rgb(0 0 0 / 35%);
    text-align: left;
}

/* Captions: Theme, and MidiToolbar's "MIDI Controller" (which it hides in narrow windows when
   it stands in a row; here it has a line of its own) */
.sm-cap,
.sm-panel :deep(.midi-label) {
    display: block;
    flex: 0 0 100%;
    margin-bottom: 8px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .1em;
    text-transform: uppercase;
    text-align: left;
    color: var(--pt-menu-caption, #c7cee0);
    opacity: 1;
}

/* The four themes, two by two (four in a row don't fit the panel's 268 px; the fourth wrapped
   onto a row of its own) */
.sm-panel :deep(.pt-btn-group) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
}

.sm-panel :deep(.midi-toolbar) {
    flex-wrap: wrap;
    gap: 0 8px;
}

.sm-panel :deep(.midi-toolbar > .pt-btn-sm),
.sm-panel :deep(.midi-toolbar > .pt-select-sm) {
    flex: 1 1 0;
    max-width: none;
    min-width: 0;
}

.sm-panel :deep(.midi-toolbar > .midi-learn-btn) {
    flex: 0 0 auto;
}

.sm-rule {
    height: 1px;
    margin: 12px -12px;
    background: var(--pt-hairline, #2b2f3b);
}

/* An extra's name, and its switch */
.sm-extra {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: .85rem;
}

.sm-on {
    gap: 6px;
    min-width: 64px;
    height: 32px;
    padding: 0 10px;
    font: 600 12px/1 var(--pt-font);
}

.sm-extra + .sm-note {
    margin-top: 6px;
}

.sm-note {
    font-size: .8rem;
    opacity: .8;
}

/* The link back to the main site: only where the logo is hidden */
.sm-home {
    display: none;
}

.sm-link {
    color: var(--pt-text);
    font-size: .85rem;
}

/* About and help: a line like the link under it */
.sm-about {
    display: block;
    margin-bottom: 6px;
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    text-decoration: underline;
    cursor: pointer;
}

@media (max-width: 575.98px) {
    .sm-home {
        display: block;
    }

    .sm-panel {
        right: -8px;
    }

    .sm-btn {
        padding: .3rem .35rem;
    }
}
</style>
