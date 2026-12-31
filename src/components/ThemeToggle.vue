<template>
    <!-- The dark ones lightest to darkest (PR 92) and Flat (item 103), two by two in the gear, then
         Sunrise, the light one (item 55): the ones the view showing offers (item 66: the Full view's
         gear has the dark ones only; the Simple view's and phone mode's ☰ menu all five). A pick is
         the view's own -->
    <div class="pt-btn-group" role="group" aria-label="Theme">
        <button v-for="t in offered" :key="t" class="pt-btn hw-led-mini" :class="{ 'is-active': theme === t }"
            :aria-pressed="theme === t" @click="setTheme(t)">{{ NAMES[t] }}</button>
    </div>
</template>

<script setup lang="ts">
import { useTheme, type ThemeName } from '../composables/useTheme';
const { theme, offered, setTheme } = useTheme();
const NAMES: Record<ThemeName, string> = { synthwave: 'Synthwave', analog: 'Analog', dark: 'Dark', flat: 'Flat', sunrise: 'Sunrise' };
</script>

<style scoped>
/* The chosen theme's button stays down, its LED lit (_hardware.scss); the label sits a
   little lower, under the LED */
.pt-btn {
    padding-top: 10px;
    padding-bottom: 6px;
}
</style>
