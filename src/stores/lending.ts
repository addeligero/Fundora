import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import {
  agreementText,
  scheduleFor,
  schedules,
  today,
  validAmount,
  validDate,
  type LoanInput,
  type Payment,
} from './loanSchedule'
import { collectors, seedLoans, type Investor } from './seedLoans'

export const demoBorrowerId = 'B002'
export const demoCollectorId = 'C001'
const key = 'fundora.workspace.v1'

interface Report {
  id: string
  borrowerId: string
  installmentId: string
  amount: number
  reference: string
  submitted: string
  status: 'Pending' | 'Approved' | 'Rejected'
  approvedAmount?: number
  note?: string
}

type Workspace = ReturnType<typeof seedLoans> & { reports: Report[] }

function readWorkspace(): Workspace {
  const saved = localStorage.getItem(key)
  if (!saved) return { ...seedLoans(), reports: [] }
  return JSON.parse(saved) as Workspace
}

export const useLending = defineStore('lending', () => {
  const state = shallowRef(readWorkspace())
  const accounts = computed(() =>
    state.value.borrowers.map((borrower) => {
      const installments = scheduleFor(borrower, state.value.payments)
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
    }),
  )

  function update(change: (current: Workspace) => Workspace) {
    const current = readWorkspace()
    const next = change(current)
    localStorage.setItem(key, JSON.stringify(next))
    state.value = next
  }

  function addBorrower(loan: LoanInput) {
    if (
      !loan.name.trim() ||
      !loan.phone.trim() ||
      !loan.address.trim() ||
      !validAmount(loan.principal) ||
      !Number.isInteger(loan.months) ||
      loan.months < 1 ||
      loan.months > 60 ||
      !validDate(loan.disbursedOn) ||
      loan.disbursedOn > today() ||
      !schedules.includes(loan.schedule) ||
      !collectors.some((collector) => collector.id === loan.collectorId)
    ) {
      throw new Error(
        'Enter borrower details, a valid disbursement date, an assigned collector, and a term of 1–60 months.',
      )
    }
    const id = `B-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    const borrower = {
      ...loan,
      id,
      name: loan.name.trim(),
      agreement: loan.agreement.trim() || agreementText(loan),
    }
    update((current) => ({ ...current, borrowers: [...current.borrowers, borrower] }))
    return id
  }

  function addInvestor(input: Pick<Investor, 'name' | 'amount' | 'share'>) {
    if (!input.name.trim() || !validAmount(input.amount))
      throw new Error('Enter an investor name and positive capital amount.')
    validateShare(input.share)
    const investor = {
      ...input,
      name: input.name.trim(),
      id: crypto.randomUUID(),
      joined: today(),
      active: true,
    }
    update((current) => ({ ...current, investors: [...current.investors, investor] }))
  }

  function validateShare(share: number) {
    if (!Number.isFinite(share) || share < 0 || share > 5)
      throw new Error('Enter a monthly share between 0% and 5%.')
  }

  function editShare(id: string, share: number) {
    validateShare(share)
    update((current) => ({
      ...current,
      investors: current.investors.map((item) => (item.id === id ? { ...item, share } : item)),
    }))
  }

  function validatePayment(
    current: Workspace,
    borrowerId: string,
    installmentId: string,
    amount: number,
  ) {
    const borrower = current.borrowers.find((item) => item.id === borrowerId)
    const installment =
      borrower && scheduleFor(borrower, current.payments).find((item) => item.id === installmentId)
    if (!installment || !validAmount(amount) || amount > installment.remaining) {
      throw new Error('Enter a positive amount up to the remaining installment balance.')
    }
  }

  function checkReference(current: Workspace, reference: string, reportId?: string) {
    if (!/^[a-z0-9-]{6,40}$/i.test(reference))
      throw new Error('Enter a valid GCash receipt reference (6–40 letters, digits, or hyphens).')
    if (
      current.payments.some((item) => item.method === 'gcash' && item.reference === reference) ||
      current.reports.some(
        (item) =>
          item.id !== reportId && item.status !== 'Rejected' && item.reference === reference,
      )
    ) {
      throw new Error('This GCash reference has already been submitted or recorded.')
    }
  }

  function recordPayment(input: Omit<Payment, 'id'>) {
    const id = `RC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    const reference = input.reference?.trim().toUpperCase()
    update((current) => {
      validatePayment(current, input.borrowerId, input.installmentId, input.amount)
      const borrower = current.borrowers.find((item) => item.id === input.borrowerId)!
      if (!validDate(input.date) || input.date < borrower.disbursedOn || input.date > today()) {
        throw new Error('The payment date must fall between disbursement and today.')
      }
      if (input.method === 'gcash') checkReference(current, reference ?? '')
      return { ...current, payments: [...current.payments, { ...input, reference, id }] }
    })
    return id
  }

  function submitReport(installmentId: string, amount: number, inputReference: string) {
    const reference = inputReference.trim().toUpperCase()
    update((current) => {
      validatePayment(current, demoBorrowerId, installmentId, amount)
      checkReference(current, reference)
      if (
        current.reports.some(
          (item) => item.installmentId === installmentId && item.status === 'Pending',
        )
      ) {
        throw new Error('This installment already has a report awaiting review.')
      }
      const report: Report = {
        id: crypto.randomUUID(),
        borrowerId: demoBorrowerId,
        installmentId,
        amount,
        reference,
        submitted: today(),
        status: 'Pending',
      }
      return { ...current, reports: [...current.reports, report] }
    })
  }

  function reviewReport(id: string, decision: { amount: number } | { note: string }) {
    update((current) => {
      const report = current.reports.find((item) => item.id === id && item.status === 'Pending')
      if (!report) throw new Error('This report has already been reviewed.')
      if ('note' in decision) {
        const note = decision.note.trim()
        if (!note) throw new Error('Enter a reason for declining the report.')
        const reports = current.reports.map((item) =>
          item.id === id ? { ...item, status: 'Rejected' as const, note } : item,
        )
        return { ...current, reports }
      }
      if (decision.amount > report.amount)
        throw new Error('The approved amount cannot exceed the reported amount.')
      validatePayment(current, report.borrowerId, report.installmentId, decision.amount)
      checkReference(current, report.reference, id)
      const payment: Payment = {
        id: `GC-${id}`,
        borrowerId: report.borrowerId,
        installmentId: report.installmentId,
        amount: decision.amount,
        date: report.submitted,
        method: 'gcash',
        reference: report.reference,
        recordedBy: 'Administrator',
      }
      const reports = current.reports.map((item) =>
        item.id === id
          ? { ...item, status: 'Approved' as const, approvedAmount: decision.amount }
          : item,
      )
      return { ...current, reports, payments: [...current.payments, payment] }
    })
  }

  return {
    state,
    accounts,
    addBorrower,
    addInvestor,
    editShare,
    recordPayment,
    submitReport,
    reviewReport,
  }
})

export type Account = ReturnType<typeof useLending>['accounts'][number]
