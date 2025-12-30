<template>
  <header class="header">
    <div class="header-content">
      <h1>MeetPoint - Event Planning</h1>
      <div class="header-actions">
        <button @click="toggleDarkMode" class="theme-toggle" :title="isDark ? 'Světlý režim' : 'Tmavý režim'">
          <span v-if="isDark">☀️</span>
          <span v-else>🌙</span>
        </button>
        <div class="user-info" v-if="auth.state.authenticated">
        <div class="user-menu" @click.stop="toggleUserMenu">
          <span class="username">
            👤 {{ auth.getUserName() || auth.getUsername() || 'Uživatel' }}
            <span class="dropdown-arrow" :class="{ open: showUserMenu }">▾</span>
          </span>
          <div v-if="showUserMenu" class="user-dropdown" @click.stop>
            <div class="dropdown-item" @click="handleProfileClick">
              <span>📋</span> Profil
            </div>
            <a 
              :href="auth.getAccountConsoleUrl() || '#'" 
              target="_blank"
              class="dropdown-item"
              @click="showUserMenu = false"
            >
              <span>⚙️</span> Správa profilu
            </a>
            <div class="dropdown-item logout" @click="handleLogout">
              <span>🚪</span> Odhlásit se
            </div>
          </div>
        </div>
        </div>
        <div v-else>
          <button @click="handleLogin" class="btn btn-primary">Přihlásit se</button>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { useDarkMode } from '@/composables/useDarkMode';

const auth = useAuth();
const { isDark, toggleDarkMode } = useDarkMode();
const showUserMenu = ref(false);

const emit = defineEmits<{
  profileClick: [];
  logout: [];
  login: [];
}>();

const toggleUserMenu = () => {
  showUserMenu.value = !showUserMenu.value;
};

const handleProfileClick = () => {
  showUserMenu.value = false;
  emit('profileClick');
};

const handleLogout = () => {
  showUserMenu.value = false;
  emit('logout');
};

const handleLogin = () => {
  emit('login');
};

// Close menu when clicking outside
const handleClickOutside = (event: MouseEvent) => {
  const target = event.target as HTMLElement;
  if (!target.closest('.user-menu')) {
    showUserMenu.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
.header {
  background: var(--header-bg, #2c3e50);
  color: var(--header-text, white);
  box-shadow: 0 2px 4px var(--shadow, rgba(0,0,0,0.1));
  transition: background-color 0.3s, color 0.3s;
}

.header-content {
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header h1 {
  font-size: 1.5rem;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.theme-toggle {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1.2rem;
  transition: background 0.2s, transform 0.2s;
  color: white;
}

.theme-toggle:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
  position: relative;
}

.user-menu {
  position: relative;
}

.username {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  transition: background 0.2s;
  user-select: none;
  color: white;
}

.username:hover {
  background: rgba(255, 255, 255, 0.1);
}

.dropdown-arrow {
  font-size: 0.8rem;
  transition: transform 0.2s;
  display: inline-block;
  margin-left: 0.25rem;
}

.dropdown-arrow.open {
  transform: rotate(180deg);
}

.user-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 0.5rem;
  background: var(--card-bg, white);
  border-radius: 8px;
  box-shadow: 0 4px 12px var(--shadow, rgba(0, 0, 0, 0.15));
  min-width: 200px;
  z-index: 1000;
  overflow: hidden;
  transition: background-color 0.3s;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  cursor: pointer;
  color: var(--text-primary, #2c3e50);
  text-decoration: none;
  transition: background 0.2s;
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  font-size: 0.9rem;
}

.dropdown-item:hover {
  background: var(--bg-tertiary, #f5f5f5);
}

.dropdown-item.logout {
  color: #e74c3c;
  border-top: 1px solid var(--border-color, #ecf0f1);
}

.dropdown-item.logout:hover {
  background: #fee;
}

.dropdown-item span:first-child {
  font-size: 1.1rem;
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

