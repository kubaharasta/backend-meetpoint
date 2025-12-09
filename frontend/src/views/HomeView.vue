<template>
  <div class="home">
    <header class="header">
      <h1>MeetPoint - Event Planning</h1>
      <div class="user-info" v-if="auth.state.authenticated">
        <span>Přihlášen jako: {{ auth.getUsername() || 'Neznámý' }}</span>
        <button @click="logout" class="btn btn-secondary">Odhlásit se</button>
      </div>
      <div v-else>
        <button @click="login" class="btn btn-primary">Přihlásit se</button>
      </div>
    </header>

    <main class="main">
      <div v-if="!auth.state.authenticated" class="login-prompt">
        <p>Pro zobrazení akcí a skupin se prosím přihlaste.</p>
      </div>

      <div v-else class="content">
        <div class="tabs">
          <button 
            @click="activeTab = 'events'" 
            :class="['tab', { active: activeTab === 'events' }]"
          >
            Akce ({{ events.length }})
          </button>
          <button 
            @click="activeTab = 'groups'" 
            :class="['tab', { active: activeTab === 'groups' }]"
          >
            Skupiny ({{ groups.length }})
          </button>
        </div>

        <div v-if="loading" class="loading">Načítání...</div>
        <div v-if="error" class="error">{{ error }}</div>

        <!-- Events Tab -->
        <div v-if="activeTab === 'events' && !loading && !error" class="events">
          <div v-if="events.length === 0" class="empty">
            <p>Žádné akce nebyly nalezeny.</p>
          </div>
          <div v-else class="event-list">
            <div v-for="event in events" :key="event.id" class="event-card">
              <h3>{{ event.title }}</h3>
              <p v-if="event.description">{{ event.description }}</p>
              <div class="event-meta">
                <span v-if="event.deadline">Deadline: {{ formatDate(event.deadline) }}</span>
                <span v-if="event.finalDate">Finální datum: {{ formatDate(event.finalDate) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Groups Tab -->
        <div v-if="activeTab === 'groups' && !loading && !error" class="groups">
          <div v-if="groups.length === 0" class="empty">
            <p>Žádné skupiny nebyly nalezeny.</p>
          </div>
          <div v-else class="group-list">
            <div v-for="group in groups" :key="group.id" class="group-card">
              <h3>{{ group.name }}</h3>
              <p v-if="group.description">{{ group.description }}</p>
              <div class="group-meta">
                <span v-if="group.members">Členů: {{ group.members.length }}</span>
                <span v-if="group.createdAt">Vytvořeno: {{ formatDate(group.createdAt) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useApi } from '@/composables/useApi';

const auth = useAuth();
const api = useApi();
const activeTab = ref<'events' | 'groups'>('events');
const events = ref<any[]>([]);
const groups = ref<any[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);

const login = async () => {
  try {
    await auth.login();
  } catch (err) {
    console.error('Login failed:', err);
    error.value = `Chyba při přihlášení: ${err instanceof Error ? err.message : 'Neznámá chyba'}`;
  }
};

const logout = () => {
  auth.state.authenticated = false;
  auth.state.accessToken = null;
  auth.state.user = null;
  localStorage.removeItem('code_verifier');
  localStorage.removeItem('state');
  window.location.href = '/';
};

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('cs-CZ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const loadEvents = async () => {
  try {
    loading.value = true;
    error.value = null;
    events.value = await api.getEvents();
  } catch (err: any) {
    error.value = `Chyba při načítání akcí: ${err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const loadGroups = async () => {
  try {
    loading.value = true;
    error.value = null;
    groups.value = await api.getGroups();
  } catch (err: any) {
    error.value = `Chyba při načítání skupin: ${err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const loadData = async () => {
  if (auth.state.authenticated) {
    await Promise.all([loadEvents(), loadGroups()]);
  }
};

onMounted(async () => {
  try {
    await auth.init();
    if (auth.state.authenticated) {
      await loadData();
    }
  } catch (err) {
    console.error('Auth initialization failed:', err);
    error.value = `Chyba při inicializaci: ${err instanceof Error ? err.message : 'Neznámá chyba'}`;
  }
});
</script>

<style scoped>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.home {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: #2c3e50;
  color: white;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.header h1 {
  font-size: 1.5rem;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background 0.2s;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover {
  background: #2980b9;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background: #7f8c8d;
}

.main {
  flex: 1;
  padding: 2rem;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}

.login-prompt {
  text-align: center;
  padding: 3rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.content {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  padding: 2rem;
}

.tabs {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
  border-bottom: 2px solid #ecf0f1;
}

.tab {
  padding: 0.75rem 1.5rem;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 1rem;
  color: #7f8c8d;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  transition: all 0.2s;
}

.tab:hover {
  color: #3498db;
}

.tab.active {
  color: #3498db;
  border-bottom-color: #3498db;
}

.loading, .error {
  text-align: center;
  padding: 2rem;
}

.error {
  color: #e74c3c;
}

.empty {
  text-align: center;
  padding: 3rem;
  color: #7f8c8d;
}

.event-list, .group-list {
  display: grid;
  gap: 1rem;
}

.event-card, .group-card {
  padding: 1.5rem;
  border: 1px solid #ecf0f1;
  border-radius: 8px;
  transition: box-shadow 0.2s;
}

.event-card:hover, .group-card:hover {
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}

.event-card h3, .group-card h3 {
  margin-bottom: 0.5rem;
  color: #2c3e50;
}

.event-card p, .group-card p {
  color: #7f8c8d;
  margin-bottom: 1rem;
}

.event-meta, .group-meta {
  display: flex;
  gap: 1rem;
  font-size: 0.9rem;
  color: #95a5a6;
}
</style>

