import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import { tell } from './lib/say';

import './assets/styles/_bootstrap-custom.scss';

// Some of the app is fetched when it's first used (a style's recipes, the drums, Export). Without a
// connection, or the copy the service worker keeps, a press would do nothing and say nothing (item 86)
window.addEventListener('vite:preloadError', () =>
	tell('A part of the app couldn’t be fetched. Check your connection and try again. If it goes on, save your song and open the app again.'));

const app = createApp(App);
app.use(createPinia());
app.mount('#app');