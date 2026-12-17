export type AdviceVerdict = 'ok' | 'attention' | 'avoid' | 'unknown'

/** Parecer sobre uma despesa já lançada: cabe no mês? É prioritária? (calculado pela API). */
export interface ExpenseAdvice {
  verdict: AdviceVerdict
  title: string
  message: string
  facts: { label: string; value: string }[]
  /** Sugestão para melhorar o parecer (ex.: definir a prioridade da categoria). */
  hint: string | null
}
