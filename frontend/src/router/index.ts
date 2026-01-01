// router/index.ts - Vue Router with OAuth callback route
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LoginCallbackView from '../views/LoginCallbackView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
    {
      path: '/group/:id',
      name: 'group-detail',
      component: () => import('../views/GroupDetailView.vue'),
    },
    {
      // OAuth2 callback - Keycloak redirects here after login
      path: '/login-callback',
      name: 'login-callback',
      component: LoginCallbackView,
    }
  ],
})

export default router
