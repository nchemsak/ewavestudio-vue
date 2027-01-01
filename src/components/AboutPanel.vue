<!-- src/components/AboutPanel.vue -->
<!-- The About panel (item 56, option A of three mockups: "the manual"; B was a card under the
     gear, C a back plate). What the app is, the quick tour's five steps with its Show me (item 57),
     the keys and the privacy note, an index down the side, a page beside it; Send feedback and
     Support always in view at its foot.
     It opens from the top bar's "?" key, or the ☰ menu's About & help (the Play view, phone
     mode), where it fills the screen (`compact`). Feedback's address and Support's link are in
     src/lib/about.ts; each shows once it's set. docs/conventions.md, "The About panel". -->
<template>
    <Teleport to="body">
        <div v-if="open" class="ab" :class="{ 'ab-compact': compact, 'ab-full': compact && phone, 'ab-over': compact && !phone }">
            <div class="ab-scrim" @click="close"></div>
            <section ref="sheet" class="ab-sheet" role="dialog" aria-modal="true" aria-labelledby="ab-title" tabindex="-1">
                <header class="ab-head">
                    <AppLogo class="ab-logo" />
                    <h2 id="ab-title" class="ab-title">Ephemeral Wave Studio</h2>
                    <button type="button" class="hw-cap ab-x" aria-label="Close" @click="close">✕</button>
                </header>
                <div class="ab-body">
                    <div class="ab-index" role="tablist" aria-label="About" aria-orientation="vertical" @keydown="onTabKey">
                        <button v-for="p in pages" :key="p.id" :id="`ab-tab-${p.id}`" type="button" role="tab"
                            class="hw-cap hw-led-left ab-tab" :class="{ 'hw-down': page === p.id }"
                            :aria-selected="page === p.id" :aria-controls="`ab-page-${p.id}`" :tabindex="page === p.id ? 0 : -1"
                            @click="choose(p.id)">{{ p.label }}</button>
                    </div>
                    <div :id="`ab-page-${page}`" class="ab-page" role="tabpanel" :aria-labelledby="`ab-tab-${page}`" tabindex="0">
                        <template v-if="page === 'about'">
                            <p class="ab-lede">A percussion synthesizer and step sequencer that runs in your browser.</p>
                            <p>Four instruments play one 16-step pattern together: <b>Synth</b>, <b>Bass</b>, <b>Drums</b> and
                                <b>Drift</b>. Shape each sound with short envelopes on its pitch, filter and level, string
                                patterns into a song of up to 128 bars, and export it as audio, stems or MIDI.</p>
                            <p>It’s free and needs no account. Your projects stay in this browser, and once it has loaded
                                it works offline too.</p>
                            <p>The drummer’s recorded drums are <b>Virtuosity Drums</b>, played by Austin McMahon and given to
                                everyone (CC0).</p>
                        </template>
                        <template v-else-if="page === 'start'">
                            <div class="ab-tour">
                                <button type="button" class="hw-cap ab-key" aria-label="Show me the quick tour" @click="emit('tour')">Show me</button>
                                <span>The quick tour lights these one at a time.</span>
                            </div>
                            <ol class="ab-steps">
                                <li v-for="s in FIRST" :key="s.id"><b>{{ s.title }}</b><span>{{ steps[s.id] }}</span></li>
                            </ol>
                            <p class="ab-more">Then four more: {{ MORE.map((s) => s.title.toLowerCase().replace(/ b$/, ' B')).join(', ') }}.</p>
                        </template>
                        <dl v-else-if="page === 'keys'" class="ab-keys">
                            <template v-for="k in keys" :key="k.what">
                                <dt><kbd v-for="c in k.keys" :key="c">{{ c }}</kbd></dt>
                                <dd>{{ k.what }}</dd>
                            </template>
                        </dl>
                        <template v-else>
                            <p class="ab-lede">No cookies, no account, no ads.</p>
                            <p v-for="(t, i) in PRIVACY" :key="i">{{ t }}</p>
                        </template>
                    </div>
                </div>
                <footer class="ab-foot">
                    <button v-if="FEEDBACK_EMAIL" type="button" class="hw-cap ab-key" :class="{ 'hw-down': mail }"
                        :aria-expanded="mail" aria-controls="ab-mail" @click="toggleMail">✉ Send feedback</button>
                    <a v-if="SUPPORT_URL" class="hw-cap ab-key ab-kofi" :href="SUPPORT_URL" target="_blank" rel="noopener"
                        @click="count('about/support')">♥ Support on Ko-fi</a>
                    <span class="ab-ver">{{ VERSION }}</span>
                </footer>
                <div v-if="mail && FEEDBACK_EMAIL" id="ab-mail" class="ab-mail">
                    Write to <a :href="`mailto:${FEEDBACK_EMAIL}`">{{ FEEDBACK_EMAIL }}</a>
                    <button type="button" class="hw-cap ab-copy" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
                </div>
            </section>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { count } from '../lib/analytics';
import { FEEDBACK_EMAIL, SUPPORT_URL, VERSION } from '../lib/about';
import { TOUR_STEPS, type TourStepId } from '../lib/tour';
import { useLayer } from '../composables/useLayer';
import AppLogo from './AppLogo.vue';

// `compact`: the whole screen (the Play view, phone mode); `phone`: phone mode, which has no
// keyboard (no Keys page)
const props = defineProps<{ open: boolean; compact?: boolean; phone?: boolean }>();
const emit = defineEmits<{ close: []; tour: [] }>();

type PageId = 'about' | 'start' | 'keys' | 'privacy';
const pages = computed(() => [
    { id: 'about' as const, label: 'About' },
    { id: 'start' as const, label: 'Start here' },
    ...(props.phone ? [] : [{ id: 'keys' as const, label: 'Keys' }]),
    { id: 'privacy' as const, label: 'Privacy' },
]);
const page = ref<PageId>('about');

// The quick tour's first five steps, with a little more to each (a line each, or the sheet has to scroll),
// then the names of its four more
const FIRST = TOUR_STEPS.filter((s) => !s.more), MORE = TOUR_STEPS.filter((s) => s.more);
const steps = computed((): Partial<Record<TourStepId, string>> => ({
    play: props.compact ? 'Press it again to stop.' : 'or the Space bar. Press it again to stop.',
    pad: 'Lit pads play, 1 to 16. Tap one again to turn it off.',
    drums: 'Each instrument has its own pads, sounds and knobs.',
    song: 'One press makes a whole new song. Undo takes it back.',
    keep: props.compact ? 'Save, share and export are in the ☰ menu.' : 'Save, share and export are in File.',
}));

// ⌘ on a Mac, an iPad or an iPhone; Ctrl elsewhere
const MOD = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
// The keys most people want (item 67: Shift written as a word; Redo as each system's own habit,
// ⌘ Shift Z on a Mac, Ctrl Y elsewhere, though both work everywhere; Shift-click on a pattern and
// the pads' arrow keys still work, left out as more than a newcomer needs)
const keys = [
    { keys: ['Space'], what: 'Play and stop' },
    { keys: ['Enter'], what: 'Presses the key with the ring round it' },
    { keys: ['Arrows'], what: 'Along the pads, or turn a knob' },
    { keys: [MOD, 'Z'], what: 'Undo' },
    { keys: MOD === '⌘' ? [MOD, 'Shift', 'Z'] : [MOD, 'Y'], what: 'Redo' },
    { keys: [MOD, 'S'], what: 'Save' },
    { keys: ['Esc'], what: 'Closes a menu, or this panel' },
];

const PRIVACY = [
    'Your songs, settings and recordings stay in this browser, and so does the safety copy of a song you haven’t saved yet.',
    // (Safari's rule: docs/projects.md, "Saved in this browser only")
    'Clearing the browser’s data deletes them, and another browser has its own. Safari, and every browser on an iPhone or iPad, also deletes them after seven days of use without a visit here, unless you opened the app from the Home Screen, where it keeps its own. Back up every song, under Song files in the File menu, makes a copy, and Open a song file brings it back, here or in any other browser.',
    'A share link carries the song in the link itself, after the #, which a browser never sends to a server.',
    'A cookieless counter, GoatCounter, counts visits and which features get used, such as “pressed Play” or “exported stems”: the page, the site you came from, the browser, the screen size and the country. It stores no IP address and never sees what you make.',
    'To count a return visit, this browser keeps the day of your last visit and sends only “back within a week” or “within a month”.',
    'The microphone is used only while you record a sound, and the recording stays in this browser. The website’s host keeps the usual server logs.',
];

const sheet = ref<HTMLElement | null>(null);
const mail = ref(false);
const copied = ref(false);

// Each time it opens: the first page
watch(() => props.open, (isOpen) => {
    if (!isOpen) return;
    page.value = 'about';
    mail.value = false;
    copied.value = false;
    count('about/open');
}, { immediate: true });
// The focus goes in, and back where it was once it closes (useLayer.ts)
useLayer(() => props.open, () => sheet.value, close);

function close() {
    emit('close');
}

function choose(id: PageId) {
    page.value = id;
    if (id !== 'about') count(`about/${id}`);
}

// The index: Up/Down (and Left/Right), Home/End move between its pages
function onTabKey(e: KeyboardEvent) {
    const ids = pages.value.map((p) => p.id);
    const i = ids.indexOf(page.value);
    const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % ids.length
        : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (i - 1 + ids.length) % ids.length
            : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    choose(ids[next]);
    nextTick(() => document.getElementById(`ab-tab-${ids[next]}`)?.focus());
}

function toggleMail() {
    mail.value = !mail.value;
    if (mail.value) count('about/feedback');
}

async function copy() {
    try {
        await navigator.clipboard.writeText(FEEDBACK_EMAIL);
        copied.value = true;
        setTimeout(() => (copied.value = false), 1500);
    } catch { /* the address is there to read */ }
}
</script>

<style scoped>
/* One cell the size of the window (less its margin), so the sheet never grows past it */
.ab { position: fixed; inset: 0; z-index: 1200; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); place-items: center; padding: 16px; }
.ab-scrim { position: absolute; inset: 0; background: rgb(8 4 16 / 0.55); }
.theme-sunrise .ab-scrim { background: rgb(43 37 65 / 0.35); }

.ab-sheet {
    position: relative;
    width: min(720px, 100%);
    height: min(470px, 100%);
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: 12px;
    padding: 16px 18px 14px;
    color: var(--pt-text);
    background: var(--pt-panel);
    border: 1px solid var(--pt-hairline);
    border-radius: var(--pt-radius, 14px);
    box-shadow: 0 18px 50px rgb(0 0 0 / 0.45);
    font-size: 13px;
    line-height: 1.5;
    outline: none;
}

.ab-head { display: flex; align-items: center; gap: 10px; }
.ab-logo { --logo-size: 28px; }
.ab-title { flex: 1; margin: 0; font-weight: 700; font-size: 15px; letter-spacing: 0.02em; color: var(--pt-text-strong, var(--pt-text)); }
.ab-x { width: 30px; height: 28px; padding: 0; border-radius: 8px; font: inherit; }
.ab-lede { font-size: 15px; font-weight: 600; margin: 0 0 10px; color: var(--pt-text-strong, var(--pt-text)); }
.ab-page p { margin: 0 0 10px; }

.ab-body { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 18px; min-height: 0; }
.ab-index { display: grid; align-content: start; gap: 6px; }
.ab-tab { height: 34px; justify-content: flex-start; padding: 0 12px; border-radius: 10px; font: inherit; text-align: left; white-space: nowrap; }
.ab-page { overflow: auto; padding: 14px 16px; border-radius: 12px; background: var(--pt-inset); box-shadow: inset 0 0 0 1px var(--pt-hairline); outline: none; }
.ab-page:focus-visible { box-shadow: inset 0 0 0 2px hsl(var(--pt-accent) 84% 64%); }

.ab-tour { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.ab-steps { list-style: none; padding: 0; margin: 0; counter-reset: s; display: grid; gap: 8px; }
.ab-steps li { counter-increment: s; position: relative; padding-left: 34px; display: grid; }
.ab-steps li::before { content: counter(s); position: absolute; left: 0; top: 0; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; font-size: 12px; background: var(--hw-led); color: #0b2018; }
.theme-sunrise .ab-steps li::before { color: #fff; }
.ab-steps li span { color: var(--pt-text-dim, var(--pt-muted)); }
.ab-page .ab-more { margin: 9px 0 0; color: var(--pt-text-dim, var(--pt-muted)); }

.ab-keys { display: grid; grid-template-columns: auto 1fr; gap: 8px 14px; margin: 0; align-items: center; }
.ab-keys dt { white-space: nowrap; }
.ab-keys dd { margin: 0; color: var(--pt-text-dim, var(--pt-muted)); }
/* Bootstrap's reboot makes a kbd's text white: here it's the panel's */
kbd { color: inherit; display: inline-block; min-width: 22px; padding: 1px 6px; margin-right: 3px; border-radius: 5px; font: inherit; font-size: 11px; text-align: center; background: var(--pt-panel); box-shadow: inset 0 -1px 0 var(--pt-hairline), 0 0 0 1px var(--pt-hairline); }

.ab-foot { display: flex; align-items: center; gap: 10px; }
.ab-key { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px; padding: 0 14px; border-radius: 10px; font: inherit; font-weight: 600; text-decoration: none; white-space: nowrap; color: var(--cap-ink, var(--pt-text)); }
.ab-kofi { color: hsl(var(--pt-accent) 85% 72%); }
.theme-sunrise .ab-kofi { color: hsl(var(--pt-accent) 70% 42%); }
.ab-ver { margin-left: auto; font-size: 10.5px; color: var(--pt-muted); }
.ab-mail { position: absolute; left: 18px; bottom: 58px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border-radius: 10px; background: var(--pt-inset); box-shadow: 0 0 0 1px var(--pt-hairline), 0 8px 24px rgb(0 0 0 / 0.3); font-size: 12.5px; }
.ab-mail a { color: inherit; font-weight: 700; }
.ab-copy { height: 24px; padding: 0 10px; border-radius: 7px; font: inherit; font-size: 12px; }

/* A narrow window: the index two by two along the top, the foot's keys wrapping */
@media (max-width: 560px) {
    .ab-body { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); gap: 10px; }
    .ab-index { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .ab-foot { flex-wrap: wrap; }
    .ab-mail { left: 12px; right: 12px; bottom: auto; top: 54px; }
}

/* Phone mode's sheet: the whole screen */
.ab-full { padding: 0; place-items: stretch; }
.ab-full .ab-sheet { width: 100%; height: 100%; border: 0; border-radius: 0; }
/* The Simple view's: a sheet over the app, dimmed behind it, with the ☰ menu's lilac edge
   (_playView.scss), as big as what it says needs (item 92: until then the whole screen, on a wide
   monitor 1920 × 1080 for two paragraphs) */
.ab-over { padding: 24px; }
.ab-over .ab-scrim { background: rgb(24 14 44 / .58); }
.ab-over .ab-sheet { width: min(860px, 100%); height: min(580px, 100%); border: 0; border-radius: 18px; box-shadow: 0 0 0 4px #9a86d0, 0 0 0 5px #6f5ca8, 0 18px 50px rgb(0 0 0 / .45); }
.ab-compact .ab-body { grid-template-columns: 120px minmax(0, 1fr); gap: 12px; }
/* A phone held sideways: tighter all round, so nothing scrolls but the page beside the index */
@media (max-height: 420px) {
    .ab-compact .ab-sheet { padding: 10px 14px; gap: 8px; }
    .ab-compact .ab-page { padding: 10px 12px; }
    .ab-compact .ab-tab, .ab-compact .ab-key { height: 32px; }
    .ab-compact .ab-mail { bottom: 48px; }
}
/* A tablet: the type a step larger, the keys a finger's size */
@media (min-width: 1000px) and (min-height: 600px) {
    .ab-compact .ab-sheet { font-size: 15px; padding: 22px 28px; }
    .ab-compact .ab-title { font-size: 20px; }
    .ab-compact .ab-logo { --logo-size: 40px; }
    .ab-compact .ab-lede { font-size: 19px; }
    .ab-compact .ab-ver { font-size: 13.5px; }
    .ab-compact .ab-key, .ab-compact .ab-tab { height: 48px; font-size: 15px; }
    .ab-compact .ab-key { padding: 0 20px; }
    .ab-compact .ab-x { width: 44px; height: 40px; }
    .ab-compact .ab-body { grid-template-columns: 200px minmax(0, 1fr); }
    .ab-compact .ab-mail { bottom: 78px; left: 28px; }
    .ab-compact kbd { font-size: 13px; }
}
</style>
