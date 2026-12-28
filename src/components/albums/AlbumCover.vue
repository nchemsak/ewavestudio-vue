<!-- components/albums/AlbumCover.vue -->
<!-- An album's picture, the same in every theme, as the machines' pictures are: a sunset, the sea or hills
     to begin with (item 84, the designer's sketch), or one of the eleven more the maintainer picked (item
     100); a dashed square for no album. `--al-cover` is its size. -->
<template>
    <span class="al-cover" :class="cover ? `is-${cover}` : 'none'" aria-hidden="true"></span>
</template>

<script setup lang="ts">
import type { Cover } from '../../lib/storage/albums';

defineProps<{ cover?: Cover }>();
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

.none {
    border: 1.5px dashed color-mix(in oklab, currentColor, transparent 45%);
    box-shadow: none;
}

.is-sun { background-image: url('./sun.svg'); }
.is-sea { background-image: url('./sea.svg'); }
.is-hills { background-image: url('./hills.svg'); }
.is-beach { background-image: url('./beach.svg'); }
.is-moon { background-image: url('./moon.svg'); }
.is-planet { background-image: url('./planet.svg'); }
.is-city-day { background-image: url('./city-day.svg'); }
.is-city-night { background-image: url('./city-night.svg'); }
.is-night-drive { background-image: url('./night-drive.svg'); }
.is-fire { background-image: url('./fire.svg'); }
.is-cassette { background-image: url('./cassette.svg'); }
.is-swirl { background-image: url('./swirl.svg'); }
.is-jellyfish { background-image: url('./jellyfish.svg'); }
.is-blossom { background-image: url('./blossom.svg'); }
</style>
