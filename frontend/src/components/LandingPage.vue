<template>
  <div class="landing-page">
    <div class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">MeetPoint</h1>
        <p class="hero-subtitle">Plánujte události společně s přáteli</p>
        <p class="hero-description">
          Snadné vytváření akcí, hlasování o termínech a organizace skupin. 
          Vše na jednom místě.
        </p>
        <button @click="$emit('login')" class="btn btn-primary btn-large">
          Začít
        </button>
      </div>
    </div>

    <div class="features-section">
      <div class="features-container">
        <div class="feature-card">
          <div class="feature-icon">📅</div>
          <h3>Plánování akcí</h3>
          <p>Vytvářejte akce a nechte ostatní hlasovat o nejlepší termín</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">👥</div>
          <h3>Skupiny</h3>
          <p>Organizujte se do skupin a plánujte společně</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon">🗳️</div>
          <h3>Hlasování</h3>
          <p>Jednoduché hlasování o termínech a rozhodnutích</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineEmits<{
  login: [];
}>();
</script>

<style scoped>
.landing-page {
  min-height: calc(100vh - 80px);
  display: flex;
  flex-direction: column;
}

.hero-section {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4rem 2rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  text-align: center;
}

.hero-content {
  max-width: 800px;
}

.hero-title {
  font-size: 4rem;
  font-weight: bold;
  margin-bottom: 1rem;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.hero-subtitle {
  font-size: 1.5rem;
  margin-bottom: 1rem;
  opacity: 0.95;
}

.hero-description {
  font-size: 1.1rem;
  margin-bottom: 2rem;
  opacity: 0.9;
  line-height: 1.6;
}

.btn {
  padding: 0.75rem 2rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1.1rem;
  font-weight: 600;
  transition: all 0.3s;
}

.btn-primary {
  background: white;
  color: #667eea;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
}

.btn-large {
  padding: 1rem 3rem;
  font-size: 1.2rem;
}

.features-section {
  padding: 4rem 2rem;
  background: var(--bg-secondary, #f8f9fa);
  transition: background-color 0.3s;
}

.features-container {
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
}

.feature-card {
  background: var(--card-bg, white);
  padding: 2rem;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 4px 6px var(--shadow, rgba(0, 0, 0, 0.1));
  transition: transform 0.3s, box-shadow 0.3s, background-color 0.3s;
}

.feature-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
}

.feature-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.feature-card h3 {
  font-size: 1.5rem;
  color: var(--text-primary, #2c3e50);
  margin-bottom: 1rem;
}

.feature-card p {
  color: var(--text-secondary, #7f8c8d);
  line-height: 1.6;
}

@media (max-width: 768px) {
  .hero-title {
    font-size: 2.5rem;
  }

  .hero-subtitle {
    font-size: 1.2rem;
  }

  .hero-description {
    font-size: 1rem;
  }

  .features-container {
    grid-template-columns: 1fr;
  }
}
</style>

