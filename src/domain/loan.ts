export type LoanStatus = 'Active' | 'PaidOff'
export type InstallmentStatus = 'Pending' | 'Paid'

export interface Loan {
  id: string
  institution: string
  principal: number
  /** Taxa mensal em percentual (1,85 = 1,85% a.m.). */
  monthlyRate: number
  status: LoanStatus
  /** AAAA-MM-DD */
  contractedAt: string
}

export interface LoanInstallment {
  id: string
  number: number
  /** AAAA-MM-DD */
  dueDate: string
  amount: number
  /** Parte da parcela que amortiza o principal. */
  principal: number
  interest: number
  status: InstallmentStatus
  /** Data em que a parcela foi paga (AAAA-MM-DD); nula se pendente. */
  paidAt: string | null
  /** Valor efetivamente pago (com desconto/multa); nulo se pendente. */
  amountPaid: number | null
}

export interface LoanDetail {
  loan: Loan
  totalPaid: number
  totalDiscounts: number
  remainingBalance: number
  installments: LoanInstallment[]
}

export interface CreateLoanInput {
  institution: string
  principal: number
  monthlyRate: number
  installments: number
  installmentAmount: number
  firstDueDate: string
}

export interface PayInstallmentInput {
  discount: number
  method: string
  /** Data do pagamento (AAAA-MM-DD); omitida, vale hoje. */
  paymentDate?: string
}

/** Hoje no fuso do usuário, como AAAA-MM-DD (para o campo de data e o limite máximo). */
export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function progress(installments: LoanInstallment[]) {
  const total = installments.length
  const paid = installments.filter((i) => i.status === 'Paid').length
  const ratio = total === 0 ? 0 : paid / total
  return { paid, total, ratio, label: `${Math.round(ratio * 100)}%` }
}

/** 2026-12-31 → 31/12/2026 (sem passar por Date, para não deslocar o dia por fuso). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}
