<template>
  <div class="chat-container">
    <div class="chat-header">
      <h3>Chat události</h3>
      <div class="connection-status" :class="{ connected: connected }">
        <span class="status-dot"></span>
        <span>{{ connected ? 'Připojeno' : 'Odpojeno' }}</span>
      </div>
    </div>

    <div class="chat-messages" ref="messagesContainer">
      <div v-if="messages.length === 0" class="no-messages">
        <p>Zatím žádné zprávy. Buďte první, kdo něco napíše!</p>
      </div>
      <template v-for="(message, index) in messages" :key="message.id">
        <!-- Date separator -->
        <div v-if="shouldShowDateSeparator(message, index)" class="date-separator">
          <span class="date-separator-text">{{ formatDate(message.createdAt) }}</span>
        </div>
        
        <div
          class="message-wrapper"
          :class="{ 'own-message': isOwnMessage(message) }"
        >
          <div 
            v-if="isMessageDeleted(message)"
            class="message message-deleted"
            :class="{ 'own-message': isOwnMessage(message) }"
          >
            <div class="message-deleted-content">
              Tato zpráva byla smazána
            </div>
          </div>
          <div 
            v-else
            class="message" 
            :class="{ 'own-message': isOwnMessage(message) }"
          >
            <div class="message-header">
              <strong class="message-author">
                {{ message.userName || message.userId || 'Neznámý uživatel' }}
              </strong>
              <div class="message-time-wrapper">
                <span class="message-time">{{ formatTime(message.createdAt) }}</span>
                <span v-if="isMessageEdited(message)" class="message-edited">(upraveno)</span>
              </div>
            </div>
            <div v-if="editingMessageId !== message.id" class="message-content">
              {{ message.content }}
            </div>
            <input
              v-else
              v-model="editingMessageContent"
              @keyup.enter="saveEdit(message.id)"
              @keyup.esc="cancelEdit"
              class="message-edit-input"
              type="text"
              ref="editInput"
            />
            <div v-if="isOwnMessage(message)" class="message-actions">
              <button
                v-if="editingMessageId !== message.id"
                @click="startEdit(message)"
                class="btn-icon"
                title="Upravit"
              >
                ✏️
              </button>
              <button
                v-if="editingMessageId !== message.id"
                @click="deleteMessage(message.id)"
                class="btn-icon"
                title="Smazat"
              >
                🗑️
              </button>
              <button
                v-if="editingMessageId === message.id"
                @click="saveEdit(message.id)"
                class="btn-icon"
                title="Uložit"
              >
                ✓
              </button>
              <button
                v-if="editingMessageId === message.id"
                @click="cancelEdit"
                class="btn-icon"
                title="Zrušit"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <div class="chat-input">
      <input
        v-model="newMessage"
        @keyup.enter="sendMessage"
        :disabled="!connected"
        placeholder="Napište zprávu..."
        class="message-input"
      />
      <button
        @click="sendMessage"
        :disabled="!connected || !newMessage.trim()"
        class="btn btn-primary send-button"
      >
        Odeslat
      </button>
    </div>

    <ConfirmModal
      v-if="showDeleteConfirm"
      :show="showDeleteConfirm"
      title="Smazat zprávu"
      message="Opravdu chcete smazat tuto zprávu?"
      @confirm="confirmDelete"
      @cancel="showDeleteConfirm = false; messageToDelete = null"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { useChat, type Message } from '../composables/useChat';
import { useAuth } from '../composables/useAuth';
import { useApi } from '../composables/useApi';
import ConfirmModal from './ConfirmModal.vue';
import type { Socket } from 'socket.io-client';

const props = defineProps<{
  eventId: string;
}>();

const { socket, connected, messages, error, connect, disconnect, subscribeToEvent, unsubscribeFromEvent, sendEventMessage } = useChat();
const auth = useAuth();
const api = useApi();
const newMessage = ref('');
const messagesContainer = ref<HTMLElement | null>(null);
const editingMessageId = ref<string | null>(null);
const editingMessageContent = ref('');
const editInput = ref<HTMLInputElement | null>(null);
const showDeleteConfirm = ref(false);
const messageToDelete = ref<string | null>(null);

const isOwnMessage = (message: Message) => {
  return message.userId === auth.getUserId();
};

const isMessageEdited = (message: Message) => {
  if (!message.updatedAt || !message.createdAt) return false;
  const createdAt = new Date(message.createdAt).getTime();
  const updatedAt = new Date(message.updatedAt).getTime();
  // Consider edited if updatedAt is more than 1 second after createdAt
  return updatedAt - createdAt > 1000;
};

const isMessageDeleted = (message: Message) => {
  return !!message.deletedAt;
};

const shouldShowDateSeparator = (message: Message, index: number): boolean => {
  // Show for first message
  if (index === 0) return true;
  
  // Show if more than 1 hour passed since previous message
  const currentDate = new Date(message.createdAt).getTime();
  const previousMessage = messages.value[index - 1];
  if (!previousMessage) return true;
  
  const previousDate = new Date(previousMessage.createdAt).getTime();
  const diffInHours = (currentDate - previousDate) / (1000 * 60 * 60);
  
  return diffInHours >= 1;
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  
  const diffDays = Math.floor((today.getTime() - messageDate.getTime()) / (1000 * 60 * 60 * 24));
  
  // Czech month names
  const months = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 
                  'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
  
  if (diffDays === 0) {
    // Today - show just time
    return `Dnes, ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  } else if (diffDays === 1) {
    // Yesterday
    return `Včera, ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  } else if (diffDays < 7) {
    // This week - show day name and time
    const dayNames = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
    return `${dayNames[date.getDay()]}, ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  } else {
    // Older - show full date
    return `${date.getDate()}. ${months[date.getMonth()]} ${date.getFullYear()}, ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
};

const formatTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return 'právě teď';
  if (minutes < 60) return `před ${minutes} min`;
  if (minutes < 1440) return `před ${Math.floor(minutes / 60)} h`;

  return date.toLocaleDateString('cs-CZ', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const sendMessage = () => {
  if (!newMessage.value.trim() || !connected.value) return;

  sendEventMessage(props.eventId, newMessage.value);
  newMessage.value = '';
};

const startEdit = (message: Message) => {
  editingMessageId.value = message.id;
  editingMessageContent.value = message.content;
  nextTick(() => {
    if (editInput.value) {
      editInput.value.focus();
      editInput.value.select();
    }
  });
};

const cancelEdit = () => {
  editingMessageId.value = null;
  editingMessageContent.value = '';
};

const saveEdit = async (messageId: string) => {
  if (!editingMessageContent.value.trim()) {
    cancelEdit();
    return;
  }

  try {
    const updatedMessage = await api.updateMessage(messageId, editingMessageContent.value.trim());
    if (updatedMessage) {
      const messageIndex = messages.value.findIndex(m => m.id === messageId);
      if (messageIndex !== -1) {
        // Use splice to ensure Vue reactivity
        messages.value.splice(messageIndex, 1, updatedMessage);
      }
    }
    cancelEdit();
  } catch (err: any) {
    console.error('Failed to update message:', err);
    error.value = 'Nepodařilo se upravit zprávu';
  }
};

const deleteMessage = (messageId: string) => {
  messageToDelete.value = messageId;
  showDeleteConfirm.value = true;
};

const confirmDelete = async () => {
  if (!messageToDelete.value) return;

  const messageIdToDelete = messageToDelete.value;
  
  try {
    const deletedMessage = await api.deleteMessage(messageIdToDelete);
    
    // Update local message to show as deleted (will also be updated via WebSocket, but update immediately for better UX)
    if (deletedMessage) {
      const messageIndex = messages.value.findIndex(m => m.id === messageIdToDelete);
      if (messageIndex !== -1) {
        // Use splice to ensure Vue reactivity
        const updatedMessage = {
          ...messages.value[messageIndex],
          ...deletedMessage,
          deletedAt: deletedMessage.deletedAt || new Date().toISOString()
        };
        messages.value.splice(messageIndex, 1, updatedMessage);
      }
    }
    showDeleteConfirm.value = false;
    messageToDelete.value = null;
  } catch (err: any) {
    console.error('Failed to delete message:', err);
    error.value = 'Nepodařilo se smazat zprávu';
    showDeleteConfirm.value = false;
    messageToDelete.value = null;
  }
};

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
};

watch(messages, () => {
  scrollToBottom();
}, { deep: true });

onMounted(() => {
  connect();
  
  const subscribeWhenConnected = () => {
    if (socket.value?.connected) {
      subscribeToEvent(props.eventId);
      scrollToBottom();
    } else {
      // Wait a bit and try again
      setTimeout(subscribeWhenConnected, 100);
    }
  };
  
  // Listen for connection event
  if (socket.value) {
    socket.value.on('connect', () => {
      subscribeToEvent(props.eventId);
      scrollToBottom();
    });
  }
  
  // Also try immediately in case already connected
  subscribeWhenConnected();
});

onUnmounted(() => {
  unsubscribeFromEvent(props.eventId);
  disconnect();
});
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: 500px;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 8px;
  background: var(--card-bg, #fff);
  overflow: hidden;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid var(--border-color, #ecf0f1);
  background: var(--bg-secondary, #f8f9fa);
}

.chat-header h3 {
  margin: 0;
  color: var(--text-primary, #2c3e50);
  font-size: 1.1rem;
}

.connection-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: var(--text-secondary, #7f8c8d);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e74c3c;
}

.connection-status.connected .status-dot {
  background: #27ae60;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.no-messages {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-secondary);
  font-style: italic;
}

.date-separator {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 1rem 0;
  position: relative;
}

.date-separator::before,
.date-separator::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e0e0e0;
}

.dark .date-separator::before,
.dark .date-separator::after {
  background: #444;
}

.date-separator-text {
  padding: 0 0.75rem;
  font-size: 0.75rem;
  color: #999;
  background: var(--bg-primary, #fff);
  position: relative;
}

.dark .date-separator-text {
  color: #888;
  background: var(--bg-primary, #1a1a1a);
}

.message-wrapper {
  display: flex;
  flex-direction: column;
  max-width: 80%;
  width: fit-content;
}

.message-wrapper.own-message {
  align-self: flex-end;
}

.message {
  background: var(--bg-tertiary, #ecf0f1);
  padding: 0.75rem;
  border-radius: 8px;
  width: fit-content;
  min-width: 100px;
  max-width: 100%;
  position: relative;
}

.message.own-message {
  background: #3498db;
  color: white;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  gap: 0.5rem;
}

.message-author {
  font-size: 0.9rem;
  color: var(--text-primary, #2c3e50);
}

.message.own-message .message-author {
  color: white;
}

.message-time-wrapper {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: var(--text-secondary, #7f8c8d);
}

.message.own-message .message-time-wrapper {
  color: rgba(255, 255, 255, 0.8);
}

.message-time {
  white-space: nowrap;
}

.message-edited {
  font-style: italic;
  font-size: 0.7rem;
}

.message-content {
  word-wrap: break-word;
  line-height: 1.4;
}

.message.own-message .message-content {
  color: white;
}

.message-edit-input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 4px;
  font-size: 0.9rem;
  background: var(--bg-primary, #fff);
  color: var(--text-primary, #2c3e50);
}

.message.own-message .message-edit-input {
  background: rgba(255, 255, 255, 0.15);
  color: white;
}

.dark .message.own-message .message-edit-input {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.message-actions {
  position: absolute;
  top: 0.25rem;
  right: 0.25rem;
  display: flex;
  gap: 0.25rem;
  opacity: 0;
  transition: opacity 0.2s;
}

.message-wrapper:hover .message-actions {
  opacity: 1;
}

.btn-icon {
  background: rgba(0, 0, 0, 0.1);
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  padding: 0.25rem 0.5rem;
  transition: background 0.2s;
}

.btn-icon:hover {
  background: rgba(0, 0, 0, 0.2);
}

.message.own-message .btn-icon {
  background: rgba(255, 255, 255, 0.2);
}

.message.own-message .btn-icon:hover {
  background: rgba(255, 255, 255, 0.3);
}

.message-wrapper.deleted-message {
  align-self: flex-start;
  max-width: 80%;
}

.message-wrapper.own-message.deleted-message {
  align-self: flex-end;
}

.message-deleted {
  background: #e0e0e0 !important;
  padding: 0.4rem 0.6rem;
  border-radius: 8px;
  width: fit-content;
  min-width: auto;
  max-width: 100%;
}

.message-deleted-content {
  font-size: 0.8rem;
  color: #757575;
  font-style: italic;
}

.dark .message-deleted {
  background: #3d3d3d !important;
  color: #b0b0b0 !important;
}

.chat-input {
  display: flex;
  gap: 0.5rem;
  padding: 1rem;
  border-top: 1px solid var(--border-color, #ecf0f1);
  background: var(--bg-secondary, #f8f9fa);
}

.message-input {
  flex: 1;
  padding: 0.75rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 4px;
  font-size: 0.9rem;
  background: var(--bg-primary, #fff);
  color: var(--text-primary, #2c3e50);
}

.message-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.send-button {
  padding: 0.75rem 1.5rem;
  white-space: nowrap;
}

.send-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>

