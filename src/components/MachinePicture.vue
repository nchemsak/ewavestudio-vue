<!-- A picture of each machine for the Simple view's rack (the plan's item 60, the maintainer's 4:
     "large images or icons like a keyboard for synth, a Bass guitar, a Drumset, a violin"). Our
     own drawings, plain SVG: the Synth a keyboard, Bass a bass guitar, Drums a drum kit, Drift a
     violin and its bow. A sticker (filled, in a deep shade of the machine's colour, outlined in
     the ink) or, with `line`, an ink drawing on white. Only to look at: the card it's on says
     what it is to a screen reader. -->
<template>
    <svg class="mp" :class="{ 'mp-line': line }" :data-machine="machine" viewBox="0 0 120 80" aria-hidden="true">
        <!-- The Synth: a keyboard, its screen, knobs and a slider over eight white keys -->
        <g v-if="machine === 'rhythm'">
            <rect class="b" x="4" y="20" width="112" height="44" rx="7" />
            <path class="sh" d="M10 23 H110 a4 4 0 0 1 3 2 H7 a4 4 0 0 1 3 -2 Z" />
            <rect class="d" x="12" y="26" width="22" height="8" rx="2" />
            <circle class="w" cx="46" cy="30" r="4" /><path class="l" d="M46 30 L46 27" />
            <circle class="w" cx="58" cy="30" r="4" /><path class="l" d="M58 30 L60.5 28" />
            <circle class="w" cx="70" cy="30" r="4" /><path class="l" d="M70 30 L67.5 28" />
            <rect class="w" x="82" y="28" width="26" height="4" rx="2" /><rect class="d" x="90" y="26" width="4" height="8" rx="1" />
            <rect class="w" x="10" y="39" width="100" height="21" rx="2" />
            <path class="l" d="M22.5 39 V60 M35 39 V60 M47.5 39 V60 M60 39 V60 M72.5 39 V60 M85 39 V60 M97.5 39 V60" />
            <rect class="d" x="19" y="39" width="7" height="12" rx="1" />
            <rect class="d" x="31.5" y="39" width="7" height="12" rx="1" />
            <rect class="d" x="56.5" y="39" width="7" height="12" rx="1" />
            <rect class="d" x="69" y="39" width="7" height="12" rx="1" />
            <rect class="d" x="81.5" y="39" width="7" height="12" rx="1" />
        </g>
        <!-- Bass: a bass guitar, tilted: two bouts, a pickup and its knobs, four strings and tuners -->
        <g v-else-if="machine === 'bass'" transform="translate(60 41) rotate(-27) scale(.9) translate(-63 -40)">
            <rect class="w" x="46" y="36.5" width="58" height="7" rx="1" />
            <path class="l" d="M56 36.5 V43.5 M65 36.5 V43.5 M73.5 36.5 V43.5 M81.5 36.5 V43.5 M89 36.5 V43.5 M96 36.5 V43.5" />
            <path class="b" d="M103 35.5 L119 32 Q121 40 119 48 L103 44.5 Z" />
            <circle class="d" cx="108.5" cy="32.8" r="1.9" /><circle class="d" cx="114.5" cy="31.6" r="1.9" />
            <circle class="d" cx="108.5" cy="47.2" r="1.9" /><circle class="d" cx="114.5" cy="48.4" r="1.9" />
            <path class="b" d="M7 40 C7 26 19 20 29 26.5 C33 18 46 17 49 26 C52 33 52 47 49 54 C46 63 33 62 29 53.5 C19 60 7 54 7 40 Z" />
            <path class="sh" d="M12 34 C14 27 21 24 27 28 C22 28 15 30 12 34 Z" />
            <rect class="d" x="26" y="34.5" width="7" height="11" rx="1.6" />
            <rect class="d" x="13" y="35" width="5" height="10" rx="1" />
            <path class="s" d="M15.5 37.9 H105 M15.5 39.3 H105 M15.5 40.7 H105 M15.5 42.1 H105" />
            <circle class="w" cx="39" cy="51" r="2.4" /><circle class="w" cx="44.5" cy="49" r="2.4" />
        </g>
        <!-- Drums: a kit, the bass drum's head facing out, two toms on it, the snare and the floor
             tom beside it, a hi-hat and a crash on their stands -->
        <g v-else-if="machine === 'drums'">
            <path class="l" d="M15 27 V74 M9 74 L15 66 L21 74 M104 18 V74 M98 74 L104 66 L110 74" />
            <ellipse class="y" cx="15" cy="27.5" rx="13" ry="2.8" />
            <ellipse class="y" cx="15" cy="24" rx="13" ry="2.8" />
            <ellipse class="y" cx="103" cy="16" rx="15" ry="3.2" transform="rotate(-12 103 16)" />
            <rect class="b" x="84" y="42" width="25" height="24" rx="3" />
            <ellipse class="w" cx="96.5" cy="42" rx="12.5" ry="3.4" />
            <path class="l" d="M87 66 V74 M106 66 V74" />
            <path class="l" d="M22 56 L18 74 M30 56 L34 74" />
            <rect class="b" x="13" y="45" width="26" height="12" rx="2.5" />
            <ellipse class="w" cx="26" cy="45" rx="13" ry="3.4" />
            <circle class="b" cx="60" cy="52" r="22" />
            <circle class="w" cx="60" cy="52" r="16.5" />
            <circle class="b" cx="60" cy="52" r="5" />
            <path class="l" d="M51 30 L55 35 M69 30 L65 35" />
            <rect class="b" x="37" y="21" width="19" height="13" rx="3" />
            <ellipse class="w" cx="46.5" cy="21" rx="9.5" ry="3" />
            <rect class="b" x="64" y="21" width="19" height="13" rx="3" />
            <ellipse class="w" cx="73.5" cy="21" rx="9.5" ry="3" />
        </g>
        <!-- Drift: a violin, tilted, and its bow across the strings by the bridge -->
        <g v-else-if="machine === 'drift'">
            <g transform="translate(58 40) rotate(32) scale(.92) translate(-50 -40)">
                <path class="d" d="M47.5 6 L52.5 6 L54 60 L46 60 Z" />
                <path class="l" d="M45 6 H47 M45 10 H47 M53 6 H55 M53 10 H55" />
                <rect class="b" x="47" y="1" width="6" height="11" rx="2" />
                <circle class="b" cx="50" cy="-1" r="3.4" />
                <path class="b" d="M50 30 C58 30 64 32 64 39 C64 44 59 45 59 50 C59 55 66 56 66 66 C66 76 58 80 50 80 C42 80 34 76 34 66 C34 56 41 55 41 50 C41 45 36 44 36 39 C36 32 42 30 50 30 Z" />
                <path class="sh" d="M40 36 C41 33 45 32 48 32 C44 34 42 36 40 40 Z" />
                <path class="d" d="M47.5 30 L52.5 30 L53.5 58 L46.5 58 Z" />
                <path class="l" d="M42.5 56 C40 60 45 63 42.5 68 M57.5 56 C60 60 55 63 57.5 68" />
                <path class="w" d="M44 63.5 L56 63.5 L54.5 66.5 L45.5 66.5 Z" />
                <path class="d" d="M46.5 69 L53.5 69 L52 78 L48 78 Z" />
                <path class="s" d="M48.6 4 V69 M49.6 4 V69 M50.4 4 V69 M51.4 4 V69" />
            </g>
            <path class="bow" d="M6 45 L110 72" />
            <path class="hair" d="M8 48.5 L106 74" />
            <rect class="d" x="103" y="68" width="9" height="5.5" rx="1" transform="rotate(15 107.5 70.75)" />
        </g>
    </svg>
</template>

<script setup lang="ts">
defineProps<{ machine: string; line?: boolean }>();
</script>

<style scoped>
.mp {
    --ink: #2b2541;
    --sw: 1.6px;
    overflow: visible;
    display: block;
}

/* Each machine its colour, a shade deeper than its card's (Sunrise's, docs/conventions.md) */
.mp[data-machine='rhythm'] { --mp: #2f86e0; }
.mp[data-machine='bass'] { --mp: #eda417; }
.mp[data-machine='drums'] { --mp: #ec563f; }
.mp[data-machine='drift'] { --mp: #20b07f; }

.mp * { stroke: var(--ink); stroke-width: var(--sw); stroke-linejoin: round; stroke-linecap: round; }
.mp .b { fill: var(--mp); }
.mp .w { fill: #fff; }
.mp .d { fill: var(--ink); }
.mp .y { fill: #f6c445; }
.mp .s { stroke-width: .6px; fill: none; }
.mp .l { fill: none; }
.mp .bow { stroke: #8a5a2b; stroke-width: 2.4px; fill: none; }
.mp .hair { stroke: #f3e9d2; stroke-width: 1.2px; fill: none; }
.mp .sh { fill: #fff; opacity: .35; stroke: none; }

/* An ink drawing on white */
.mp-line { --sw: 2px; }
.mp-line .b, .mp-line .y { fill: #fff; }
.mp-line .sh { display: none; }
.mp-line .bow { stroke: var(--ink); }
.mp-line .hair { stroke: var(--ink); stroke-width: .8px; }

/* The dark themes: a white edge round the sticker, so its outline and stands show on a dark card */
html:not(.theme-sunrise) .mp { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
</style>
