import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuth } from './composables/useAuth'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Restore authentication state on app initialization
const { init, restoreSession } = useAuth();
(async () => {
    try {
        await init();
        await restoreSession();
    } catch (err) {
        console.error('Failed to initialize auth:', err);
    }
    app.mount('#app');
})();