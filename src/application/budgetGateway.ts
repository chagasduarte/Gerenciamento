import type { BudgetLine, BudgetSummary, BudgetTemplate, BudgetType, CreateBudgetInput, TemplateItemInput } from '../domain/budget'

export interface BudgetGateway {
  summary(year: number, month: number, type: BudgetType): Promise<BudgetSummary>
  create(input: CreateBudgetInput): Promise<BudgetLine>
  /** Cria no mês as linhas do planejamento padrão, sem sobrescrever as que o mês já tem. */
  applyTemplate(year: number, month: number): Promise<{ copied: number; skipped: number }>
  /** Substitui o padrão pelos orçamentos do mês. `saved` 0 = mês sem orçamento (padrão mantido). */
  saveMonthAsTemplate(year: number, month: number): Promise<{ saved: number }>
  template(type: BudgetType): Promise<BudgetTemplate>
  createTemplateItem(input: TemplateItemInput): Promise<BudgetLine>
  updateTemplateItem(id: string, amount: number): Promise<void>
  removeTemplateItem(id: string): Promise<void>
  update(id: string, amount: number): Promise<void>
  remove(id: string): Promise<void>
}
