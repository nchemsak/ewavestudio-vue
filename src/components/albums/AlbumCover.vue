<!-- components/albums/AlbumCover.vue -->
<!-- An album's cover (item 84, the designer's sketch): a sunset, the sea or hills, the same in every
     theme, as the machines' pictures are; a dashed square for no album. `--al-cover` is its size. -->
<template>
    <span class="al-cover" :class="`c${album || 0}`" aria-hidden="true"></span>
</template>

<script setup lang="ts">
defineProps<{ album?: number }>();
</script>

<style scoped>
.al-cover {
    flex: none;
    display: block;
    width: var(--al-cover, 20px);
    height: var(--al-cover, 20px);
    border: 1.5px solid #fff;
    border-radius: 4px;
    background-size: cover;
    background-origin: border-box;
    box-shadow: 0 1px 3px rgb(0 0 0 / .45);
}

.c0 {
    border: 1.5px dashed color-mix(in oklab, currentColor, transparent 45%);
    box-shadow: none;
}

.c1 { background-image: url('./sun.svg'); }
.c2 { background-image: url('./sea.svg'); }
.c3 { background-image: url('./hills.svg'); }
</style>
