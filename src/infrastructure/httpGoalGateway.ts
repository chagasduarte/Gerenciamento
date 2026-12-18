import { ApiError } from '../application/authGateway'
import type { GoalGateway } from '../application/goalGateway'
import type { Goal } from '../domain/goal'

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

export const httpGoalGateway: GoalGateway = {
  list: () => send<Goal[]>('/api/goals'),
  create: (input) => send<Goal>('/api/goals', json('POST', input)),
  update: (id, input) => send<Goal>(`/api/goals/${id}`, json('PUT', input)),
  contribute: (id, amount) => send<Goal>(`/api/goals/${id}/contributions`, json('POST', { amount })),
  startCollecting: (id, input) => send<Goal>(`/api/goals/${id}/collecting/start`, json('POST', input)),
  pauseCollecting: (id) => send<Goal>(`/api/goals/${id}/collecting/pause`, { method: 'POST' }),
  remove: (id) => send<void>(`/api/goals/${id}`, { method: 'DELETE' }),
}
