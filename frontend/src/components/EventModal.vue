<template>
  <div v-if="show" class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>{{ editingEvent ? 'Upravit akci' : 'Nová akce' }}</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>
      <form @submit.prevent="handleSubmit" class="modal-form">
        <div class="form-group">
          <label for="event-title">Název *</label>
          <input 
            id="event-title"
            v-model="form.title" 
            type="text" 
            required 
            minlength="3" 
            maxlength="100"
            placeholder="Např. Společná večeře"
          />
        </div>
        <div class="form-group">
          <label for="event-description">Popis</label>
          <textarea 
            id="event-description"
            v-model="form.description" 
            rows="3" 
            maxlength="1000"
            placeholder="Popis akce..."
          ></textarea>
        </div>
        <div v-if="!selectedGroup" class="form-group">
          <label for="event-group">Skupina *</label>
          <select 
            id="event-group"
            v-model="form.groupId" 
            required
          >
            <option value="">Vyberte skupinu</option>
            <option v-for="group in groups" :key="group.id" :value="group.id">
              {{ group.name }}
            </option>
          </select>
        </div>
        <div v-else class="form-group">
          <label>Skupina</label>
          <div class="selected-group-display">
            <strong>{{ selectedGroup.name }}</strong>
          </div>
        </div>
        <div class="form-group">
          <label for="event-deadline">Deadline hlasování</label>
          <input 
            id="event-deadline"
            v-model="form.deadline" 
            type="datetime-local"
          />
        </div>
        <div class="form-group">
          <label>Možné termíny *</label>
          <div v-for="(date, index) in form.dates" :key="index" class="date-input-row">
            <input 
              v-model="form.dates[index]" 
              type="datetime-local" 
              required
            />
            <button 
              v-if="form.dates.length > 1" 
              @click="removeDate(index)" 
              type="button"
              class="btn-icon btn-danger"
            >
              ×
            </button>
          </div>
          <button @click="addDate" type="button" class="btn btn-secondary btn-small">
            + Přidat termín
          </button>
        </div>
        <div class="form-actions">
          <button type="button" @click="$emit('close')" class="btn btn-secondary">Zrušit</button>
          <button type="submit" class="btn btn-primary">Uložit</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{
  show: boolean;
  editingEvent: any;
  groups: any[];
  selectedGroup?: any;
}>();

const emit = defineEmits<{
  close: [];
  save: [data: any];
}>();

const form = ref({
  title: '',
  description: '',
  groupId: '',
  deadline: '',
  dates: ['']
});

const originalDates = ref<string[]>([]);

watch(() => props.editingEvent, (event) => {
  if (event) {
    const dates = event.options && event.options.length > 0 
      ? event.options.map((opt: any) => new Date(opt.date).toISOString().slice(0, 16))
      : [''];
    
    form.value = {
      title: event.title || '',
      description: event.description || '',
      groupId: event.groupId || '',
      deadline: event.deadline ? new Date(event.deadline).toISOString().slice(0, 16) : '',
      dates: dates
    };
    
    // Store original dates as ISO strings for comparison (normalized to timestamps)
    originalDates.value = dates
      .filter(d => d)
      .map(d => new Date(d).toISOString());
  } else {
    form.value = {
      title: '',
      description: '',
      groupId: '',
      deadline: '',
      dates: ['']
    };
    originalDates.value = [];
  }
}, { immediate: true });

const addDate = () => {
  form.value.dates.push('');
};

const removeDate = (index: number) => {
  form.value.dates.splice(index, 1);
};

const handleSubmit = () => {
  const dates = form.value.dates
    .filter(d => d)
    .map(d => new Date(d).toISOString());

  const eventData: any = {
    title: form.value.title,
    groupId: form.value.groupId
  };

  if (form.value.description) {
    eventData.description = form.value.description;
  }

  if (form.value.deadline) {
    eventData.deadline = new Date(form.value.deadline).toISOString();
  }

  // Only send dates if they actually changed (when editing) or if creating new event
  if (props.editingEvent) {
    // Normalize dates for comparison - convert to timestamps and sort
    const normalizeDates = (dateStrings: string[]) => {
      return dateStrings
        .map(d => new Date(d).getTime())
        .sort((a, b) => a - b)
        .join(',');
    };
    
    const currentDatesNormalized = normalizeDates(dates);
    const originalDatesNormalized = normalizeDates(originalDates.value);
    
    // Only send dates if they actually changed
    if (currentDatesNormalized !== originalDatesNormalized) {
      eventData.dates = dates;
    }
  } else {
    // Creating new event - always send dates
    eventData.dates = dates;
  }

  emit('save', eventData);
};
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

.modal-form {
  padding: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  color: var(--text-primary, #2c3e50);
  font-weight: 500;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 4px;
  font-size: 1rem;
  font-family: inherit;
  background: var(--bg-primary, white);
  color: var(--text-primary, #2c3e50);
  transition: background-color 0.3s, color 0.3s, border-color 0.3s;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: #3498db;
}

.form-group textarea {
  resize: vertical;
}

.selected-group-display {
  padding: 0.75rem;
  background: var(--bg-tertiary, #f5f5f5);
  border: 1px solid var(--border-color, #ecf0f1);
  border-radius: 4px;
  color: var(--text-primary, #2c3e50);
}

.date-input-row {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  align-items: center;
}

.date-input-row input {
  flex: 1;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #ecf0f1;
}

/* Button styles are now global in main.css */

.btn-icon {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.2rem;
  padding: 0.25rem 0.5rem;
}

.btn-danger {
  color: #e74c3c;
}
</style>

