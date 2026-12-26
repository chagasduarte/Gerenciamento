/** Quanto da receita do mês está comprometida com despesas. */
export interface Commitment {
  /** Percentual real, sem limite (pode passar de 100). */
  percent: number
  /** Percentual preenchido na barra, entre 0 e 100. */
  filled: number
  /** Gastou mais do que recebeu (inclui despesa sem nenhuma receita). */
  over: boolean
}

export function commitmentOf(revenues: number, expenses: number): Commitment {
  const percent = revenues <= 0 ? (expenses > 0 ? 100 : 0) : (expenses / revenues) * 100
  return {
    percent,
    filled: Math.min(Math.max(percent, 0), 100),
    over: percent > 100 || (revenues <= 0 && expenses > 0),
  }
}
