import type { BudgetLine, BudgetSummary, BudgetType, CreateBudgetInput } from '../domain/budget'

export interface BudgetGateway {
  summary(year: number, month: number, type: BudgetType): Promise<BudgetSummary>
  create(input: CreateBudgetInput): Promise<BudgetLine>
  update(id: string, amount: number): Promise<void>
  remove(id: string): Promise<void>
}
