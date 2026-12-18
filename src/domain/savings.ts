export interface TipFact { label: string; value: string }

export type TipSeverity = 'alert' | 'attention' | 'info' | 'good'

export interface SavingsTip {
  id: string
  severity: TipSeverity
  title: string
  message: string
  /** Quanto dá para economizar por mês seguindo a dica (quando dá para estimar). */
  monthlySaving: number | null
  facts: TipFact[]
}

export interface SavingsTips {
  referenceMonth: string
  income: number
  expenses: number
  /** Fração da renda que sobrou no mês (0,25 = 25%); nula sem renda. */
  savingRate: number | null
  hasEnoughData: boolean
  tips: SavingsTip[]
}

export const SEVERITY_LABEL: Record<TipSeverity, string> = {
  alert: 'Agir agora', attention: 'Atenção', info: 'Para saber', good: 'Boa notícia',
}
