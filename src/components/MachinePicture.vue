<!-- A picture of each machine for the Simple view's rack (the plan's item 60, the maintainer's 4:
     "large images or icons like a keyboard for synth, a Bass guitar, a Drumset, a violin"). Our
     own drawings, plain SVG: the Synth a keyboard, Bass a bass guitar, Drums a drum kit, Drift a
     violin and its bow. Only to look at: the card it's on says what it is to a screen reader.
     MOCK60 START: `look` picks a style for the mockups: sticker (filled, in a deep shade of the
     machine's colour, outlined in the ink), line (an ink drawing on white), real (the
     instrument's own colours), toy (chunkier, fewer parts), soft (no outlines, shades of the
     machine's colour). MOCK60 END -->
<template>
    <svg class="mp" :class="`mp-${look}`" :data-machine="machine" viewBox="0 0 120 80" aria-hidden="true">
        <!-- MOCK60 START: the toy drawings -->
        <template v-if="look === 'toy'">
            <!-- The Synth: a toy keyboard, two big buttons, a speaker, six white keys -->
            <g v-if="machine === 'rhythm'">
                <rect class="b" x="5" y="16" width="110" height="51" rx="13" />
                <path class="sh" d="M16 20 H104 a8 8 0 0 1 6 3.5 H10 a8 8 0 0 1 6 -3.5 Z" />
                <circle class="y" cx="22" cy="29" r="5.2" />
                <circle class="w" cx="37" cy="29" r="5.2" />
                <path class="l" d="M86 24.5 H105 M86 29.5 H105 M86 34.5 H105" />
                <rect class="w" x="13" y="40" width="94" height="21" rx="4" />
                <path class="l" d="M28.7 40 V61 M44.3 40 V61 M60 40 V61 M75.7 40 V61 M91.3 40 V61" />
                <rect class="d" x="24.2" y="40" width="9" height="12" rx="2.5" />
                <rect class="d" x="39.8" y="40" width="9" height="12" rx="2.5" />
                <rect class="d" x="71.2" y="40" width="9" height="12" rx="2.5" />
                <rect class="d" x="86.8" y="40" width="9" height="12" rx="2.5" />
            </g>
            <!-- Bass: a chunky bass guitar, three frets, big tuners -->
            <g v-else-if="machine === 'bass'" transform="translate(60 41) rotate(-27) scale(.9) translate(-62 -40)">
                <rect class="w fb" x="46" y="35.3" width="57" height="9.4" rx="2" />
                <path class="l" d="M63 35.3 V44.7 M77 35.3 V44.7 M90 35.3 V44.7" />
                <path class="b hs" d="M101 33.5 Q111 28.5 121 31 Q123 40 121 49 Q111 51.5 101 46.5 Z" />
                <circle class="d" cx="108.5" cy="30.6" r="2.7" /><circle class="d" cx="116" cy="30.2" r="2.7" />
                <circle class="d" cx="108.5" cy="49.4" r="2.7" /><circle class="d" cx="116" cy="49.8" r="2.7" />
                <path class="b" d="M4 40 C4 23 18 17 29 24.5 C34 15 49 15 52 26 C55 34 55 46 52 54 C49 65 34 65 29 55.5 C18 63 4 57 4 40 Z" />
                <path class="sh" d="M10 33 C12 25 20 21 27 26 C21 26 14 28 10 33 Z" />
                <rect class="d" x="25" y="33" width="9" height="14" rx="2.8" />
                <rect class="d" x="11" y="34.5" width="5.5" height="11" rx="1.6" />
                <path class="s" d="M14 37.6 H104 M14 39.2 H104 M14 40.8 H104 M14 42.4 H104" />
                <circle class="w" cx="41" cy="53" r="3.3" /><circle class="w" cx="47.5" cy="50" r="3.3" />
            </g>
            <!-- Drums: a bass drum, a tom on it, a snare with its sticks, a cymbal -->
            <g v-else-if="machine === 'drums'">
                <path class="l" d="M102 21 V74 M95 74 L102 65 L109 74" />
                <ellipse class="y" cx="102" cy="19" rx="16" ry="3.8" transform="rotate(-10 102 19)" />
                <path class="l" d="M15 57 L11 74 M31 57 L35 74" />
                <rect class="b" x="9" y="45" width="28" height="13" rx="3.5" />
                <ellipse class="w" cx="23" cy="45" rx="14" ry="3.8" />
                <circle class="b" cx="62" cy="51" r="23" />
                <circle class="w" cx="62" cy="51" r="17" />
                <circle class="b" cx="62" cy="51" r="6" />
                <path class="l" d="M75 31 L71 35" />
                <rect class="b" x="70" y="17" width="24" height="14" rx="4" />
                <ellipse class="w" cx="82" cy="17" rx="12" ry="3.4" />
                <path class="sko" d="M5 25 L28 40 M41 23 L18 40" />
                <path class="sk" d="M5 25 L28 40 M41 23 L18 40" />
            </g>
            <!-- Drift: a chunky violin, two strings, a thick bow -->
            <g v-else-if="machine === 'drift'">
                <g transform="translate(58 40) rotate(30) scale(.93) translate(-50 -40)">
                    <path class="d" d="M46.8 6 L53.2 6 L54.5 60 L45.5 60 Z" />
                    <circle class="d" cx="44.5" cy="7.5" r="2" /><circle class="d" cx="55.5" cy="7.5" r="2" />
                    <rect class="b" x="46.2" y="1" width="7.6" height="11" rx="2.5" />
                    <circle class="b" cx="50" cy="-1.5" r="4.6" />
                    <path class="b" d="M50 29 C59 29 65 31 65 39 C65 44 60 45 60 50 C60 55 67 56 67 66 C67 77 58 81 50 81 C42 81 33 77 33 66 C33 56 40 55 40 50 C40 45 35 44 35 39 C35 31 41 29 50 29 Z" />
                    <path class="sh" d="M39 36 C40 32 45 31 48 31 C44 33 41 36 39 40 Z" />
                    <path class="d" d="M47 29 L53 29 L54 57 L46 57 Z" />
                    <path class="l" d="M42 57 C39.5 61 44.5 63 42 68 M58 57 C60.5 61 55.5 63 58 68" />
                    <path class="w" d="M43.5 63.5 L56.5 63.5 L55 67 L45 67 Z" />
                    <path class="d" d="M46.5 69.5 L53.5 69.5 L52 79 L48 79 Z" />
                    <path class="s" d="M48.8 3 V70 M51.2 3 V70" />
                </g>
                <path class="bwo" d="M6 45 L108 71" />
                <path class="bw" d="M6 45 L108 71" />
                <rect class="d" x="101" y="66.5" width="10" height="6.5" rx="1.5" transform="rotate(15 106 69.75)" />
            </g>
        </template>
        <!-- MOCK60 END -->
        <template v-else>
            <!-- The Synth: a keyboard, its screen, knobs and a slider over eight white keys -->
            <g v-if="machine === 'rhythm'">
                <rect class="b" x="4" y="20" width="112" height="44" rx="7" />
                <path class="sh" d="M10 23 H110 a4 4 0 0 1 3 2 H7 a4 4 0 0 1 3 -2 Z" />
                <rect class="d scr" x="12" y="26" width="22" height="8" rx="2" />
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
                <rect class="w fb" x="46" y="36.5" width="58" height="7" rx="1" />
                <path class="l" d="M56 36.5 V43.5 M65 36.5 V43.5 M73.5 36.5 V43.5 M81.5 36.5 V43.5 M89 36.5 V43.5 M96 36.5 V43.5" />
                <path class="b hs" d="M103 35.5 L119 32 Q121 40 119 48 L103 44.5 Z" />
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
                <circle class="b logo" cx="60" cy="52" r="5" />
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
        </template>
    </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ machine: string; look?: string }>(), { look: 'sticker' });
</script>

<style scoped>
.mp {
    --ink: #2b2541;
    --sw: 1.6px;
    --wood: #b06a32;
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
/* The toy's sticks and bow: a wooden line in an ink edge */
.mp .sko, .mp .bwo { fill: none; stroke-width: 5px; }
.mp .sk, .mp .bw { fill: none; stroke: #d89a5a; stroke-width: 2.6px; }

/* MOCK60 START: the other looks */
/* line: an ink drawing on white */
.mp-line { --sw: 2px; }
.mp-line .b, .mp-line .y { fill: #fff; }
.mp-line .sh { display: none; }
.mp-line .bow { stroke: var(--ink); }
.mp-line .hair { stroke: var(--ink); stroke-width: .8px; }

/* real: the instrument's own colours (a black keyboard, a cherry bass with a maple neck, a blue
   kit with brass cymbals, a wooden violin) */
.mp-real[data-machine='rhythm'] { --mp: #3b3652; }
.mp-real[data-machine='bass'] { --mp: #d23a2c; }
.mp-real[data-machine='drums'] { --mp: #2f62c9; }
.mp-real[data-machine='drift'] { --mp: var(--wood); }
.mp-real .scr { fill: #7fe6d0; }
.mp-real .hs, .mp-real .fb { fill: #efcb91; }
.mp-real .logo { fill: #e8473a; }
.mp-real .y { fill: #e6b23a; }
.mp-real .sh { opacity: .25; }

/* toy: thicker lines */
.mp-toy { --sw: 2.4px; }
.mp-toy .s { stroke-width: .9px; }

/* soft: no outlines; the lines and dark parts a deep shade of the machine's colour; a shadow under it */
.mp-soft {
    --ink: color-mix(in srgb, var(--mp) 40%, #1d1830);
    filter: drop-shadow(0 2.5px 0 color-mix(in srgb, var(--mp) 35%, transparent));
}
.mp-soft .b, .mp-soft .w, .mp-soft .d, .mp-soft .y { stroke: none; }
.mp-soft .y { fill: #f8cf5c; }
.mp-soft .sh { opacity: .5; }
.mp-soft .l { stroke-width: 1.3px; }
/* MOCK60 END */

/* The dark themes: a white edge round the sticker, so its outline and stands show on a dark card */
html:not(.theme-sunrise) .mp { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
</style>
