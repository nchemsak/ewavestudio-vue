<!-- A picture of each machine for the Simple view's rack (the plan's item 60, the maintainer's 4:
     "large images or icons like a keyboard for synth, a Bass guitar, a Drumset, a violin"). Our
     own drawings, plain SVG, in each instrument's own colours. Only to look at: the card it's on
     says what it is to a screen reader.
     MOCK60 START: round 3 of the mockups. `pic` picks one of four pictures per machine (1, the
     first round's: a keyboard, a bass guitar, a drum kit, a violin; 2–4 new ones), `look` a style
     (outline, flat, glossy, crayon, pixel, faces). MOCK60 END -->
<template>
    <svg class="mp" :class="`mp-${look}`" :data-machine="machine" viewBox="0 0 120 80" aria-hidden="true">
        <!-- MOCK60 START: the styles' filters -->
        <defs v-if="look === 'glossy' || look === 'crayon' || look === 'pixel'">
            <filter v-if="look === 'glossy'" id="mp60-gloss" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b" />
                <feDiffuseLighting in="b" surfaceScale="4" diffuseConstant="1" lighting-color="#ffffff" result="d">
                    <feDistantLight azimuth="225" elevation="55" />
                </feDiffuseLighting>
                <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.22" k2="0" k3="0" k4="0" result="lit" />
                <feSpecularLighting in="b" surfaceScale="5" specularConstant="1.25" specularExponent="16" lighting-color="#ffffff" result="s">
                    <fePointLight x="-30" y="-50" z="60" />
                </feSpecularLighting>
                <feComposite in="s" in2="SourceAlpha" operator="in" result="s2" />
                <feComposite in="lit" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".9" k4="0" result="all" />
                <feComposite in="all" in2="SourceAlpha" operator="in" />
            </filter>
            <filter v-if="look === 'crayon'" id="mp60-crayon" x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="3" result="t" />
                <feDisplacementMap in="SourceGraphic" in2="t" scale="3" xChannelSelector="R" yChannelSelector="G" result="d" />
                <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="8" result="g" />
                <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -.9 1.3" result="ga" />
                <feComposite in="d" in2="ga" operator="in" />
            </filter>
            <filter v-if="look === 'pixel'" id="mp60-pixel" filterUnits="userSpaceOnUse" x="0" y="-4" width="120" height="88">
                <feFlood x="1" y="1" width="1" height="1" />
                <feComposite width="3" height="3" />
                <feTile result="a" />
                <feComposite in="SourceGraphic" in2="a" operator="in" />
                <feMorphology operator="dilate" radius="1" />
            </filter>
        </defs>
        <!-- MOCK60 END -->
        <g class="art">
            <!-- ═══ The Synth ═══ -->
            <!-- 1: a keyboard, its screen, knobs and a slider over eight white keys -->
            <g v-if="machine === 'rhythm' && pic === 1">
                <rect class="syn" x="4" y="20" width="112" height="44" rx="7" />
                <path class="sh" d="M10 23 H110 a4 4 0 0 1 3 2 H7 a4 4 0 0 1 3 -2 Z" />
                <g class="nf">
                    <rect class="scr" x="12" y="26" width="22" height="8" rx="2" />
                    <circle class="w" cx="46" cy="30" r="4" /><path class="l" d="M46 30 L46 27" />
                    <circle class="w" cx="58" cy="30" r="4" /><path class="l" d="M58 30 L60.5 28" />
                    <circle class="w" cx="70" cy="30" r="4" /><path class="l" d="M70 30 L67.5 28" />
                    <rect class="w" x="82" y="28" width="26" height="4" rx="2" /><rect class="k" x="90" y="26" width="4" height="8" rx="1" />
                </g>
                <rect class="w" x="10" y="39" width="100" height="21" rx="2" />
                <path class="l" d="M22.5 39 V60 M35 39 V60 M47.5 39 V60 M60 39 V60 M72.5 39 V60 M85 39 V60 M97.5 39 V60" />
                <rect class="k" x="19" y="39" width="7" height="12" rx="1" />
                <rect class="k" x="31.5" y="39" width="7" height="12" rx="1" />
                <rect class="k" x="56.5" y="39" width="7" height="12" rx="1" />
                <rect class="k" x="69" y="39" width="7" height="12" rx="1" />
                <rect class="k" x="81.5" y="39" width="7" height="12" rx="1" />
                <g class="face">
                    <circle class="w" cx="47" cy="29.5" r="3.6" /><circle class="k nst" cx="47.6" cy="30" r="2" />
                    <circle class="w" cx="73" cy="29.5" r="3.6" /><circle class="k nst" cx="73.6" cy="30" r="2" />
                    <path class="l mw" d="M55 31.5 Q60 36 65 31.5" />
                    <circle class="pk" cx="38" cy="33" r="2.6" /><circle class="pk" cx="82" cy="33" r="2.6" />
                </g>
            </g>
            <!-- 2: a modular synth: wooden cheeks, three modules of knobs and sockets, patch cables -->
            <g v-else-if="machine === 'rhythm' && pic === 2">
                <rect class="wood" x="3" y="11" width="10" height="60" rx="2" />
                <rect class="wood" x="107" y="11" width="10" height="60" rx="2" />
                <rect class="chr" x="13" y="13" width="94" height="56" rx="1" />
                <path class="l" d="M44 13 V69 M76 13 V69" />
                <circle class="k" cx="21" cy="25" r="5" /><path class="ki" d="M21 25 L18.5 21.2" />
                <circle class="k" cx="36" cy="25" r="5" /><path class="ki" d="M36 25 L39.5 21.8" />
                <circle class="k" cx="21" cy="40" r="5" /><path class="ki" d="M21 40 L21 35.5" />
                <circle class="k" cx="36" cy="40" r="5" /><path class="ki" d="M36 40 L31.8 38.2" />
                <circle class="k" cx="60" cy="29" r="9.5" /><circle class="syn" cx="60" cy="29" r="6.5" /><path class="kio" d="M60 29 L65 22.5" />
                <circle class="w" cx="51.5" cy="46" r="3.6" /><path class="l" d="M51.5 46 L51.5 43" />
                <circle class="w" cx="68.5" cy="46" r="3.6" /><path class="l" d="M68.5 46 L70.6 43.8" />
                <rect class="scrbg" x="81" y="19" width="22" height="13" rx="1.5" />
                <path class="wave" d="M83.5 25.5 C85.5 19.5 87.5 19.5 89.5 25.5 S93.5 31.5 95.5 25.5 S99.5 19.5 100.5 23" />
                <circle class="k" cx="85.5" cy="43" r="4.6" /><path class="ki" d="M85.5 43 L88.3 39.6" />
                <circle class="k" cx="99" cy="43" r="4.6" /><path class="ki" d="M99 43 L95.4 40.6" />
                <g class="jacks">
                    <circle cx="19" cy="57" r="2.8" /><circle cx="28.5" cy="57" r="2.8" /><circle cx="38" cy="57" r="2.8" />
                    <circle cx="51.5" cy="58" r="2.8" /><circle cx="60" cy="58" r="2.8" /><circle cx="68.5" cy="58" r="2.8" />
                    <circle cx="84" cy="58" r="2.8" /><circle cx="92" cy="58" r="2.8" /><circle cx="100" cy="58" r="2.8" />
                </g>
                <path class="cab" d="M28.5 57 C29.5 77 59 78 60 58" /><path class="cabc cr" d="M28.5 57 C29.5 77 59 78 60 58" />
                <path class="cab" d="M38 57 C40 84 90 84 92 58" /><path class="cabc cy" d="M38 57 C40 84 90 84 92 58" />
                <path class="cab" d="M68.5 58 C69 73 99 73 100 58" /><path class="cabc cb" d="M68.5 58 C69 73 99 73 100 58" />
                <circle class="red" cx="28.5" cy="57" r="2.3" /><circle class="red" cx="60" cy="58" r="2.3" />
                <circle class="yel" cx="38" cy="57" r="2.3" /><circle class="yel" cx="92" cy="58" r="2.3" />
                <circle class="cbf" cx="68.5" cy="58" r="2.3" /><circle class="cbf" cx="100" cy="58" r="2.3" />
            </g>
            <!-- 3: a keytar: a keyboard on a strap, its neck to hold -->
            <g v-else-if="machine === 'rhythm' && pic === 3" transform="rotate(-15 60 42)">
                <path class="strap" d="M8 31 C26 6 90 2 110 27" />
                <path class="red" d="M34 26 H103 L116 34 V51 L107 58 H34 Q29 58 29 53 V31 Q29 26 34 26 Z" />
                <path class="sh" d="M35 28.5 H101 L108 33 H33 Q32 29.5 35 28.5 Z" />
                <rect class="k" x="6" y="34" width="25" height="10" rx="2" />
                <rect class="chr" x="10" y="37" width="17" height="4" rx="1.5" />
                <path class="red" d="M1 30 Q1 28 3.5 28.5 L10 31 V47 L3.5 49.5 Q1 50 1 48 Z" />
                <rect class="scr" x="40" y="30" width="16" height="6.5" rx="1.5" />
                <circle class="w" cx="66" cy="33.2" r="2.5" /><circle class="w" cx="74.5" cy="33.2" r="2.5" /><circle class="w" cx="83" cy="33.2" r="2.5" />
                <rect class="w" x="39" y="40" width="66" height="14" rx="1.5" />
                <path class="l" d="M45 40 V54 M51 40 V54 M57 40 V54 M63 40 V54 M69 40 V54 M75 40 V54 M81 40 V54 M87 40 V54 M93 40 V54 M99 40 V54" />
                <rect class="k" x="43.2" y="40" width="3.6" height="8" rx=".6" /><rect class="k" x="49.2" y="40" width="3.6" height="8" rx=".6" />
                <rect class="k" x="61.2" y="40" width="3.6" height="8" rx=".6" /><rect class="k" x="67.2" y="40" width="3.6" height="8" rx=".6" />
                <rect class="k" x="73.2" y="40" width="3.6" height="8" rx=".6" /><rect class="k" x="85.2" y="40" width="3.6" height="8" rx=".6" />
                <rect class="k" x="91.2" y="40" width="3.6" height="8" rx=".6" />
            </g>
            <!-- 4: a synth with a big screen and its wave, four coloured knobs, a short keyboard -->
            <g v-else-if="machine === 'rhythm' && pic === 4">
                <rect class="cre2" x="6" y="8" width="108" height="66" rx="8" />
                <path class="sh" d="M13 11 H107 a5 5 0 0 1 4 2.5 H9 a5 5 0 0 1 4 -2.5 Z" />
                <rect class="scrbg" x="14" y="15" width="56" height="28" rx="3" />
                <path class="wave2" d="M19 29 C22 19 26 19 29 29 S36 39 39 29 S46 19 49 29 S56 39 59 29 S64 21 66 25" />
                <circle class="red" cx="83" cy="22" r="6.5" /><path class="ki" d="M83 22 L80 17" />
                <circle class="yel" cx="101" cy="22" r="6.5" /><path class="l" d="M101 22 L105 17.5" />
                <circle class="cbf" cx="83" cy="38" r="6.5" /><path class="ki" d="M83 38 L83 32" />
                <circle class="grn" cx="101" cy="38" r="6.5" /><path class="ki" d="M101 38 L96 34.5" />
                <rect class="w" x="14" y="50" width="92" height="18" rx="1.5" />
                <path class="l" d="M25.5 50 V68 M37 50 V68 M48.5 50 V68 M60 50 V68 M71.5 50 V68 M83 50 V68 M94.5 50 V68" />
                <rect class="k" x="22.2" y="50" width="6.6" height="10" rx="1" /><rect class="k" x="33.7" y="50" width="6.6" height="10" rx="1" />
                <rect class="k" x="56.7" y="50" width="6.6" height="10" rx="1" /><rect class="k" x="68.2" y="50" width="6.6" height="10" rx="1" />
                <rect class="k" x="79.7" y="50" width="6.6" height="10" rx="1" />
            </g>

            <!-- ═══ Bass ═══ -->
            <!-- 1: a bass guitar, tilted: two bouts, a pickup and its knobs, four strings and tuners -->
            <g v-else-if="machine === 'bass' && pic === 1">
                <g transform="translate(60 41) rotate(-27) scale(.9) translate(-63 -40)">
                    <rect class="map" x="46" y="36.5" width="58" height="7" rx="1" />
                    <path class="l" d="M56 36.5 V43.5 M65 36.5 V43.5 M73.5 36.5 V43.5 M81.5 36.5 V43.5 M89 36.5 V43.5 M96 36.5 V43.5" />
                    <path class="map" d="M103 35.5 L119 32 Q121 40 119 48 L103 44.5 Z" />
                    <circle class="k" cx="108.5" cy="32.8" r="1.9" /><circle class="k" cx="114.5" cy="31.6" r="1.9" />
                    <circle class="k" cx="108.5" cy="47.2" r="1.9" /><circle class="k" cx="114.5" cy="48.4" r="1.9" />
                    <path class="red" d="M7 40 C7 26 19 20 29 26.5 C33 18 46 17 49 26 C52 33 52 47 49 54 C46 63 33 62 29 53.5 C19 60 7 54 7 40 Z" />
                    <path class="sh" d="M12 34 C14 27 21 24 27 28 C22 28 15 30 12 34 Z" />
                    <g class="nf">
                        <rect class="k" x="26" y="34.5" width="7" height="11" rx="1.6" />
                        <rect class="k" x="13" y="35" width="5" height="10" rx="1" />
                        <path class="s" d="M15.5 37.9 H105 M15.5 39.3 H105 M15.5 40.7 H105 M15.5 42.1 H105" />
                        <circle class="w" cx="39" cy="51" r="2.4" /><circle class="w" cx="44.5" cy="49" r="2.4" />
                    </g>
                    <g class="face">
                        <path class="s" d="M48 37.9 H105 M48 39.3 H105 M48 40.7 H105 M48 42.1 H105" />
                        <g transform="rotate(27 28 40)">
                            <ellipse class="k" cx="22" cy="37" rx="2.2" ry="2.8" /><circle class="w nst" cx="22.7" cy="36" r=".8" />
                            <ellipse class="k" cx="34" cy="37" rx="2.2" ry="2.8" /><circle class="w nst" cx="34.7" cy="36" r=".8" />
                            <path class="l" d="M24.5 43 Q28 47 31.5 43" />
                            <circle class="pk" cx="17" cy="42" r="2.4" /><circle class="pk" cx="39" cy="42" r="2.4" />
                        </g>
                    </g>
                </g>
            </g>
            <!-- 2: a bass amp, its speaker and the sound coming out of it -->
            <g v-else-if="machine === 'bass' && pic === 2">
                <path class="l wv" d="M22 38 Q16 50.5 22 63 M13 31 Q4 50.5 13 70 M98 38 Q104 50.5 98 63 M107 31 Q116 50.5 107 70" />
                <path class="k" d="M49 10 V7 Q49 3.5 52.5 3.5 H67.5 Q71 3.5 71 7 V10 H67 V7.5 H53 V10 Z" />
                <rect class="amp" x="30" y="10" width="60" height="67" rx="4" />
                <rect class="chr" x="34" y="14" width="52" height="11" rx="1.5" />
                <circle class="k" cx="41" cy="19.5" r="2.7" /><circle class="k" cx="49.5" cy="19.5" r="2.7" />
                <circle class="k" cx="58" cy="19.5" r="2.7" /><circle class="k" cx="66.5" cy="19.5" r="2.7" />
                <circle class="red" cx="79" cy="19.5" r="2.6" /><circle class="sh" cx="78.2" cy="18.7" r=".9" />
                <rect class="grl" x="34" y="29" width="52" height="44" rx="2" />
                <circle class="cone1" cx="60" cy="51" r="19" />
                <circle class="cone2" cx="60" cy="51" r="13.5" />
                <circle class="cone3" cx="60" cy="51" r="5.5" />
                <path class="sh" d="M53 46.5 A8 8 0 0 1 58 43.4 A9 9 0 0 0 54.6 47.6 Z" />
                <path class="chr" d="M30 16 V14 Q30 10 34 10 H36 V13 Q33 13 33 16 Z" />
                <path class="chr" d="M90 16 V14 Q90 10 86 10 H84 V13 Q87 13 87 16 Z" />
                <path class="chr" d="M30 71 V73 Q30 77 34 77 H36 V74 Q33 74 33 71 Z" />
                <path class="chr" d="M90 71 V73 Q90 77 86 77 H84 V74 Q87 74 87 71 Z" />
            </g>
            <!-- 3: a double bass, upright, plucked: two notes over it -->
            <g v-else-if="machine === 'bass' && pic === 3">
                <g transform="rotate(-10 58 44)">
                    <path class="l pin" d="M58 76 V81" />
                    <path class="wd3" d="M53 31 C47 33 44.5 36 43.5 40 C42.5 45 46 47 46 51 C46 54 39 56 39 64 C39 73 48 76.5 58 76.5 C68 76.5 77 73 77 64 C77 56 70 54 70 51 C70 47 73.5 45 72.5 40 C71.5 36 69 33 63 31 Z" />
                    <path class="sh" d="M47 37 C48.5 34.5 51 33.5 54 33 C51 35 49 37.5 48 41 Z" />
                    <path class="l" d="M50 52 C47.5 56 52.5 59 50 64 M66 52 C68.5 56 63.5 59 66 64" />
                    <rect class="wd3" x="54.2" y="-1" width="7.6" height="11" rx="2" />
                    <circle class="wd3" cx="58" cy="-3.5" r="3.6" />
                    <path class="l" d="M50.5 1.5 H54.2 M50.5 6 H54.2 M61.8 1.5 H65.5 M61.8 6 H65.5" />
                    <path class="k" d="M55.6 6 L60.4 6 L61.8 59 L54.2 59 Z" />
                    <path class="w" d="M52 61.5 L64 61.5 L63 65 L53 65 Z" />
                    <path class="k" d="M54.5 67.5 L61.5 67.5 L60 74.5 L56 74.5 Z" />
                    <path class="s" d="M56.6 3 V68 M57.6 3 V68 M58.4 3 V68 M59.4 3 V68" />
                </g>
                <g class="note">
                    <ellipse class="k" cx="88" cy="36" rx="3.6" ry="2.7" transform="rotate(-22 88 36)" />
                    <ellipse class="k" cx="103" cy="31" rx="3.6" ry="2.7" transform="rotate(-22 103 31)" />
                    <path class="stem" d="M91.2 35 V18.5 M106.2 30 V13.5" />
                    <path class="beam" d="M91.2 18.5 L106.2 13.5 M91.2 22.5 L106.2 17.5" />
                    <ellipse class="k" cx="17" cy="48" rx="3.4" ry="2.5" transform="rotate(-22 17 48)" />
                    <path class="stem" d="M20 47 V31 Q24 35 25 40" />
                </g>
            </g>
            <!-- 4: a sunburst bass guitar on its end, its lead curling to a small amp -->
            <g v-else-if="machine === 'bass' && pic === 4">
                <path class="cablek" d="M13.5 74 C17 80 30 80 36 74 C42 68 35 62 43 61 C51 60 50 72 58 71 C66 70 63 52 72 46" />
                <rect class="amp" x="68" y="35" width="45" height="42" rx="3.5" />
                <rect class="chr" x="71" y="38" width="39" height="8" rx="1.2" />
                <circle class="k" cx="77" cy="42" r="2" /><circle class="k" cx="84" cy="42" r="2" /><circle class="k" cx="91" cy="42" r="2" />
                <circle class="red" cx="104" cy="42" r="2" />
                <rect class="grl" x="71" y="49" width="39" height="25" rx="1.5" />
                <circle class="cone1" cx="90.5" cy="61.5" r="10.5" /><circle class="cone2" cx="90.5" cy="61.5" r="7" /><circle class="cone3" cx="90.5" cy="61.5" r="3" />
                <path class="k" d="M84 35 V32.5 Q84 30.5 86 30.5 H95 Q97 30.5 97 32.5 V35 H94.5 V33 H86.5 V35 Z" />
                <g transform="translate(31 42) rotate(-62) scale(.64) translate(-63 -40)">
                    <rect class="map" x="46" y="36.5" width="58" height="7" rx="1" />
                    <path class="l" d="M56 36.5 V43.5 M65 36.5 V43.5 M73.5 36.5 V43.5 M81.5 36.5 V43.5 M89 36.5 V43.5 M96 36.5 V43.5" />
                    <path class="k" d="M103 35.5 L119 32 Q121 40 119 48 L103 44.5 Z" />
                    <circle class="chr" cx="108.5" cy="32.8" r="2" /><circle class="chr" cx="114.5" cy="31.6" r="2" />
                    <circle class="chr" cx="108.5" cy="47.2" r="2" /><circle class="chr" cx="114.5" cy="48.4" r="2" />
                    <path class="burst" d="M7 40 C7 26 19 20 29 26.5 C33 18 46 17 49 26 C52 33 52 47 49 54 C46 63 33 62 29 53.5 C19 60 7 54 7 40 Z" />
                    <path class="burst2" transform="translate(29 40) scale(.72) translate(-29 -40)" d="M7 40 C7 26 19 20 29 26.5 C33 18 46 17 49 26 C52 33 52 47 49 54 C46 63 33 62 29 53.5 C19 60 7 54 7 40 Z" />
                    <path class="w" d="M20 45 C24 52 36 55 42 49 C44 45 40 44 36 46 C30 48 24 46 20 45 Z" />
                    <rect class="k" x="26" y="34.5" width="7" height="11" rx="1.6" />
                    <rect class="k" x="13" y="35" width="5" height="10" rx="1" />
                    <path class="s" d="M15.5 37.9 H105 M15.5 39.3 H105 M15.5 40.7 H105 M15.5 42.1 H105" />
                </g>
            </g>

            <!-- ═══ Drums ═══ -->
            <!-- 1: a kit, the bass drum's head facing out, two toms on it, the snare and the floor
                 tom beside it, a hi-hat and a crash on their stands -->
            <g v-else-if="machine === 'drums' && pic === 1">
                <path class="l" d="M15 27 V74 M9 74 L15 66 L21 74 M104 18 V74 M98 74 L104 66 L110 74" />
                <ellipse class="bra" cx="15" cy="27.5" rx="13" ry="2.8" />
                <ellipse class="bra" cx="15" cy="24" rx="13" ry="2.8" />
                <ellipse class="bra" cx="103" cy="16" rx="15" ry="3.2" transform="rotate(-12 103 16)" />
                <rect class="blu" x="84" y="42" width="25" height="24" rx="3" />
                <ellipse class="w" cx="96.5" cy="42" rx="12.5" ry="3.4" />
                <path class="l" d="M87 66 V74 M106 66 V74" />
                <path class="l" d="M22 56 L18 74 M30 56 L34 74" />
                <rect class="blu" x="13" y="45" width="26" height="12" rx="2.5" />
                <ellipse class="w" cx="26" cy="45" rx="13" ry="3.4" />
                <circle class="blu" cx="60" cy="52" r="22" />
                <circle class="w" cx="60" cy="52" r="16.5" />
                <circle class="red nf" cx="60" cy="52" r="5" />
                <path class="l" d="M51 30 L55 35 M69 30 L65 35" />
                <rect class="blu" x="37" y="21" width="19" height="13" rx="3" />
                <ellipse class="w" cx="46.5" cy="21" rx="9.5" ry="3" />
                <rect class="blu" x="64" y="21" width="19" height="13" rx="3" />
                <ellipse class="w" cx="73.5" cy="21" rx="9.5" ry="3" />
                <g class="face">
                    <ellipse class="k" cx="54" cy="49" rx="2.2" ry="2.8" /><circle class="w nst" cx="54.7" cy="48" r=".8" />
                    <ellipse class="k" cx="66" cy="49" rx="2.2" ry="2.8" /><circle class="w nst" cx="66.7" cy="48" r=".8" />
                    <path class="l" d="M56 55 Q60 59.5 64 55" />
                    <circle class="pk" cx="49.5" cy="55" r="2.4" /><circle class="pk" cx="70.5" cy="55" r="2.4" />
                </g>
            </g>
            <!-- 2: a marching drum, its cords in a zigzag, two sticks crossed on it -->
            <g v-else-if="machine === 'drums' && pic === 2">
                <path class="red" d="M24 33 V63 A36 9 0 0 0 96 63 V33 Z" />
                <path class="sh" d="M28 41 V58 Q31 60 33 61 V43 Q30 42.5 28 41 Z" />
                <path class="cordo" d="M27 39.5 L36 62.5 L46 41.5 L56 64 L66 42 L76 63.5 L86 41 L93 59" />
                <path class="cord" d="M27 39.5 L36 62.5 L46 41.5 L56 64 L66 42 L76 63.5 L86 41 L93 59" />
                <path class="blu" d="M24 59 V63 A36 9 0 0 0 96 63 V59 A36 9 0 0 1 24 59 Z" />
                <path class="blu" d="M24 33 V37.5 A36 9 0 0 0 96 37.5 V33 Z" />
                <ellipse class="w" cx="60" cy="33" rx="36" ry="9" />
                <path class="sko" d="M30 7 L76 30 M90 7 L44 30" />
                <path class="sk" d="M30 7 L76 30 M90 7 L44 30" />
                <circle class="map" cx="76" cy="30" r="2.6" /><circle class="map" cx="44" cy="30" r="2.6" />
            </g>
            <!-- 3: a drum machine: a small screen, two knobs, eight pads, some lit -->
            <g v-else-if="machine === 'drums' && pic === 3">
                <rect class="syn" x="8" y="8" width="104" height="66" rx="6" />
                <path class="sh" d="M14 11 H106 a4 4 0 0 1 3 2.5 H11 a4 4 0 0 1 3 -2.5 Z" />
                <rect class="scrbg" x="16" y="14" width="30" height="11" rx="1.5" />
                <path class="wave" d="M19 22 V17 M22 22 V19 M25 22 V16.5 M28 22 V20 M31 22 V18 M34 22 V21 M37 22 V17.5 M40 22 V19.5 M43 22 V18.5" />
                <circle class="w" cx="60" cy="19.5" r="4" /><path class="l" d="M60 19.5 L62.5 16.5" />
                <circle class="w" cx="73" cy="19.5" r="4" /><path class="l" d="M73 19.5 L70 17" />
                <circle class="red" cx="100" cy="19.5" r="3.6" /><path class="w" d="M98.8 17.5 L101.8 19.5 L98.8 21.5 Z" />
                <rect class="org" x="16" y="30" width="19" height="16" rx="3" />
                <rect class="pad" x="39" y="30" width="19" height="16" rx="3" />
                <rect class="yel" x="62" y="30" width="19" height="16" rx="3" />
                <rect class="pad" x="85" y="30" width="19" height="16" rx="3" />
                <rect class="pad" x="16" y="50" width="19" height="16" rx="3" />
                <rect class="pnk" x="39" y="50" width="19" height="16" rx="3" />
                <rect class="pad" x="62" y="50" width="19" height="16" rx="3" />
                <rect class="tea" x="85" y="50" width="19" height="16" rx="3" />
                <path class="sh" d="M18.5 32.5 H32.5 V35 H18.5 Z M64.5 32.5 H78.5 V35 H64.5 Z M41.5 52.5 H55.5 V55 H41.5 Z M87.5 52.5 H101.5 V55 H87.5 Z" />
            </g>
            <!-- 4: bongos: two wooden drums joined, a big one and a small one -->
            <g v-else-if="machine === 'drums' && pic === 4">
                <rect class="wd2" x="56" y="44" width="14" height="10" rx="1.5" />
                <path class="wood" d="M14 28 L20.5 67 Q38 74 55.5 67 L62 28 Z" />
                <path class="dk" d="M17.6 49.5 Q38 55 58.4 49.5 L57.9 53 Q38 58.5 18.1 53 Z" />
                <path class="sh" d="M18 34 L22 64 Q24 65 26 65.5 L22.5 36 Q20 35 18 34 Z" />
                <path class="chr" d="M14 28 V32 A24 7 0 0 0 62 32 V28 Z" />
                <rect class="chr" x="21" y="37" width="2.6" height="8" rx="1" />
                <rect class="chr" x="36.7" y="39" width="2.6" height="8" rx="1" />
                <rect class="chr" x="52.4" y="37" width="2.6" height="8" rx="1" />
                <ellipse class="cre" cx="38" cy="28" rx="24" ry="7" />
                <path class="wood" d="M66 35 L71 67 Q84.5 73 98 67 L103 35 Z" />
                <path class="dk" d="M68.8 51.5 Q84.5 56 100.2 51.5 L99.7 55 Q84.5 59.5 69.3 55 Z" />
                <path class="chr" d="M66 35 V38.5 A18.5 5.6 0 0 0 103 38.5 V35 Z" />
                <rect class="chr" x="72.3" y="42.5" width="2.4" height="7" rx="1" />
                <rect class="chr" x="83.3" y="44" width="2.4" height="7" rx="1" />
                <rect class="chr" x="94.3" y="42.5" width="2.4" height="7" rx="1" />
                <ellipse class="cre" cx="84.5" cy="35" rx="18.5" ry="5.6" />
            </g>

            <!-- ═══ Drift ═══ -->
            <!-- 1: a violin, tilted, and its bow across the strings by the bridge -->
            <g v-else-if="machine === 'drift' && pic === 1">
                <g transform="translate(58 40) rotate(32) scale(.92) translate(-50 -40)">
                    <path class="k" d="M47.5 6 L52.5 6 L54 60 L46 60 Z" />
                    <path class="l" d="M45 6 H47 M45 10 H47 M53 6 H55 M53 10 H55" />
                    <rect class="wood" x="47" y="1" width="6" height="11" rx="2" />
                    <circle class="wood" cx="50" cy="-1" r="3.4" />
                    <path class="wood" d="M50 30 C58 30 64 32 64 39 C64 44 59 45 59 50 C59 55 66 56 66 66 C66 76 58 80 50 80 C42 80 34 76 34 66 C34 56 41 55 41 50 C41 45 36 44 36 39 C36 32 42 30 50 30 Z" />
                    <path class="sh" d="M40 36 C41 33 45 32 48 32 C44 34 42 36 40 40 Z" />
                    <path class="k" d="M47.5 30 L52.5 30 L53.5 58 L46.5 58 Z" />
                    <g class="nf">
                        <path class="l" d="M42.5 56 C40 60 45 63 42.5 68 M57.5 56 C60 60 55 63 57.5 68" />
                        <path class="w" d="M44 63.5 L56 63.5 L54.5 66.5 L45.5 66.5 Z" />
                        <path class="k" d="M46.5 69 L53.5 69 L52 78 L48 78 Z" />
                        <path class="s" d="M48.6 4 V69 M49.6 4 V69 M50.4 4 V69 M51.4 4 V69" />
                    </g>
                    <g class="face">
                        <path class="s" d="M48.6 4 V58 M49.6 4 V58 M50.4 4 V58 M51.4 4 V58" />
                        <ellipse class="k" cx="44.5" cy="66" rx="2" ry="2.6" /><circle class="w nst" cx="45.1" cy="65.1" r=".75" />
                        <ellipse class="k" cx="55.5" cy="66" rx="2" ry="2.6" /><circle class="w nst" cx="56.1" cy="65.1" r=".75" />
                        <path class="l" d="M46.5 71 Q50 75 53.5 71" />
                        <circle class="pk" cx="40" cy="70.5" r="2.3" /><circle class="pk" cx="60" cy="70.5" r="2.3" />
                    </g>
                </g>
                <g class="nf">
                    <path class="bow" d="M6 45 L110 72" />
                    <path class="hair" d="M8 48.5 L106 74" />
                    <rect class="k" x="103" y="68" width="9" height="5.5" rx="1" transform="rotate(15 107.5 70.75)" />
                </g>
                <g class="face">
                    <path class="bow" d="M6 35.6 L110 62.6" />
                    <path class="hair" d="M8 39.1 L106 64.6" />
                    <rect class="k" x="103" y="58.6" width="9" height="5.5" rx="1" transform="rotate(15 107.5 61.35)" />
                </g>
            </g>
            <!-- 2: a harp: its golden pillar and neck, the soundboard, the strings (the Cs red) -->
            <g v-else-if="machine === 'drift' && pic === 2">
                <path class="wood" d="M34 73 L50 73 L104 20 L97 15 Z" />
                <path class="sh" d="M37 71 L42 71 L98 18.5 L96.5 17.5 Z" />
                <path class="hs1" d="M26 13.9 V73 M32 15.3 V73 M44 20 V64.1 M50 21.6 V58.8 M56 22.2 V53.4 M68 20.1 V42.7 M74 18.2 V37.4 M80 16.4 V32 M92 17.2 V21.3" />
                <path class="hs2" d="M38 17.7 V69.4 M62 21.5 V48.1 M86 15.9 V26.7" />
                <path class="bra" d="M16 8 C34 2 44 18 62 14 C78 10 86 2 104 14 L100 21 C84 10 78 18 62 21 C44 25 32 10 20 15 Z" />
                <rect class="bra" x="13.5" y="11" width="8" height="63" rx="2" />
                <rect class="bra" x="12.5" y="40" width="10" height="5" rx="1.5" />
                <circle class="bra" cx="17.5" cy="7.5" r="5" />
                <path class="sh" d="M15.5 14 H17 V70 H15.5 Z" />
                <rect class="wd2" x="10" y="72.5" width="44" height="6.5" rx="2" />
            </g>
            <!-- 3: an accordion: its bellows open, buttons on the left, keys on the right -->
            <g v-else-if="machine === 'drift' && pic === 3">
                <path class="k" d="M32 15 L80 11 V71 L32 67 Z" />
                <path class="belw" d="M36 14.7 V67.3 M44 14 V68 M52 13.4 V68.6 M60 12.7 V69.3 M68 12 V70 M76 11.3 V70.7" />
                <path class="red" d="M10 14 Q8 14 8 16 V66 Q8 68 10 68 H33 V14 Z" />
                <path class="sh" d="M11 17 H14 V65 H11 Z" />
                <g class="btn">
                    <circle cx="17" cy="22" r="1.9" /><circle cx="23" cy="25" r="1.9" /><circle cx="29" cy="22" r="1.9" />
                    <circle cx="17" cy="30" r="1.9" /><circle cx="23" cy="33" r="1.9" /><circle cx="29" cy="30" r="1.9" />
                    <circle cx="17" cy="38" r="1.9" /><circle cx="23" cy="41" r="1.9" /><circle cx="29" cy="38" r="1.9" />
                    <circle cx="17" cy="46" r="1.9" /><circle cx="23" cy="49" r="1.9" /><circle cx="29" cy="46" r="1.9" />
                    <circle cx="17" cy="54" r="1.9" /><circle cx="23" cy="57" r="1.9" /><circle cx="29" cy="54" r="1.9" />
                </g>
                <path class="red" d="M79 9 H110 Q112 9 112 11 V71 Q112 73 110 73 H79 Z" />
                <rect class="chr" x="98" y="13" width="10" height="56" rx="2" />
                <path class="grille" d="M103 17 V65" />
                <rect class="w" x="82" y="13" width="13" height="56" rx="1" />
                <path class="l" d="M82 20 H95 M82 27 H95 M82 34 H95 M82 41 H95 M82 48 H95 M82 55 H95 M82 62 H95" />
                <rect class="k" x="82" y="17.8" width="7" height="4.4" rx=".6" /><rect class="k" x="82" y="24.8" width="7" height="4.4" rx=".6" />
                <rect class="k" x="82" y="38.8" width="7" height="4.4" rx=".6" /><rect class="k" x="82" y="45.8" width="7" height="4.4" rx=".6" />
                <rect class="k" x="82" y="52.8" width="7" height="4.4" rx=".6" />
            </g>
            <!-- 4: a violin resting on a cloud, its notes drifting up -->
            <g v-else-if="machine === 'drift' && pic === 4">
                <path class="w" d="M15 70 C5 70 4 57 15 56 C14 46 28 42 36 49 C40 39 58 37 64 47 C71 41 88 43 89 53 C101 51 109 63 100 70 Z" />
                <path class="sh2" d="M18 66 C12 66 11 60 17 59 M38 52 C42 45 52 43 58 48" />
                <g transform="translate(58 44) rotate(74) scale(.74) translate(-50 -40)">
                    <path class="k" d="M47.5 6 L52.5 6 L54 60 L46 60 Z" />
                    <path class="l" d="M45 6 H47 M45 10 H47 M53 6 H55 M53 10 H55" />
                    <rect class="wood" x="47" y="1" width="6" height="11" rx="2" />
                    <circle class="wood" cx="50" cy="-1" r="3.4" />
                    <path class="wood" d="M50 30 C58 30 64 32 64 39 C64 44 59 45 59 50 C59 55 66 56 66 66 C66 76 58 80 50 80 C42 80 34 76 34 66 C34 56 41 55 41 50 C41 45 36 44 36 39 C36 32 42 30 50 30 Z" />
                    <path class="k" d="M47.5 30 L52.5 30 L53.5 58 L46.5 58 Z" />
                    <path class="l" d="M42.5 56 C40 60 45 63 42.5 68 M57.5 56 C60 60 55 63 57.5 68" />
                    <path class="w" d="M44 63.5 L56 63.5 L54.5 66.5 L45.5 66.5 Z" />
                    <path class="k" d="M46.5 69 L53.5 69 L52 78 L48 78 Z" />
                    <path class="s" d="M48.6 4 V69 M49.6 4 V69 M50.4 4 V69 M51.4 4 V69" />
                </g>
                <g class="note">
                    <ellipse class="k" cx="24" cy="30" rx="3.4" ry="2.5" transform="rotate(-22 24 30)" />
                    <ellipse class="k" cx="37" cy="25" rx="3.4" ry="2.5" transform="rotate(-22 37 25)" />
                    <path class="stem" d="M27 29 V13 M40 24 V8" />
                    <path class="beam" d="M27 13 L40 8" />
                    <ellipse class="k" cx="86" cy="24" rx="3.4" ry="2.5" transform="rotate(-22 86 24)" />
                    <path class="stem" d="M89 23 V7 Q93 11 94 16" />
                </g>
                <path class="star" d="M62 10 L63.3 14.2 L67.5 15.5 L63.3 16.8 L62 21 L60.7 16.8 L56.5 15.5 L60.7 14.2 Z" />
                <path class="star" d="M104 30 L104.9 32.6 L107.5 33.5 L104.9 34.4 L104 37 L103.1 34.4 L100.5 33.5 L103.1 32.6 Z" />
            </g>
        </g>
    </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ machine: string; look?: string; pic?: number }>(), { look: 'outline', pic: 1 });
</script>

<style scoped>
.mp {
    --ink: #2b2541;
    --sw: 1.6px;
    overflow: visible;
    display: block;
}

.mp * { stroke: var(--ink); stroke-width: var(--sw); stroke-linejoin: round; stroke-linecap: round; }

/* The instruments' own colours */
.mp .k { fill: var(--ink); }
.mp .w { fill: #fff; }
.mp .syn { fill: #3b3652; }
.mp .scr { fill: #7fe6d0; }
.mp .scrbg { fill: #1f2433; }
.mp .red { fill: #d9443a; }
.mp .blu { fill: #2f62c9; }
.mp .wood { fill: #b06a32; }
.mp .wd2 { fill: #7a3f1d; }
.mp .wd3 { fill: #94481f; }
.mp .map { fill: #efcb91; }
.mp .bra { fill: #e6b23a; }
.mp .chr { fill: #d7dce4; }
.mp .cre { fill: #f6ecd6; }
.mp .cre2 { fill: #ece8de; }
.mp .yel { fill: #f4c430; }
.mp .org { fill: #f08a2c; }
.mp .tea { fill: #2fb9a8; }
.mp .pnk { fill: #f06fa0; }
.mp .grn { fill: #46b96a; }
.mp .cbf { fill: #3d8be0; }
.mp .pad { fill: #5d5872; }
.mp .amp { fill: #3a3547; }
.mp .grl { fill: #4d475e; }
.mp .cone1 { fill: #27232f; }
.mp .cone2 { fill: #3d3850; }
.mp .cone3 { fill: #67617c; }
.mp .burst { fill: #5a2412; }
.mp .burst2 { fill: #e8962c; stroke: none; }
.mp .l { fill: none; }
.mp .s { fill: none; stroke-width: .6px; }
.mp .sh { fill: #fff; opacity: .28; stroke: none; }
.mp .sh2 { fill: none; stroke: #c9d3e6; stroke-width: 1.2px; }
.mp .dk { fill: #000; opacity: .16; stroke: none; }
.mp .ki { stroke: #fff; stroke-width: 1.3px; fill: none; }
.mp .kio { stroke: #f08a2c; stroke-width: 1.8px; fill: none; }
.mp .wave { stroke: #7fe6d0; stroke-width: 1.4px; fill: none; }
.mp .wave2 { stroke: #7fe6d0; stroke-width: 2.2px; fill: none; filter: drop-shadow(0 0 1.5px #7fe6d0); }
.mp .jacks circle { fill: #2f2b3c; stroke: #9aa3b3; stroke-width: 1.3px; }
.mp .cab { fill: none; stroke-width: 4.4px; }
.mp .cabc { fill: none; stroke-width: 2.4px; }
.mp .cr { stroke: #e8473a; }
.mp .cy { stroke: #f4c430; }
.mp .cb { stroke: #3d8be0; }
.mp .strap { fill: none; stroke-width: 2.6px; }
.mp .wv { stroke-width: 2.2px; }
.mp .pin { stroke: #9aa3b3; stroke-width: 2px; }
.mp .stem { fill: none; stroke-width: 1.5px; }
.mp .beam { fill: none; stroke-width: 2.6px; }
.mp .cablek { fill: none; stroke-width: 2.2px; }
.mp .cordo { fill: none; stroke-width: 3.6px; }
.mp .cord { fill: none; stroke: #f6ecd6; stroke-width: 1.6px; }
.mp .hs1 { fill: none; stroke: #f6ecd6; stroke-width: .9px; }
.mp .hs2 { fill: none; stroke: #e8473a; stroke-width: 1.1px; }
.mp .belw { fill: none; stroke: #f6ecd6; stroke-width: 1.6px; }
.mp .btn circle { fill: #fff; stroke-width: .9px; }
.mp .grille { fill: none; stroke: #9aa3b3; stroke-width: 6px; stroke-dasharray: .1 2.6; }
.mp .star { fill: #f4c430; stroke-width: 1.2px; }
.mp .bow { stroke: #8a5a2b; stroke-width: 2.4px; fill: none; }
.mp .hair { stroke: #f3e9d2; stroke-width: 1.2px; fill: none; }
.mp .sko { fill: none; stroke-width: 5px; }
.mp .sk { fill: none; stroke: #e2b27a; stroke-width: 2.8px; }
.mp .pk { fill: #f58fae; opacity: .7; stroke: none; }
.mp .nst { stroke: none; }
.mp .mw { stroke: #fff; }
.mp .face { display: none; }

/* MOCK60 START: the styles */
/* flat: no outlines; what an outline drew is a darker shade */
.mp-flat .art * { stroke: none; }
.mp-flat .l, .mp-flat .s, .mp-flat .stem, .mp-flat .beam, .mp-flat .wv, .mp-flat .strap, .mp-flat .cablek { stroke: color-mix(in srgb, var(--ink) 70%, transparent); }
.mp-flat .ki { stroke: #fff; } .mp-flat .kio { stroke: #f08a2c; } .mp-flat .wave, .mp-flat .wave2 { stroke: #7fe6d0; }
.mp-flat .cr { stroke: #e8473a; } .mp-flat .cy { stroke: #f4c430; } .mp-flat .cb { stroke: #3d8be0; }
.mp-flat .cord { stroke: #f6ecd6; } .mp-flat .hs1 { stroke: #f6ecd6; } .mp-flat .hs2 { stroke: #e8473a; } .mp-flat .belw { stroke: #f6ecd6; }
.mp-flat .grille, .mp-flat .pin { stroke: #9aa3b3; } .mp-flat .bow { stroke: #8a5a2b; } .mp-flat .hair { stroke: #f3e9d2; }
.mp-flat .sk { stroke: #e2b27a; } .mp-flat .sh2 { stroke: #c9d3e6; } .mp-flat .mw { stroke: #fff; }
.mp-flat .jacks circle { stroke: #9aa3b3; }
.mp-flat .sh { opacity: .4; }
.mp-flat .w { fill: #fbfbfd; }
.mp-flat .art { filter: drop-shadow(0 2px 0 rgba(43, 37, 65, .25)); }

/* glossy: each part lit from the top left, like a plastic toy */
.mp-glossy .art :is(rect, circle, ellipse, path):not(.l, .s, .sh, .sh2, .dk, .bow, .hair, .cab, .cabc, .wv, .ki, .kio, .wave, .wave2, .stem, .beam, .strap, .cablek, .cordo, .cord, .hs1, .hs2, .belw, .grille, .sko, .sk, .pin, .pk, .nst) { filter: url(#mp60-gloss); }
.mp-glossy .art { filter: drop-shadow(0 2.5px 1.5px rgba(43, 37, 65, .35)); }

/* crayon: drawn by hand, a little wobbly, the paper showing through */
.mp-crayon { --sw: 1.9px; --ink: #3a3350; }
.mp-crayon .art { filter: url(#mp60-crayon); }

/* pixel: like an old video game */
.mp-pixel .art { filter: url(#mp60-pixel); }
.mp-pixel { image-rendering: pixelated; }

/* faces: each one a friendly face */
.mp-faces .face { display: inline; }
.mp-faces .nf { display: none; }
/* MOCK60 END */

/* The dark themes: a white edge round the picture, so its outline and stands show on a dark card */
html:not(.theme-sunrise) .mp { filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
</style>
