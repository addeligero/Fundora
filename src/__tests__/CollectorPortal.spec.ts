import { flushPromises, mount } from '@vue/test-utils'
import type { Session } from '@supabase/supabase-js'
import { expect, it, vi } from 'vitest'
import vuetify from '@/plugins/vuetify'
import { today } from '@/stores/loanSchedule'
import CollectorPortal from '@/views/CollectorPortal.vue'

const server = vi.hoisted(() => ({
  session: (_id: string | null) => {},
  fetch: vi.fn<typeof globalThis.fetch>(),
}))

vi.mock('@/lib/supabase', async () => {
  const { createClient } = await import('@supabase/supabase-js')
  const client = createClient('https://collector-test.supabase.co', 'test-key', {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
    global: { fetch: server.fetch },
  })
  vi.spyOn(client.auth, 'onAuthStateChange').mockImplementation((callback) => {
    server.session = (id) => callback('SIGNED_IN', id ? ({ user: { id } } as Session) : null)
    return { data: { subscription: { id: 'test', callback, unsubscribe: vi.fn() } } }
  })
  return { supabase: client }
})

it('requires a linked collector, scopes the queries, and saves a cash receipt', async () => {
  let paid = 0
  const borrower = {
    id: 'loan-1',
    name: 'Assigned Borrower',
    phone: '09123456789',
    email: '',
    address: 'Makati',
    gcash_number: '',
    principal: 10000,
    disbursed_on: '2025-01-01',
    schedule: 'monthly',
    months: 1,
    collector_id: 'collector-1',
    agreement: '',
  }
  const requests: URL[] = []
  let payment: unknown
  server.fetch.mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    requests.push(url)
    let body: unknown
    switch (url.pathname) {
      case '/rest/v1/collectors':
        body =
          url.searchParams.get('user_id') === 'eq.linked-user'
            ? [{ id: 'collector-1', name: 'Mika Collector' }]
            : []
        break
      case '/rest/v1/borrowers':
        if (url.searchParams.get('collector_id') !== 'eq.collector-1')
          throw new Error('Missing assignment filter')
        body = [borrower]
        break
      case '/rest/v1/installments':
        if (url.searchParams.get('borrowers.collector_id') !== 'eq.collector-1')
          throw new Error('Missing schedule filter')
        body = [
          {
            id: 'loan-1-1',
            borrower_id: 'loan-1',
            period: 1,
            due: '2025-02-01',
            principal: 10000,
            interest: 1000,
            amount: 11000,
            paid,
            remaining: 11000 - paid,
            balance: 0,
          },
        ]
        break
      case '/rest/v1/payments':
        if (url.searchParams.get('recorded_by') !== 'eq.collector-1')
          throw new Error('Missing receipt filter')
        body = paid
          ? [
              {
                id: 'RC-TEST',
                borrower_id: 'loan-1',
                installment_id: 'loan-1-1',
                amount: paid,
                date: today(),
                method: 'cash',
                recorded_by: 'collector-1',
                reference: null,
              },
            ]
          : []
        break
      case '/rest/v1/rpc/record_payment':
        payment = JSON.parse(String(init?.body))
        paid = 11000
        body = 'RC-TEST'
        break
      default:
        throw new Error(`Unexpected request ${url.pathname}`)
    }
    return Response.json(body)
  })

  vi.stubGlobal('visualViewport', undefined)
  const wrapper = mount(CollectorPortal, {
    attachTo: document.body,
    global: { plugins: [vuetify], stubs: { RouterLink: true } },
  })
  try {
    server.session('unlinked-user')
    await flushPromises()
    expect(wrapper.text()).toContain('This account does not have collector access.')
    expect(requests.map((url) => url.pathname)).toEqual(['/rest/v1/collectors'])

    server.session('linked-user')
    await flushPromises()
    expect(wrapper.text()).toContain('Mika Collector')
    expect(wrapper.text()).toContain('Assigned Borrower')
    await wrapper.get('button[aria-label="Record cash for Assigned Borrower"]').trigger('click')
    const form = document.querySelector<HTMLFormElement>(
      '[aria-labelledby="record-payment-heading"] form',
    )
    expect(form).not.toBeNull()
    form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(payment).toEqual({
      p_installment_id: 'loan-1-1',
      p_amount: 11000,
      p_date: today(),
      p_method: 'cash',
    })
    expect(wrapper.text()).toContain('Payment recorded. Receipt RC-TEST saved.')
    expect(wrapper.text()).toContain('My collection receipts')
    expect(wrapper.find('button[aria-label="Record cash for Assigned Borrower"]').exists()).toBe(
      false,
    )

    server.session(null)
    await flushPromises()
    expect(wrapper.text()).not.toContain('RC-TEST')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})
