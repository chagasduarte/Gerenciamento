export type AccountType = 'Checking' | 'Savings' | 'Wallet' | 'Other'
export type InvestmentType = 'FixedIncome' | 'Stocks' | 'RealEstateFunds' | 'Crypto' | 'Other'

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'Checking', label: 'Conta corrente' },
  { value: 'Savings', label: 'Poupança' },
  { value: 'Wallet', label: 'Carteira (dinheiro)' },
  { value: 'Other', label: 'Outra' },
]

export const INVESTMENT_TYPES: { value: InvestmentType; label: string }[] = [
  { value: 'FixedIncome', label: 'Renda fixa' },
  { value: 'Stocks', label: 'Ações' },
  { value: 'RealEstateFunds', label: 'Fundos imobiliários' },
  { value: 'Crypto', label: 'Criptomoedas' },
  { value: 'Other', label: 'Outro' },
]

export const accountTypeLabel = (t: AccountType) => ACCOUNT_TYPES.find((x) => x.value === t)?.label ?? t
export const investmentTypeLabel = (t: InvestmentType) => INVESTMENT_TYPES.find((x) => x.value === t)?.label ?? t

export interface Account {
  id: string
  name: string
  type: AccountType
  /** Pode ser negativo (cheque especial). */
  balance: number
}

export interface SaveAccountInput {
  name: string
  type: AccountType
  balance: number
}

export interface Investment {
  id: string
  name: string
  type: InvestmentType
  institution: string | null
  investedAmount: number
  currentValue: number
  profit: number
  profitPercent: number
}

export interface SaveInvestmentInput {
  name: string
  type: InvestmentType
  institution: string | null
  investedAmount: number
  currentValue: number
}

/** Patrimônio = contas + investimentos (valor atual) − dívida de empréstimos. */
export interface NetWorth {
  accounts: number
  investedAmount: number
  investmentsValue: number
  investmentsProfit: number
  loanDebt: number
  total: number
}
