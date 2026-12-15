import { ApiError } from '../application/authGateway'
import type { CardGateway } from '../application/cardGateway'
import type { Card } from '../domain/card'

async function send<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (res.ok) return (await res.json()) as T
  if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
  const body = await res.json().catch(() => null)
  throw new ApiError(body?.error ?? 'Não foi possível concluir a operação.')
}

export const httpCardGateway: CardGateway = {
  list: () => send<Card[]>('/api/cards'),
  create: (input) => send<Card>('/api/cards', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, input) => send<Card>(`/api/cards/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
}
