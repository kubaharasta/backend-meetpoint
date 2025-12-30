<template>
  <div v-if="!loading && !error" class="events">
    <div v-if="events.length === 0" class="empty">
      <p>Žádné akce nebyly nalezeny.</p>
      <button @click="$emit('create')" class="btn btn-primary">Vytvořit první akci</button>
    </div>
    <div v-else class="event-list">
      <div v-for="event in events" :key="event.id" class="event-card">
        <div class="card-header">
          <h3>{{ event.title }}</h3>
          <div class="card-actions">
            <button @click="$emit('edit', event)" class="btn-icon" title="Upravit">✏️</button>
            <button @click="$emit('delete', event.id)" class="btn-icon btn-danger" title="Smazat">🗑️</button>
          </div>
        </div>
        <p v-if="event.description" class="description">{{ event.description }}</p>
        <div class="event-details">
          <div v-if="event.deadline" class="detail-item">
            <strong>Deadline:</strong> {{ formatDate(event.deadline) }}
          </div>
          <div v-if="event.finalDate" class="detail-item">
            <strong>Finální datum:</strong> {{ formatDate(event.finalDate) }}
          </div>
          <div v-if="event.options && event.options.length > 0" class="detail-item">
            <strong>Možné termíny:</strong>
            <ul class="dates-list">
              <li v-for="(option, idx) in event.options" :key="idx">
                {{ formatDateTime(option.date) }}
                <span v-if="option.votes && option.votes.length > 0" class="votes-count">
                  ({{ option.votes.length }} hlasů)
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  events: any[];
  loading: boolean;
  error: string | null;
}>();

defineEmits<{
  create: [];
  edit: [event: any];
  delete: [eventId: string];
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

const formatDateTime = (dateString: string) => {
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
</script>

<style scoped>
.events {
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

.event-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
}

.event-card {
  padding: 1.5rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 8px;
  transition: box-shadow 0.2s, background-color 0.3s, border-color 0.3s;
  display: flex;
  flex-direction: column;
  background: var(--card-bg, white);
}

.event-card:hover {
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

.event-details {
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

.dates-list {
  list-style: none;
  margin-top: 0.5rem;
  padding-left: 0;
}

.dates-list li {
  padding: 0.25rem 0;
  color: var(--text-secondary, #7f8c8d);
}

.votes-count {
  color: #3498db;
  font-weight: bold;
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

