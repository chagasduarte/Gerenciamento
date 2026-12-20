import type { BudgetLine, BudgetSummary, BudgetType, CreateBudgetInput } from '../domain/budget'

export interface BudgetGateway {
  summary(year: number, month: number, type: BudgetType): Promise<BudgetSummary>
  create(input: CreateBudgetInput): Promise<BudgetLine>
  copyPreviousMonth(year: number, month: number): Promise<{ copied: number; skipped: number }>
  update(id: string, amount: number): Promise<void>
  remove(id: string): Promise<void>
}
