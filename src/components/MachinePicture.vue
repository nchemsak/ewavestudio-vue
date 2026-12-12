<!-- A picture of each machine for the Simple view's rack (the plan's item 60, the maintainer's 4:
     "large images or icons like a keyboard for synth, a Bass guitar, a Drumset, a violin"). Our
     own drawings, plain SVG, in each instrument's own colours, outlined in dark ink (the
     maintainer's picks from three rounds of mockups): the Synth a synth with a wave on its
     screen, four coloured knobs and a short keyboard; Bass a cherry-red bass guitar; Drums a blue
     drum kit with brass cymbals; Drift a violin and its bow on a cloud. Only to look at: the card
     it's on says what it is to a screen reader. -->
<template>
    <svg class="mp" :data-machine="machine" viewBox="0 0 120 80" aria-hidden="true">
        <!-- The Synth: its case, a screen with a wave on it, four knobs, eight white keys -->
        <g v-if="machine === 'rhythm'">
            <rect class="case" x="6" y="8" width="108" height="66" rx="8" />
            <path class="sh" d="M13 11 H107 a5 5 0 0 1 4 2.5 H9 a5 5 0 0 1 4 -2.5 Z" />
            <rect class="screen" x="14" y="15" width="56" height="28" rx="3" />
            <path class="glow" d="M19 29 C22 19 26 19 29 29 S36 39 39 29 S46 19 49 29 S56 39 59 29 S64 21 66 25" />
            <path class="wave" d="M19 29 C22 19 26 19 29 29 S36 39 39 29 S46 19 49 29 S56 39 59 29 S64 21 66 25" />
            <circle class="red" cx="83" cy="22" r="6.5" /><path class="tick" d="M83 22 L80 17" />
            <circle class="yel" cx="101" cy="22" r="6.5" /><path class="l" d="M101 22 L105 17.5" />
            <circle class="blue" cx="83" cy="38" r="6.5" /><path class="tick" d="M83 38 L83 32" />
            <circle class="grn" cx="101" cy="38" r="6.5" /><path class="tick" d="M101 38 L96 34.5" />
            <rect class="w" x="14" y="50" width="92" height="18" rx="1.5" />
            <path class="l" d="M25.5 50 V68 M37 50 V68 M48.5 50 V68 M60 50 V68 M71.5 50 V68 M83 50 V68 M94.5 50 V68" />
            <rect class="k" x="22.2" y="50" width="6.6" height="10" rx="1" /><rect class="k" x="33.7" y="50" width="6.6" height="10" rx="1" />
            <rect class="k" x="56.7" y="50" width="6.6" height="10" rx="1" /><rect class="k" x="68.2" y="50" width="6.6" height="10" rx="1" />
            <rect class="k" x="79.7" y="50" width="6.6" height="10" rx="1" />
        </g>
        <!-- Bass: a bass guitar, tilted: two bouts, a pickup and its knobs, four strings and tuners -->
        <g v-else-if="machine === 'bass'" transform="translate(60 41) rotate(-27) scale(.9) translate(-63 -40)">
            <rect class="maple" x="46" y="36.5" width="58" height="7" rx="1" />
            <path class="l" d="M56 36.5 V43.5 M65 36.5 V43.5 M73.5 36.5 V43.5 M81.5 36.5 V43.5 M89 36.5 V43.5 M96 36.5 V43.5" />
            <path class="maple" d="M103 35.5 L119 32 Q121 40 119 48 L103 44.5 Z" />
            <circle class="k" cx="108.5" cy="32.8" r="1.9" /><circle class="k" cx="114.5" cy="31.6" r="1.9" />
            <circle class="k" cx="108.5" cy="47.2" r="1.9" /><circle class="k" cx="114.5" cy="48.4" r="1.9" />
            <path class="red" d="M7 40 C7 26 19 20 29 26.5 C33 18 46 17 49 26 C52 33 52 47 49 54 C46 63 33 62 29 53.5 C19 60 7 54 7 40 Z" />
            <path class="sh" d="M12 34 C14 27 21 24 27 28 C22 28 15 30 12 34 Z" />
            <rect class="k" x="26" y="34.5" width="7" height="11" rx="1.6" />
            <rect class="k" x="13" y="35" width="5" height="10" rx="1" />
            <path class="s" d="M15.5 37.9 H105 M15.5 39.3 H105 M15.5 40.7 H105 M15.5 42.1 H105" />
            <circle class="w" cx="39" cy="51" r="2.4" /><circle class="w" cx="44.5" cy="49" r="2.4" />
        </g>
        <!-- Drums: a kit, the bass drum's head facing out, two toms on it, the snare and the floor
             tom beside it, a hi-hat and a crash on their stands -->
        <g v-else-if="machine === 'drums'">
            <path class="l" d="M15 27 V74 M9 74 L15 66 L21 74 M104 18 V74 M98 74 L104 66 L110 74" />
            <ellipse class="brass" cx="15" cy="27.5" rx="13" ry="2.8" />
            <ellipse class="brass" cx="15" cy="24" rx="13" ry="2.8" />
            <ellipse class="brass" cx="103" cy="16" rx="15" ry="3.2" transform="rotate(-12 103 16)" />
            <rect class="kit" x="84" y="42" width="25" height="24" rx="3" />
            <ellipse class="w" cx="96.5" cy="42" rx="12.5" ry="3.4" />
            <path class="l" d="M87 66 V74 M106 66 V74" />
            <path class="l" d="M22 56 L18 74 M30 56 L34 74" />
            <rect class="kit" x="13" y="45" width="26" height="12" rx="2.5" />
            <ellipse class="w" cx="26" cy="45" rx="13" ry="3.4" />
            <circle class="kit" cx="60" cy="52" r="22" />
            <circle class="w" cx="60" cy="52" r="16.5" />
            <circle class="red" cx="60" cy="52" r="5" />
            <path class="l" d="M51 30 L55 35 M69 30 L65 35" />
            <rect class="kit" x="37" y="21" width="19" height="13" rx="3" />
            <ellipse class="w" cx="46.5" cy="21" rx="9.5" ry="3" />
            <rect class="kit" x="64" y="21" width="19" height="13" rx="3" />
            <ellipse class="w" cx="73.5" cy="21" rx="9.5" ry="3" />
        </g>
        <!-- Drift: a cloud, a violin over it, tilted, and its bow across the strings by the bridge -->
        <g v-else-if="machine === 'drift'">
            <path class="w" d="M17 79 C5 79 4 64 16 63 C15 52 30 48 38 55 C43 44 62 42 68 53 C75 46 93 48 94 59 C106 57 115 72 104 79 Z" />
            <path class="cl" d="M20 75 C14 75 12 69 18 68 M40 59 C44 51 54 49 61 54" />
            <g transform="translate(58 37) rotate(32) scale(.92) translate(-50 -40)">
                <path class="k" d="M47.5 6 L52.5 6 L54 60 L46 60 Z" />
                <path class="l" d="M45 6 H47 M45 10 H47 M53 6 H55 M53 10 H55" />
                <rect class="wood" x="47" y="1" width="6" height="11" rx="2" />
                <circle class="wood" cx="50" cy="-1" r="3.4" />
                <path class="wood" d="M50 30 C58 30 64 32 64 39 C64 44 59 45 59 50 C59 55 66 56 66 66 C66 76 58 80 50 80 C42 80 34 76 34 66 C34 56 41 55 41 50 C41 45 36 44 36 39 C36 32 42 30 50 30 Z" />
                <path class="sh" d="M40 36 C41 33 45 32 48 32 C44 34 42 36 40 40 Z" />
                <path class="k" d="M47.5 30 L52.5 30 L53.5 58 L46.5 58 Z" />
                <path class="l" d="M42.5 56 C40 60 45 63 42.5 68 M57.5 56 C60 60 55 63 57.5 68" />
                <path class="w" d="M44 63.5 L56 63.5 L54.5 66.5 L45.5 66.5 Z" />
                <path class="k" d="M46.5 69 L53.5 69 L52 78 L48 78 Z" />
                <path class="s" d="M48.6 4 V69 M49.6 4 V69 M50.4 4 V69 M51.4 4 V69" />
            </g>
            <path class="bow" d="M6 42 L110 69" />
            <path class="hair" d="M8 45.5 L106 71" />
            <rect class="k" x="103" y="65" width="9" height="5.5" rx="1" transform="rotate(15 107.5 67.75)" />
        </g>
    </svg>
</template>

<script setup lang="ts">
defineProps<{ machine: string }>();
</script>

<style scoped>
.mp {
    --ink: #2b2541;
    --sw: 1.6px;
    overflow: visible;
    display: block;
}

.mp * { stroke: var(--ink); stroke-width: var(--sw); stroke-linejoin: round; stroke-linecap: round; }

/* The instruments' own colours, whatever the theme (the card's colour says which machine) */
.mp .k { fill: var(--ink); }
.mp .w { fill: #fff; }
.mp .case { fill: #ece8de; }
.mp .screen { fill: #1f2433; }
.mp .red { fill: #d9443a; }
.mp .yel { fill: #f4c430; }
.mp .blue { fill: #3d8be0; }
.mp .grn { fill: #46b96a; }
.mp .kit { fill: #2f62c9; }
.mp .brass { fill: #e6b23a; }
.mp .wood { fill: #b06a32; }
.mp .maple { fill: #efcb91; }

/* Lines: l an ink line, s a string, sh a shine, cl a cloud's curl, tick a knob's mark */
.mp .l { fill: none; }
.mp .s { fill: none; stroke-width: .6px; }
.mp .sh { fill: #fff; opacity: .28; stroke: none; }
.mp .cl { fill: none; stroke: #c9d3e6; stroke-width: 1.2px; }
.mp .tick { fill: none; stroke: #fff; stroke-width: 1.3px; }
.mp .wave { fill: none; stroke: #7fe6d0; stroke-width: 2.2px; }
.mp .glow { fill: none; stroke: #7fe6d0; stroke-width: 5px; opacity: .3; }
.mp .bow { fill: none; stroke: #8a5a2b; stroke-width: 2.4px; }
.mp .hair { fill: none; stroke: #f3e9d2; stroke-width: 1.2px; }

/* The dark themes: a white edge round the picture, so its outline and stands show on a dark card */
html:not(.theme-sunrise) .mp { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
</style>
