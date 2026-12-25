import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { tell } from './lib/say';

import './assets/styles/_bootstrap-custom.scss';

// Some of the app is fetched when it's first used (a style's recipes, the drums, Export). Without a
// connection, or the copy the service worker keeps, a press would do nothing and say nothing (item 86).
// With a Reload key, as another press isn't enough everywhere: Safari, and Chrome until lately, don't ask
// again for a file that couldn't be fetched while the page is open
window.addEventListener('vite:preloadError', () =>
	tell('A part of the app couldn’t be fetched. Check your connection, then press Reload: your song comes back as you left it.', true));

const app = createApp(App);
app.use(createPinia());
app.mount('#app');