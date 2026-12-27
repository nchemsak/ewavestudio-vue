<!-- A picture of each machine for the Simple view's rack (the plan's item 60, the maintainer's 4:
     "large images or icons like a keyboard for synth, a Bass guitar, a Drumset, a violin"). Our
     own drawings, plain SVG, in each instrument's own colours, outlined in dark ink (the
     maintainer's picks from three rounds of mockups): the Synth a synth with a wave on its
     screen, four coloured knobs and a short keyboard; Drift (item 88) a cloud, the moon and stars.
     Bass is a lowrider since item 97 (bass you feel from a car: a bass guitar until then), and Drums a
     shouting drummer (item 93), in a T-shirt with both arms thrown up, the cymbals on stands (item 97).
     Only to look at: the card it's on says what it is to a screen reader. -->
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
        <!-- Bass: a lowrider, its nose up on its hydraulics, the boot's speaker booming -->
        <g v-else-if="machine === 'bass'">
            <ellipse class="shadow" cx="66" cy="77" rx="48" ry="2.6" />
            <g transform="translate(8.4 4.6) scale(.93)">
                <g transform="rotate(-16 38 66)">
                    <path class="k" d="M88 58 L90 70 H98 V58 Z" /><path class="pole" d="M94 56 V70" />
                    <path class="teal" d="M16 58 L14.5 47.5 C14.5 43 18 41.6 23 41.4 L46 40.5 C51 32 56 29.5 63 29.5 H74 C81 29.5 85 33.5 89 40 L111 42 C117 42.8 120 46 120 51 L119.5 58 Z" />
                    <path class="cream" d="M46 40.5 C51 32 56 29.5 63 29.5 H74 C81 29.5 85 33.5 89 40 H84.5 C81.5 35.5 78.5 33.3 73.5 33.3 H64 C58.5 33.3 55 35.3 51.5 40.3 Z" />
                    <path class="glass" d="M53 40 C56 35.8 59 34.2 64 34.2 H67 V40 Z M70 40 V34.2 H73.5 C78 34.2 80.7 36.2 83 40 Z" />
                    <path class="mint" d="M18 46 C19 44.2 21 43.7 24 43.5 L109 44 C113 44.4 115.5 45.4 116.5 47 Z" /><path class="stripe" d="M17 50.5 H118.5" />
                    <rect class="red" x="13.8" y="46.5" width="4.4" height="6" rx="1.2" /><circle class="moon" cx="116.6" cy="49" r="2.8" />
                    <path class="pole" d="M13 57.5 H26 M108 57.5 H121.5" /><path class="k" d="M25.5 58 A12.5 12.5 0 0 1 50.5 58 Z M81.5 58 A12.5 12.5 0 0 1 106.5 58 Z" />
                </g>
                <g v-for="at in ['rotate(-16 38 66) translate(94 67)', 'translate(38 66)']" :key="at" :transform="at">
                    <circle class="k" r="10" /><circle class="tyre" r="7.2" /><circle class="yel thin" r="5.2" />
                    <path class="thin l" d="M-5 0 H5 M0 -5 V5 M-3.6 -3.6 L3.6 3.6 M3.6 -3.6 L-3.6 3.6" />
                </g>
            </g>
            <path class="l" d="M98 61 C103 60.5 107 59 110 57 M100 67.5 C106 67 111 65 115 62.5" />
            <path class="boom" d="M14.5 40 A5.75 5.75 0 0 0 14.5 50 M12 35 A11.5 11.5 0 0 0 12 55 M9.5 30 A17.25 17.25 0 0 0 9.5 60" />
        </g>
        <!-- Drums: a drummer in full shout, both arms straight up with the sticks, behind the bass drum
             (item 93, from the pose in a photo of the maintainer's; drawn, never traced). Both sides are the
             left one, the right turned over. An arm and a stand are a thick line on a thicker one in ink -->
        <g v-else-if="machine === 'drums'">
            <g v-for="side in SIDES" :key="`c${side}`" :transform="side">
                <path class="out" d="M16 50 V78 M16 71 L8 79 M16 71 L24 79" /><path class="pole thinner" d="M16 50 V78 M16 71 L8 79 M16 71 L24 79" />
                <g transform="rotate(-10 16 50)"><ellipse class="brass" cx="16" cy="50" rx="18" ry="4.6" />
                    <path class="brass2" d="M11 48.8 C12.6 44.6 19.4 44.6 21 48.8 C18.6 50.3 13.4 50.3 11 48.8 Z" /><path class="l" d="M16 45.6 V43" /></g>
            </g>
            <g transform="translate(60 1) scale(1.3) translate(-60 -1.4)">
                <g v-for="side in SIDES" :key="`a${side}`" :transform="side"><path class="out arm" d="M44.1 26.4 L41.8 10.4" /><path class="arm" d="M44.1 26.4 L41.8 10.4" /></g>
                <path class="shirt none" d="M51.6 26.6 C55 24.6 65 24.6 68.4 26.6 L72.6 46 H47.4 Z" />
                <g v-for="side in SIDES" :key="`s${side}`" :transform="side">
                    <path class="shirt none" d="M53.5 26 L51 25.4 L47.4 20.3 L39.3 21.5 L40.5 30 C41.6 34 46 35 47 46 H55 Z" />
                    <path class="l" d="M53.5 26 L51 25.4 L47.4 20.3 L39.3 21.5 L40.5 30 C41.6 34 46 35 47 46" /><path class="band" d="M46.1 22.6 L41.1 23.3" />
                </g>
                <path class="skin" d="M54.6 25.6 C56.4 29 63.6 29 65.4 25.6" /><circle class="skin" cx="49.6" cy="16.4" r="2.2" /><circle class="skin" cx="70.4" cy="16.4" r="2.2" />
                <path class="skin" d="M50 15 C50 7 54 4.4 60 4.4 C66 4.4 70 7 70 15 C70 22 66 26.4 60 26.4 C54 26.4 50 22 50 15 Z" />
                <path class="hair" d="M49.6 14 C48.6 5 53.6 1.4 60 1.4 C66.4 1.4 71.4 5 70.4 14 C68.6 11.4 67.6 9 66 7.8 C62 9.2 57 9 54.6 7.8 C52.6 9.4 51.2 11.4 49.6 14 Z" />
                <path class="l" d="M53 14.2 L56.8 15.6 L53.2 16.8 M67 14.2 L63.2 15.6 L66.8 16.8" />
                <path class="mouth" d="M55.6 18.6 C57.6 17.8 62.4 17.8 64.4 18.6 C64.8 22.4 62.8 24.4 60 24.4 C57.2 24.4 55.2 22.4 55.6 18.6 Z" />
                <path class="tongue" d="M57.6 23 C58.6 21.6 61.4 21.6 62.4 23 C61.4 24.2 58.6 24.2 57.6 23 Z" />
                <g v-for="side in SIDES" :key="`h${side}`" :transform="side"><rect class="stick" x="28.8" y="8.75" width="26" height="2.9" rx="1.4" transform="rotate(-34 41.8 10.2)" /><circle class="skin" cx="41.8" cy="10.4" r="3.2" /></g>
            </g>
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
// The drummer's two sides: as drawn, and turned over about the middle (x = 60)
const SIDES = [undefined, 'matrix(-1 0 0 1 120 0)'];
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
.mp .shirt { fill: #2f3d63; }
.mp .skin { fill: #ffcfa6; }
.mp .hair { fill: #6b4226; }
.mp .mouth { fill: #8e2230; }
.mp .tongue { fill: #f28b8b; stroke: none; }
.mp .hoop2 { fill: #f3e7c4; }
.mp .head { fill: #fbf8ef; }
.mp .brass { fill: #f0c04a; }
.mp .brass2 { fill: #ffe08a; stroke-width: 1.1px; }
.mp .stick { fill: #efcb91; }
.mp .teal { fill: #22b3ad; }
.mp .mint { fill: #8fe3da; stroke: none; }
.mp .glass { fill: #bfe6f5; }
.mp .tyre { fill: #fff; stroke: none; }
.mp .shadow { fill: var(--ink); stroke: none; opacity: .18; }
.mp .cream { fill: #fbf1da; }
.mp .chrome { fill: #cfd5e2; }
.mp .cloudlo { fill: #dbe4f5; stroke: none; }
.mp .moon { fill: #ffe08a; }
.mp .crater { fill: #f0c65c; stroke: none; }
.mp .star { fill: #fff; stroke-width: 1.2px; }

/* Lines: l an ink line, sh a shine, cl a cloud's curl, tick a knob's mark, band a sleeve's hem, gleam a
   drum's, stripe and boom the car's; pole and arm a thick one, out the ink under it */
.mp .l { fill: none; }
.mp .none { stroke: none; }
.mp .thin { stroke-width: 1.1px; }
.mp .sh { fill: #fff; opacity: .28; stroke: none; }
.mp .cl { fill: none; stroke: #b9c6e0; stroke-width: 1.8px; }
.mp .out { fill: none; stroke-width: 4px; }
.mp .pole { fill: none; stroke: #cfd5e2; stroke-width: 3px; }
.mp .pole.thinner { stroke-width: 1.7px; }
.mp .arm { fill: none; stroke: #ffcfa6; stroke-width: 4.8px; }
.mp .out.arm { stroke: var(--ink); stroke-width: 8px; }
.mp .band { fill: none; stroke: #f4c430; stroke-width: 1.5px; }
.mp .stripe { fill: none; stroke: #f7f3e6; stroke-width: 2.2px; }
.mp .boom { fill: none; stroke: #e2483d; stroke-width: 2.6px; }
.mp .gleam { fill: none; stroke: #fff; stroke-width: 2.6px; }
.mp .tick { fill: none; stroke: #fff; stroke-width: 1.3px; }
.mp .wave { fill: none; stroke: #7fe6d0; stroke-width: 2.2px; }
.mp .glow { fill: none; stroke: #7fe6d0; stroke-width: 5px; opacity: .3; }

/* The dark themes: a white edge round the picture, so its outline and stands show on a dark card */
html:not(.theme-sunrise) .mp { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
</style>
