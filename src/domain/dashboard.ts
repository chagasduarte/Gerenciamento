export interface MonthProjection {
  month: number // 1..12
  income: number
  expense: number
  balance: number
  accumulated: number
}

export interface ExpenseItem {
  id: string
  description: string
  amount: number
  date: string // YYYY-MM-DD
  status: 'Paid' | 'Pending'
  origin: 'Account' | 'Card'
  originLabel: string
  installmentNumber: number | null
  installmentTotal: number | null
  category: string | null
}

export interface MonthSummary {
  currentBalance: number
  monthIncome: number
  pendingIncome: number
  monthExpenses: number
  pendingExpenses: number
  projectedBalance: number
  /** Soma das sobras (entradas − saídas) de todos os meses anteriores ao escolhido, de qualquer ano. */
  previousSurplus: number
  /** Soma dos saldos das contas (corrente, poupança, carteira) informados pelo usuário; podem ser negativos. */
  accountsBalance: number
  expenses: ExpenseItem[]
}

export const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
export const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
