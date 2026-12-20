export type BudgetType = 'Expense' | 'Income'

export interface BudgetLine {
  id: string
  subcategoryId: string | null
  subcategory: string | null
  amount: number
}

export interface BudgetCategory {
  categoryId: string
  name: string
  planned: number
  paid: number
  pending: number
  lines: BudgetLine[]
}

export interface BudgetSummary {
  year: number
  month: number
  type: BudgetType
  totals: { planned: number; paid: number; pending: number }
  categories: BudgetCategory[]
}

export interface CreateBudgetInput {
  categoryId: string
  subcategoryId: string | null
  amount: number
  year: number
  month: number
}

export type BudgetStatus = 'ok' | 'warning' | 'over' | 'none' | 'reached'

export interface BudgetRow extends BudgetCategory {
  realized: number
  difference: number
  percent: number | null
  status: BudgetStatus
}

/** Situação da categoria: despesa estoura acima de 100% (atenção a partir de 80%); receita atinge a meta em 100%. */
export function budgetStatus(type: BudgetType, planned: number, percent: number | null): BudgetStatus {
  if (!(planned > 0) || percent == null) return 'none'
  if (type === 'Income') return percent >= 100 ? 'reached' : 'ok'
  if (percent > 100) return 'over'
  if (percent >= 80) return 'warning'
  return 'ok'
}

const WEIGHT: Record<BudgetStatus, number> = { over: 0, warning: 1, ok: 2, reached: 3, none: 4 }

/** Linhas da tela: as mais críticas primeiro; dentro da mesma situação, as de maior orçamento. */
export function toRows(summary: BudgetSummary): BudgetRow[] {
  return summary.categories
    .map((c): BudgetRow => {
      const realized = c.paid + c.pending
      const percent = c.planned > 0 ? (realized / c.planned) * 100 : null
      return { ...c, realized, difference: c.planned - realized, percent, status: budgetStatus(summary.type, c.planned, percent) }
    })
    .sort((a, b) => WEIGHT[a.status] - WEIGHT[b.status] || b.planned - a.planned)
}

/** Largura da barra, limitada a 100%. */
export const barWidth = (percent: number | null) => Math.max(0, Math.min(100, percent ?? 0))

/** Planejamento padrão: o modelo aplicado a cada mês (sem realizado). */
export interface BudgetTemplateCategory {
  categoryId: string
  name: string
  planned: number
  lines: BudgetLine[]
}

export interface BudgetTemplate {
  type: BudgetType
  total: number
  categories: BudgetTemplateCategory[]
}

export interface TemplateItemInput {
  categoryId: string
  subcategoryId: string | null
  amount: number
}

/** Sugestão da IA: percentuais já convertidos em valores pelo servidor; nada é gravado até o usuário aceitar. */
export interface SuggestedBudgetLine {
  categoryId: string
  name: string
  percent: number
  amount: number
}

export interface BudgetPlanSuggestion {
  income: number
  total: number
  unallocated: number
  summary: string
  lines: SuggestedBudgetLine[]
}
