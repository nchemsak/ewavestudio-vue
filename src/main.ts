import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';

import './assets/styles/_bootstrap-custom.scss';

// MOCK66 START: item 66's mockups of Sunrise's pad edges (?mock66=a|b|c), removed when one is built
const mock66 = new URLSearchParams(location.search).get('mock66');
if (mock66 && /^[abc]$/.test(mock66)) document.documentElement.classList.add(`mock66-${mock66}`);
// MOCK66 END

const app = createApp(App);
app.use(createPinia());
app.mount('#app');