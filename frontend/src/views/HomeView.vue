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
          <div class="dashboard-header">
            <button @click="openGroupModal()" class="btn btn-primary">
              + Nová skupina
            </button>
          </div>

          <div v-if="loading" class="loading">Načítání...</div>
          <div v-if="error" class="error">{{ error }}</div>

          <!-- Groups Dashboard -->
          <div v-if="!loading && !error" class="dashboard">
            <div v-if="myGroups.length === 0" class="empty-state">
              <p>Nemáte žádné skupiny. Vytvořte první skupinu a začněte plánovat akce!</p>
            </div>
            <div v-else class="groups-dashboard">
              <div
                v-for="(group, index) in orderedGroups"
                :key="group.id"
                class="group-section"
                :class="{ 'dragging': draggedIndex === index, 'drag-over': draggedOverIndex === index }"
                draggable="true"
                @dragstart="handleDragStart($event, index)"
                @dragover.prevent="handleDragOver($event, index)"
                @drop="handleDrop($event, index)"
                @dragend="handleDragEnd"
              >
                <div class="group-header">
                  <div class="group-title">
                    <h2>{{ group.name }}</h2>
                    <span class="member-count">{{ group.members?.length || 0 }} členů</span>
                  </div>
                </div>
                <div class="group-actions">
                  <button @click.stop="openGroupMembersModal(group)" class="btn btn-secondary btn-sm">
                    👥 Členové
                  </button>
                  <button @click.stop="openEventModal(null, group)" class="btn btn-primary btn-sm">
                    + Nová akce
                  </button>
                  <button 
                    v-if="isGroupCreator(group)"
                    @click.stop="openGroupModal(group)" 
                    class="btn btn-secondary btn-sm" 
                    title="Upravit"
                  >
                    ✏️ Upravit
                  </button>
                  <button 
                    v-if="isGroupCreator(group)"
                    @click.stop="deleteGroup(group.id)" 
                    class="btn btn-danger btn-sm" 
                    title="Smazat"
                  >
                    🗑️ Smazat
                  </button>
                </div>
                <p v-if="group.description" class="group-description">{{ group.description }}</p>
                
                <div class="group-footer">
                  <div class="events-preview">
                    <strong>{{ getGroupEvents(group.id).length }}</strong>
                    <span> {{ getGroupEvents(group.id).length === 1 ? 'akce' : getGroupEvents(group.id).length < 5 ? 'akce' : 'akcí' }}</span>
                  </div>
                  <button @click="openGroupDetail(group)" class="btn btn-primary">
                    Zobrazit detail →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>

    <EventModal
      :show="showEventModal"
      :editing-event="editingEvent"
      :groups="myGroups"
      :selected-group="selectedGroupForEvent"
      @close="closeEventModal"
      @save="saveEvent"
    />

    <GroupModal
      :show="showGroupModal"
      :editing-group="editingGroup"
      @close="closeGroupModal"
      @save="saveGroup"
    />

    <GroupMembersModal
      :show="showGroupMembersModal"
      :group="selectedGroupForMembers"
      @close="closeGroupMembersModal"
      @updated="handleGroupMembersUpdated"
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
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { useApi } from '@/composables/useApi';
import AppHeader from '@/components/AppHeader.vue';
import LandingPage from '@/components/LandingPage.vue';
import EventModal from '@/components/EventModal.vue';
import GroupModal from '@/components/GroupModal.vue';
import GroupMembersModal from '@/components/GroupMembersModal.vue';
import ProfileModal from '@/components/ProfileModal.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';

const router = useRouter();
const auth = useAuth();
const api = useApi();
const events = ref<any[]>([]);
const groups = ref<any[]>([]);
const currentUser = ref<any>(null);
const loading = ref(false);
const error = ref<string | null>(null);

// Drag and drop state
const draggedIndex = ref<number | null>(null);
const draggedOverIndex = ref<number | null>(null);
const groupOrder = ref<string[]>([]);

// Modal state
const showEventModal = ref(false);
const editingEvent = ref<any>(null);
const selectedGroupForEvent = ref<any>(null);
const showGroupModal = ref(false);
const editingGroup = ref<any>(null);
const showGroupMembersModal = ref(false);
const selectedGroupForMembers = ref<any>(null);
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

const loadCurrentUser = async () => {
  try {
    currentUser.value = await api.getCurrentUser();
  } catch (err: any) {
    console.error('Failed to load current user:', err);
    // Try to sync user if not found
    if (err.response?.status === 404) {
      try {
        await api.apiCall('users', '/users/sync', { method: 'POST' });
        currentUser.value = await api.getCurrentUser();
      } catch (syncErr) {
        console.error('Failed to sync user:', syncErr);
      }
    }
  }
};

// Filter groups where current user is a member
const myGroups = computed(() => {
  if (!currentUser.value) return [];
  return groups.value.filter(group => {
    // User is creator or member
    const keycloakId = auth.getUserId();
    const isCreator = group.creatorId === keycloakId;
    const isMember = group.members?.includes(currentUser.value.id);
    return isCreator || isMember;
  });
});

// Get events for a specific group
const getGroupEvents = (groupId: string) => {
  return events.value.filter(event => event.groupId === groupId);
};

// Check if current user is the creator of the group
const isGroupCreator = (group: any) => {
  const keycloakId = auth.getUserId();
  return group.creatorId === keycloakId;
};

// Open group detail page
const openGroupDetail = (group: any) => {
  router.push(`/group/${group.id}`);
};

// Update order when groups change
const updateGroupOrder = () => {
  if (myGroups.value.length > 0 && groupOrder.value.length === 0) {
    groupOrder.value = myGroups.value.map(g => g.id);
  }
  // Sync order with current groups (add new groups)
  const currentIds = new Set(groupOrder.value);
  myGroups.value.forEach(group => {
    if (!currentIds.has(group.id)) {
      groupOrder.value.push(group.id);
    }
  });
};

// Get ordered groups
const orderedGroups = computed(() => {
  if (groupOrder.value.length === 0) {
    return myGroups.value;
  }
  const ordered: any[] = [];
  const groupsMap = new Map(myGroups.value.map(g => [g.id, g]));
  groupOrder.value.forEach(id => {
    if (groupsMap.has(id)) {
      ordered.push(groupsMap.get(id));
    }
  });
  // Add any new groups that aren't in the order
  myGroups.value.forEach(group => {
    if (!groupOrder.value.includes(group.id)) {
      ordered.push(group);
      groupOrder.value.push(group.id);
    }
  });
  return ordered;
});

const loadData = async () => {
  if (auth.state.authenticated) {
    await loadCurrentUser();
    await Promise.all([loadEvents(), loadGroups()]);
    updateGroupOrder();
  }
};

// Event modal functions
const openEventModal = (event?: any, group?: any) => {
  editingEvent.value = event || null;
  selectedGroupForEvent.value = group || null;
  showEventModal.value = true;
};

const closeEventModal = () => {
  showEventModal.value = false;
  editingEvent.value = null;
  selectedGroupForEvent.value = null;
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
    
    if (!eventData.groupId) {
      if (selectedGroupForEvent.value) {
        eventData.groupId = selectedGroupForEvent.value.id;
      } else if (editingEvent.value) {
        eventData.groupId = editingEvent.value.groupId;
      } else {
        throw new Error('Skupina není vybrána');
      }
    }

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
      // When creating a new group, add creator as first member
      if (!currentUser.value) {
        await loadCurrentUser();
      }
      if (currentUser.value) {
        groupData.members = [currentUser.value.id];
      }
      await api.createGroup(groupData);
    }

    closeGroupModal();
    await loadGroups();
    await loadCurrentUser(); // Reload user to get updated groups
  } catch (err: any) {
    error.value = `Chyba při ukládání skupiny: ${err.response?.data?.message || err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const openGroupMembersModal = (group: any) => {
  selectedGroupForMembers.value = group;
  showGroupMembersModal.value = true;
};

const closeGroupMembersModal = () => {
  showGroupMembersModal.value = false;
  selectedGroupForMembers.value = null;
};

const handleGroupMembersUpdated = async () => {
  await loadGroups();
  await loadCurrentUser();
  if (selectedGroupForMembers.value) {
    const updatedGroup = groups.value.find(g => g.id === selectedGroupForMembers.value?.id);
    if (updatedGroup) {
      selectedGroupForMembers.value = updatedGroup;
    }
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

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('cs-CZ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// Drag and drop handlers
const handleDragStart = (event: DragEvent, index: number) => {
  draggedIndex.value = index;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/html', '');
  }
  if (event.target instanceof HTMLElement) {
    event.target.style.opacity = '0.5';
  }
};

const handleDragOver = (event: DragEvent, index: number) => {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
  draggedOverIndex.value = index;
};

const handleDrop = (event: DragEvent, dropIndex: number) => {
  event.preventDefault();
  if (draggedIndex.value === null || draggedIndex.value === dropIndex) {
    draggedOverIndex.value = null;
    return;
  }

  // Reorder group IDs
  const newOrder = [...groupOrder.value];
  const draggedId = newOrder[draggedIndex.value];
  newOrder.splice(draggedIndex.value, 1);
  newOrder.splice(dropIndex, 0, draggedId);
  groupOrder.value = newOrder;
  
  draggedOverIndex.value = null;
};

const handleDragEnd = (event: DragEvent) => {
  draggedIndex.value = null;
  draggedOverIndex.value = null;
  if (event.target instanceof HTMLElement) {
    event.target.style.opacity = '1';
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

.dashboard-header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-bottom: 2rem;
}

.dashboard {
  margin-top: 1rem;
}

.empty-state {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary, #7f8c8d);
}

.groups-dashboard {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 1.5rem;
}

.group-section {
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 12px;
  padding: 1.5rem;
  background: var(--card-bg, white);
  box-shadow: 0 2px 8px var(--shadow, rgba(0,0,0,0.1));
  transition: all 0.2s;
  cursor: move;
}

.group-section:hover {
  box-shadow: 0 4px 12px var(--shadow, rgba(0,0,0,0.15));
  transform: translateY(-2px);
}

.group-section.dragging {
  opacity: 0.5;
  cursor: grabbing;
}

.group-section.drag-over {
  border-color: #3498db;
  box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
}

.group-header {
  margin-bottom: 1rem;
}

.group-title {
  min-width: 0;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

.group-title h2 {
  color: var(--text-primary, #2c3e50);
  margin: 0 0 0.5rem 0;
  font-size: 1.5rem;
  word-wrap: break-word;
  overflow-wrap: break-word;
  hyphens: auto;
}

.member-count {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
}

.group-actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.group-actions .btn {
  white-space: nowrap;
  flex-shrink: 0;
}

.group-description {
  color: var(--text-secondary, #7f8c8d);
  margin-bottom: 1rem;
  line-height: 1.5;
}

.group-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-color, #ecf0f1);
}

.events-preview {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
  display: flex;
  align-items: baseline;
  gap: 0.25rem;
}

.events-preview strong {
  color: var(--text-primary, #2c3e50);
  font-size: 1.1rem;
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

/* Button styles are now global in main.css */
</style>
