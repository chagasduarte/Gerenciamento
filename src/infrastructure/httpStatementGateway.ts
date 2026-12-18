import { ApiError } from '../application/authGateway'
import type { StatementGateway } from '../application/statementGateway'
import type { CategorizedItem, StatementPreview } from '../domain/statement'

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (res.ok) return (await res.json()) as T
  if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
  const data = await res.json().catch(() => null)
  throw new ApiError(data?.error ?? 'Não foi possível concluir a operação.')
}

export const httpStatementGateway: StatementGateway = {
  preview: (file) => post<StatementPreview>('/api/imports/statement/preview', file),
  categorize: (items) => post<CategorizedItem[]>('/api/imports/statement/categorize', { items }),
  import: async (items) => (await post<{ created: number }>('/api/imports/statement', { items })).created,
}
