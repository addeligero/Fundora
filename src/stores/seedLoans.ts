import {
  agreementText,
  scheduleFor,
  type Borrower,
  type LoanInput,
  type Payment,
} from './loanSchedule'

export const collectors = [
  { id: 'C001', name: 'Carlo Mendoza' },
  { id: 'C002', name: 'Liza Ramos' },
]
export const collectorName = (id: string) =>
  collectors.find((collector) => collector.id === id)?.name ?? id

export interface Investor {
  id: string
  name: string
  amount: number
  share: number
  joined: string
  active: boolean
}

function borrower(id: string, details: Omit<LoanInput, 'agreement' | 'gcashNumber'>): Borrower {
  return { id, ...details, gcashNumber: details.phone, agreement: agreementText(details) }
}

export function seedLoans() {
  const borrowers = [
    borrower('B001', {
      name: 'Maria Santos',
      phone: '09171234567',
      email: 'maria@example.com',
      address: 'Quezon City',
      principal: 5_000_000,
      disbursedOn: '2026-07-01',
      schedule: 'monthly',
      months: 12,
      collectorId: 'C002',
    }),
    borrower('B002', {
      name: 'Juan dela Cruz',
      phone: '09281234567',
      email: 'juan@example.com',
      address: 'Makati',
      principal: 2_500_000,
      disbursedOn: '2026-06-15',
      schedule: 'weekly',
      months: 6,
      collectorId: 'C001',
    }),
    borrower('B003', {
      name: 'Ana Reyes',
      phone: '09391234567',
      email: 'ana@example.com',
      address: 'Pasig',
      principal: 1_500_000,
      disbursedOn: '2026-05-01',
      schedule: 'daily',
      months: 2,
      collectorId: 'C001',
    }),
    borrower('B004', {
      name: 'Roberto Garcia',
      phone: '09451234567',
      email: 'rob@example.com',
      address: 'Taguig',
      principal: 10_000_000,
      disbursedOn: '2026-04-10',
      schedule: 'monthly',
      months: 24,
      collectorId: 'C001',
    }),
    borrower('B005', {
      name: 'Linda Cruz',
      phone: '09561234567',
      email: 'linda@example.com',
      address: 'Cavite',
      principal: 3_000_000,
      disbursedOn: '2025-12-01',
      schedule: 'monthly',
      months: 6,
      collectorId: 'C001',
    }),
  ]
  const counts = [2, 4, 30, 1, 6]
  const payments = borrowers.flatMap((loan, index) =>
    scheduleFor(loan, [])
      .slice(0, counts[index])
      .map((item): Payment => ({
        id: `SAMPLE-${item.id}`,
        borrowerId: loan.id,
        installmentId: item.id,
        date: item.due,
        amount: loan.id === 'B002' && item.period === 3 ? Math.round(item.amount / 2) : item.amount,
        method: loan.id === 'B002' && item.period <= 2 ? 'gcash' : 'cash',
        recordedBy: 'Administrator',
      })),
  )
  const investors: Investor[] = [
    {
      id: 'I001',
      name: 'Pedro Villanueva',
      share: 3.5,
      amount: 50_000_000,
      joined: '2025-01-15',
      active: true,
    },
    {
      id: 'I002',
      name: 'Corazon Lim',
      share: 5,
      amount: 100_000_000,
      joined: '2025-03-01',
      active: true,
    },
    {
      id: 'I003',
      name: 'Ernesto Bautista',
      share: 2,
      amount: 25_000_000,
      joined: '2025-06-10',
      active: true,
    },
    {
      id: 'I004',
      name: 'Grace Tan',
      share: 1.5,
      amount: 15_000_000,
      joined: '2025-09-01',
      active: false,
    },
  ]
  return { borrowers, payments, investors }
}
