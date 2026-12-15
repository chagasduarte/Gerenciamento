export interface Card {
  id: string
  name: string
  limit: number
  /** Dia do mês em que a fatura fecha. */
  invoiceDay: number
  dueDay?: number | null
}

export type CardInput = Omit<Card, 'id'>

export const MIN_DAY = 1
export const MAX_DAY = 31

export function validateCard(input: { name: string; limit: number | null; invoiceDay: number | null; dueDay: number | null }): string | null {
  if (!input.name.trim()) return 'Informe o nome do cartão.'
  if (!input.limit || input.limit <= 0) return 'Informe um limite maior que zero.'
  if (!input.invoiceDay) return 'Informe o dia da fatura.'
  const inRange = (d: number) => Number.isInteger(d) && d >= MIN_DAY && d <= MAX_DAY
  if (!inRange(input.invoiceDay)) return 'O dia da fatura deve estar entre 1 e 31.'
  if (input.dueDay != null && !inRange(input.dueDay)) return 'O dia do vencimento deve estar entre 1 e 31.'
  return null
}

/** Data do dia informado no mês corrente (ajustada ao último dia em meses mais curtos). */
export function dayInCurrentMonth(day: number, today = new Date()): Date {
  const last = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  return new Date(today.getFullYear(), today.getMonth(), Math.min(day, last))
}

export function isPastDay(day: number, today = new Date()): boolean {
  return today.getDate() > dayInCurrentMonth(day, today).getDate()
}
