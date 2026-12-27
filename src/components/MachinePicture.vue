<!-- A picture of each machine for the Simple view's rack (the plan's item 60, the maintainer's 4:
     "large images or icons like a keyboard for synth, a Bass guitar, a Drumset, a violin"). Our
     own drawings, plain SVG, in each instrument's own colours, outlined in dark ink (the
     maintainer's picks from three rounds of mockups): the Synth a synth with a wave on its
     screen, four coloured knobs and a short keyboard. The other three were drawn again in item 88
     (one of four each): Bass a longer bass guitar, Drift a cloud, the moon and stars (a red bass and a
     violin on a cloud until then). Drums is a shouting drummer since item 93 (a whole kit, then a
     snare and two sticks). Only to look at: the card it's on says what it is to a screen reader. -->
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
        <!-- Drums: a drummer in full shout, both sticks up, close up behind the bass drum (item 93, from the
             pose in a photo of the maintainer's; drawn, never traced). The drummer's lines are a size down, as
             the group is a size up -->
        <g v-else-if="machine === 'drums'">
            <g class="drummer" transform="translate(60 1) scale(1.3) translate(-60 -1.4)">
                <path class="shirt" d="M50 25.5 C54 23.4 66 23.4 70 25.5 L78 18.6 L82.6 23.4 L72 33.6 L72.6 44 H47.4 L48 33.6 L37.4 23.4 L42 18.6 Z" />
                <path class="band" d="M39.2 21.2 L43.8 25.8 M80.8 21.2 L76.2 25.8" />
                <path class="skin" d="M42 18.6 L38.6 9.6 C37.8 7 41.6 5.4 43.2 7.8 L47.2 15.6 C47 18 45 20.6 42.6 22 Z" />
                <path class="skin" d="M78 18.6 L81.4 9.6 C82.2 7 78.4 5.4 76.8 7.8 L72.8 15.6 C73 18 75 20.6 77.4 22 Z" />
                <circle class="skin" cx="49.6" cy="16.4" r="2.2" /><circle class="skin" cx="70.4" cy="16.4" r="2.2" />
                <path class="skin" d="M50 15 C50 7 54 4.4 60 4.4 C66 4.4 70 7 70 15 C70 22 66 26.4 60 26.4 C54 26.4 50 22 50 15 Z" />
                <path class="hair" d="M49.6 14 C48.6 5 53.6 1.4 60 1.4 C66.4 1.4 71.4 5 70.4 14 C68.6 11.4 67.6 9 66 7.8 C62 9.2 57 9 54.6 7.8 C52.6 9.4 51.2 11.4 49.6 14 Z" />
                <path class="l" d="M53 14.2 L56.8 15.6 L53.2 16.8 M67 14.2 L63.2 15.6 L66.8 16.8" />
                <path class="mouth" d="M55.6 18.6 C57.6 17.8 62.4 17.8 64.4 18.6 C64.8 22.4 62.8 24.4 60 24.4 C57.2 24.4 55.2 22.4 55.6 18.6 Z" />
                <path class="tongue" d="M57.6 23 C58.6 21.6 61.4 21.6 62.4 23 C61.4 24.2 58.6 24.2 57.6 23 Z" />
                <g transform="rotate(-24 40.6 7.4)"><rect class="stick" x="28" y="6" width="26" height="2.9" rx="1.4" /></g>
                <g transform="rotate(24 79.4 7.4)"><rect class="stick" x="66" y="6" width="26" height="2.9" rx="1.4" /></g>
                <circle class="skin" cx="40.8" cy="7.6" r="3.1" /><circle class="skin" cx="79.2" cy="7.6" r="3.1" />
            </g>
            <g transform="rotate(-10 14 50)"><ellipse class="brass" cx="16" cy="50" rx="18" ry="4.6" /><ellipse class="brass2" cx="16" cy="49" rx="5.4" ry="1.5" /></g>
            <g transform="rotate(10 106 50)"><ellipse class="brass" cx="104" cy="50" rx="18" ry="4.6" /><ellipse class="brass2" cx="104" cy="49" rx="5.4" ry="1.5" /></g>
            <circle class="hoop2" cx="60" cy="58" r="21.4" /><circle class="head" cx="60" cy="58" r="17.8" />
            <circle class="k" cx="53.4" cy="64.6" r="3.8" /><path class="gleam" d="M47 50 A15.6 15.6 0 0 1 60 42.6" />
            <path class="chrome" d="M43 74.4 L39 79.4 H44.6 L47.4 76.6 Z M77 74.4 L81 79.4 H75.4 L72.6 76.6 Z" />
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
.mp .shirt { fill: #27304a; }
.mp .skin { fill: #ffcfa6; }
.mp .hair { fill: #6b4226; }
.mp .mouth { fill: #8e2230; }
.mp .tongue { fill: #f28b8b; stroke: none; }
.mp .hoop2 { fill: #f3e7c4; }
.mp .head { fill: #fbf8ef; }
.mp .brass { fill: #f0c04a; }
.mp .brass2 { fill: #ffe08a; stroke-width: 1px; }
.mp .maple, .mp .stick { fill: #efcb91; }
.mp .rose { fill: #5a3524; }
.mp .burst { fill: #6e2a17; }
.mp .burst2 { fill: #e08a2c; stroke: none; }
.mp .cream { fill: #fbf1da; }
.mp .chrome { fill: #cfd5e2; }
.mp .cloudlo { fill: #dbe4f5; stroke: none; }
.mp .moon { fill: #ffe08a; }
.mp .crater { fill: #f0c65c; stroke: none; }
.mp .star { fill: #fff; stroke-width: 1.2px; }

/* Lines: l an ink line, s a string, sh a shine, cl a cloud's curl, tick a knob's mark, band a sleeve's, gleam a drum's */
.mp .l { fill: none; }
.mp .s { fill: none; stroke-width: .6px; }
.mp .sh { fill: #fff; opacity: .28; stroke: none; }
.mp .cl { fill: none; stroke: #b9c6e0; stroke-width: 1.8px; }
.mp .fret { fill: none; stroke: #e9ddc3; stroke-width: .9px; }
.mp .drummer * { --sw: 1.35px; }
.mp .band { fill: none; stroke: #f4c430; stroke-width: 2.2px; }
.mp .gleam { fill: none; stroke: #fff; stroke-width: 2.6px; }
.mp .tick { fill: none; stroke: #fff; stroke-width: 1.3px; }
.mp .wave { fill: none; stroke: #7fe6d0; stroke-width: 2.2px; }
.mp .glow { fill: none; stroke: #7fe6d0; stroke-width: 5px; opacity: .3; }

/* The dark themes: a white edge round the picture, so its outline and stands show on a dark card */
html:not(.theme-sunrise) .mp { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
</style>
