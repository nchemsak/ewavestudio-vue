import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { flatTheme } from './build-plugins/flatTheme.js'
import { goatCounter } from './build-plugins/goatCounter.js'
import { serviceWorker } from './build-plugins/serviceWorker.js'

// https://vite.dev/config/
export default defineConfig({
  // This codebase is version 2 of the app, served from ephemeralwave.com/studio2/.
  // The original version on /studio/ is frozen: never deploy this code there.
  // Changing `base` also changes where saved projects are stored (src/lib/storage/namespace.ts).
  base: '/studio2/',
  // goatCounter(): the counter's script (item 56, in Google Analytics' place); serviceWorker():
  // dist/sw.js, for installing the app and using it offline. Both in builds only (not `npm run dev`).
  plugins: [vue(), goatCounter(), serviceWorker()],
  // The app is one page that needs all of its code at once (a groovebox: every machine is on the
  // panel), so one main chunk is expected; the Drums machine's kit data (src/audio/drumKitData.ts)
  // is split out and loaded when first needed. Vite warns over 500 kB; the main chunk passed that
  // with the Drums machine (520 kB, 176 kB gzipped), so the warning started at 640 kB. Item 38:
  // 800 kB, so the build is clean again: the kit's data is 726 kB since item 29 (sounds, as
  // base64 strings, not code) and the main chunk reached 641 kB with item 38. It still warns if
  // either grows by much (one more long cymbal in the kit, or a few more items' code).
  build: { chunkSizeWarningLimit: 800 },
  css: {
    // The flat theme's half of every rule with a shadow, a gradient or a round corner (item 103)
    postcss: { plugins: [flatTheme()] },
    preprocessorOptions: {
      scss: {
        // Bootstrap 5.3's Sass uses features Dart Sass now flags as deprecated (@import, global
        // functions such as red()), which printed hundreds of warnings on every build. They are
        // Bootstrap's to fix (Bootstrap 6). quietDeps hides warnings from files in node_modules;
        // 'import' covers our own @import of Bootstrap in _bootstrap-custom.scss, which Bootstrap
        // 5.3 needs. Our other SCSS uses @use, so new problems in it still show.
        quietDeps: true,
        silenceDeprecations: ['import'],
      },
    },
  },
})
