import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AdminPortal from '@/views/AdminPortal.vue'
import AdminWorkspace from '@/views/AdminWorkspace.vue'
import vuetify from '@/plugins/vuetify'

const auth = vi.hoisted(() => ({
  notify: (_session: { user: { id: string } } | null) => {},
  rpc: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      onAuthStateChange(callback: (event: string, session: unknown) => void) {
        auth.notify = (session) => callback('SIGNED_IN', session)
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      },
    },
    rpc: auth.rpc,
  },
}))

describe('Administrator access', () => {
  it('renders the live workspace only while the signed-in account has administrator access', async () => {
    auth.rpc.mockResolvedValueOnce({ data: false }).mockResolvedValueOnce({ data: true })
    const wrapper = mount(AdminPortal, {
      global: {
        plugins: [vuetify],
        stubs: { AdminWorkspace: true, RouterLink: true },
      },
    })
    try {
      auth.notify(null)
      await flushPromises()
      expect(auth.rpc).not.toHaveBeenCalled()
      expect(wrapper.findComponent(AdminWorkspace).exists()).toBe(false)

      auth.notify({ user: { id: 'borrower' } })
      await flushPromises()
      expect(wrapper.text()).toContain('This account does not have administrator access.')
      expect(wrapper.findComponent(AdminWorkspace).exists()).toBe(false)

      auth.notify({ user: { id: 'administrator' } })
      await flushPromises()
      expect(auth.rpc).toHaveBeenLastCalledWith('fundora_is_admin')
      expect(wrapper.findComponent(AdminWorkspace).exists()).toBe(true)

      auth.notify(null)
      await flushPromises()
      expect(wrapper.findComponent(AdminWorkspace).exists()).toBe(false)
    } finally {
      wrapper.unmount()
    }
  })
})
