import { ref, onUnmounted } from 'vue';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './useAuth';

const CHAT_SERVICE_URL = 'http://localhost:5004';

export interface Message {
  id: string;
  content: string;
  userId: string;
  userName?: string;
  groupId?: string;
  eventId?: string;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string;
}

export function useChat() {
  const socket = ref<Socket | null>(null);
  const connected = ref(false);
  const messages = ref<Message[]>([]);
  const error = ref<string | null>(null);
  const auth = useAuth();

  const connect = () => {
    if (socket.value?.connected) {
      return;
    }

    try {
      const userId = auth.getUserId();
      const userName = auth.getUserName() || auth.getUsername();

      if (!userId) {
        error.value = 'Uživatel není přihlášen';
        return;
      }

      socket.value = io(CHAT_SERVICE_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      });

      socket.value.on('connect', () => {
        connected.value = true;
        error.value = null;

        // Authenticate with user info
        socket.value?.emit('authenticate', {
          userId,
          userName,
        });
        
        // Emit connection event for components to react
        socket.value.emit('_internal_connected');
      });

      socket.value.on('disconnect', () => {
        connected.value = false;
      });

      socket.value.on('connect_error', (err) => {
        console.error('Chat connection error:', err);
        error.value = 'Chyba připojení k chatu';
        connected.value = false;
      });

      // Listen for group message history
      socket.value.on('groupHistory', (history: Message[]) => {
        if (Array.isArray(history)) {
          messages.value = history;
        } else {
          messages.value = [];
        }
      });

      // Listen for new group messages
      socket.value.on('groupMessage', (message: Message) => {
        // Check if message already exists (avoid duplicates)
        const existingIndex = messages.value.findIndex(m => m.id === message.id);
        if (existingIndex === -1) {
          messages.value.push(message);
        }
      });

      // Listen for message updates
      socket.value.on('messageUpdated', (message: Message) => {
        const existingIndex = messages.value.findIndex(m => m.id === message.id);
        if (existingIndex !== -1) {
          messages.value[existingIndex] = message;
        }
      });

      // Listen for message deletions
      socket.value.on('messageDeleted', (message: Message) => {
        const existingIndex = messages.value.findIndex(m => m.id === message.id);
        if (existingIndex !== -1) {
          // Update message to show as deleted instead of removing it
          // Use splice to ensure Vue reactivity
          const updatedMessage = {
            ...messages.value[existingIndex],
            ...message,
            deletedAt: message.deletedAt || new Date().toISOString()
          };
          messages.value.splice(existingIndex, 1, updatedMessage);
        }
      });

      // Listen for errors
      socket.value.on('error', (err: { message: string }) => {
        console.error('Chat error:', err);
        error.value = err.message || 'Chyba v chatu';
      });
    } catch (err) {
      console.error('Failed to connect to chat:', err);
      error.value = 'Nepodařilo se připojit k chatu';
    }
  };

  const disconnect = () => {
    if (socket.value) {
      socket.value.disconnect();
      socket.value = null;
      connected.value = false;
      messages.value = [];
    }
  };

  const subscribeToGroup = (groupId: string) => {
    if (!socket.value?.connected) {
      error.value = 'Nejste připojeni k chatu';
      return;
    }

    // Clear messages before subscribing to avoid duplicates
    messages.value = [];
    socket.value.emit('subscribeToGroup', groupId);
  };

  const unsubscribeFromGroup = (groupId: string) => {
    if (!socket.value?.connected) {
      return;
    }

    socket.value.emit('unsubscribeFromGroup', groupId);
  };

  const sendGroupMessage = (groupId: string, content: string) => {
    if (!socket.value?.connected) {
      error.value = 'Nejste připojeni k chatu';
      return;
    }

    if (!content.trim()) {
      error.value = 'Zpráva nemůže být prázdná';
      return;
    }

    socket.value.emit('groupMessage', {
      groupId,
      content: content.trim(),
    });
    error.value = null;
  };

  // Cleanup on unmount
  onUnmounted(() => {
    disconnect();
  });

  return {
    socket,
    connected,
    messages,
    error,
    connect,
    disconnect,
    subscribeToGroup,
    unsubscribeFromGroup,
    sendGroupMessage,
  };
}

