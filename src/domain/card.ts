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

export type InvoiceStatus = 'Open' | 'Closed' | 'Paid' | 'Overdue'

export interface InvoiceItem {
  id: string
  description: string
  /** Data da compra (yyyy-MM-dd). */
  purchaseDate: string
  installmentNumber: number | null
  installmentTotal: number | null
  amount: number
  status: 'Paid' | 'Pending'
  categoryId: string | null
  subcategoryId: string | null
  category: string | null
  subcategory: string | null
  categoryColor: string | null
  categoryIcon: string | null
}

export interface Invoice {
  year: number
  month: number
  status: InvoiceStatus
  total: number
  closingDate: string
  dueDate: string
  items: InvoiceItem[]
}

export interface CardInvoice {
  card: Card
  bestPurchaseDay: number
  /** Nulo quando não há compras com fatura neste mês. */
  invoice: Invoice | null
}

export interface PurchaseInput {
  description: string
  amount: number
  /** Só na compra nova. */
  date?: string
  installments?: number
  categoryId: string | null
  subcategoryId: string | null
}

export const INVOICE_STATUS: Record<InvoiceStatus, { label: string; tone: 'success' | 'primary' | 'warning' | 'danger' }> = {
  Paid: { label: 'Fatura Paga', tone: 'success' },
  Open: { label: 'Fatura Aberta', tone: 'primary' },
  Closed: { label: 'Fatura Fechada', tone: 'warning' },
  Overdue: { label: 'Vencida', tone: 'danger' },
}

/** Mês (ano/mês) da fatura em que cai uma compra: a partir do dia de fechamento vai para o mês seguinte. */
export function invoiceMonthOf(purchaseDate: string, invoiceDay: number): { year: number; month: number } {
  const [y, m, d] = purchaseDate.split('-').map(Number)
  const next = d >= invoiceDay ? new Date(y, m, 1) : new Date(y, m - 1, 1)
  return { year: next.getFullYear(), month: next.getMonth() + 1 }
}
