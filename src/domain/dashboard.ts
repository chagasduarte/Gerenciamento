export interface MonthProjection {
  month: number // 1..12
  income: number
  expense: number
  balance: number
  accumulated: number
}

export interface InstallmentPayment {
  number: number
  month: number // 1..12
  amount: number
  paid: boolean
}

export interface InstallmentPlan {
  groupId: string
  description: string
  totalInstallments: number
  payments: InstallmentPayment[]
}

export const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
