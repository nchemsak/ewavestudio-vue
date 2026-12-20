import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';

import './assets/styles/_bootstrap-custom.scss';
// Item 72's mockups (no PR): ?mock72=a|b|c
import './lib/mock72';
import './assets/styles/_mock72.scss';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');