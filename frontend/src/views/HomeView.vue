<template>
  <div class="home">
    <AppHeader
      @profile-click="showProfileModal = true"
      @logout="logout"
      @login="login"
    />

    <main class="main">
      <div class="main-wrapper">
        <LandingPage v-if="!auth.state.authenticated" @login="login" />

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
              <button 
                @click="activeTab = 'users'" 
                :class="['tab', { active: activeTab === 'users' }]"
              >
                Uživatelé ({{ users.length }})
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

          <EventsTab
            v-if="activeTab === 'events'"
            :events="events"
            :loading="loading"
            :error="error"
            @create="openEventModal()"
            @edit="openEventModal"
            @delete="deleteEvent"
          />

          <GroupsTab
            v-if="activeTab === 'groups'"
            :groups="groups"
            :loading="loading"
            :error="error"
            @create="openGroupModal()"
            @edit="openGroupModal"
            @delete="deleteGroup"
          />

          <UsersTab
            v-if="activeTab === 'users'"
            :users="users"
            :loading="loading"
            :error="error"
          />
        </div>
      </div>
    </main>

    <EventModal
      :show="showEventModal"
      :editing-event="editingEvent"
      :groups="groups"
      @close="closeEventModal"
      @save="saveEvent"
    />

    <GroupModal
      :show="showGroupModal"
      :editing-group="editingGroup"
      @close="closeGroupModal"
      @save="saveGroup"
    />

    <ProfileModal
      :show="showProfileModal"
      @close="closeProfileModal"
    />

    <ConfirmModal
      :show="showConfirmModal"
      :title="confirmTitle"
      :message="confirmMessage"
      @confirm="handleConfirm"
      @cancel="showConfirmModal = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useApi } from '@/composables/useApi';
import AppHeader from '@/components/AppHeader.vue';
import LandingPage from '@/components/LandingPage.vue';
import EventsTab from '@/components/EventsTab.vue';
import GroupsTab from '@/components/GroupsTab.vue';
import UsersTab from '@/components/UsersTab.vue';
import EventModal from '@/components/EventModal.vue';
import GroupModal from '@/components/GroupModal.vue';
import ProfileModal from '@/components/ProfileModal.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';

const auth = useAuth();
const api = useApi();
const activeTab = ref<'events' | 'groups' | 'users'>('events');
const events = ref<any[]>([]);
const groups = ref<any[]>([]);
const users = ref<any[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);

// Modal state
const showEventModal = ref(false);
const editingEvent = ref<any>(null);
const showGroupModal = ref(false);
const editingGroup = ref<any>(null);
const showProfileModal = ref(false);
const showConfirmModal = ref(false);
const confirmTitle = ref('Potvrdit smazání');
const confirmMessage = ref('');
const confirmAction = ref<(() => void) | null>(null);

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

const loadUsers = async () => {
  try {
    users.value = await api.getUsers();
  } catch (err: any) {
    console.error(err);
    // Don't show error for users - it's just for testing/admin
  }
};

const loadData = async () => {
  if (auth.state.authenticated) {
    await Promise.all([loadEvents(), loadGroups(), loadUsers()]);
  }
};

// Event modal functions
const openEventModal = (event?: any) => {
  editingEvent.value = event || null;
  showEventModal.value = true;
};

const closeEventModal = () => {
  showEventModal.value = false;
  editingEvent.value = null;
};

const saveEvent = async (eventData: any) => {
  try {
    loading.value = true;
    error.value = null;

    const userId = auth.getUserId();
    if (!userId) {
      throw new Error('Uživatel není přihlášen');
    }

    eventData.creatorId = userId;

    if (editingEvent.value) {
      await api.updateEvent(editingEvent.value.id, eventData);
    } else {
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
  confirmTitle.value = 'Smazat akci';
  confirmMessage.value = 'Opravdu chcete smazat tuto akci?';
  confirmAction.value = async () => {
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
  showConfirmModal.value = true;
};

// Group modal functions
const openGroupModal = (group?: any) => {
  editingGroup.value = group || null;
  showGroupModal.value = true;
};

const closeGroupModal = () => {
  showGroupModal.value = false;
  editingGroup.value = null;
};

const saveGroup = async (groupData: any) => {
  try {
    loading.value = true;
    error.value = null;

    const userId = auth.getUserId();
    if (!userId) {
      throw new Error('Uživatel není přihlášen');
    }

    groupData.creatorId = userId;

    if (editingGroup.value) {
      await api.updateGroup(editingGroup.value.id, groupData);
    } else {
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
  confirmTitle.value = 'Smazat skupinu';
  confirmMessage.value = 'Opravdu chcete smazat tuto skupinu?';
  confirmAction.value = async () => {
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
  showConfirmModal.value = true;
};

const closeProfileModal = () => {
  showProfileModal.value = false;
};

const handleConfirm = async () => {
  showConfirmModal.value = false;
  if (confirmAction.value) {
    await confirmAction.value();
    confirmAction.value = null;
  }
};


onMounted(async () => {
  try {
    if (auth.state.authenticated) {
      await loadData();
    }
  } catch (err) {
    console.error('Failed to load data:', err);
    error.value = `Chyba při načítání dat: ${err instanceof Error ? err.message : 'Neznámá chyba'}`;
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

.content {
  background: var(--card-bg, white);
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
  border-bottom: 2px solid var(--border-color, #ecf0f1);
}

.tab {
  padding: 0.75rem 1.5rem;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 1rem;
  color: var(--text-secondary, #7f8c8d);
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
</style>
