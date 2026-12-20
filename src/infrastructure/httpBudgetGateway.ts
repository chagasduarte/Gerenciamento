import { ApiError } from '../application/authGateway'
import type { BudgetGateway } from '../application/budgetGateway'
import type { BudgetLine, BudgetPlanSuggestion, BudgetSummary, BudgetTemplate } from '../domain/budget'

async function send<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T
  if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
  const body = await res.json().catch(() => null)
  throw new ApiError(body?.error ?? 'Não foi possível concluir a operação.')
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const httpBudgetGateway: BudgetGateway = {
  summary: (year, month, type) => send<BudgetSummary>(`/api/budgets/summary?year=${year}&month=${month}&type=${type}`),
  create: (input) => send<BudgetLine>('/api/budgets', json('POST', input)),
  applyTemplate: (year, month) =>
    send<{ copied: number; skipped: number }>('/api/budgets/apply-template', json('POST', { year, month })),
  saveMonthAsTemplate: (year, month) =>
    send<{ saved: number }>('/api/budgets/template/from-month', json('POST', { year, month })),
  suggestPlan: (income) => send<BudgetPlanSuggestion>('/api/budgets/ai-plan', json('POST', { income })),
  replaceExpenseTemplate: (lines) => send<{ saved: number }>('/api/budgets/template/expenses', json('PUT', { lines })),
  template: (type) => send<BudgetTemplate>(`/api/budgets/template?type=${type}`),
  createTemplateItem: (input) => send<BudgetLine>('/api/budgets/template', json('POST', input)),
  updateTemplateItem: (id, amount) => send<void>(`/api/budgets/template/${id}`, json('PUT', { amount })),
  removeTemplateItem: (id) => send<void>(`/api/budgets/template/${id}`, { method: 'DELETE' }),
  update: (id, amount) => send<void>(`/api/budgets/${id}`, json('PUT', { amount })),
  remove: (id) => send<void>(`/api/budgets/${id}`, { method: 'DELETE' }),
}
