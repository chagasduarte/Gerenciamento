export type TransactionType = 'Income' | 'Expense'
export type TransactionStatus = 'Paid' | 'Pending'

export interface Transaction {
  id: string
  type: TransactionType
  description: string
  amount: number
  /** Data do lançamento (yyyy-MM-dd). */
  date: string
  status: TransactionStatus
  cardId: string | null
  cardName: string | null
  installmentGroupId: string | null
  installmentNumber: number | null
  installmentTotal: number | null
  categoryId: string | null
  subcategoryId: string | null
  category: string | null
  /** Compras no cartão são alteradas pela fatura. */
  isReadOnly: boolean
}

export interface TransactionTotals {
  income: number
  incomePaid: number
  incomePending: number
  expense: number
  expensePaid: number
  expensePending: number
  card: number
  cardPaid: number
  cardPending: number
  pendingCount: number
}

export interface MonthTransactions {
  items: Transaction[]
  totals: TransactionTotals
}

export interface CreateTransactionInput {
  type: TransactionType
  description: string
  amount: number
  date: string
  status: TransactionStatus
  categoryId: string | null
  subcategoryId: string | null
  cardId: string | null
  installments: number | null
  installmentAmount: number | null
}

export type UpdateTransactionInput = Pick<
  CreateTransactionInput,
  'type' | 'description' | 'amount' | 'date' | 'status' | 'categoryId' | 'subcategoryId'
>

/** Valor de cada parcela: o total dividido, com 2 casas (a API confere com tolerância de R$ 0,05). */
export function installmentValue(total: number, count: number): number {
  return count > 0 ? Number((total / count).toFixed(2)) : 0
}

export function todayIso(now = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}
