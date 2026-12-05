import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { demoBorrowerId, demoCollectorId, useLending } from '../stores/lending'
import { scheduleFor, today, type Borrower } from '../stores/loanSchedule'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('lending workspace', () => {
  it('onboards a borrower with an agreement and persists investor share edits', () => {
    const lending = useLending()
    const terms = lending.state.borrowers[0]!
    const id = lending.addBorrower({
      ...terms,
      name: 'Sample Borrower',
      disbursedOn: today(),
      agreement: '',
    })
    const account = lending.accounts.find((item) => item.id === id)
    expect(account?.agreement).toContain('Sample Borrower agrees to repay')
    expect(account?.installments).toHaveLength(terms.months)

    lending.addInvestor({ name: 'Sample Investor', amount: 100_000, share: 3 })
    const investor = lending.state.investors.find((item) => item.name === 'Sample Investor')!
    lending.editShare(investor.id, 4.5)
    expect(() => lending.editShare(investor.id, 6)).toThrow('between 0% and 5%')
    setActivePinia(createPinia())
    expect(useLending().state.investors.find((item) => item.id === investor.id)?.share).toBe(4.5)
  })

  it('credits GCash only when approved and restores the updated ledger on reload', () => {
    const lending = useLending()
    const installment = lending.accounts.find((account) => account.id === demoBorrowerId)!.next!
    const alreadyReceived = installment.paid

    lending.submitReport(installment.id, installment.remaining, 'GCASH-123456')
    const report = lending.state.reports[0]!
    expect(report.status).toBe('Pending')
    expect(lending.accounts.find((account) => account.id === demoBorrowerId)!.next!.paid).toBe(
      alreadyReceived,
    )
    expect(() =>
      lending.submitReport(installment.id, installment.remaining, 'GCASH-654321'),
    ).toThrow('awaiting review')

    lending.reviewReport(report.id, { amount: installment.remaining })
    expect(() => lending.reviewReport(report.id, { amount: installment.remaining })).toThrow(
      'already been reviewed',
    )
    setActivePinia(createPinia())
    const restored = useLending()
    expect(restored.state.reports[0]?.status).toBe('Approved')
    expect(
      restored.accounts
        .find((account) => account.id === demoBorrowerId)!
        .installments.find((item) => item.id === installment.id)?.status,
    ).toBe('Paid')
    expect(
      restored.state.payments.filter((item) => item.reference === 'GCASH-123456'),
    ).toHaveLength(1)
  })

  it('keeps declined reports out of the ledger and records partial collector payments with receipts', () => {
    const lending = useLending()
    const installment = lending.accounts.find((account) => account.id === demoBorrowerId)!.next!
    lending.submitReport(installment.id, installment.remaining, 'GCASH-654321')
    lending.reviewReport(lending.state.reports[0]!.id, { note: 'Receipt could not be matched.' })
    expect(lending.state.reports[0]).toMatchObject({
      status: 'Rejected',
      note: 'Receipt could not be matched.',
    })
    expect(lending.state.payments.some((item) => item.reference === 'GCASH-654321')).toBe(false)

    const amount = Math.floor(installment.remaining / 2)
    const receipt = lending.recordPayment({
      borrowerId: demoBorrowerId,
      installmentId: installment.id,
      amount,
      date: today(),
      method: 'cash',
      recordedBy: demoCollectorId,
    })
    expect(lending.state.payments.find((item) => item.id === receipt)).toMatchObject({
      method: 'cash',
      recordedBy: demoCollectorId,
      amount,
    })
    expect(lending.accounts.find((account) => account.id === demoBorrowerId)!.next?.remaining).toBe(
      installment.remaining - amount,
    )
  })

  it('clamps monthly dates and allocates the full principal for each payment frequency', () => {
    const original: Borrower = {
      ...useLending().state.borrowers[0]!,
      principal: 1_234_567,
      disbursedOn: '2026-01-31',
      months: 2,
    }
    const monthly = scheduleFor({ ...original, schedule: 'monthly' }, [])
    expect(monthly.map((item) => item.due)).toEqual(['2026-02-28', '2026-03-31'])
    expect(monthly[0]?.interest).toBe(Math.round(original.principal * 0.1))
    for (const [schedule, count] of [
      ['daily', 60],
      ['weekly', 8],
      ['monthly', 2],
    ] as const) {
      const installments = scheduleFor({ ...original, schedule }, [])
      expect(installments).toHaveLength(count)
      expect(installments.reduce((total, row) => total + row.principal, 0)).toBe(original.principal)
      expect(installments[installments.length - 1]?.balance).toBe(0)
    }
  })
})
