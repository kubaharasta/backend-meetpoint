<template>
  <div class="group-detail">
    <div class="detail-header">
      <button @click="$router.push('/')" class="btn btn-secondary">
        ← Zpět
      </button>
      <div class="header-info">
        <h1>{{ group?.name }}</h1>
      </div>
      <div class="header-actions">
        <button @click="openGroupMembersModal" class="btn btn-secondary">
          👥 Členové
        </button>
        <button @click="openEventModal()" class="btn btn-primary">
          + Nová akce
        </button>
        <button 
          v-if="isGroupCreator"
          @click="openGroupModal" 
          class="btn btn-secondary"
        >
          ✏️ Upravit
        </button>
        <button 
          v-if="isGroupCreator"
          @click="deleteGroup" 
          class="btn btn-danger"
        >
          🗑️ Smazat
        </button>
      </div>
    </div>

    <p v-if="group?.description" class="group-description">{{ group.description }}</p>

    <div v-if="group?.id" class="chat-section">
      <GroupChat :groupId="group.id" />
    </div>

    <div class="events-section">
      <h2>Akce</h2>
      <div v-if="loading" class="loading">Načítání...</div>
      <div v-else-if="error" class="error">{{ error }}</div>
      <div v-else-if="events.length === 0" class="empty-events">
        <p>Žádné akce. Vytvořte první akci pro tuto skupinu.</p>
      </div>
      <div v-else>
        <!-- Current Events -->
        <div v-if="currentEvents.length > 0" class="events-grid">
          <div
            v-for="(event, index) in currentEvents"
            :key="event.id"
            class="event-card"
            :class="{ 'dragging': draggedEventIndex === index, 'drag-over': draggedOverEventIndex === index }"
            draggable="true"
            @dragstart="handleDragStart($event, index)"
            @dragover.prevent="handleDragOver($event, index)"
            @drop="handleDrop($event, index)"
            @dragend="handleDragEnd"
          >
            <div class="card-header">
              <h3>{{ event.title }}</h3>
              <div v-if="isDeadlinePassed(event) && getFinalTerm(event)" class="final-term-badge">
                <strong>Finální termín:</strong> {{ formatDate(getFinalTerm(event).date) }}
                <span class="vote-count">({{ getFinalTerm(event).votes?.length || 0 }} hlasů)</span>
              </div>
              <div v-if="!isDeadlinePassed(event) && !hasUserVoted(event)" class="vote-reminder">
                ⚠️ Ještě jste nehlasovali
              </div>
            </div>
            <div class="card-actions">
              <button @click.stop="openEventChatModal(event)" class="btn btn-secondary btn-sm">
                💬 Chat
              </button>
              <button @click.stop="openEventModal(event)" class="btn btn-secondary btn-sm">
                ✏️ Upravit
              </button>
              <button @click.stop="deleteEvent(event.id)" class="btn btn-danger btn-sm">
                🗑️ Smazat
              </button>
            </div>
            <p v-if="event.description" class="event-description">{{ event.description }}</p>
            <div class="event-details">
              <div v-if="event.deadline" class="detail-item">
                <strong>Deadline:</strong> {{ formatDate(event.deadline) }}
              </div>
              <div v-if="event.finalDate" class="detail-item">
                <strong>Finální datum:</strong> {{ formatDate(event.finalDate) }}
              </div>
              <div v-if="event.options && event.options.length > 0" class="detail-item">
                <strong>Možné termíny:</strong> {{ event.options.length }}
              </div>
            </div>
            <div class="event-footer">
              <button @click.stop="openEventDetailModal(event)" class="btn btn-primary">
                Zobrazit detail →
              </button>
            </div>
          </div>
        </div>
        <div v-else class="empty-events">
          <p>Žádné aktuální akce.</p>
        </div>

        <!-- Past Events (Collapsible) -->
        <div v-if="pastEvents.length > 0" class="past-events-section">
          <button 
            @click="showPastEvents = !showPastEvents" 
            class="past-events-toggle"
          >
            <span class="toggle-icon" :class="{ 'expanded': showPastEvents }">▼</span>
            <span>Uplynulé události ({{ pastEvents.length }})</span>
          </button>
          <div v-if="showPastEvents" class="past-events-content">
            <div class="events-grid">
              <div
                v-for="(event, index) in pastEvents"
                :key="event.id"
                class="event-card past-event"
              >
                <div class="card-header">
                  <h3>{{ event.title }}</h3>
                  <div v-if="getFinalTerm(event)" class="final-term-badge past-badge">
                    <strong>Finální termín:</strong> {{ formatDate(getFinalTerm(event).date) }}
                    <span class="vote-count">({{ getFinalTerm(event).votes?.length || 0 }} hlasů)</span>
                  </div>
                  <div v-else-if="event.finalDate" class="final-term-badge past-badge">
                    <strong>Finální datum:</strong> {{ formatDate(event.finalDate) }}
                  </div>
                </div>
                <div class="card-actions">
                  <button @click.stop="openEventChatModal(event)" class="btn btn-secondary btn-sm">
                    💬 Chat
                  </button>
                  <button @click.stop="openEventDetailModal(event)" class="btn btn-secondary btn-sm">
                    📋 Detail
                  </button>
                </div>
                <p v-if="event.description" class="event-description">{{ event.description }}</p>
                <div class="event-details">
                  <div v-if="event.deadline" class="detail-item">
                    <strong>Deadline:</strong> {{ formatDate(event.deadline) }}
                  </div>
                  <div v-if="event.finalDate" class="detail-item">
                    <strong>Finální datum:</strong> {{ formatDate(event.finalDate) }}
                  </div>
                  <div v-if="event.options && event.options.length > 0" class="detail-item">
                    <strong>Možné termíny:</strong> {{ event.options.length }}
                  </div>
                </div>
                <div class="event-footer">
                  <button @click.stop="openEventDetailModal(event)" class="btn btn-primary">
                    Zobrazit detail →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <GroupModal
      :show="showGroupModal"
      :editing-group="editingGroup"
      @close="showGroupModal = false"
      @save="handleSaveGroup"
    />

    <GroupMembersModal
      :show="showGroupMembersModal"
      :group="group"
      @close="showGroupMembersModal = false"
      @updated="handleGroupMembersUpdated"
    />

    <EventModal
      :show="showEventModal"
      :editing-event="editingEvent"
      :groups="[group]"
      :selected-group="group"
      @close="showEventModal = false"
      @save="handleSaveEvent"
    />

    <EventDetailModal
      :show="showEventDetailModal"
      :event="selectedEvent"
      @close="closeEventDetailModal"
      @updated="loadEvents"
    />

    <EventChatModal
      :show="showEventChatModal"
      :event="selectedEventForChat"
      @close="showEventChatModal = false; selectedEventForChat = null"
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
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth';
import { useApi } from '@/composables/useApi';
import GroupModal from '@/components/GroupModal.vue';
import GroupMembersModal from '@/components/GroupMembersModal.vue';
import EventModal from '@/components/EventModal.vue';
import EventDetailModal from '@/components/EventDetailModal.vue';
import EventChatModal from '@/components/EventChatModal.vue';
import GroupChat from '@/components/GroupChat.vue';
import ConfirmModal from '@/components/ConfirmModal.vue';

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const api = useApi();

const group = ref<any>(null);
const events = ref<any[]>([]);
const currentUser = ref<any>(null);
const loading = ref(false);
const error = ref<string | null>(null);

// Drag and drop state for events
const draggedEventIndex = ref<number | null>(null);
const draggedOverEventIndex = ref<number | null>(null);
const eventOrder = ref<string[]>([]);

// Modal state
const showGroupModal = ref(false);
const editingGroup = ref<any>(null);
const showGroupMembersModal = ref(false);
const showEventModal = ref(false);
const editingEvent = ref<any>(null);
const showEventDetailModal = ref(false);
const showEventChatModal = ref(false);
const selectedEvent = ref<any>(null);
const selectedEventForChat = ref<any>(null);
const showConfirmModal = ref(false);
const confirmTitle = ref('Potvrdit smazání');
const confirmMessage = ref('');
const confirmAction = ref<(() => void) | null>(null);

const isGroupCreator = computed(() => {
  if (!group.value) return false;
  const keycloakId = auth.getUserId();
  return group.value.creatorId === keycloakId;
});

const orderedEvents = computed(() => {
  if (eventOrder.value.length === 0) {
    return events.value;
  }
  const ordered: any[] = [];
  const eventsMap = new Map(events.value.map(e => [e.id, e]));
  eventOrder.value.forEach(id => {
    if (eventsMap.has(id)) {
      ordered.push(eventsMap.get(id));
    }
  });
  events.value.forEach(event => {
    if (!eventOrder.value.includes(event.id)) {
      ordered.push(event);
      eventOrder.value.push(event.id);
    }
  });
  return ordered;
});

const isEventPast = (event: any) => {
  if (event.finalDate) {
    const finalDate = new Date(event.finalDate);
    return finalDate < new Date();
  }
  
  const finalTerm = getFinalTerm(event);
  if (finalTerm && finalTerm.date) {
    const termDate = new Date(finalTerm.date);
    return termDate < new Date();
  }
  
  return false;
};

const currentEvents = computed(() => {
  return orderedEvents.value.filter(event => !isEventPast(event));
});

const pastEvents = computed(() => {
  return orderedEvents.value.filter(event => isEventPast(event));
});

const showPastEvents = ref(false);

const loadGroup = async () => {
  const groupId = route.params.id as string;
  try {
    loading.value = true;
    error.value = null;
    group.value = await api.getGroup(groupId);
  } catch (err: any) {
    error.value = `Chyba při načítání skupiny: ${err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const loadEvents = async () => {
  try {
    const allEvents = await api.getEvents();
    if (group.value) {
      events.value = allEvents.filter((e: any) => e.groupId === group.value.id);
      updateEventOrder();
    }
  } catch (err: any) {
    error.value = `Chyba při načítání akcí: ${err.message}`;
    console.error(err);
  }
};

const updateEventOrder = () => {
  if (events.value.length > 0 && eventOrder.value.length === 0) {
    eventOrder.value = events.value.map(e => e.id);
  }
};

const openGroupMembersModal = () => {
  showGroupMembersModal.value = true;
};

const openGroupModal = () => {
  editingGroup.value = group.value;
  showGroupModal.value = true;
};

const openEventModal = (event?: any) => {
  editingEvent.value = event || null;
  showEventModal.value = true;
};

const openEventDetailModal = async (event: any) => {
  try {
    const fullEvent = await api.getEvent(event.id);
    selectedEvent.value = fullEvent;
    showEventDetailModal.value = true;
  } catch (err: any) {
    console.error('Failed to load event details:', err);
    error.value = `Chyba při načítání detailu akce: ${err.message}`;
  }
};

const closeEventDetailModal = () => {
  showEventDetailModal.value = false;
  selectedEvent.value = null;
  loadEvents();
};

const openEventChatModal = (event: any) => {
  selectedEventForChat.value = event;
  showEventChatModal.value = true;
};

const handleSaveGroup = async (groupData: any) => {
  try {
    loading.value = true;
    error.value = null;
    await api.updateGroup(group.value.id, groupData);
    await loadGroup();
    showGroupModal.value = false;
  } catch (err: any) {
    error.value = `Chyba při ukládání skupiny: ${err.response?.data?.message || err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const handleSaveEvent = async (eventData: any) => {
  try {
    loading.value = true;
    error.value = null;
    const userId = auth.getUserId();
    if (!userId) throw new Error('Uživatel není přihlášen');
    
    eventData.creatorId = userId;
    eventData.groupId = group.value.id;

    if (editingEvent.value) {
      await api.updateEvent(editingEvent.value.id, eventData);
    } else {
      await api.createEvent(eventData);
    }

    showEventModal.value = false;
    await loadEvents();
  } catch (err: any) {
    error.value = `Chyba při ukládání akce: ${err.response?.data?.message || err.message}`;
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const deleteGroup = () => {
  confirmTitle.value = 'Smazat skupinu';
  confirmMessage.value = 'Opravdu chcete smazat tuto skupinu?';
  confirmAction.value = async () => {
    try {
      loading.value = true;
      error.value = null;
      await api.deleteGroup(group.value.id);
      router.push('/');
    } catch (err: any) {
      error.value = `Chyba při mazání skupiny: ${err.response?.data?.message || err.message}`;
      console.error(err);
    } finally {
      loading.value = false;
    }
  };
  showConfirmModal.value = true;
};

const deleteEvent = (eventId: string) => {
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

const handleGroupMembersUpdated = async () => {
  await loadGroup();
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
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const isDeadlinePassed = (event: any) => {
  if (!event || !event.deadline) return false;
  const deadline = new Date(event.deadline);
  return deadline < new Date();
};

const getFinalTerm = (event: any) => {
  if (!event || !event.options || event.options.length === 0) return null;
  
  let maxVotes = 0;
  let termWithMostVotes = null;
  
  event.options.forEach((option: any) => {
    const voteCount = option.votes?.length || 0;
    if (voteCount > maxVotes) {
      maxVotes = voteCount;
      termWithMostVotes = option;
    }
  });
  
  return termWithMostVotes;
};

const hasUserVoted = (event: any) => {
  if (!event || !event.options) return false;
  
  // Use Keycloak UUID from auth token (sub claim) for voting, as votes store Keycloak UUID
  const userId = auth.getUserId();
  if (!userId) return false;
  
  return event.options.some((option: any) => {
    if (!option.votes || option.votes.length === 0) return false;
    return option.votes.some((vote: any) => {
      const voteUserId = typeof vote.userId === 'string' ? vote.userId : vote.userId?.toString();
      return voteUserId === userId;
    });
  });
};

// Drag and drop handlers for events
const handleDragStart = (event: DragEvent, index: number) => {
  draggedEventIndex.value = index;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/html', '');
  }
  if (event.target instanceof HTMLElement) {
    const card = event.target.closest('.event-card');
    if (card instanceof HTMLElement) {
      card.style.opacity = '0.5';
    }
  }
};

const handleDragOver = (event: DragEvent, index: number) => {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
  draggedOverEventIndex.value = index;
};

const handleDrop = (event: DragEvent, dropIndex: number) => {
  event.preventDefault();
  if (draggedEventIndex.value === null || draggedEventIndex.value === dropIndex) {
    draggedOverEventIndex.value = null;
    return;
  }

  const draggedEvent = currentEvents.value[draggedEventIndex.value];
  if (!draggedEvent) return;

  const draggedOrderIndex = orderedEvents.value.findIndex(e => e.id === draggedEvent.id);
  const dropOrderIndex = orderedEvents.value.findIndex(e => e.id === currentEvents.value[dropIndex]?.id);
  
  if (draggedOrderIndex === -1 || dropOrderIndex === -1) return;

  const newOrder = [...eventOrder.value];
  const draggedId = newOrder[draggedOrderIndex];
  newOrder.splice(draggedOrderIndex, 1);
  newOrder.splice(dropOrderIndex, 0, draggedId);
  eventOrder.value = newOrder;
  
  draggedOverEventIndex.value = null;
};

const handleDragEnd = (event: DragEvent) => {
  draggedEventIndex.value = null;
  draggedOverEventIndex.value = null;
  if (event.target instanceof HTMLElement) {
    const card = event.target.closest('.event-card');
    if (card instanceof HTMLElement) {
      card.style.opacity = '1';
    }
  }
};

const loadCurrentUser = async () => {
  try {
    currentUser.value = await api.getCurrentUser();
  } catch (err) {
    console.error('Failed to load current user:', err);
  }
};

onMounted(async () => {
  await loadCurrentUser();
  await loadGroup();
  await loadEvents();
});
</script>

<style scoped>
.group-detail {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 2rem;
  flex-wrap: wrap;
}

.header-info {
  flex: 1;
  text-align: center;
}

.header-info h1 {
  color: var(--text-primary, #2c3e50);
  margin: 0 0 0.5rem 0;
  font-size: 2rem;
}

.member-count {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.group-description {
  color: var(--text-secondary, #7f8c8d);
  margin-bottom: 2rem;
  line-height: 1.5;
  font-size: 1.1rem;
}

.events-section {
  margin-top: 2rem;
}

.events-section h2 {
  color: var(--text-primary, #2c3e50);
  margin-bottom: 1.5rem;
  font-size: 1.5rem;
}

.loading, .error {
  text-align: center;
  padding: 2rem;
}

.error {
  color: #e74c3c;
}

.empty-events {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary, #7f8c8d);
}

.events-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.event-card {
  padding: 1.5rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 12px;
  background: var(--card-bg, white);
  box-shadow: 0 2px 8px var(--shadow, rgba(0,0,0,0.1));
  transition: all 0.2s;
  cursor: move;
}

.event-card:hover {
  box-shadow: 0 4px 12px var(--shadow, rgba(0,0,0,0.15));
  transform: translateY(-2px);
}

.event-card.dragging {
  opacity: 0.5;
  cursor: grabbing;
}

.event-card.drag-over {
  border-color: #3498db;
  box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
}

.event-card .card-header {
  margin-bottom: 1rem;
}

.event-card .card-header h3 {
  color: var(--text-primary, #2c3e50);
  margin: 0 0 0.5rem 0;
  font-size: 1.2rem;
  word-wrap: break-word;
  overflow-wrap: break-word;
  hyphens: auto;
  min-width: 0;
}

.final-term-badge {
  background: rgba(52, 152, 219, 0.1);
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
  font-size: 0.9rem;
  color: var(--text-primary, #2c3e50);
  margin-top: 0.5rem;
}

.final-term-badge strong {
  color: #3498db;
  margin-right: 0.5rem;
}

.final-term-badge .vote-count {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.85rem;
  margin-left: 0.5rem;
}

.vote-reminder {
  background: rgba(255, 193, 7, 0.15);
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
  font-size: 0.85rem;
  color: #856404;
  margin-top: 0.5rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.event-card .card-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.event-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-color, #ecf0f1);
}

.event-description {
  color: var(--text-secondary, #7f8c8d);
  margin-bottom: 1rem;
  line-height: 1.5;
}

.event-details {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-color, #ecf0f1);
}

.detail-item {
  font-size: 0.9rem;
  color: var(--text-secondary, #95a5a6);
  margin-bottom: 0.5rem;
}

.detail-item strong {
  color: var(--text-primary, #2c3e50);
}

.chat-section {
  margin: 2rem 0;
}

.past-events-section {
  margin-top: 3rem;
  border-top: 2px solid var(--border-color, #ecf0f1);
  padding-top: 2rem;
}

.past-events-toggle {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 1rem 1.5rem;
  background: var(--bg-secondary, #f8f9fa);
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 8px;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary, #2c3e50);
  transition: all 0.2s;
  margin-bottom: 1.5rem;
}

.past-events-toggle:hover {
  background: var(--bg-tertiary, #ecf0f1);
  border-color: var(--border-color, #bdc3c7);
}

.toggle-icon {
  display: inline-block;
  transition: transform 0.3s;
  font-size: 0.8rem;
  color: var(--text-secondary, #7f8c8d);
}

.toggle-icon.expanded {
  transform: rotate(180deg);
}

.past-events-content {
  animation: slideDown 0.3s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.past-event {
  opacity: 0.85;
  background: var(--bg-secondary, #f8f9fa);
}

.past-event:hover {
  opacity: 0.95;
}

.past-badge {
  background: rgba(149, 165, 166, 0.15);
}

.past-badge strong {
  color: #7f8c8d;
}

</style>

