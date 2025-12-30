<template>
  <div class="home">
    <header class="header">
      <div class="header-content">
        <h1>MeetPoint - Event Planning</h1>
        <div class="user-info" v-if="auth.state.authenticated">
          <span>Přihlášen jako: {{ auth.getUsername() || 'Neznámý' }}</span>
          <button @click="logout" class="btn btn-secondary">Odhlásit se</button>
        </div>
        <div v-else>
          <button @click="login" class="btn btn-primary">Přihlásit se</button>
        </div>
      </div>
    </header>

    <main class="main">
      <div class="main-wrapper">
        <div v-if="!auth.state.authenticated" class="login-prompt">
          <p>Pro zobrazení akcí a skupin se prosím přihlaste.</p>
        </div>

        <div v-else class="content">
        <div class="tabs-header">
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
          <button 
            v-if="activeTab === 'events'" 
            @click="openEventModal()" 
            class="btn btn-primary"
          >
            + Nová akce
          </button>
          <button 
            v-if="activeTab === 'groups'" 
            @click="openGroupModal()" 
            class="btn btn-primary"
          >
            + Nová skupina
          </button>
        </div>

        <div v-if="loading" class="loading">Načítání...</div>
        <div v-if="error" class="error">{{ error }}</div>

        <!-- Events Tab -->
        <div v-if="activeTab === 'events' && !loading && !error" class="events">
          <div v-if="events.length === 0" class="empty">
            <p>Žádné akce nebyly nalezeny.</p>
            <button @click="openEventModal()" class="btn btn-primary">Vytvořit první akci</button>
          </div>
          <div v-else class="event-list">
            <div v-for="event in events" :key="event.id" class="event-card">
              <div class="card-header">
                <h3>{{ event.title }}</h3>
                <div class="card-actions">
                  <button @click="openEventModal(event)" class="btn-icon" title="Upravit">✏️</button>
                  <button @click="deleteEvent(event.id)" class="btn-icon btn-danger" title="Smazat">🗑️</button>
                </div>
              </div>
              <p v-if="event.description" class="description">{{ event.description }}</p>
              <div class="event-details">
                <div v-if="event.deadline" class="detail-item">
                  <strong>Deadline:</strong> {{ formatDate(event.deadline) }}
                </div>
                <div v-if="event.finalDate" class="detail-item">
                  <strong>Finální datum:</strong> {{ formatDate(event.finalDate) }}
                </div>
                <div v-if="event.options && event.options.length > 0" class="detail-item">
                  <strong>Možné termíny:</strong>
                  <ul class="dates-list">
                    <li v-for="(option, idx) in event.options" :key="idx">
                      {{ formatDateTime(option.date) }}
                      <span v-if="option.votes && option.votes.length > 0" class="votes-count">
                        ({{ option.votes.length }} hlasů)
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Groups Tab -->
        <div v-if="activeTab === 'groups' && !loading && !error" class="groups">
          <div v-if="groups.length === 0" class="empty">
            <p>Žádné skupiny nebyly nalezeny.</p>
            <button @click="openGroupModal()" class="btn btn-primary">Vytvořit první skupinu</button>
          </div>
          <div v-else class="group-list">
            <div v-for="group in groups" :key="group.id" class="group-card">
              <div class="card-header">
                <h3>{{ group.name }}</h3>
                <div class="card-actions">
                  <button @click="openGroupModal(group)" class="btn-icon" title="Upravit">✏️</button>
                  <button @click="deleteGroup(group.id)" class="btn-icon btn-danger" title="Smazat">🗑️</button>
                </div>
              </div>
              <p v-if="group.description" class="description">{{ group.description }}</p>
              <div class="group-details">
                <div class="detail-item">
                  <strong>Členů:</strong> {{ group.members?.length || 0 }}
                </div>
                <div v-if="group.createdAt" class="detail-item">
                  <strong>Vytvořeno:</strong> {{ formatDate(group.createdAt) }}
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </main>

    <!-- Event Modal -->
    <div v-if="showEventModal" class="modal-overlay" @click="closeEventModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>{{ editingEvent ? 'Upravit akci' : 'Nová akce' }}</h2>
          <button @click="closeEventModal" class="btn-close">×</button>
        </div>
        <form @submit.prevent="saveEvent" class="modal-form">
          <div class="form-group">
            <label for="event-title">Název *</label>
            <input 
              id="event-title"
              v-model="eventForm.title" 
              type="text" 
              required 
              minlength="3" 
              maxlength="100"
              placeholder="Např. Společná večeře"
            />
          </div>
          <div class="form-group">
            <label for="event-description">Popis</label>
            <textarea 
              id="event-description"
              v-model="eventForm.description" 
              rows="3" 
              maxlength="1000"
              placeholder="Popis akce..."
            ></textarea>
          </div>
          <div class="form-group">
            <label for="event-group">Skupina *</label>
            <select 
              id="event-group"
              v-model="eventForm.groupId" 
              required
            >
              <option value="">Vyberte skupinu</option>
              <option v-for="group in groups" :key="group.id" :value="group.id">
                {{ group.name }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label for="event-deadline">Deadline hlasování</label>
            <input 
              id="event-deadline"
              v-model="eventForm.deadline" 
              type="datetime-local"
            />
          </div>
          <div class="form-group">
            <label>Možné termíny *</label>
            <div v-for="(date, index) in eventForm.dates" :key="index" class="date-input-row">
              <input 
                v-model="eventForm.dates[index]" 
                type="datetime-local" 
                required
              />
              <button 
                v-if="eventForm.dates.length > 1" 
                @click="removeDate(index)" 
                type="button"
                class="btn-icon btn-danger"
              >
                ×
              </button>
            </div>
            <button @click="addDate" type="button" class="btn btn-secondary btn-small">
              + Přidat termín
            </button>
          </div>
          <div class="form-actions">
            <button type="button" @click="closeEventModal" class="btn btn-secondary">Zrušit</button>
            <button type="submit" class="btn btn-primary">Uložit</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Group Modal -->
    <div v-if="showGroupModal" class="modal-overlay" @click="closeGroupModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>{{ editingGroup ? 'Upravit skupinu' : 'Nová skupina' }}</h2>
          <button @click="closeGroupModal" class="btn-close">×</button>
        </div>
        <form @submit.prevent="saveGroup" class="modal-form">
          <div class="form-group">
            <label for="group-name">Název *</label>
            <input 
              id="group-name"
              v-model="groupForm.name" 
              type="text" 
              required 
              minlength="3" 
              maxlength="100"
              placeholder="Např. Spolužáci"
            />
          </div>
          <div class="form-group">
            <label for="group-description">Popis</label>
            <textarea 
              id="group-description"
              v-model="groupForm.description" 
              rows="3" 
              maxlength="1000"
              placeholder="Popis skupiny..."
            ></textarea>
          </div>
          <div class="form-actions">
            <button type="button" @click="closeGroupModal" class="btn btn-secondary">Zrušit</button>
            <button type="submit" class="btn btn-primary">Uložit</button>
          </div>
        </form>
      </div>
    </div>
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

// Event modal state
const showEventModal = ref(false);
const editingEvent = ref<any>(null);
const eventForm = ref({
  title: '',
  description: '',
  groupId: '',
  deadline: '',
  dates: ['']
});

// Group modal state
const showGroupModal = ref(false);
const editingGroup = ref<any>(null);
const groupForm = ref({
  name: '',
  description: ''
});

const login = async () => {
  try {
    await auth.login();
  } catch (err) {
    console.error('Login failed:', err);
    error.value = `Chyba při přihlášení: ${err instanceof Error ? err.message : 'Neznámá chyba'}`;
  }
};

const logout = () => {
  auth.logout();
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

const formatDateTime = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('cs-CZ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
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

// Event modal functions
const openEventModal = (event?: any) => {
  if (event) {
    editingEvent.value = event;
    eventForm.value = {
      title: event.title || '',
      description: event.description || '',
      groupId: event.groupId || '',
      deadline: event.deadline ? new Date(event.deadline).toISOString().slice(0, 16) : '',
      dates: event.options && event.options.length > 0 
        ? event.options.map((opt: any) => new Date(opt.date).toISOString().slice(0, 16))
        : ['']
    };
  } else {
    editingEvent.value = null;
    eventForm.value = {
      title: '',
      description: '',
      groupId: '',
      deadline: '',
      dates: ['']
    };
  }
  showEventModal.value = true;
};

const closeEventModal = () => {
  showEventModal.value = false;
  editingEvent.value = null;
};

const addDate = () => {
  eventForm.value.dates.push('');
};

const removeDate = (index: number) => {
  eventForm.value.dates.splice(index, 1);
};

const saveEvent = async () => {
  try {
    loading.value = true;
    error.value = null;

    const userId = auth.getUserId();
    if (!userId) {
      throw new Error('Uživatel není přihlášen');
    }

    // Convert dates to ISO strings
    const dates = eventForm.value.dates
      .filter(d => d)
      .map(d => new Date(d).toISOString());

    const eventData: any = {
      title: eventForm.value.title,
      creatorId: userId,
      groupId: eventForm.value.groupId,
      dates: dates
    };

    if (eventForm.value.description) {
      eventData.description = eventForm.value.description;
    }

    if (eventForm.value.deadline) {
      eventData.deadline = new Date(eventForm.value.deadline).toISOString();
    }

    if (editingEvent.value) {
      // Update existing event
      await api.updateEvent(editingEvent.value.id, eventData);
    } else {
      // Create new event
      await api.createEvent(eventData);
    }

    closeEventModal();
    await loadEvents();
  } catch (err: any) {
    error.value = `Chyba při ukládání akce: ${err.response?.data?.message || err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const deleteEvent = async (eventId: string) => {
  if (!confirm('Opravdu chcete smazat tuto akci?')) {
    return;
  }

  try {
    loading.value = true;
    error.value = null;
    await api.deleteEvent(eventId);
    await loadEvents();
  } catch (err: any) {
    error.value = `Chyba při mazání akce: ${err.response?.data?.message || err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

// Group modal functions
const openGroupModal = (group?: any) => {
  if (group) {
    editingGroup.value = group;
    groupForm.value = {
      name: group.name || '',
      description: group.description || ''
    };
  } else {
    editingGroup.value = null;
    groupForm.value = {
      name: '',
      description: ''
    };
  }
  showGroupModal.value = true;
};

const closeGroupModal = () => {
  showGroupModal.value = false;
  editingGroup.value = null;
};

const saveGroup = async () => {
  try {
    loading.value = true;
    error.value = null;

    const userId = auth.getUserId();
    if (!userId) {
      throw new Error('Uživatel není přihlášen');
    }

    const groupData: any = {
      name: groupForm.value.name,
      creatorId: userId
    };

    if (groupForm.value.description) {
      groupData.description = groupForm.value.description;
    }

    if (editingGroup.value) {
      // Update existing group
      await api.updateGroup(editingGroup.value.id, groupData);
    } else {
      // Create new group
      await api.createGroup(groupData);
    }

    closeGroupModal();
    await loadGroups();
  } catch (err: any) {
    error.value = `Chyba při ukládání skupiny: ${err.response?.data?.message || err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const deleteGroup = async (groupId: string) => {
  if (!confirm('Opravdu chcete smazat tuto skupinu?')) {
    return;
  }

  try {
    loading.value = true;
    error.value = null;
    await api.deleteGroup(groupId);
    await loadGroups();
  } catch (err: any) {
    error.value = `Chyba při mazání skupiny: ${err.response?.data?.message || err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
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
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.header-content {
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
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

.btn-small {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
}

.btn-icon {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.2rem;
  padding: 0.25rem 0.5rem;
  transition: transform 0.2s;
}

.btn-icon:hover {
  transform: scale(1.1);
}

.btn-danger {
  color: #e74c3c;
}

.main {
  flex: 1;
  width: 100%;
  padding: 2rem 0;
}

.main-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
  width: 100%;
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

.tabs-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.tabs {
  display: flex;
  gap: 1rem;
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

.empty button {
  margin-top: 1rem;
}

.event-list, .group-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.event-card, .group-card {
  padding: 1.5rem;
  border: 1px solid #ecf0f1;
  border-radius: 8px;
  transition: box-shadow 0.2s;
  display: flex;
  flex-direction: column;
}

.event-card:hover, .group-card:hover {
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.card-header h3 {
  color: #2c3e50;
  flex: 1;
}

.card-actions {
  display: flex;
  gap: 0.5rem;
}

.description {
  color: #7f8c8d;
  margin-bottom: 1rem;
  line-height: 1.5;
}

.event-details, .group-details {
  margin-top: auto;
  padding-top: 1rem;
  border-top: 1px solid #ecf0f1;
}

.detail-item {
  font-size: 0.9rem;
  color: #95a5a6;
  margin-bottom: 0.5rem;
}

.detail-item strong {
  color: #2c3e50;
}

.dates-list {
  list-style: none;
  margin-top: 0.5rem;
  padding-left: 0;
}

.dates-list li {
  padding: 0.25rem 0;
  color: #7f8c8d;
}

.votes-count {
  color: #3498db;
  font-weight: bold;
}

/* Modal styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 8px;
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 4px 16px rgba(0,0,0,0.2);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #ecf0f1;
}

.modal-header h2 {
  color: #2c3e50;
  font-size: 1.5rem;
}

.btn-close {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: #7f8c8d;
  line-height: 1;
  padding: 0;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-close:hover {
  color: #2c3e50;
}

.modal-form {
  padding: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: #2c3e50;
  font-weight: 500;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ecf0f1;
  border-radius: 4px;
  font-size: 1rem;
  font-family: inherit;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: #3498db;
}

.form-group textarea {
  resize: vertical;
}

.date-input-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  align-items: center;
}

.date-input-row input {
  flex: 1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #ecf0f1;
}
</style>
