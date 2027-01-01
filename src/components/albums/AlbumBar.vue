<!-- components/albums/AlbumBar.vue -->
<!-- The three albums over an Open list (item 84, the maintainer's note 1 after PR 206): All, and a key
     for each with its cover, name and how many saves are in it; the one chosen has its picture and its
     name under them, to change (the picture since item 100: pressed, the fourteen there are to pick
     from). All has a heading of the same height (item 115), so the songs start in the same place in all
     four, and an album's says how many of its ten it has. ProjectControls holds the choice, the names and
     the pictures (src/lib/storage/albums.ts), and moves a save with AlbumPick. -->
<template>
    <div class="al-bar">
        <div class="al-keys" role="group" aria-label="Albums">
            <button type="button" class="al-key al-all hw-cap" :aria-pressed="!album" @click.stop="choose(0)">All <small>{{ saves.length }}</small></button>
            <button v-for="n in ALBUMS" :key="n" type="button" class="al-key hw-cap" :aria-pressed="album === n"
                :aria-label="`${names[n - 1]}, ${songs(n)}`" :title="names[n - 1]" @click.stop="choose(n)">
                <AlbumCover :cover="covers[n - 1]" /><span class="al-name">{{ names[n - 1] }}</span><small v-if="count(n)">{{ count(n) }}</small>
            </button>
        </div>
        <div v-if="album" class="al-head">
            <button ref="picture" type="button" class="al-picture" :aria-expanded="picking" :aria-label="`Picture of ${names[album - 1]}: ${COVER_NAMES[covers[album - 1]]}`"
                title="Change its picture" @click.stop="pick(!picking)">
                <AlbumCover :cover="covers[album - 1]" /><span class="al-pencil" aria-hidden="true">✎</span>
            </button>
            <label class="al-title">
                <!-- As wide as the name in it (the hidden copy), so the pencil stays beside it -->
                <span class="al-size" aria-hidden="true">{{ typed ?? names[album - 1] }}</span>
                <input :value="typed ?? names[album - 1]" type="text" :maxlength="ALBUM_NAME_MAX" aria-label="Album name" title="Change its name"
                    enterkeyhint="done" @input="typed = field($event).value" @focus="field($event).select()"
                    @blur="keep" @keydown.enter.prevent="field($event).blur()"
                    @keydown.escape.stop.prevent="typed = null; field($event).blur()" />
                <span class="al-pencil" aria-hidden="true">✎</span>
            </label>
            <small class="al-count">{{ room(album) }}</small>
            <div v-if="picking" ref="pictures" class="al-pictures" role="group" :aria-label="`Pictures for ${names[album - 1]}`" @keydown.escape.stop.prevent="pick(false)">
                <button v-for="c in COVERS" :key="c" type="button" :aria-pressed="c === covers[album - 1]" :aria-label="COVER_NAMES[c]" :title="COVER_NAMES[c]"
                    @click.stop="choosePicture(c)"><AlbumCover :cover="c" /></button>
            </div>
        </div>
        <!-- All's: nothing in it to press -->
        <div v-else class="al-head al-everything">
            <span class="al-fan" aria-hidden="true"><AlbumCover v-for="n in ALBUMS" :key="n" :cover="covers[n - 1]" /></span>
            <b class="al-title">All songs</b>
            <small class="al-count">{{ saves.length }} song{{ saves.length === 1 ? '' : 's' }}</small>
        </div>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { ALBUMS, ALBUM_MAX, ALBUM_NAME_MAX, COVERS, songsIn, type Album, type Cover } from '../../lib/storage/albums';
import AlbumCover from './AlbumCover.vue';

const props = defineProps<{ saves: { meta?: { album?: number } }[]; names: string[]; covers: Cover[]; album: number }>();
const emit = defineEmits<{ (e: 'choose', album: number): void; (e: 'rename', album: number, name: string): void; (e: 'picture', album: number, cover: Cover): void }>();

const count = (n: number) => songsIn(props.saves, n as Album);
const songs = (n: number) => { const c = count(n); return c ? `${c} song${c === 1 ? '' : 's'}` : 'no songs yet'; };
// "3 of 10 songs", "10 of 10 songs: full"; one that had more before there was a limit: "14 songs: full"
const room = (n: number) => { const c = count(n); return !c ? songs(n) : c > ALBUM_MAX ? `${c} songs: full` : `${c} of ${ALBUM_MAX} songs${c === ALBUM_MAX ? ': full' : ''}`; };
// (the lit one stays lit: a list may open on it, item 115, and a press went to All until then)
const choose = (n: number) => { if (n !== props.album) emit('choose', n); };

// The name as it's typed; null: not being typed, so the box has the album's. Enter or a click
// elsewhere keeps it (trimmed; nothing typed is "Album 1" again), Escape doesn't
const typed = ref<string | null>(null);
watch(() => props.album, () => { typed.value = null; picking.value = false; });
const field = (e: Event) => e.target as HTMLInputElement;
function keep() {
    if (typed.value !== null) emit('rename', props.album, typed.value);
    typed.value = null;
}

// Its picture: one press shows them all, the next takes one. The keyboard goes along, as in AlbumPick
const COVER_NAMES: Record<Cover, string> = {
    sun: 'Sunset', sea: 'Sea', hills: 'Hills', beach: 'Beach', moon: 'Moon', planet: 'Planet', 'city-day': 'City by day', 'city-night': 'City at night',
    'night-drive': 'Night drive', fire: 'Fire', cassette: 'Cassette', swirl: 'Swirl', jellyfish: 'Jellyfish', blossom: 'Blossom',
};
const picking = ref(false);
const picture = ref<HTMLElement | null>(null), pictures = ref<HTMLElement | null>(null);
function pick(open: boolean) {
    picking.value = open;
    nextTick(() => (open ? pictures.value?.querySelector<HTMLElement>("[aria-pressed='true']") : picture.value)?.focus({ preventScroll: true }));
}
function choosePicture(c: Cover) {
    if (c !== props.covers[props.album - 1]) emit('picture', props.album, c);
    pick(false);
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

.al-picture {
    --al-cover: var(--al-big, 44px);
    grid-row: span 2;
    position: relative;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: inherit;
    cursor: pointer;
}

.al-picture .al-cover,
.al-fan .al-cover {
    border-width: 2px;
    border-radius: 5px;
}

/* All's: its words where an album's are, the three covers fanned out, no taller than one */
.al-everything {
    cursor: default;
}

.al-everything .al-title {
    padding: 1px 0;
    line-height: 1.3;
    cursor: default;
}

.al-fan {
    --al-fan: calc(var(--al-big, 44px) * .8);
    --al-cover: var(--al-fan);
    grid-row: span 2;
    position: relative;
    width: calc(var(--al-fan) * 1.9);
    height: var(--al-big, 44px);
}

.al-fan .al-cover {
    position: absolute;
    left: 4%;
    top: 12%;
    z-index: 2;
    box-shadow: 0 1px 4px rgb(0 0 0 / .45);
    transform: rotate(-8deg);
}

.al-fan .al-cover + .al-cover {
    left: 24%;
    top: 8%;
    z-index: 1;
    transform: none;
}

.al-fan .al-cover + .al-cover + .al-cover {
    left: 44%;
    top: 12%;
    z-index: 0;
    transform: rotate(8deg);
}

.al-picture:hover .al-cover,
.al-pictures button:hover .al-cover {
    transform: scale(1.06);
}

.al-picture .al-pencil {
    position: absolute;
    right: -5px;
    bottom: -5px;
    display: grid;
    place-items: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgb(0 0 0 / .45);
    color: #2a2430;
    font-size: 11px;
    line-height: 1;
    opacity: 1;
}

/* The fourteen, two rows of seven; the one it has in the LEDs' colour */
.al-pictures {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px 4px;
    margin-top: 10px;
}

.al-pictures button {
    --al-cover: min(100%, var(--al-choice, 40px));
    display: grid;
    place-items: center;
    height: calc(var(--al-choice, 40px) + 4px);
    min-width: 0;
    padding: 2px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
}

.al-pictures .al-cover {
    height: auto;
    aspect-ratio: 1;
}

.al-pictures button[aria-pressed='true'] .al-cover {
    border-color: var(--hw-led, #6fe3b4);
    box-shadow: 0 0 0 2px var(--hw-led, #6fe3b4);
}

.al-picture:focus-visible,
.al-pictures button:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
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
    width: 0; /* (its own 20 letters' width would push the pencil away from a short name) */
    min-width: calc(100% + 4px); /* (its margin's) */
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

    .al-picture {
        --al-cover: 26px;
        grid-row: auto;
        padding: 3px 5px 3px 2px;
    }

    .al-fan {
        --al-fan: 23px;
        grid-row: auto;
        height: 32px;
    }

    .al-picture .al-pencil {
        right: 0;
        bottom: -1px;
        width: 14px;
        height: 14px;
        font-size: 10px;
    }

    .al-head {
        grid-template-columns: auto minmax(0, 1fr);
        padding: 3px 2px 2px;
    }

    .al-pictures {
        --al-choice: 34px;
        gap: 2px;
        margin-top: 5px;
    }

    .al-title {
        --al-title: 14px;
        align-self: center;
    }

    .al-count {
        display: none; /* (it's on the album's key, and the name needs the room) */
    }
}

/* On a touch screen the box's text is 16 px, or an iPad zooms in as it takes focus (item 74) */
@media (pointer: coarse) {
    .al-title {
        --al-title: 16px;
    }
}
</style>
