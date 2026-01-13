<template>
  <div v-if="show" class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>Správa členů skupiny: {{ group?.name }}</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>

      <div class="modal-body">
        <!-- Search for users -->
        <div v-if="isGroupManager" class="search-section">
          <h3>Přidat člena</h3>
          <div class="search-box">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Hledat podle jména nebo username..."
              class="search-input"
              @input="searchUsers"
            />
          </div>
          <div v-if="searchResults.length > 0" class="search-results">
            <div
              v-for="user in searchResults"
              :key="user.id"
              class="user-result"
            >
              <div class="user-info">
                <strong>{{ user.name || user.username || user.email }}</strong>
                <span v-if="user.username" class="username">@{{ user.username }}</span>
              </div>
              <button
                @click="addMember(user.id)"
                :disabled="isMember(user.id) || addingMember"
                class="btn btn-sm btn-primary"
              >
                {{ isMember(user.id) ? '✓ Člen' : 'Přidat' }}
              </button>
            </div>
          </div>
          <div v-if="searchQuery && searchResults.length === 0 && !searching" class="no-results">
            Žádní uživatelé nenalezeni
          </div>
        </div>

        <!-- Current members -->
        <div class="members-section">
          <h3>Členové skupiny ({{ group?.members?.length || 0 }})</h3>
          <div v-if="members.length === 0" class="empty-members">
            Skupina nemá žádné členy
          </div>
          <div v-else class="members-list">
            <div
              v-for="member in members"
              :key="member.id"
              class="member-item"
            >
              <div class="member-info">
                <strong>{{ getUserDisplayName(member) }}</strong>
                <span v-if="isCurrentUser(member.id)" class="current-user-label">(já)</span>
                <span v-if="group?.creatorId === member.keycloakId" class="badge">Správce skupiny</span>
              </div>
              <button
                v-if="isGroupManager && group?.creatorId !== member.keycloakId"
                @click="openRemoveMemberModal(member)"
                :disabled="removingMember"
                class="btn btn-sm btn-danger"
              >
                Odebrat
              </button>
              <button
                v-else-if="!isGroupManager && isCurrentUser(member.id)"
                @click="leaveGroup"
                :disabled="removingMember"
                class="btn btn-sm btn-secondary"
              >
                Opustit skupinu
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-actions">
        <button @click="$emit('close')" class="btn btn-secondary">Zavřít</button>
      </div>
    </div>
  </div>

  <ConfirmModal
    :show="showConfirmLeaveModal"
    title="Opustit skupinu"
    message="Opravdu chcete opustit tuto skupinu? Po opuštění ztratíte přístup ke všem akcím této skupiny."
    :confirm-button-text="'Opustit'"
    @confirm="confirmLeaveGroup"
    @cancel="showConfirmLeaveModal = false"
  />

  <ConfirmModal
    :show="showConfirmRemoveModal"
    title="Odebrat člena"
    :message="confirmRemoveMessage"
    :confirm-button-text="'Odebrat'"
    @confirm="confirmRemoveMember"
    @cancel="showConfirmRemoveModal = false"
  />
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue';
import { useApi } from '@/composables/useApi';
import { useAuth } from '@/composables/useAuth';
import ConfirmModal from '@/components/ConfirmModal.vue';

const props = defineProps<{
  show: boolean;
  group: any;
}>();

const emit = defineEmits<{
  close: [];
  updated: [];
}>();

const api = useApi();
const auth = useAuth();
const currentUserId = computed(() => auth.getUserId());
const currentUserDbId = ref<string | null>(null);
const searchQuery = ref('');
const searchResults = ref<any[]>([]);
const members = ref<any[]>([]);
const searching = ref(false);
const addingMember = ref(false);
const removingMember = ref(false);
const showConfirmLeaveModal = ref(false);
const showConfirmRemoveModal = ref(false);
const memberToRemove = ref<any>(null);
const confirmRemoveMessage = ref('');

const allUsers = ref<any[]>([]);

const loadAllUsers = async () => {
  try {
    allUsers.value = await api.getUsers();
    try {
      const currentUser = await api.getCurrentUser();
      currentUserDbId.value = currentUser.id;
    } catch (err) {
      console.error('Failed to load current user:', err);
    }
  } catch (err) {
    console.error('Failed to load users:', err);
  }
};

const isCurrentUser = (userId: string) => {
  return userId === currentUserDbId.value;
};

const isGroupManager = computed(() => {
  return props.group?.creatorId === currentUserId.value;
});

const getUserDisplayName = (user: any) => {
  return user.username || user.name || user.email || 'Neznámý uživatel';
};

const loadMembers = async () => {
  if (!props.group?.members || props.group.members.length === 0) {
    members.value = [];
    return;
  }

  try {
    const memberPromises = props.group.members.map((memberId: string) =>
      api.getUser(memberId).catch(() => null)
    );
    const memberData = await Promise.all(memberPromises);
    members.value = memberData.filter(m => m !== null);
  } catch (err) {
    console.error('Failed to load members:', err);
    members.value = [];
  }
};

const searchUsers = () => {
  if (!searchQuery.value.trim()) {
    searchResults.value = [];
    return;
  }

  searching.value = true;
  const query = searchQuery.value.toLowerCase().trim();
  
  const memberIds = new Set(props.group?.members || []);
  searchResults.value = allUsers.value
    .filter(user => !memberIds.has(user.id))
    .filter(user => {
      const name = (user.name || '').toLowerCase();
      const username = (user.username || '').toLowerCase();
      const email = (user.email || '').toLowerCase();
      return name.includes(query) || username.includes(query) || email.includes(query);
    })
    .slice(0, 10);

  searching.value = false;
};

const isMember = (userId: string) => {
  return props.group?.members?.includes(userId) || false;
};

const addMember = async (userId: string) => {
  if (!props.group || isMember(userId) || !isGroupManager.value) return;

  try {
    addingMember.value = true;
    const currentMembers = [...(props.group.members || [])];
    if (!currentMembers.includes(userId)) {
      currentMembers.push(userId);
    }

    await api.updateGroup(props.group.id, {
      members: currentMembers
    });

    if (props.group) {
      props.group.members = currentMembers;
    }

    const newMember = allUsers.value.find(u => u.id === userId);
    if (newMember) {
      members.value = [...members.value, newMember];
    }

    emit('updated');
    searchQuery.value = '';
    searchResults.value = [];
    await loadMembers();
  } catch (err: any) {
    console.error('Failed to add member:', err);
    alert(`Chyba při přidávání člena: ${err.response?.data?.message || err.message}`);
  } finally {
    addingMember.value = false;
  }
};

const openRemoveMemberModal = (member: any) => {
  memberToRemove.value = member;
  confirmRemoveMessage.value = `Opravdu chcete odebrat uživatele "${getUserDisplayName(member)}" ze skupiny?`;
  showConfirmRemoveModal.value = true;
};

const confirmRemoveMember = async () => {
  if (!props.group || !isGroupManager.value || !memberToRemove.value) return;

  showConfirmRemoveModal.value = false;
  const userId = memberToRemove.value.id;
  memberToRemove.value = null;

  try {
    removingMember.value = true;
    const currentMembers = (props.group.members || []).filter((id: string) => id !== userId);

    await api.updateGroup(props.group.id, {
      members: currentMembers
    });

    if (props.group) {
      props.group.members = currentMembers;
    }

    members.value = members.value.filter(m => m.id !== userId);

    emit('updated');
    await loadMembers();
  } catch (err: any) {
    console.error('Failed to remove member:', err);
    alert(`Chyba při odebírání člena: ${err.response?.data?.message || err.message}`);
  } finally {
    removingMember.value = false;
  }
};

const leaveGroup = () => {
  showConfirmLeaveModal.value = true;
};

const confirmLeaveGroup = async () => {
  if (!props.group || !currentUserDbId.value) return;

  showConfirmLeaveModal.value = false;

  try {
    removingMember.value = true;
    const currentMembers = (props.group.members || []).filter((id: string) => id !== currentUserDbId.value);

    await api.updateGroup(props.group.id, {
      members: currentMembers
    });

    if (props.group) {
      props.group.members = currentMembers;
    }

    members.value = members.value.filter(m => m.id !== currentUserDbId.value);

    emit('updated');
    emit('close');
  } catch (err: any) {
    console.error('Failed to leave group:', err);
    alert(`Chyba při opuštění skupiny: ${err.response?.data?.message || err.message}`);
  } finally {
    removingMember.value = false;
  }
};

watch(() => props.show, async (show) => {
  if (show) {
    await loadAllUsers();
    await loadMembers();
    searchQuery.value = '';
    searchResults.value = [];
  }
});

watch(() => props.group, async () => {
  if (props.show && props.group) {
    await loadMembers();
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
  max-width: 700px;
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

.search-section {
  margin-bottom: 2rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--border-color, #ecf0f1);
}

.search-section h3,
.members-section h3 {
  color: var(--text-primary, #2c3e50);
  margin-bottom: 1rem;
  font-size: 1.1rem;
}

.search-box {
  margin-bottom: 1rem;
}

.search-input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 4px;
  font-size: 1rem;
  background: var(--bg-primary, white);
  color: var(--text-primary, #2c3e50);
  transition: background-color 0.3s, color 0.3s, border-color 0.3s;
}

.search-input:focus {
  outline: none;
  border-color: #3498db;
}

.search-results {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 4px;
}

.user-result {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border-bottom: 1px solid var(--border-color, #ecf0f1);
}

.user-result:last-child {
  border-bottom: none;
}

.user-info {
  flex: 1;
}

.user-info strong {
  color: var(--text-primary, #2c3e50);
  display: block;
}

.username {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
}

.no-results,
.empty-members {
  text-align: center;
  padding: 2rem;
  color: var(--text-secondary, #7f8c8d);
}

.members-section {
  margin-top: 1rem;
}

.members-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.member-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 4px;
  background: var(--bg-tertiary, #f5f5f5);
}

.member-info {
  flex: 1;
}

.member-info strong {
  color: var(--text-primary, #2c3e50);
  display: inline;
}

.current-user-label {
  color: var(--text-secondary, #7f8c8d);
  font-size: 0.9rem;
  font-weight: normal;
  margin-left: 0.25rem;
}

.badge {
  display: inline-block;
  padding: 0.25rem 0.5rem;
  background: #3498db;
  color: white;
  border-radius: 4px;
  font-size: 0.75rem;
  margin-left: 0.5rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1.5rem;
  border-top: 1px solid var(--border-color, #ecf0f1);
}

/* Button styles are now global in main.css */
</style>

