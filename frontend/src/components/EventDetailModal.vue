<template>
  <div v-if="show" class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>{{ (selectedEvent || event)?.title }}</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>

      <div class="modal-body">
        <div v-if="loading" class="loading">Načítání...</div>
        <div v-else-if="error" class="error">{{ error }}</div>
        <div v-else-if="selectedEvent || event">
          <div v-if="(selectedEvent || event).description" class="event-description">
            <h3>Popis</h3>
            <p>{{ (selectedEvent || event).description }}</p>
          </div>

          <div class="event-info">
            <div v-if="(selectedEvent || event).deadline" class="info-item">
              <strong>Deadline hlasování:</strong>
              <span>{{ formatDate((selectedEvent || event).deadline) }}</span>
            </div>
            <div v-if="isDeadlinePassed && finalTerm" class="info-item final-term">
              <strong>Finální termín:</strong>
              <span class="final-term-date">{{ formatDate(finalTerm.date) }}</span>
              <span class="final-term-votes">({{ finalTerm.votes?.length || 0 }} hlasů)</span>
            </div>
            <div v-if="(selectedEvent || event).finalDate" class="info-item">
              <strong>Finální datum:</strong>
              <span>{{ formatDate((selectedEvent || event).finalDate) }}</span>
            </div>
          </div>

          <div class="voting-section">
            <h3>Možné termíny</h3>
            <p v-if="!isDeadlinePassed" class="voting-hint">Můžete hlasovat pro více termínů. Každý termín můžete zvolit pouze jednou.</p>
            <p v-else class="voting-hint voting-closed">Hlasování bylo ukončeno. Termíny jsou zobrazeny pouze pro informaci.</p>
            
            <div v-if="(selectedEvent || event).options && (selectedEvent || event).options.length > 0" class="options-list">
              <div
                v-for="(option, index) in (selectedEvent || event).options"
                :key="index"
                class="option-item"
                :class="{ 'disabled': isDeadlinePassed }"
              >
                <label class="option-label">
                  <input
                    type="checkbox"
                    :checked="hasVoted(option)"
                    @change="toggleVote(Number(index))"
                    :disabled="voting || isDeadlinePassed"
                    class="option-checkbox"
                  />
                  <div class="option-content">
                    <div class="option-date">
                      <strong>{{ formatDate(option.date) }}</strong>
                    </div>
                    <div class="option-votes">
                      <span class="vote-count">{{ option.votes?.length || 0 }} hlasů</span>
                      <div v-if="option.votes && option.votes.length > 0" class="voters-list">
                        <span
                          v-for="(vote, voteIndex) in option.votes"
                          :key="voteIndex"
                          class="voter-badge"
                        >
                          {{ getUserDisplayName(typeof vote.userId === 'string' ? vote.userId : vote.userId?.toString()) }}
                        </span>
                      </div>
                    </div>
                  </div>
                </label>
              </div>
            </div>
            <div v-else class="no-options">
              <p>Žádné termíny nebyly přidány.</p>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-actions">
        <button @click="$emit('close')" class="btn btn-secondary">Zavřít</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { useApi } from '@/composables/useApi';
import { useAuth } from '@/composables/useAuth';

const props = defineProps<{
  show: boolean;
  event: any;
}>();

const emit = defineEmits<{
  close: [];
  updated: [];
}>();

const selectedEvent = ref<any>(null);

const api = useApi();
const auth = useAuth();
const loading = ref(false);
const error = ref<string | null>(null);
const voting = ref(false);
const currentUser = ref<any>(null);
const allUsers = ref<any[]>([]);

const currentUserId = computed(() => {
  // Use Keycloak UUID from auth token (sub claim) for voting, as votes store Keycloak UUID
  // This is more reliable than using currentUser.value?.id which might be MongoDB ObjectId
  const auth = useAuth();
  return auth.getUserId() || currentUser.value?.keycloakId || currentUser.value?.id || null;
});

const isDeadlinePassed = computed(() => {
  const event = selectedEvent.value || props.event;
  if (!event || !event.deadline) return false;
  const deadline = new Date(event.deadline);
  return deadline < new Date();
});

const finalTerm = computed(() => {
  const event = selectedEvent.value || props.event;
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
});

const loadCurrentUser = async () => {
  try {
    currentUser.value = await api.getCurrentUser();
  } catch (err) {
    console.error('Failed to load current user:', err);
  }
};

const loadAllUsers = async () => {
  try {
    allUsers.value = await api.getUsers();
  } catch (err) {
    console.error('Failed to load users:', err);
  }
};

const getUserDisplayName = (userId: string) => {
  if (!userId) return 'Neznámý uživatel';
  // Normalize userId to string for comparison
  // userId from votes is Keycloak UUID, so we need to find user by keycloakId
  const userIdStr = typeof userId === 'string' ? userId : userId?.toString();
  const user = allUsers.value.find(u => {
    // Try to match by keycloakId first (UUID from Keycloak), then by id (MongoDB ObjectId)
    const keycloakId = u.keycloakId || u.keycloak_id;
    const uId = typeof u.id === 'string' ? u.id : u.id?.toString();
    return keycloakId === userIdStr || uId === userIdStr;
  });
  if (!user) {
    return 'Neznámý uživatel';
  }
  return user.username || user.name || user.email || 'Neznámý uživatel';
};

const hasVoted = (option: any) => {
  if (!currentUserId.value || !option.votes) return false;
  return option.votes.some((vote: any) => {
    const voteUserId = typeof vote.userId === 'string' ? vote.userId : vote.userId?.toString();
    return voteUserId === currentUserId.value;
  });
};

const toggleVote = async (optionIndex: number) => {
  const event = selectedEvent.value || props.event;
  if (!event || !currentUserId.value || voting.value || isDeadlinePassed.value) return;

  const option = event.options[optionIndex];
  const voted = hasVoted(option);

  try {
    voting.value = true;
    error.value = null;

    if (voted) {
      await api.unvoteFromOption(event.id, optionIndex);
    } else {
      await api.voteForOption(event.id, optionIndex);
    }

    const updatedEvent = await api.getEvent(event.id);
    selectedEvent.value = updatedEvent;
    emit('updated');
  } catch (err: any) {
    error.value = `Chyba při hlasování: ${err.response?.data?.message || err.message}`;
    console.error('Failed to vote:', err);
  } finally {
    voting.value = false;
  }
};

const formatDate = (dateString: string) => {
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

watch(() => props.show, async (show) => {
  if (show) {
    selectedEvent.value = props.event ? await api.getEvent(props.event.id) : null;
    await loadCurrentUser();
    await loadAllUsers();
    error.value = null;
  }
});

watch(() => props.event, async (event) => {
  if (props.show && event) {
    selectedEvent.value = await api.getEvent(event.id);
  }
});
</script>

<style scoped>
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
  background: var(--card-bg, white);
  border-radius: 8px;
  width: 90%;
  max-width: 800px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 16px var(--shadow, rgba(0,0,0,0.2));
  transition: background-color 0.3s;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid var(--border-color, #ecf0f1);
}

.modal-header h2 {
  color: var(--text-primary, #2c3e50);
  font-size: 1.5rem;
  margin: 0;
}

.btn-close {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: var(--text-secondary, #7f8c8d);
  line-height: 1;
  padding: 0;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}

.btn-close:hover {
  color: var(--text-primary, #2c3e50);
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
}

.event-description {
  margin-bottom: 2rem;
}

.event-description h3 {
  color: var(--text-primary, #2c3e50);
  font-size: 1.2rem;
  margin-bottom: 0.5rem;
}

.event-description p {
  color: var(--text-secondary, #7f8c8d);
  line-height: 1.6;
}

.event-info {
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--border-color, #ecf0f1);
}

.info-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.75rem;
  color: var(--text-primary, #2c3e50);
}

.info-item strong {
  color: var(--text-primary, #2c3e50);
}

.voting-section h3 {
  color: var(--text-primary, #2c3e50);
  font-size: 1.2rem;
  margin-bottom: 0.5rem;
}

.voting-hint {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
  font-style: italic;
}

.voting-hint.voting-closed {
  color: #e74c3c;
  font-weight: 500;
}

.final-term {
  background: rgba(52, 152, 219, 0.1);
  padding: 0.75rem;
  border-radius: 4px;
  margin-top: 0.5rem;
}

.final-term-date {
  font-weight: 600;
  color: #3498db;
}

.final-term-votes {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
  margin-left: 0.5rem;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.option-item {
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 8px;
  transition: all 0.2s;
}

.option-item:hover {
  border-color: #3498db;
  box-shadow: 0 2px 8px var(--shadow, rgba(0,0,0,0.1));
}

.option-item.disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.option-item.disabled:hover {
  border-color: var(--border-color, #ecf0f1);
  box-shadow: none;
}

.option-label {
  display: flex;
  align-items: flex-start;
  padding: 1rem;
  cursor: pointer;
  gap: 1rem;
}

.option-checkbox {
  width: 1.25rem;
  height: 1.25rem;
  margin-top: 0.25rem;
  cursor: pointer;
  flex-shrink: 0;
}

.option-checkbox:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.option-content {
  flex: 1;
}

.option-date {
  margin-bottom: 0.5rem;
}

.option-date strong {
  color: var(--text-primary, #2c3e50);
  font-size: 1.1rem;
}

.option-votes {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.vote-count {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
}

.voters-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.voter-badge {
  background: var(--bg-tertiary, #ecf0f1);
  color: var(--text-primary, #2c3e50);
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.85rem;
}

.no-options {
  text-align: center;
  padding: 2rem;
  color: var(--text-secondary, #7f8c8d);
}

.loading, .error {
  text-align: center;
  padding: 2rem;
}

.error {
  color: #e74c3c;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1.5rem;
  border-top: 1px solid var(--border-color, #ecf0f1);
}
</style>

