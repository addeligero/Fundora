import { describe, it, expect, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter, createWebHashHistory } from 'vue-router'
import App from '../App.vue'
import vuetify from '../plugins/vuetify'
import router from '../router'
import LandingPage from '../views/LandingPage.vue'

describe('App', () => {
  it('mounts renders properly', () => {
    const wrapper = mount(LandingPage, {
      global: { plugins: [vuetify], stubs: { RouterLink: true } },
    })
    expect(wrapper.text()).toContain('Every loan.')
    expect(wrapper.text()).toContain('Administrator')
  })

  it('opens and closes a role preview', async () => {
    vi.stubGlobal('visualViewport', undefined)
    const wrapper = mount(LandingPage, {
      attachTo: document.body,
      global: { plugins: [vuetify], stubs: { RouterLink: true } },
    })
    try {
      const button = wrapper.get('button[aria-label="Preview Collector workspace"]')
      await button.trigger('click')

      const dialog = document.body.querySelector('[role="dialog"]')
      expect(dialog?.textContent).toContain('Follow-ups due today')
      expect(dialog?.textContent).not.toContain('Active loans')

      dialog?.querySelector('button')?.click()
      await wrapper.vm.$nextTick()
      expect(document.body.querySelector('[role="dialog"].v-overlay--active')).toBeNull()
    } finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('displays the selected portfolio balance', async () => {
    const wrapper = mount(LandingPage, {
      global: { plugins: [vuetify], stubs: { RouterLink: true } },
    })
    const firstWeek = wrapper.get('[aria-label="Weekly portfolio balances"] button')
    await firstWeek.trigger('click')

    expect(firstWeek.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[aria-live="polite"]').text()).toContain('Week 1 ₱465,000')
    wrapper.unmount()
  })

  it('opens a workspace from a bookmarked hash URL and generates landing links', async () => {
    const previousUrl = window.location.href
    window.history.replaceState(null, '', '/#/workspace/admin')
    const history = createWebHashHistory('/')
    const routes = createRouter({ history, routes: router.options.routes })
    const wrapper = mount(App, { global: { plugins: [createPinia(), routes, vuetify] } })
    try {
      await routes.isReady()
      await wrapper.vm.$nextTick()
      expect(wrapper.get('h1').text()).toBe('Administrator')

      await routes.push({ name: 'home', hash: '#portals' })
      await wrapper.vm.$nextTick()
      expect(routes.currentRoute.value.hash).toBe('#portals')
      expect(wrapper.find('#portals').exists()).toBe(true)
      const link = wrapper.get<HTMLAnchorElement>('a[aria-label="Open Collector workspace"]')
      expect(new URL(link.element.href).hash).toBe('#/workspace/collector')
    } finally {
      wrapper.unmount()
      history.destroy()
      window.history.replaceState(null, '', previousUrl)
    }
  })

  it('opens each Vuetify workspace from the landing page', async () => {
    const routes = createRouter({ history: createMemoryHistory(), routes: router.options.routes })
    await routes.push('/')
    const wrapper = mount(App, { global: { plugins: [createPinia(), routes, vuetify] } })
    try {
      for (const [role, view] of [
        ['Administrator', 'Sign in to manage Fundora.'],
        ['Collector', 'Sign in to view assigned borrowers and record collections.'],
        ['Borrower', 'Payment history'],
      ]) {
        const link = wrapper.get(`a[aria-label="Open ${role} workspace"]`)
        await routes.push(link.attributes('href')!)
        await wrapper.vm.$nextTick()
        expect(wrapper.get('h1').text()).toBe(role)
        expect(wrapper.text()).toContain(view)
        await routes.push('/')
        await wrapper.vm.$nextTick()
      }
    } finally {
      wrapper.unmount()
    }
  })
})
