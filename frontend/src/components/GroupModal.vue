<template>
  <div v-if="show" class="modal-overlay" @click="$emit('close')">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2>{{ editingGroup ? 'Upravit skupinu' : 'Nová skupina' }}</h2>
        <button @click="$emit('close')" class="btn-close">×</button>
      </div>
      <form @submit.prevent="handleSubmit" class="modal-form">
        <div class="form-group">
          <label for="group-name">Název *</label>
          <input 
            id="group-name"
            v-model="form.name" 
            type="text" 
            required 
            minlength="3" 
            maxlength="100"
            placeholder="Např. Spolužáci"
          />
        </div>
        <div class="form-group">
          <label for="group-description">Popis</label>
          <textarea 
            id="group-description"
            v-model="form.description" 
            rows="3" 
            maxlength="1000"
            placeholder="Popis skupiny..."
          ></textarea>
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
  editingGroup: any;
}>();

const emit = defineEmits<{
  close: [];
  save: [data: any];
}>();

const form = ref({
  name: '',
  description: ''
});

watch(() => props.editingGroup, (group) => {
  if (group) {
    form.value = {
      name: group.name || '',
      description: group.description || ''
    };
  } else {
    form.value = {
      name: '',
      description: ''
    };
  }
}, { immediate: true });

const handleSubmit = () => {
  const groupData: any = {
    name: form.value.name
  };

  if (form.value.description) {
    groupData.description = form.value.description;
  }

  emit('save', groupData);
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
.form-group textarea {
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
.form-group textarea:focus {
  outline: none;
  border-color: #3498db;
}

.form-group textarea {
  resize: vertical;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border-color, #ecf0f1);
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

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background: #7f8c8d;
}
</style>

