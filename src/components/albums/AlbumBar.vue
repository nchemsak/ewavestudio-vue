<!-- components/albums/AlbumBar.vue -->
<!-- The three albums over an Open list (item 84, the maintainer's note 1 after PR 206): All, and a key
     for each with its cover, name and how many saves are in it; the one chosen has its name under
     them, to change. The list always opens on All. ProjectControls holds the choice and the names
     (src/lib/storage/albums.ts), and moves a save with AlbumPick. -->
<template>
    <div class="al-bar">
        <div class="al-keys" role="group" aria-label="Albums">
            <button type="button" class="al-key al-all hw-cap" :aria-pressed="!album" @click.stop="choose(0)">All <small>{{ saves.length }}</small></button>
            <button v-for="n in ALBUMS" :key="n" type="button" class="al-key hw-cap" :aria-pressed="album === n"
                :aria-label="`${names[n - 1]}, ${songs(n)}`" :title="names[n - 1]" @click.stop="choose(n)">
                <AlbumCover :album="n" /><span class="al-name">{{ names[n - 1] }}</span><small v-if="count(n)">{{ count(n) }}</small>
            </button>
        </div>
        <div v-if="album" class="al-head">
            <AlbumCover class="al-big" :album="album" />
            <label class="al-title">
                <!-- As wide as the name in it (the hidden copy), so the pencil stays beside it -->
                <span class="al-size" aria-hidden="true">{{ typed ?? names[album - 1] }}</span>
                <input :value="typed ?? names[album - 1]" type="text" :maxlength="ALBUM_NAME_MAX" aria-label="Album name" title="Change its name"
                    enterkeyhint="done" @input="typed = field($event).value" @focus="field($event).select()"
                    @blur="keep" @keydown.enter.prevent="field($event).blur()"
                    @keydown.escape.stop.prevent="typed = null; field($event).blur()" />
                <span class="al-pencil" aria-hidden="true">✎</span>
            </label>
            <small class="al-count">{{ songs(album) }}</small>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { ALBUMS, ALBUM_NAME_MAX } from '../../lib/storage/albums';
import AlbumCover from './AlbumCover.vue';

const props = defineProps<{ saves: { meta?: { album?: number } }[]; names: string[]; album: number }>();
const emit = defineEmits<{ (e: 'choose', album: number): void; (e: 'rename', album: number, name: string): void }>();

const count = (n: number) => props.saves.filter((p) => p.meta?.album === n).length;
const songs = (n: number) => { const c = count(n); return c ? `${c} song${c === 1 ? '' : 's'}` : 'no songs yet'; };
const choose = (n: number) => emit('choose', n === props.album ? 0 : n);

// The name as it's typed; null: not being typed, so the box has the album's. Enter or a click
// elsewhere keeps it (trimmed; nothing typed is "Album 1" again), Escape doesn't
const typed = ref<string | null>(null);
watch(() => props.album, () => { typed.value = null; });
const field = (e: Event) => e.target as HTMLInputElement;
function keep() {
    if (typed.value !== null) emit('rename', props.album, typed.value);
    typed.value = null;
}
</script>

<style scoped>
.al-bar {
    container-type: inline-size;
    color: var(--pt-text);
}

.al-keys {
    display: grid;
    grid-template-columns: auto repeat(3, minmax(0, 1fr));
    gap: var(--al-gap, 6px);
    padding: 0 2px 3px; /* the caps' edges */
}

.al-key {
    min-width: 0;
    height: var(--al-h, 36px);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--al-r, 8px);
    font: inherit;
    font-size: var(--al-fs, 12px);
    font-weight: 700;
    white-space: nowrap;
}

.al-all {
    padding: 0 12px;
}

.al-key[aria-pressed='true'] {
    color: var(--hw-led, #6fe3b4);
}

.al-key small,
.al-count {
    font-size: .9em;
    font-weight: 400;
    opacity: .75;
}

.al-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* The chosen album: its cover, its name to change, and how many songs */
.al-head {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 10px;
    align-items: center;
    padding: 8px 2px 4px;
}

.al-big {
    --al-cover: var(--al-big, 44px);
    grid-row: span 2;
    border-width: 2px;
    border-radius: 5px;
}

.al-title {
    justify-self: start;
    align-self: end;
    max-width: 100%;
    display: inline-grid;
    grid-template-columns: minmax(0, auto) auto;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: var(--al-title, 17px);
    font-weight: 700;
    cursor: text;
}

.al-size,
.al-title input {
    grid-area: 1 / 1;
    min-width: 0;
    padding: 1px 4px;
    margin-left: -4px;
    font: inherit;
    line-height: 1.3;
}

.al-size {
    min-width: 6ch;
    overflow: hidden;
    white-space: pre;
    visibility: hidden;
}

.al-title input {
    width: 100%;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: inherit;
    text-overflow: ellipsis;
}

.al-title:hover input {
    background: color-mix(in oklab, currentColor, transparent 92%);
}

.al-title input:focus {
    outline: 2px solid var(--hw-led, #6fe3b4);
    outline-offset: 1px;
}

.al-pencil {
    font-size: .8em;
    font-weight: 400;
    opacity: .6;
}

.al-count {
    align-self: start;
    font-size: var(--al-fs, 12px);
}

/* The Simple view's list: each name under its cover, which has the room for it */
@container (max-width: 480px) {
    .al-key {
        height: calc(var(--al-h, 36px) + 14px);
        flex-direction: column;
        gap: 3px;
        padding: 0 5px;
    }

    .al-name {
        max-width: 100%;
        font-size: .92em;
        line-height: 1.2;
    }

    .al-key:not(.al-all) small {
        display: none;
    }
}

/* A phone's: covers alone with their numbers, and the chosen one's name on one line */
@container (max-width: 330px) {
    .al-name {
        display: none;
    }

    .al-key,
    .al-all {
        height: var(--al-h, 34px);
        flex-direction: row;
        padding: 0 4px;
        gap: 4px;
    }

    .al-key:not(.al-all) small {
        display: inline;
    }

    .al-all {
        padding: 0 8px;
    }

    .al-big {
        display: none;
    }

    .al-head {
        grid-template-columns: minmax(0, 1fr) auto;
        padding: 2px 2px 2px 6px;
    }

    .al-title {
        --al-title: 14px;
        align-self: center;
    }

    .al-count {
        align-self: center;
    }
}

/* On a touch screen the box's text is 16 px, or an iPad zooms in as it takes focus (item 74) */
@media (pointer: coarse) {
    .al-title {
        --al-title: 16px;
    }
}
</style>
