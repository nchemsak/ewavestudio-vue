// Item 83's mockups (no PR): ?mock83=a|b|c, before the app reads which view it opens in
import './lib/mock83';
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';

import './assets/styles/_bootstrap-custom.scss';
import './assets/styles/_mock83.scss';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');