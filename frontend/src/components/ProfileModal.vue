<template>
  <div v-if="show" class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>Profil uživatele</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>
      <div class="profile-content">
        <div class="profile-info">
          <div class="profile-item">
            <strong>Uživatelské jméno:</strong>
            <span>{{ auth.getUsername() || 'Neznámý' }}</span>
          </div>
          <div class="profile-item" v-if="auth.getUserEmail()">
            <strong>Email:</strong>
            <span>{{ auth.getUserEmail() }}</span>
          </div>
          <div class="profile-item" v-if="auth.getUserName()">
            <strong>Jméno:</strong>
            <span>{{ auth.getUserName() }}</span>
          </div>
          <div class="profile-item">
            <strong>ID:</strong>
            <span class="user-id">{{ auth.getUserId() }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuth } from '@/composables/useAuth';

defineProps<{
  show: boolean;
}>();

defineEmits<{
  close: [];
}>();

const auth = useAuth();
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
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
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

.profile-content {
  padding: 1.5rem;
}

.profile-info {
  margin-bottom: 2rem;
}

.profile-item {
  display: flex;
  justify-content: space-between;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border-color, #ecf0f1);
}

.profile-item:last-child {
  border-bottom: none;
}

.profile-item strong {
  color: var(--text-primary, #2c3e50);
  min-width: 120px;
}

.profile-item span {
  color: var(--text-secondary, #7f8c8d);
  text-align: right;
}

.user-id {
  font-family: monospace;
  font-size: 0.85rem;
}
</style>

