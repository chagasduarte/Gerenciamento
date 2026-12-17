export interface Card {
  id: string
  name: string
  limit: number
  /** Dia do mês em que a fatura fecha. */
  invoiceDay: number
  dueDay?: number | null
  brand?: string | null
  /** Cor de identificação (#RRGGBB) do visual do cartão. */
  color?: string | null
  /** Compras no cartão ainda não pagas. */
  committed: number
  available: number
}

export interface CardInput {
  name: string
  limit: number
  invoiceDay: number
  dueDay?: number | null
  brand?: string | null
  color?: string | null
}

export const BRANDS = ['Mastercard', 'Visa', 'Elo', 'American Express', 'Hipercard'] as const
export const DEFAULT_COLOR = '#0f172a'
export const MIN_LIMIT = 100

/** Proporção do limite em uso, entre 0 e 1. */
export const usageRatio = (committed: number, limit: number) => (limit <= 0 ? 0 : Math.min(1, Math.max(0, committed / limit)))

export const MIN_DAY = 1
export const MAX_DAY = 31

export function validateCard(input: { name: string; limit: number | null; invoiceDay: number | null; dueDay: number | null }): string | null {
  if (!input.name.trim()) return 'Informe o nome do cartão.'
  if (!input.limit || input.limit <= 0) return 'Informe um limite maior que zero.'
  if (input.limit < MIN_LIMIT) return `O limite mínimo é R$ ${MIN_LIMIT},00.`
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
