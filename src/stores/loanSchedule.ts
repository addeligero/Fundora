export const schedules = ['daily', 'weekly', 'monthly'] as const
export type Schedule = (typeof schedules)[number]
export type Method = 'cash' | 'gcash'

export interface LoanInput {
  name: string
  phone: string
  email: string
  address: string
  gcashNumber: string
  principal: number
  disbursedOn: string
  schedule: Schedule
  months: number
  collectorId: string
  agreement: string
}

export interface Borrower extends LoanInput {
  id: string
}

export interface Payment {
  id: string
  borrowerId: string
  installmentId: string
  amount: number
  date: string
  method: Method
  recordedBy: string
  reference?: string
}

export const money = (cents: number) => peso.format(cents / 100)
const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })
const manilaDate = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Asia/Manila' })
export const today = () => manilaDate.format(new Date())
export const cents = (value: string | number) => Math.round(Number(value) * 100)
export const validAmount = (value: number) => Number.isSafeInteger(value) && value > 0

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function agreementText(loan: Pick<LoanInput, 'name' | 'principal' | 'months' | 'schedule'>) {
  return `${loan.name || 'The borrower'} agrees to repay ${money(loan.principal)} over ${loan.months} months in ${loan.schedule} installments. Interest is calculated at 10% each month on the diminishing principal balance. Payments are due on the dates in the payment schedule. GCash payments are subject to verification.`
}

const periods = { daily: 30, weekly: 4, monthly: 1 }

function dueDate(start: string, schedule: Schedule, period: number) {
  const date = new Date(`${start}T00:00:00Z`)
  if (schedule === 'monthly') {
    const day = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + period + 1, 0)
    date.setUTCDate(Math.min(day, date.getUTCDate()))
  } else {
    date.setUTCDate(date.getUTCDate() + period * (schedule === 'weekly' ? 7 : 1))
  }
  return date.toISOString().slice(0, 10)
}

export function scheduleFor(loan: Borrower, payments: Payment[], asOf = today()) {
  const frequency = periods[loan.schedule]
  const monthly = (loan.principal * 0.1) / (1 - 1.1 ** -loan.months)
  const totals = new Map<string, number>()
  for (const payment of payments) {
    if (payment.borrowerId !== loan.id || payment.date > asOf) continue
    totals.set(payment.installmentId, (totals.get(payment.installmentId) ?? 0) + payment.amount)
  }

  let principalLeft = loan.principal
  return Array.from({ length: loan.months }, (_, month) => {
    const interest = Math.round(principalLeft * 0.1)
    const principal =
      month === loan.months - 1
        ? principalLeft
        : Math.min(principalLeft, Math.max(0, Math.round(monthly) - interest))
    const startingBalance = principalLeft
    principalLeft -= principal

    return Array.from({ length: frequency }, (_, index) => {
      const period = month * frequency + index + 1
      const id = `${loan.id}-${period}`
      const paid = totals.get(id) ?? 0
      const principalPart =
        Math.round((principal * (index + 1)) / frequency) -
        Math.round((principal * index) / frequency)
      const interestPart =
        Math.round((interest * (index + 1)) / frequency) -
        Math.round((interest * index) / frequency)
      const amount = principalPart + interestPart
      const remaining = Math.max(0, amount - paid)
      const due = dueDate(loan.disbursedOn, loan.schedule, period)
      return {
        id,
        period,
        due,
        amount,
        paid,
        remaining,
        principal: principalPart,
        interest: interestPart,
        balance: startingBalance - Math.round((principal * (index + 1)) / frequency),
        status: remaining === 0 ? 'Paid' : due < asOf ? 'Overdue' : 'Upcoming',
      } as const
    })
  }).flat()
}

export type Installment = ReturnType<typeof scheduleFor>[number]

export function accountFor(borrower: Borrower, installments: Installment[]) {
  const next = installments.find((item) => item.remaining > 0)
  return {
    ...borrower,
    installments,
    next,
    status: !next ? 'Completed' : next.status === 'Overdue' ? 'Overdue' : 'Active',
    balance: installments.reduce(
      (sum, item) =>
        sum +
        item.principal -
        (item.amount
          ? Math.round((item.principal * Math.min(item.paid, item.amount)) / item.amount)
          : item.principal),
      0,
    ),
  } as const
}
