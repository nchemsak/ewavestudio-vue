<!-- components/ShareNotice.vue -->
<!-- What the app opened with, when that needs a word, and Play with nothing to play. One of:
     - "“Moonlight”, shared with you": a share link's project (projectStore.fromLink,
       src/composables/useProjectSync.ts). Browsers don't start audio before a tap, and its own Play
       button is that tap. It goes once playing starts, on ✕, or when another project is opened.
       ("Shared pattern: Moonlight. Press Play" until item 85: it's a whole song, and Play is there.)
     - "“Night bus” is as you left it, not saved yet": work an earlier page left unsaved, opened from
       its safety copy (item 84: projectStore.leftOpen), with Save. It goes likewise, once it's saved,
       and by itself after LEFT_MS: Save's dot, and the ☰'s, go on saying so.
     - "Nothing to play yet. Tap a pad, or roll a song.": Play in an empty project (item 85), where it
       was silence. It has no key and lets a tap through; it goes with the first pad, with Stop, or
       after NOTHING_MS.
     - Something the person should know, until it's closed (item 86: tell(), src/lib/say.ts): that saving
       is off in this browser, or that a part of the app couldn't be fetched, with Reload. -->
<template>
    <div v-if="nothing" class="share-notice words" :class="{ raised }" role="status">Nothing to play yet. Tap a pad, or roll a song.</div>
    <div v-else-if="told" class="share-notice" :class="{ raised }" role="region" aria-label="Notice">
        <span class="share-notice-msg">{{ told.text }}</span>
        <button v-if="told.reload" type="button" class="pt-btn pt-btn-sm share-notice-go" @click="reload">Reload</button>
        <button type="button" class="pt-btn pt-btn-sm" aria-label="Close" @click="told = null">✕</button>
    </div>
    <div v-else-if="left" class="share-notice" :class="{ raised }" role="region" aria-label="Unsaved work">
        <span class="share-notice-msg" aria-live="polite"><b v-if="isName(name)">{{ name }}</b><template v-else>Your song</template> is as you left it, not saved yet</span>
        <button type="button" class="pt-btn pt-btn-sm share-notice-go" @click="emit('save')">Save</button>
        <button type="button" class="pt-btn pt-btn-sm" aria-label="Close" @click="leftSeen = true">✕</button>
    </div>
    <div v-else-if="shared" class="share-notice" :class="{ raised }" role="region" aria-label="Shared project">
        <span class="share-notice-msg" aria-live="polite">
            <template v-if="isName(name)"><b>{{ name }}</b>, shared with you</template><template v-else>A song, shared with you</template>
            <span class="share-notice-sub">(not saved here until you Save)</span>
        </span>
        <button type="button" class="pt-btn pt-btn-sm share-notice-go" data-keeps-brush data-keeps-pad-settings
            @click="emit('play')">▶ Play</button>
        <button type="button" class="pt-btn pt-btn-sm" aria-label="Close" @click="dismissedId = store.projectId">✕</button>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useProjectStore } from '../stores/projectStore'
import { isName } from '../lib/storage/saveList'
import { tell, told } from '../lib/say'

const props = defineProps<{
    playing: boolean
    empty?: boolean // nothing to play
    raised?: boolean // the Simple view: over its bottom bar, not on it
}>()
const emit = defineEmits<{ (e: 'play'): void; (e: 'save'): void }>()
const store = useProjectStore()
const name = computed(() => (store.name || '').trim())

// The project whose notice was closed (or played)
const dismissedId = ref('')
const shared = computed(() => store.fromLink && !store.leftOpen && !!store.projectId && dismissedId.value !== store.projectId)

// (only a page's start leaves anything open, so this is once a visit)
const LEFT_MS = 12000
const leftSeen = ref(false)
const left = computed(() => !!store.leftOpen && !leftSeen.value)
watch(left, (on) => { if (on) setTimeout(() => { leftSeen.value = true }, LEFT_MS) }, { immediate: true })

watch(() => props.playing, (p) => { if (p) { dismissedId.value = store.projectId; leftSeen.value = true } })

// Play pressed with nothing to play (not a pattern cleared while it plays)
const NOTHING_MS = 8000
const nothing = ref(false)
let nothingTimer: ReturnType<typeof setTimeout> | undefined
watch(() => props.playing, (p) => {
    clearTimeout(nothingTimer)
    nothing.value = p && !!props.empty
    if (nothing.value) nothingTimer = setTimeout(() => { nothing.value = false }, NOTHING_MS)
})
watch(() => props.empty, (e) => { if (!e) nothing.value = false })

// Only once the site answers: a page that's open is worth more than one that can't be. (The browser asks
// first about work that isn't saved, and the safety copy brings it back: item 84)
async function reload() {
    const there = await fetch('index.html', { cache: 'no-store' }).then((r) => r.ok, () => false)
    if (there) location.reload()
    else tell('There’s still no connection. What’s open goes on working: press Reload again later.', true)
}
</script>

<style scoped>
/* PwaNotice's look, at the bottom centre */
.share-notice {
    position: fixed;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    z-index: 2600; /* over phone mode and the Phone view button */
    display: flex;
    align-items: center;
    gap: 10px;
    width: max-content;
    max-width: calc(100vw - 32px);
    padding: 8px 10px 8px 14px;
    border: 1px solid transparent;
    border-radius: var(--pt-radius-sm);
    background:
        linear-gradient(145deg, var(--pt-panel), var(--pt-surface-2)) padding-box,
        linear-gradient(90deg, hsl(var(--pt-accent) 84% 64% / 0.95), hsl(calc(var(--pt-accent) + 10) 84% 64% / 0.95)) border-box;
    box-shadow: 0 8px 28px rgb(0 0 0 / 0.45);
    color: var(--pt-text);
    font-size: 0.85rem;
}

.share-notice-sub {
    opacity: 0.75;
    font-size: 0.8em;
}

/* The Simple view: over its bottom bar, whose tempo and patterns it covered; upright the bar is two
   rows */
.share-notice.raised {
    bottom: 96px;
}

@media (orientation: portrait) {
    .share-notice.raised {
        bottom: 164px;
    }
}

/* (words only: a pad or key under them takes the tap) */
.share-notice.words {
    padding: 10px 16px;
    pointer-events: none;
}

.share-notice .pt-btn {
    flex: 0 0 auto;
    white-space: nowrap;
}

@media (max-width: 600px), (max-height: 500px) {
    .share-notice-sub {
        display: none;
    }
}
</style>
