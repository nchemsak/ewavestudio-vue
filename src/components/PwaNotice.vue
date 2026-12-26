<!-- components/PwaNotice.vue -->
<!-- "A new version is ready": shown when a deploy has been installed in the background
     (src/composables/usePwa.ts). Reload switches to it; Later keeps this version until the
     app is next opened. In the messages' one place, in its turn (item 88, useNotices.ts). -->
<template>
    <div v-if="on" class="notice" role="region" aria-label="New version">
        <span aria-live="polite">A new version of the app is ready.</span>
        <button type="button" class="pt-btn pt-btn-sm" title="It opens next time otherwise"
            @click="pwa.dismissUpdate()">Later</button>
        <button type="button" class="pt-btn pt-btn-sm" @click="pwa.applyUpdate()">Reload</button>
    </div>
</template>

<script setup lang="ts">
import { usePwa } from '../composables/usePwa'
import { useNotice } from '../composables/useNotices'

const pwa = usePwa()
const on = useNotice('update', () => pwa.state.updateReady)
</script>
