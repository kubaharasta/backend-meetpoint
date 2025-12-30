<template>
  <div v-if="!loading && !error" class="users">
    <div v-if="users.length === 0" class="empty">
      <p>Žádní uživatelé nebyli nalezeni.</p>
    </div>
    <div v-else class="user-list">
      <div v-for="user in users" :key="user.id" class="user-card">
        <div class="card-header">
          <h3>{{ user.name || user.username || user.email || 'Bez jména' }}</h3>
        </div>
        <div class="user-details">
          <div v-if="user.username" class="detail-item">
            <strong>Uživatelské jméno:</strong> {{ user.username }}
          </div>
          <div v-if="user.email" class="detail-item">
            <strong>Email:</strong> {{ user.email }}
          </div>
          <div v-if="user.firstName || user.lastName" class="detail-item">
            <strong>Jméno:</strong> {{ [user.firstName, user.lastName].filter(Boolean).join(' ') }}
          </div>
          <div class="detail-item">
            <strong>Keycloak ID:</strong> 
            <span class="user-id">{{ user.keycloakId }}</span>
          </div>
          <div class="detail-item">
            <strong>MongoDB ID:</strong> 
            <span class="user-id">{{ user.id }}</span>
          </div>
          <div v-if="user.createdAt" class="detail-item">
            <strong>Vytvořeno:</strong> {{ formatDate(user.createdAt) }}
          </div>
          <div v-if="user.updatedAt" class="detail-item">
            <strong>Upraveno:</strong> {{ formatDate(user.updatedAt) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  users: any[];
  loading: boolean;
  error: string | null;
}>();

const formatDate = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('cs-CZ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};
</script>

<style scoped>
.users {
  margin-top: 1rem;
}

.empty {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary, #7f8c8d);
}

.user-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.user-card {
  padding: 1.5rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 8px;
  transition: box-shadow 0.2s, background-color 0.3s, border-color 0.3s;
  display: flex;
  flex-direction: column;
  background: var(--card-bg, white);
}

.user-card:hover {
  box-shadow: 0 4px 8px var(--shadow, rgba(0,0,0,0.1));
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.card-header h3 {
  color: var(--text-primary, #2c3e50);
  flex: 1;
}

.user-details {
  margin-top: auto;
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

.user-id {
  font-family: monospace;
  font-size: 0.85rem;
}
</style>

