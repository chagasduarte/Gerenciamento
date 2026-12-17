import { ApiError } from '../application/authGateway'
import type { WealthGateway } from '../application/wealthGateway'
import type { Account, Investment, NetWorth } from '../domain/wealth'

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

export const httpWealthGateway: WealthGateway = {
  netWorth: () => send<NetWorth>('/api/net-worth'),
  listAccounts: () => send<Account[]>('/api/accounts'),
  createAccount: (input) => send<Account>('/api/accounts', json('POST', input)),
  updateAccount: (id, input) => send<Account>(`/api/accounts/${id}`, json('PUT', input)),
  removeAccount: (id) => send<void>(`/api/accounts/${id}`, { method: 'DELETE' }),
  listInvestments: () => send<Investment[]>('/api/investments'),
  createInvestment: (input) => send<Investment>('/api/investments', json('POST', input)),
  updateInvestment: (id, input) => send<Investment>(`/api/investments/${id}`, json('PUT', input)),
  removeInvestment: (id) => send<void>(`/api/investments/${id}`, { method: 'DELETE' }),
}
