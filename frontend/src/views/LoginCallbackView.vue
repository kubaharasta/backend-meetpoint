<template>
  <div class="login-callback">
    <div class="spinner" v-if="loading">
      <p>Zpracovávám přihlášení...</p>
    </div>
    <div class="error" v-if="error">
      <p>{{ error }}</p>
      <router-link to="/" class="btn">Zpět na hlavní stránku</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';

const router = useRouter();
const auth = useAuth();
const loading = ref(true);
const error = ref<string | null>(null);

onMounted(async () => {
  try {
    await auth.init();
    const callbackUrl = window.location.href;
    await auth.handleCallback(callbackUrl);
    
    // Replace current URL in history to prevent going back to login-callback
    window.history.replaceState(null, '', '/');
    
    // Navigate to home page
    router.replace('/');
  } catch (err: any) {
    error.value = `Chyba při přihlášení: ${err.message}`;
    loading.value = false;
  }
});
</script>

<style scoped>
.login-callback {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

.spinner {
  text-align: center;
}

.error {
  text-align: center;
  color: #e74c3c;
}

.btn {
  display: inline-block;
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  background: #3498db;
  color: white;
  text-decoration: none;
  border-radius: 4px;
}
</style>

