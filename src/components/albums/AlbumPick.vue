<!-- components/albums/AlbumPick.vue -->
<!-- A save's album in an Open list's row (item 84): its cover, and once that's pressed, in the rest of
     the row's place, the three albums and none to choose from. Escape leaves it as it was. One with its
     ten songs (item 115) is dim and says so; pressed, nothing moves. -->
<template>
    <button v-if="!open" ref="sleeve" type="button" class="al-sleeve" :aria-label="`Album of ${save}: ${album ? names[album - 1] : 'none'}`"
        :title="album ? `In “${names[album - 1]}”: press to move it` : 'Put it in an album'" @click.stop="emit('open')">
        <AlbumCover :cover="album ? covers[album - 1] : undefined" />
    </button>
    <div v-else ref="row" class="al-pick" role="group" :aria-label="`Album for ${save}`" @keydown.escape.stop.prevent="emit('close')">
        <button v-for="n in CHOICES" :key="n" type="button" class="al-choice hw-cap" :aria-pressed="n === (album ?? 0)"
            :aria-disabled="noRoom(n) ? 'true' : undefined" :aria-label="n ? names[n - 1] + (noRoom(n) ? ', full' : '') : 'No album'"
            :title="n ? (noRoom(n) ? `“${names[n - 1]}” is full: an album takes ${ALBUM_MAX} songs` : names[n - 1]) : 'No album'" @click.stop="choose(n)">
            <AlbumCover :cover="n ? covers[n - 1] : undefined" /><span class="al-name">{{ n ? names[n - 1] : 'None' }}</span><small v-if="noRoom(n)">Full</small>
        </button>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { ALBUMS, ALBUM_MAX, type Album, type Cover } from '../../lib/storage/albums';
import { say } from '../../lib/say';
import AlbumCover from './AlbumCover.vue';

const props = defineProps<{ album?: Album; names: string[]; covers: Cover[]; full?: readonly Album[]; save: string; open: boolean }>();
const emit = defineEmits<{ (e: 'open'): void; (e: 'close'): void; (e: 'move', album: Album | null): void }>();
const CHOICES = [0, ...ALBUMS] as const;

const noRoom = (n: 0 | Album) => n !== (props.album ?? 0) && !!props.full?.includes(n as Album);
function choose(n: 0 | Album) {
    if (noRoom(n)) { say(`“${props.names[n - 1]}” is full`); return; }
    if (n !== (props.album ?? 0)) emit('move', n || null);
    emit('close');
}

// The keyboard goes along: to where the save is as the row opens, back to its cover as it closes
const sleeve = ref<HTMLElement | null>(null);
const row = ref<HTMLElement | null>(null);
watch(() => props.open, (open) => {
    const had = open || !!row.value?.contains(document.activeElement);
    if (had) nextTick(() => (open ? row.value?.querySelector<HTMLElement>("[aria-pressed='true']") : sleeve.value)?.focus({ preventScroll: true }));
});
</script>

<style scoped>
.al-sleeve {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--pt-muted, #9aa0b4);
    cursor: pointer;
}

.al-sleeve:hover .al-cover {
    transform: scale(1.12);
}

.al-pick {
    container-type: inline-size;
    flex: 1;
    min-width: 0;
    height: 100%;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: center;
    gap: var(--al-gap, 5px);
    padding: 0 6px 2px 2px;
}

.al-choice {
    min-width: 0;
    height: var(--al-pick, 30px);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0 6px;
    border: 0;
    border-radius: var(--al-r, 7px);
    font: inherit;
    font-size: var(--al-fs, 12px);
    white-space: nowrap;
}

.al-choice[aria-pressed='true'] {
    color: var(--hw-led, #6fe3b4);
}

.al-choice[aria-disabled] {
    opacity: .5;
    cursor: not-allowed;
}

.al-choice small {
    flex: none;
    font-size: .9em;
    opacity: .85;
}

.al-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* No room for whole names: covers alone (their names in the titles) */
@container (max-width: 470px) {
    .al-name {
        display: none;
    }
}

/* A small phone's: Full under the cover */
@container (max-width: 230px) {
    .al-choice[aria-disabled] {
        --al-cover: 15px;
        flex-direction: column;
        gap: 1px;
        padding: 0;
        line-height: 1;
    }

    .al-choice small {
        font-size: 10px;
    }
}
</style>
