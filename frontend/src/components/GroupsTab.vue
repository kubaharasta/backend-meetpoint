<template>
  <div v-if="!loading && !error" class="groups">
    <div v-if="groups.length === 0" class="empty">
      <p>Žádné skupiny nebyly nalezeny.</p>
      <button @click="$emit('create')" class="btn btn-primary">Vytvořit první skupinu</button>
    </div>
    <div v-else class="group-list">
      <div v-for="group in groups" :key="group.id" class="group-card">
        <div class="card-header">
          <h3>{{ group.name }}</h3>
          <div class="card-actions">
            <button @click="$emit('edit', group)" class="btn-icon" title="Upravit">✏️</button>
            <button @click="$emit('delete', group.id)" class="btn-icon btn-danger" title="Smazat">🗑️</button>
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
</template>

<script setup lang="ts">
defineProps<{
  groups: any[];
  loading: boolean;
  error: string | null;
}>();

defineEmits<{
  create: [];
  edit: [group: any];
  delete: [groupId: string];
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
.groups {
  margin-top: 1rem;
}

.empty {
  text-align: center;
  padding: 3rem;
  color: #7f8c8d;
}

.empty button {
  margin-top: 1rem;
}

.group-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.group-card {
  padding: 1.5rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 8px;
  transition: box-shadow 0.2s, background-color 0.3s, border-color 0.3s;
  display: flex;
  flex-direction: column;
  background: var(--card-bg, white);
}

.group-card:hover {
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

.card-actions {
  display: flex;
  gap: 0.5rem;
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

.description {
  color: var(--text-secondary, #7f8c8d);
  margin-bottom: 1rem;
  line-height: 1.5;
}

.group-details {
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

