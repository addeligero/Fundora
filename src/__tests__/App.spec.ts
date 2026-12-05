import { describe, it, expect, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import vuetify from '../plugins/vuetify'
import LandingPage from '../views/LandingPage.vue'

describe('App', () => {
  it('mounts renders properly', () => {
    const wrapper = mount(LandingPage, { global: { plugins: [vuetify] } })
    expect(wrapper.text()).toContain('Every loan.')
    expect(wrapper.text()).toContain('Administrator')
  })

  it('opens and closes a role preview', async () => {
    vi.stubGlobal('visualViewport', undefined)
    const wrapper = mount(LandingPage, { attachTo: document.body, global: { plugins: [vuetify] } })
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
    const wrapper = mount(LandingPage, { global: { plugins: [vuetify] } })
    const firstWeek = wrapper.get('[aria-label="Weekly portfolio balances"] button')
    await firstWeek.trigger('click')

    expect(firstWeek.attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[aria-live="polite"]').text()).toContain('Week 1 ₱465,000')
    wrapper.unmount()
  })
})
