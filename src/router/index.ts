import { createRouter, createWebHistory } from 'vue-router'
import LandingPage from '@/views/LandingPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: LandingPage,
    },
    {
      path: '/workspace/admin',
      name: 'admin',
      component: () => import('@/views/AdminWorkspace.vue'),
    },
    {
      path: '/workspace/collector',
      name: 'collector',
      component: () => import('@/views/CollectorWorkspace.vue'),
    },
    {
      path: '/workspace/borrower',
      name: 'borrower',
      component: () => import('@/views/BorrowerWorkspace.vue'),
    },
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash }
    return { top: 0 }
  },
})

export default router
