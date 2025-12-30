import { ref, onMounted, onUnmounted } from 'vue';

const isDark = ref(false);

export function useDarkMode() {
  const initDarkMode = () => {
    // Check localStorage first, then system preference
    const stored = localStorage.getItem('darkMode');
    if (stored !== null) {
      isDark.value = stored === 'true';
    } else {
      // Check system preference
      isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    applyDarkMode();
  };

  const applyDarkMode = () => {
    if (isDark.value) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const toggleDarkMode = () => {
    isDark.value = !isDark.value;
    localStorage.setItem('darkMode', isDark.value.toString());
    applyDarkMode();
  };

  // Watch for system preference changes
  let mediaQuery: MediaQueryList | null = null;
  let handleChange: ((e: MediaQueryListEvent) => void) | null = null;

  onMounted(() => {
    initDarkMode();
    
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    handleChange = (e: MediaQueryListEvent) => {
      // Only apply system preference if user hasn't set a preference
      if (localStorage.getItem('darkMode') === null) {
        isDark.value = e.matches;
        applyDarkMode();
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
  });

  onUnmounted(() => {
    if (mediaQuery && handleChange) {
      mediaQuery.removeEventListener('change', handleChange);
    }
  });

  return {
    isDark,
    toggleDarkMode
  };
}

