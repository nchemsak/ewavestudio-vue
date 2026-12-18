import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';

import './assets/styles/_bootstrap-custom.scss';
// Item 71's mockups (no PR): ?mock71=a|b|c
import './lib/mock71';
import './assets/styles/_mock71.scss';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');