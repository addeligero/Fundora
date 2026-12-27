import type { SupabaseClient } from '@supabase/supabase-js'
import { accountFor, today, type Borrower, type Installment, type Payment } from './loanSchedule'

export type Collector = { id: string; name: string }
export type BorrowerRow = Omit<Borrower, 'gcashNumber' | 'disbursedOn' | 'collectorId'> & {
  gcash_number: string
  disbursed_on: string
  collector_id: string
}
export type InstallmentRow = Omit<Installment, 'status'> & { borrower_id: string }
export type PaymentRow = Omit<
  Payment,
  'borrowerId' | 'installmentId' | 'recordedBy' | 'reference'
> & {
  borrower_id: string
  installment_id: string
  recorded_by: string
  reference: string | null
}
export const borrowerColumns =
  'id,name,phone,email,address,gcash_number,principal,disbursed_on,schedule,months,collector_id,agreement'
export const installmentColumns =
  'id,borrower_id,period,due,principal,interest,amount,paid,remaining,balance'
export const paymentColumns =
  'id,borrower_id,installment_id,amount,date,method,reference,recorded_by'

export function borrowerFromRow({
  gcash_number,
  disbursed_on,
  collector_id,
  ...row
}: BorrowerRow): Borrower {
  return { ...row, gcashNumber: gcash_number, disbursedOn: disbursed_on, collectorId: collector_id }
}

export function paymentFromRow({
  borrower_id,
  installment_id,
  recorded_by,
  reference,
  ...row
}: PaymentRow): Payment {
  return {
    ...row,
    borrowerId: borrower_id,
    installmentId: installment_id,
    recordedBy: recorded_by,
    reference: reference ?? undefined,
  }
}

export function accountsFromRows(borrowers: Borrower[], installments: InstallmentRow[]) {
  const date = today()
  const schedules = new Map<string, Installment[]>()
  for (const { borrower_id, ...installment } of installments) {
    const schedule = schedules.get(borrower_id) ?? []
    schedule.push({
      ...installment,
      status:
        installment.remaining === 0 ? 'Paid' : installment.due < date ? 'Overdue' : 'Upcoming',
    })
    schedules.set(borrower_id, schedule)
  }
  return borrowers.map((borrower) => accountFor(borrower, schedules.get(borrower.id) ?? []))
}

export async function listRows<Row>(
  client: SupabaseClient,
  table: string,
  columns: string,
  order: string,
  filter?: { column: string; value: string },
) {
  const rows: Row[] = []
  const pageSize = 500
  for (let offset = 0; ; offset += pageSize) {
    const query = client.from(table).select(columns)
    if (filter) query.eq(filter.column, filter.value)
    const { data } = await query
      .order(order)
      .order('id')
      .range(offset, offset + pageSize - 1)
      .overrideTypes<Row[], { merge: false }>()
      .throwOnError()
    rows.push(...data)
    if (data.length < pageSize) return rows
  }
}

export async function postPayment(client: SupabaseClient, input: Omit<Payment, 'id'>) {
  const { data } = await client
    .rpc('record_payment', {
      p_installment_id: input.installmentId,
      p_amount: input.amount,
      p_date: input.date,
      p_method: input.method,
      p_reference: input.reference,
    })
    .throwOnError()
  return data as string
}
