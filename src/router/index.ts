import { createRouter, createWebHashHistory } from 'vue-router'
import LandingPage from '@/views/LandingPage.vue'

const base = import.meta.env.BASE_URL
const previousRoute = window.location.pathname.slice(base.length - 1)

// Keep existing workspace bookmarks on servers that already serve the app at those paths.
if (
  window.location.pathname.startsWith(base) &&
  /^\/workspace\/(admin|collector|borrower)\/?$/.test(previousRoute) &&
  !window.location.hash
) {
  window.history.replaceState(null, '', `${base}#${previousRoute}${window.location.search}`)
}

const router = createRouter({
  history: createWebHashHistory(base),
  routes: [
    {
      path: '/',
      name: 'home',
      component: LandingPage,
    },
    {
      path: '/workspace/admin',
      name: 'admin',
      component: () => import('@/views/AdminPortal.vue'),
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
    { path: '/:pathMatch(.*)*', redirect: { name: 'home' } },
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash }
    return { top: 0 }
  },
})

export default router
