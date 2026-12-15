import { ApiError } from '../application/authGateway'
import type { CategoryGateway } from '../application/categoryGateway'
import type { Category, Subcategory } from '../domain/category'

async function send<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T
  if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
  if (res.status === 0) throw new ApiError('Sem conexão com o servidor. Tente novamente.')
  const body = await res.json().catch(() => null)
  throw new ApiError(body?.error ?? 'Não foi possível concluir a operação.')
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const httpCategoryGateway: CategoryGateway = {
  list: () => send<Category[]>('/api/categories'),
  create: (input) => send<Category>('/api/categories', json('POST', input)),
  update: (id, input) => send<Category>(`/api/categories/${id}`, json('PUT', input)),
  remove: (id) => send<void>(`/api/categories/${id}`, { method: 'DELETE' }),
  createSubcategory: (categoryId, input) =>
    send<Subcategory>(`/api/categories/${categoryId}/subcategories`, json('POST', input)),
  updateSubcategory: (id, input) => send<Subcategory>(`/api/subcategories/${id}`, json('PUT', input)),
  removeSubcategory: (id) => send<void>(`/api/subcategories/${id}`, { method: 'DELETE' }),
}
