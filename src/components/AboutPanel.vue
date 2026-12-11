<!-- src/components/AboutPanel.vue -->
<!-- MOCK56: item 56's About panel, three candidates behind ?mock56=a|b|c (the launch kit: what
     the app is, first steps, shortcuts, Send feedback, Support, the privacy note). `compact` is
     the Play view's and phone mode's whole-screen sheet. -->
<template>
    <div v-if="open" class="ab" :class="[`ab-${variant}`, { 'ab-compact': compact }]" @keydown.escape="emit('close')">
        <div v-if="variant !== 'b' || compact" class="ab-scrim" @click="emit('close')"></div>

        <!-- A: the manual. An index down the side, a page beside it, feedback and support always in view -->
        <section v-if="variant === 'a'" class="ab-sheet" role="dialog" aria-label="About Ephemeral Wave Studio">
            <header class="ab-head">
                <span class="ab-title">Ephemeral Wave Studio</span>
                <button type="button" class="hw-cap hw-cap-sm ab-x" aria-label="Close" @click="emit('close')">✕</button>
            </header>
            <div class="ab-body">
                <nav class="ab-index" role="tablist" aria-label="About">
                    <button v-for="p in PAGES_A" :key="p.id" type="button" role="tab" class="hw-cap hw-led-left ab-tab"
                        :class="{ 'hw-down': page === p.id }" :aria-selected="page === p.id" @click="page = p.id">{{ p.label }}</button>
                </nav>
                <div class="ab-page">
                    <template v-if="page === 'about'">
                        <p class="ab-lede">A percussion synthesizer and step sequencer that runs in your browser.</p>
                        <p>Four machines play one 16-step pattern together: <b>Synth</b>, <b>Bass</b>, <b>Drums</b> and <b>Drift</b>. Shape each sound with short envelopes, string patterns into a song of up to 128 bars, and export it as audio, stems or MIDI.</p>
                        <ul class="ab-facts">
                            <li>Free, with no account</li>
                            <li>Projects stay in this browser</li>
                            <li>Works offline once it has loaded</li>
                        </ul>
                    </template>
                    <template v-else-if="page === 'start'">
                        <ol class="ab-steps">
                            <li v-for="s in STEPS" :key="s.n"><b>{{ s.title }}</b><span>{{ s.text }}</span></li>
                        </ol>
                    </template>
                    <template v-else-if="page === 'keys'">
                        <dl class="ab-keys">
                            <template v-for="k in KEYS" :key="k.keys"><dt><kbd v-for="c in k.keys.split(' ')" :key="c">{{ c }}</kbd></dt><dd>{{ k.what }}</dd></template>
                        </dl>
                    </template>
                    <template v-else>
                        <p class="ab-lede">No cookies, no account, no ads.</p>
                        <p v-for="(t, i) in PRIVACY" :key="i">{{ t }}</p>
                    </template>
                </div>
            </div>
            <footer class="ab-foot">
                <button type="button" class="hw-cap ab-key" @click="mail = !mail">✉ Send feedback</button>
                <a class="hw-cap ab-key ab-kofi" :href="KOFI" target="_blank" rel="noopener">♥ Support on Ko-fi</a>
                <span class="ab-ver">{{ VERSION }}</span>
            </footer>
            <div v-if="mail" class="ab-mail" role="status">Write to <b>{{ EMAIL }}</b> <button type="button" class="hw-cap hw-cap-sm" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button></div>
        </section>

        <!-- B: one card from the gear, everything on one page -->
        <section v-else-if="variant === 'b'" class="ab-card" role="dialog" aria-label="About Ephemeral Wave Studio">
            <header class="ab-head">
                <span class="ab-title">Ephemeral Wave Studio</span>
                <button type="button" class="hw-cap hw-cap-sm ab-x" aria-label="Close" @click="emit('close')">✕</button>
            </header>
            <p class="ab-lede">A percussion synthesizer and step sequencer in your browser: four machines, one 16-step pattern. Free, no account.</p>
            <div class="ab-cap">Start here</div>
            <ol class="ab-steps ab-steps-row">
                <li v-for="s in STEPS" :key="s.n"><b>{{ s.title }}</b><span>{{ s.short }}</span></li>
            </ol>
            <div class="ab-pair">
                <button type="button" class="hw-cap ab-key" @click="mail = !mail">✉ Send feedback</button>
                <a class="hw-cap ab-key ab-kofi" :href="KOFI" target="_blank" rel="noopener">♥ Support</a>
            </div>
            <div v-if="mail" class="ab-mail" role="status">Write to <b>{{ EMAIL }}</b> <button type="button" class="hw-cap hw-cap-sm" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button></div>
            <details class="ab-more">
                <summary>Keyboard shortcuts</summary>
                <dl class="ab-keys">
                    <template v-for="k in KEYS" :key="k.keys"><dt><kbd v-for="c in k.keys.split(' ')" :key="c">{{ c }}</kbd></dt><dd>{{ k.what }}</dd></template>
                </dl>
            </details>
            <div class="ab-cap">Privacy</div>
            <p class="ab-small">{{ PRIVACY_SHORT }}</p>
            <p class="ab-ver">{{ VERSION }}</p>
        </section>

        <!-- C: the back of the box. A back plate with its label, three keys to start, two big keys -->
        <section v-else class="ab-plate" role="dialog" aria-label="About Ephemeral Wave Studio">
            <i class="ab-screw" v-for="n in 4" :key="n" :class="`s${n}`" aria-hidden="true"></i>
            <header class="ab-head">
                <span class="ab-title">EPHEMERAL WAVE STUDIO <small>MODEL 2</small></span>
                <button type="button" class="hw-cap hw-cap-sm ab-x" aria-label="Close" @click="emit('close')">✕</button>
            </header>
            <div class="ab-spec">
                <span>4 machines</span><span>16 steps</span><span>4 pedals</span><span>128-bar songs</span><span>offline</span><span>no account</span>
            </div>
            <div class="ab-grid">
                <div class="ab-start">
                    <div class="ab-cap">Start here</div>
                    <div class="ab-start-keys">
                        <div v-for="s in STEPS" :key="s.n" class="ab-sk"><span class="ab-num">{{ s.n }}</span><b>{{ s.title }}</b><small>{{ s.short }}</small></div>
                    </div>
                    <div class="ab-cap">Keys</div>
                    <div class="ab-legend">
                        <span v-for="k in KEYS.slice(0, 4)" :key="k.keys"><kbd v-for="c in k.keys.split(' ')" :key="c">{{ c }}</kbd> {{ k.what }}</span>
                    </div>
                </div>
                <div class="ab-side">
                    <button type="button" class="hw-cap ab-big" @click="mail = !mail"><span>✉</span>Send feedback</button>
                    <a class="hw-cap ab-big ab-kofi" :href="KOFI" target="_blank" rel="noopener"><span>♥</span>Support on Ko-fi</a>
                    <div v-if="mail" class="ab-mail" role="status"><b>{{ EMAIL }}</b> <button type="button" class="hw-cap hw-cap-sm" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button></div>
                </div>
            </div>
            <div class="ab-label">
                <b>PRIVACY</b>
                <span>No cookies · no account · no ads</span>
                <small>{{ PRIVACY_SHORT }}</small>
            </div>
            <p class="ab-ver">{{ VERSION }} · Type: Recursive (SIL OFL) · ephemeralwave.com</p>
        </section>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{ open: boolean; variant: 'a' | 'b' | 'c'; compact?: boolean }>();
const emit = defineEmits<{ close: [] }>();

// Placeholders until the maintainer's accounts exist
const EMAIL = 'hello@ephemeralwave.com';
const KOFI = 'https://ko-fi.com/';
const VERSION = 'Version 2 · December 2026';

const PAGES_A = [
    { id: 'about', label: 'About' },
    { id: 'start', label: 'Start here' },
    { id: 'keys', label: 'Keys' },
    { id: 'privacy', label: 'Privacy' },
] as const;
const page = ref<(typeof PAGES_A)[number]['id']>('about');

const STEPS = [
    { n: 1, title: 'Press Play', short: 'or Space', text: 'or the Space bar. The starter beat plays.' },
    { n: 2, title: 'Roll a song', short: 'the big die', text: 'The big die gives every machine a sound and a pattern, and strings them into a song. Ctrl+Z takes it back.' },
    { n: 3, title: 'Tap a pad', short: 'then shape it', text: 'Tap pads to turn steps on and off, pick a machine on the right, and turn its knobs while it plays.' },
];

const KEYS = [
    { keys: 'Space', what: 'Play / Stop' },
    { keys: 'Ctrl Z', what: 'Undo' },
    { keys: 'Ctrl ⇧ Z', what: 'Redo' },
    { keys: 'Ctrl S', what: 'Save' },
    { keys: '⇧ click', what: 'a pattern A–D: switch at once' },
    { keys: '← →', what: 'move between pads; Enter turns one on' },
];

const PRIVACY = [
    'Your projects, settings and recordings stay in this browser. A share link carries the project inside the link itself; it never reaches our server.',
    'A cookieless counter (GoatCounter) counts visits and which features get used: the page, the browser and screen size, the country. It keeps no IP address and nothing that follows you from visit to visit.',
    'The microphone is used only while you record a sound, and the recording stays in this browser.',
];
const PRIVACY_SHORT = 'Projects and recordings stay in this browser. A cookieless counter (GoatCounter) counts visits and which features get used, with no IP address and nothing that follows you. The microphone listens only while you record.';

const mail = ref(false);
const copied = ref(false);
async function copy() {
    try { await navigator.clipboard.writeText(EMAIL); copied.value = true; setTimeout(() => (copied.value = false), 1500); } catch { /* shown as text anyway */ }
}
void props;
</script>

<style scoped>
.ab { position: fixed; inset: 0; z-index: 1200; display: grid; place-items: center; pointer-events: none; }
.ab > * { pointer-events: auto; }
.ab-scrim { position: absolute; inset: 0; background: rgb(8 4 16 / 0.55); }
.theme-sunrise .ab-scrim { background: rgb(43 37 65 / 0.35); }

.ab-sheet, .ab-card, .ab-plate {
    position: relative;
    color: var(--pt-text);
    background: var(--pt-panel);
    border: 1px solid var(--pt-hairline);
    border-radius: var(--pt-radius, 14px);
    box-shadow: 0 18px 50px rgb(0 0 0 / 0.45);
    font-size: 13px;
    line-height: 1.5;
}

.ab-head { display: flex; align-items: center; gap: 10px; }
.ab-title { flex: 1; font-weight: 700; font-size: 15px; letter-spacing: 0.02em; color: var(--pt-text-strong, var(--pt-text)); }
.ab-title small { font-weight: 400; font-size: 10px; letter-spacing: 0.14em; color: var(--pt-muted); margin-left: 6px; }
.ab-x { width: 26px; height: 24px; padding: 0; }
.ab-lede { font-size: 15px; font-weight: 600; margin: 0 0 10px; color: var(--pt-text-strong, var(--pt-text)); }
.ab p { margin: 0 0 10px; }
.ab-cap { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--pt-muted); margin: 12px 0 6px; }
.ab-small { font-size: 11.5px; color: var(--pt-text-dim, var(--pt-muted)); }
.ab-ver { font-size: 10.5px; color: var(--pt-muted); margin: 0; }
.ab-key { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px; padding: 0 14px; border-radius: 10px; font: inherit; font-weight: 600; text-decoration: none; color: var(--cap-ink, var(--pt-text)); }
.ab-kofi { color: hsl(var(--pt-accent) 85% 72%); }
.theme-sunrise .ab-kofi { color: hsl(var(--pt-accent) 70% 42%); }
.ab-mail { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: var(--pt-inset); font-size: 12.5px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ab-mail .hw-cap-sm { height: 24px; padding: 0 10px; }
kbd { color: inherit; display: inline-block; min-width: 22px; padding: 1px 6px; margin-right: 3px; border-radius: 5px; font: inherit; font-size: 11px; text-align: center; background: var(--pt-inset); box-shadow: inset 0 -1px 0 var(--pt-hairline), 0 0 0 1px var(--pt-hairline); }

.ab-steps { list-style: none; padding: 0; margin: 0; counter-reset: s; display: grid; gap: 10px; }
.ab-steps li { counter-increment: s; position: relative; padding-left: 34px; display: grid; }
.ab-steps li::before { content: counter(s); position: absolute; left: 0; top: 0; width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; font-size: 12px; background: var(--hw-led); color: #0b2018; }
.theme-sunrise .ab-steps li::before { color: #fff; }
.ab-steps li span { color: var(--pt-text-dim, var(--pt-muted)); }

.ab-keys { display: grid; grid-template-columns: auto 1fr; gap: 7px 14px; margin: 0; align-items: center; }
.ab-keys dt { white-space: nowrap; }
.ab-keys dd { margin: 0; color: var(--pt-text-dim, var(--pt-muted)); }

/* A */
.ab-sheet { width: min(720px, calc(100vw - 32px)); height: min(470px, calc(100vh - 32px)); display: grid; grid-template-rows: auto minmax(0, 1fr) auto; padding: 16px 18px 14px; gap: 12px; }
.ab-a .ab-body { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 18px; min-height: 0; }
.ab-index { display: grid; align-content: start; gap: 6px; }
.ab-tab { height: 34px; justify-content: flex-start; padding: 0 12px; border-radius: 10px; font: inherit; text-align: left; }
.ab-page { overflow: auto; padding: 14px 16px; border-radius: 12px; background: var(--pt-inset); box-shadow: inset 0 0 0 1px var(--pt-hairline); }
.ab-facts { margin: 12px 0 0; padding: 0; list-style: none; display: flex; gap: 8px; flex-wrap: wrap; }
.ab-facts li { padding: 4px 10px; border-radius: 20px; font-size: 12px; background: color-mix(in oklab, var(--hw-led) 14%, transparent); color: var(--pt-text); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-led) 45%, transparent); }
.ab-a .ab-foot { display: flex; align-items: center; gap: 10px; }
.ab-a .ab-ver { margin-left: auto; }
.ab-a .ab-mail { position: absolute; left: 18px; bottom: 58px; }

/* B: under the gear */
.ab-b { place-items: start end; padding: 74px max(16px, calc((100vw - 1290px) / 2)) 0 0; }
.ab-card { width: 380px; max-height: calc(100vh - 90px); overflow: auto; padding: 14px 16px 12px; }
.ab-b .ab-head { margin-bottom: 8px; }
.ab-steps-row { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.ab-steps-row li { padding: 30px 8px 8px; border-radius: 10px; background: var(--pt-inset); text-align: center; font-size: 12px; }
.ab-steps-row li::before { left: 50%; top: 6px; transform: translateX(-50%); width: 20px; height: 20px; font-size: 11px; }
.ab-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
.ab-more { margin-top: 10px; }
.ab-more summary { cursor: pointer; font-size: 12px; color: var(--pt-text-dim, var(--pt-muted)); }
.ab-more .ab-keys { margin-top: 8px; font-size: 12px; }

/* C: the back plate */
.ab-plate { width: min(780px, calc(100vw - 32px)); padding: 18px 26px 14px; background:
    linear-gradient(180deg, color-mix(in oklab, var(--pt-panel), #fff 3%), var(--pt-panel)); }
.ab-screw { position: absolute; width: 10px; height: 10px; border-radius: 50%; background: radial-gradient(circle at 40% 35%, #c9c3d6, #6b6480); box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.35); }
.ab-screw::after { content: ''; position: absolute; left: 2px; right: 2px; top: 4px; height: 1.5px; background: rgb(0 0 0 / 0.45); transform: rotate(35deg); }
.s1 { left: 8px; top: 8px; } .s2 { right: 8px; top: 8px; } .s3 { left: 8px; bottom: 8px; } .s4 { right: 8px; bottom: 8px; }
.ab-c .ab-title { font-size: 14px; letter-spacing: 0.16em; }
.ab-spec { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 4px; }
.ab-spec span { padding: 3px 9px; border-radius: 4px; font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; border: 1px solid var(--pt-hairline); color: var(--pt-text-dim, var(--pt-muted)); }
.ab-grid { display: grid; grid-template-columns: minmax(0, 1fr) 210px; gap: 18px; }
.ab-start-keys { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.ab-sk { position: relative; display: grid; gap: 2px; padding: 10px 10px 10px 40px; border-radius: 12px; background: var(--pt-inset); box-shadow: inset 0 0 0 1px var(--pt-hairline); }
.ab-sk small { color: var(--pt-text-dim, var(--pt-muted)); }
.ab-num { position: absolute; left: 10px; top: 12px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; font-size: 12px; background: var(--hw-led); color: #0b2018; }
.theme-sunrise .ab-num { color: #fff; }
.ab-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12px; color: var(--pt-text-dim, var(--pt-muted)); }
.ab-side { display: grid; align-content: start; gap: 10px; padding-top: 28px; }
.ab-big { display: flex; align-items: center; gap: 10px; height: 52px; padding: 0 16px; border-radius: 14px; font: inherit; font-size: 14px; font-weight: 700; text-decoration: none; color: var(--cap-ink, var(--pt-text)); }
.ab-big span { font-size: 18px; }
.ab-label { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin-top: 14px; padding: 10px 12px; border: 1.5px solid var(--pt-hairline); border-radius: 6px; font-size: 11px; }
.ab-label b { grid-row: span 2; align-self: center; letter-spacing: 0.16em; font-size: 11px; padding-right: 12px; border-right: 1.5px solid var(--pt-hairline); }
.ab-label span { font-weight: 700; }
.ab-label small { color: var(--pt-text-dim, var(--pt-muted)); font-size: 11px; }
.ab-c .ab-ver { margin-top: 10px; text-align: center; letter-spacing: 0.06em; }

/* The Play view's and phone mode's sheet: the whole screen, its type a step larger on a tablet */

.ab-compact { place-items: stretch; padding: 0; }
.ab-compact .ab-sheet, .ab-compact .ab-card, .ab-compact .ab-plate { width: 100%; height: 100%; max-height: none; border-radius: 0; border: 0; overflow: auto; }
.ab-compact.ab-a .ab-body { grid-template-columns: 120px minmax(0, 1fr); }
.ab-compact.ab-c .ab-grid { grid-template-columns: minmax(0, 1fr) 190px; }
@media (min-width: 1000px) and (min-height: 600px) {
    .ab-compact { font-size: 15px; }
    .ab-compact .ab-sheet, .ab-compact .ab-card, .ab-compact .ab-plate { font-size: 15px; padding: 28px 36px; }
    .ab-compact .ab-title { font-size: 20px; }
    .ab-compact .ab-lede { font-size: 19px; }
    .ab-compact .ab-cap { font-size: 12px; }
    .ab-compact .ab-small, .ab-compact .ab-ver, .ab-compact .ab-label small, .ab-compact .ab-legend { font-size: 13.5px; }
    .ab-compact .ab-key { height: 48px; font-size: 15px; padding: 0 20px; }
    .ab-compact .ab-tab { height: 48px; font-size: 15px; }
    .ab-compact.ab-a .ab-body { grid-template-columns: 200px minmax(0, 1fr); }
    .ab-compact .ab-big { height: 64px; font-size: 16px; }
    .ab-compact.ab-c .ab-grid { grid-template-columns: minmax(0, 1fr) 260px; }
    .ab-compact kbd { font-size: 13px; }
}
</style>
