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
  /** Ocorrência de um lançamento mensal recorrente. */
  isRecurring: boolean
  recurrenceId: string | null
  recurrenceEnd: string | null
  /** Valor reservado antes da baixa, guardado quando o valor pago foi diferente. */
  plannedAmount: number | null
  /** Saída gerada pela arrecadação de um objetivo. */
  goalId: string | null
  /** Dia em que o pagamento/recebimento foi efetivado (yyyy-MM-dd); `date` continua sendo a data programada. */
  settledOn: string | null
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
  /** Só na criação: repete todo mês, até a data limite (opcional). */
  recurrence?: 'monthly' | null
  recurrenceEnd?: string | null
  /** Só na edição de um lançamento pago: o dia em que o pagamento foi efetivado. Omitido, o dia atual é mantido. */
  settledOn?: string | null
  /** Só na edição de recorrente: 'allfuture' vale também para as próximas ocorrências pendentes. */
  updateMode?: 'single' | 'allfuture'
}

export type UpdateTransactionInput = Pick<
  CreateTransactionInput,
  'type' | 'description' | 'amount' | 'date' | 'status' | 'categoryId' | 'subcategoryId' | 'updateMode' | 'settledOn'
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
