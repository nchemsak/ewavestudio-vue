<!-- A picture of each machine for the Simple view's rack (the plan's item 60, the maintainer's 4:
     "large images or icons like a keyboard for synth, a Bass guitar, a Drumset, a violin"). Our
     own drawings, plain SVG, in each instrument's own colours, outlined in dark ink (the
     maintainer's picks from three rounds of mockups): the Synth a synth with a wave on its
     screen, four coloured knobs and a short keyboard. The other three were drawn again in item 88
     (one of four each): Bass a longer bass guitar, Drums a snare and two sticks, Drift a cloud, the
     moon and stars (a red bass, a whole kit, and a violin on a cloud until then). Only to look at:
     the card it's on says what it is to a screen reader. -->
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
        <!-- Bass: a long bass guitar in a sunburst, tilted: its two horns, a neck of frets, four tuners along
             the head, a pickup, the bridge, a cream plate and two knobs -->
        <g v-else-if="machine === 'bass'" transform="translate(60 41) rotate(-22) scale(1.13) translate(-61 -39.5)">
            <path class="maple" d="M36 37.2 H103 V43 H36 Z" /><path class="rose" d="M44 37.2 H103 V43 H44 Z" />
            <path class="fret" d="M53 37.2 V43 M61 37.2 V43 M68.5 37.2 V43 M75.5 37.2 V43 M82 37.2 V43 M88 37.2 V43 M93.5 37.2 V43 M98.5 37.2 V43" />
            <path class="maple" d="M103 36.6 C106 34 112 33.4 119 35 C121 38 120 42.6 117 45 C111 46.2 106 45 103 43.6 Z" />
            <path class="l" d="M107 34.4 V31.4 M111 33.8 V30.8 M115 34.1 V31.1 M118.6 35 L119.6 32" /><circle class="w" cx="107" cy="30.4" r="1.7" />
            <circle class="w" cx="111" cy="29.8" r="1.7" /><circle class="w" cx="115" cy="30" r="1.7" /><circle class="w" cx="119.9" cy="31" r="1.7" />
            <path class="burst" d="M3 41 C2 28 11 23 21 26 C28 28 30 23 37 20 C44 17.4 52 20 54 25 C51 27 48.5 30 48.5 35 L48.5 45 C49 50 51 53 55.5 55 C52 61 42 63 35 59 C29 55.5 27 54 20 56.5 C11 59.5 3.6 54 3 41 Z" />
            <path class="burst2" d="M9 41 C8.6 33 14 30 21 31.6 C28 33 32 29 38 26.4 C42 25 46 25.6 47.6 27.4 C45 30 44 33 44 36 L44 45 C44.4 49 45.6 51.6 48 54 C44 56.6 39 56 35 53.6 C29 50 26 49.6 20 51 C14 52 9.4 48.6 9 41 Z" />
            <path class="cream" d="M27 43.4 L45 43.4 C45 49 45 51 48.4 53.6 C44 56.4 38 55.4 34 52.4 C30 49.6 27 48.6 27 43.4 Z" />
            <rect class="k" x="28" y="35.4" width="6" height="9.4" rx="1" /><rect class="chrome" x="10" y="35.6" width="5" height="9" rx="1" />
            <path class="s" d="M12.5 38.1 H104 M12.5 39.5 H104 M12.5 40.8 H104 M12.5 42.1 H104" /><circle class="w" cx="37.4" cy="50" r="1.9" />
            <circle class="w" cx="42" cy="52.4" r="1.9" />
        </g>
        <!-- Drums: a snare drum, its lugs down its side, and two sticks crossed over its head -->
        <g v-else-if="machine === 'drums'">
            <path class="kit" d="M20 36 V58 C20 69 38 77 60 77 C82 77 100 69 100 58 V36 Z" />
            <path class="kit2" d="M20 52 V58 C20 69 38 77 60 77 C82 77 100 69 100 58 V52 C100 62 82 70 60 70 C38 70 20 62 20 52 Z" />
            <path class="lug" d="M31 48 V62 M46 53 V68 M60 54 V69.6 M74 53 V68 M89 48 V62" />
            <path class="hoop" d="M17 34 V40 C17 51 36 59 60 59 C84 59 103 51 103 40 V34 Z" /><ellipse class="hoop" cx="60" cy="34" rx="43" ry="17" />
            <ellipse class="w" cx="60" cy="34" rx="38" ry="13.6" /><path class="dent" d="M50 37 C56 40 66 40 72 36" />
            <g transform="rotate(27 60 24)">
                <rect class="stick" x="10" y="21.6" width="84" height="5" rx="2.5" /><ellipse class="stick" cx="96" cy="24.1" rx="5" ry="3.7" />
            </g>
            <g transform="rotate(-27 60 24)">
                <rect class="stick" x="26" y="21.6" width="84" height="5" rx="2.5" /><ellipse class="stick" cx="24" cy="24.1" rx="5" ry="3.7" />
            </g>
        </g>
        <!-- Drift: a cloud before the moon, and two stars -->
        <g v-else-if="machine === 'drift'">
            <circle class="moon" cx="82" cy="27" r="22" /><path class="crater" d="M88 17 a4 4 0 1 0 .1 0 M96 30 a2.6 2.6 0 1 0 .1 0 M77 13 a2 2 0 1 0 .1 0" />
            <path class="star" d="M22 6 L24.2 12 L30 14 L24.2 16 L22 22 L19.8 16 L14 14 L19.8 12 Z M46 3 L47.3 6.6 L51 8 L47.3 9.4 L46 13 L44.7 9.4 L41 8 L44.7 6.6 Z" />
            <g transform="translate(-3 12)">
                <path class="w" d="M22 66 C8 66 6 49 19 46 C17 32 35 25 45 34 C51 19 77 18 82 34 C94 28 108 37 104 49 C115 52 113 66 100 66 Z" />
                <path class="cloudlo" d="M23 64 C12 64 10.4 55 16 51 C22 59 38 60 46 55 C56 62 74 61 82 54 C90 59 99 57 103 52.6 C110 56 108 64 99.6 64 Z" />
                <path class="cl" d="M27 45 C29 38 37 35.6 42 40 M55 33 C60 26 71 26 75 33" />
            </g>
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
.mp .kit2 { fill: #24499b; stroke: none; }
.mp .maple, .mp .stick { fill: #efcb91; }
.mp .rose { fill: #5a3524; }
.mp .burst { fill: #6e2a17; }
.mp .burst2 { fill: #e08a2c; stroke: none; }
.mp .cream { fill: #fbf1da; }
.mp .chrome, .mp .hoop { fill: #cfd5e2; }
.mp .cloudlo { fill: #dbe4f5; stroke: none; }
.mp .moon { fill: #ffe08a; }
.mp .crater { fill: #f0c65c; stroke: none; }
.mp .star { fill: #fff; stroke-width: 1.2px; }

/* Lines: l an ink line, s a string, sh a shine, cl a cloud's curl, tick a knob's mark, lug a drum's */
.mp .l { fill: none; }
.mp .s { fill: none; stroke-width: .6px; }
.mp .sh { fill: #fff; opacity: .28; stroke: none; }
.mp .cl { fill: none; stroke: #b9c6e0; stroke-width: 1.8px; }
.mp .fret { fill: none; stroke: #e9ddc3; stroke-width: .9px; }
.mp .lug { fill: none; stroke: #cfd5e2; stroke-width: 3px; }
.mp .dent { fill: none; stroke: #cfd5e2; }
.mp .tick { fill: none; stroke: #fff; stroke-width: 1.3px; }
.mp .wave { fill: none; stroke: #7fe6d0; stroke-width: 2.2px; }
.mp .glow { fill: none; stroke: #7fe6d0; stroke-width: 5px; opacity: .3; }

/* The dark themes: a white edge round the picture, so its outline and stands show on a dark card */
html:not(.theme-sunrise) .mp { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
</style>
