import type { Category } from './category'

export type ReportKind = 'Expense' | 'Income'
export type PeriodKind = 'month' | 'year' | 'custom'

export interface ReportItem {
  id: string
  type: ReportKind
  description: string
  amount: number
  /** Data efetiva (AAAA-MM-DD): compras no cartão contam na fatura. */
  date: string
  status: 'Paid' | 'Pending'
  isCard: boolean
  categoryId: string | null
  category: string | null
  subcategory: string | null
}

export interface Interval { from: string; to: string }

export const NO_CATEGORY = 'none'
export const MAX_SLICES = 7
export const MAX_DAILY_DAYS = 62

const PALETTE = ['#60a5fa', '#4ade80', '#fbbf24', '#c084fc', '#f87171', '#38bdf8', '#fb923c', '#f472b6', '#a3e635', '#2dd4bf']
export const COLOR_NO_CATEGORY = '#94a3b8'
export const COLOR_OTHERS = '#64748b'

export const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

const pad = (n: number) => String(n).padStart(2, '0')
export const isoLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseIso = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d) }
export const daysBetween = (from: string, to: string) => Math.round((parseIso(to).getTime() - parseIso(from).getTime()) / 86_400_000) + 1

export function intervalFor(kind: PeriodKind, month: number, year: number, custom: Interval): Interval {
  if (kind === 'month') return { from: isoLocal(new Date(year, month - 1, 1)), to: isoLocal(new Date(year, month, 0)) }
  if (kind === 'year') return { from: `${year}-01-01`, to: `${year}-12-31` }
  return custom
}

export function periodLabel(kind: PeriodKind, month: number, year: number, interval: Interval): string {
  if (kind === 'month') return `${MONTHS_SHORT[month - 1]} ${year}`
  if (kind === 'year') return String(year)
  const short = (iso: string) => { const d = parseIso(iso); return `${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()].toLowerCase()}` }
  return `${short(interval.from)} – ${short(interval.to)}`
}

export interface CategorySummary {
  key: string
  name: string
  total: number
  percent: number
  color: string
  icon: string
  count: number
  subcategories: { name: string; total: number; percent: number }[]
}

const hash = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0)

/** Agrupa por categoria (e subcategoria), do maior para o menor total. */
export function byCategory(items: ReportItem[], categories: Category[]): CategorySummary[] {
  const known = new Map(categories.map((c) => [c.id, c]))
  const groups = new Map<string, { name: string; total: number; count: number; subs: Map<string, number> }>()
  for (const t of items) {
    const key = t.categoryId ?? NO_CATEGORY
    let g = groups.get(key)
    if (!g) {
      g = { name: t.category || known.get(key)?.name || (key === NO_CATEGORY ? 'Sem categoria' : 'Categoria'), total: 0, count: 0, subs: new Map() }
      groups.set(key, g)
    }
    g.total += t.amount
    g.count++
    const sub = t.subcategory || 'Sem subcategoria'
    g.subs.set(sub, (g.subs.get(sub) ?? 0) + t.amount)
  }
  const grand = [...groups.values()].reduce((a, g) => a + g.total, 0)
  return [...groups.entries()]
    .map(([key, g]) => {
      const cat = known.get(key)
      return {
        key, name: g.name, total: g.total, percent: grand > 0 ? (g.total / grand) * 100 : 0,
        color: cat?.color || (key === NO_CATEGORY ? COLOR_NO_CATEGORY : PALETTE[hash(key) % PALETTE.length]),
        icon: cat?.icon || 'pricetag-outline', count: g.count,
        subcategories: [...g.subs.entries()]
          .map(([name, total]) => ({ name, total, percent: g.total > 0 ? (total / g.total) * 100 : 0 }))
          .sort((a, b) => b.total - a.total),
      }
    })
    .sort((a, b) => b.total - a.total)
}

export const sum = (items: ReportItem[]) => items.reduce((a, t) => a + t.amount, 0)

export function average(items: ReportItem[], kind: PeriodKind, interval: Interval, today: string): { value: number; unit: string } {
  const effectiveEnd = interval.to > today && interval.from <= today ? today : interval.to
  const total = sum(items)
  if (kind === 'year') {
    const months = effectiveEnd === interval.to ? 12 : parseIso(effectiveEnd).getMonth() + 1
    return { value: total / months, unit: 'mês' }
  }
  return { value: total / Math.max(1, daysBetween(interval.from, effectiveEnd)), unit: 'dia' }
}

export const groupsByMonth = (kind: PeriodKind, interval: Interval) => kind === 'year' || daysBetween(interval.from, interval.to) > MAX_DAILY_DAYS

/** Série do gráfico de barras: um valor por dia (ou por mês, em períodos longos), com zeros nos dias sem lançamento. */
export function evolution(items: ReportItem[], interval: Interval, byMonth: boolean): { labels: string[]; values: number[] } {
  const keyOf = (iso: string) => (byMonth ? iso.substring(0, 7) : iso)
  const buckets = new Map<string, number>()
  const cursor = parseIso(interval.from)
  const limit = parseIso(interval.to)
  while (cursor <= limit) {
    buckets.set(keyOf(isoLocal(cursor)), 0)
    if (byMonth) cursor.setMonth(cursor.getMonth() + 1, 1)
    else cursor.setDate(cursor.getDate() + 1)
  }
  for (const t of items) {
    if (!t.date) continue
    const k = keyOf(t.date)
    buckets.set(k, (buckets.get(k) ?? 0) + t.amount)
  }
  const sorted = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  const years = new Set(sorted.map(([k]) => k.substring(0, 4)))
  return {
    labels: sorted.map(([k]) => {
      const [y, m, d] = k.split('-')
      if (byMonth) return years.size > 1 ? `${MONTHS_SHORT[+m - 1]}/${y.slice(2)}` : MONTHS_SHORT[+m - 1]
      return `${d}/${m}`
    }),
    values: sorted.map(([, v]) => v),
  }
}

/** Fatias do gráfico de rosca: as maiores categorias e o resto agrupado em "Outras". */
export function slices(cats: CategorySummary[]): { key: string; name: string; total: number; color: string }[] {
  const main = cats.slice(0, MAX_SLICES)
  const rest = cats.slice(MAX_SLICES)
  return rest.length
    ? [...main, { key: '__others__', name: `Outras (${rest.length})`, total: rest.reduce((a, c) => a + c.total, 0), color: COLOR_OTHERS }]
    : main
}
