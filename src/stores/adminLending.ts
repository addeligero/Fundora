import { computed, inject, reactive, ref, shallowRef, type InjectionKey } from 'vue'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Borrower, LoanInput, Payment } from './loanSchedule'
import {
  accountsFromRows,
  borrowerFromRow,
  borrowerColumns,
  installmentColumns,
  listRows,
  paymentColumns,
  paymentFromRow,
  postPayment,
  type BorrowerRow,
  type Collector,
  type InstallmentRow,
  type PaymentRow,
} from './supabaseLending'
import type { Report } from './lending'
import type { Investor } from './seedLoans'

type ReportRow = Omit<Report, 'installmentId' | 'borrowerId' | 'approvedAmount' | 'note'> & {
  installment_id: string
  borrower_id: string
  approved_amount: number | null
  note: string | null
}

interface AdminData {
  borrowers: Borrower[]
  installments: InstallmentRow[]
  collectors: Collector[]
  payments: Payment[]
  reports: Report[]
  investors: Investor[]
}

const emptyData: AdminData = {
  borrowers: [],
  installments: [],
  collectors: [],
  payments: [],
  reports: [],
  investors: [],
}

export function createAdminLending(client: SupabaseClient) {
  const state = shallowRef(emptyData)
  const error = ref('')
  const loading = ref(false)
  const ready = ref(false)
  let lastRefresh = 0

  const accounts = computed(() => accountsFromRows(state.value.borrowers, state.value.installments))

  async function refresh() {
    const request = ++lastRefresh
    loading.value = true
    error.value = ''
    try {
      const [borrowers, installments, collectors, payments, reports, investors] = await Promise.all(
        [
          listRows<BorrowerRow>(client, 'borrowers', borrowerColumns, 'disbursed_on'),
          listRows<InstallmentRow>(client, 'installments', installmentColumns, 'period'),
          listRows<Collector>(client, 'collectors', 'id,name', 'name'),
          listRows<PaymentRow>(client, 'payments', paymentColumns, 'date'),
          listRows<ReportRow>(
            client,
            'payment_reports',
            'id,borrower_id,installment_id,amount,reference,submitted,status,approved_amount,note',
            'submitted',
          ),
          listRows<Investor>(client, 'investors', 'id,name,amount,share,joined,active', 'joined'),
        ],
      )
      if (request !== lastRefresh) return
      state.value = {
        borrowers: borrowers.map(borrowerFromRow),
        installments,
        collectors,
        payments: payments.map(paymentFromRow),
        reports: reports.map(({ borrower_id, installment_id, approved_amount, note, ...row }) => ({
          ...row,
          borrowerId: borrower_id,
          installmentId: installment_id,
          approvedAmount: approved_amount ?? undefined,
          note: note ?? undefined,
        })),
        investors,
      }
      ready.value = true
    } catch (issue) {
      if (request === lastRefresh)
        error.value = `Could not refresh the workspace. ${(issue as Error).message}`
    } finally {
      if (request === lastRefresh) loading.value = false
    }
  }

  async function addCollector(name: string, userId: string) {
    await client
      .from('collectors')
      .insert({ name: name.trim(), user_id: userId.trim() || null })
      .throwOnError()
    await refresh()
  }

  async function addBorrower(input: LoanInput & { userId: string }) {
    const { gcashNumber, disbursedOn, collectorId, userId, ...details } = input
    const { data } = await client
      .from('borrowers')
      .insert({
        ...details,
        gcash_number: gcashNumber,
        disbursed_on: disbursedOn,
        collector_id: collectorId,
        user_id: userId.trim() || null,
      })
      .select('id')
      .single()
      .throwOnError()
    await refresh()
    return data.id as string
  }

  async function addInvestor(input: Pick<Investor, 'name' | 'amount' | 'share'>) {
    await client
      .from('investors')
      .insert({ ...input, name: input.name.trim() })
      .throwOnError()
    await refresh()
  }

  async function editShare(id: string, share: number) {
    await client
      .from('investors')
      .update({ share })
      .eq('id', id)
      .select('id')
      .single()
      .throwOnError()
    await refresh()
  }

  async function recordPayment(input: Omit<Payment, 'id'>) {
    const receipt = await postPayment(client, input)
    await refresh()
    return receipt
  }

  async function reviewReport(id: string, decision: { amount: number } | { note: string }) {
    await client
      .rpc('review_payment_report', {
        p_report_id: id,
        ...('amount' in decision
          ? { p_approved_amount: decision.amount }
          : { p_rejection_note: decision.note }),
      })
      .throwOnError()
    await refresh()
  }

  const collectorNames = computed(
    () => new Map(state.value.collectors.map(({ id, name }) => [id, name])),
  )
  return reactive({
    state,
    accounts,
    error,
    loading,
    ready,
    refresh,
    addCollector,
    addBorrower,
    addInvestor,
    editShare,
    recordPayment,
    reviewReport,
    collectorName: (id: string) => collectorNames.value.get(id) ?? id,
  })
}

export const adminLendingKey: InjectionKey<ReturnType<typeof createAdminLending>> =
  Symbol('adminLending')

export function useAdminLending() {
  const lending = inject(adminLendingKey)
  if (!lending) throw new Error('Administrator workspace is unavailable.')
  return lending
}
