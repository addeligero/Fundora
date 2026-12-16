import { computed, inject, reactive, ref, shallowRef, type InjectionKey } from 'vue'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  accountFor,
  today,
  type Borrower,
  type Installment,
  type LoanInput,
  type Payment,
} from './loanSchedule'
import type { Report } from './lending'
import type { Investor } from './seedLoans'

type Collector = { id: string; name: string }
type BorrowerRow = Omit<Borrower, 'gcashNumber' | 'disbursedOn' | 'collectorId'> & {
  gcash_number: string
  disbursed_on: string
  collector_id: string
}
type InstallmentRow = Omit<Installment, 'status'> & { borrower_id: string }
type PaymentRow = Omit<Payment, 'borrowerId' | 'installmentId' | 'recordedBy' | 'reference'> & {
  borrower_id: string
  installment_id: string
  recorded_by: string
  reference: string | null
}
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

  const accounts = computed(() => {
    const date = today()
    const installmentsByBorrower = new Map<string, Installment[]>()
    for (const { borrower_id, ...installment } of state.value.installments) {
      const schedule = installmentsByBorrower.get(borrower_id) ?? []
      schedule.push({
        ...installment,
        status:
          installment.remaining === 0 ? 'Paid' : installment.due < date ? 'Overdue' : 'Upcoming',
      })
      installmentsByBorrower.set(borrower_id, schedule)
    }
    return state.value.borrowers.map((borrower) =>
      accountFor(borrower, installmentsByBorrower.get(borrower.id) ?? []),
    )
  })

  async function list<Row>(table: string, columns: string, order = 'id') {
    const rows: Row[] = []
    const pageSize = 500
    for (let offset = 0; ; offset += pageSize) {
      const { data } = await client
        .from(table)
        .select(columns)
        .order(order)
        .order('id')
        .range(offset, offset + pageSize - 1)
        .overrideTypes<Row[], { merge: false }>()
        .throwOnError()
      rows.push(...data)
      if (data.length < pageSize) return rows
    }
  }

  async function refresh() {
    const request = ++lastRefresh
    loading.value = true
    error.value = ''
    try {
      const [borrowers, installments, collectors, payments, reports, investors] = await Promise.all(
        [
          list<BorrowerRow>(
            'borrowers',
            'id,name,phone,email,address,gcash_number,principal,disbursed_on,schedule,months,collector_id,agreement',
            'disbursed_on',
          ),
          list<InstallmentRow>(
            'installments',
            'id,borrower_id,period,due,principal,interest,amount,paid,remaining,balance',
            'period',
          ),
          list<Collector>('collectors', 'id,name', 'name'),
          list<PaymentRow>(
            'payments',
            'id,borrower_id,installment_id,amount,date,method,reference,recorded_by',
            'date',
          ),
          list<ReportRow>(
            'payment_reports',
            'id,borrower_id,installment_id,amount,reference,submitted,status,approved_amount,note',
            'submitted',
          ),
          list<Investor>('investors', 'id,name,amount,share,joined,active', 'joined'),
        ],
      )
      if (request !== lastRefresh) return
      state.value = {
        borrowers: borrowers.map(({ gcash_number, disbursed_on, collector_id, ...row }) => ({
          ...row,
          gcashNumber: gcash_number,
          disbursedOn: disbursed_on,
          collectorId: collector_id,
        })),
        installments,
        collectors,
        payments: payments.map(
          ({ borrower_id, installment_id, recorded_by, reference, ...row }) => ({
            ...row,
            borrowerId: borrower_id,
            installmentId: installment_id,
            recordedBy: recorded_by,
            reference: reference ?? undefined,
          }),
        ),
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
    const { data } = await client
      .rpc('record_payment', {
        p_installment_id: input.installmentId,
        p_amount: input.amount,
        p_date: input.date,
        p_method: input.method,
        p_reference: input.reference,
      })
      .throwOnError()
    await refresh()
    return data as string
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
