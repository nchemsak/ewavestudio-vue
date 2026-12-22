import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';

import './assets/styles/_bootstrap-custom.scss';
// Item 80's mockups (no PR): ?mock80=a|b|c
import './lib/mock80';
import './assets/styles/_mock80.scss';

const app = createApp(App);
app.use(createPinia());
app.mount('#app');