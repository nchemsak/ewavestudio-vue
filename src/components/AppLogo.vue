<!-- components/AppLogo.vue -->
<!-- The logo (item 93, the maintainer's notes 2 and 2b after PR 214: "colors that match the theme
     colors"): the sun going down into a wave, in the theme's own colours (--logo-1 to --logo-3), and
     with `words` the app's name beside it. The drawing is src/lib/logo.ts. `label` names it to a
     screen reader; without one it's only a picture beside words that say the same. -->
<template>
    <span class="al" :role="label ? 'img' : undefined" :aria-label="label">
        <svg class="al-mark" viewBox="0 0 64 64" aria-hidden="true">
            <defs>
                <linearGradient :id="id" x1="0" y1="0" x2="0" y2="1">
                    <stop v-for="(at, i) in LOGO_STOPS" :key="i" :offset="at" :style="{ stopColor: `var(--logo-${i + 1})` }" />
                </linearGradient>
                <mask :id="`${id}-m`">
                    <rect width="64" height="64" fill="#fff" />
                    <path v-for="w in LOGO_WAVES" :key="w.d" :d="w.d" :stroke-width="w.width" fill="none" stroke="#000" />
                </mask>
            </defs>
            <circle cx="32" cy="32" r="29" :fill="`url(#${id})`" :mask="`url(#${id}-m)`" />
        </svg>
        <b v-if="words" class="al-words" :aria-hidden="label ? true : undefined">Ephemeral <br>Wave</b>
    </span>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { LOGO_STOPS, LOGO_WAVES } from '../lib/logo'

defineProps<{ words?: boolean; label?: string }>()
// (a letter first and no colon: it goes in url(#…))
const id = `logo-${useId().replace(/[^\w-]/g, '')}`
</script>

<style scoped>
.al {
    display: inline-flex;
    align-items: center;
    gap: calc(var(--logo-size, 44px) * .22);
}

.al-mark {
    flex: none;
    display: block;
    width: var(--logo-size, 44px);
    height: var(--logo-size, 44px);
}

.al-words {
    font: 700 calc(var(--logo-size, 44px) * .36)/1.12 var(--pt-font);
    letter-spacing: .01em;
    color: var(--pt-text-strong, var(--pt-text));
    white-space: nowrap;
    text-align: left;
}
</style>
