import { ApiError } from '../application/authGateway'
import type { TransactionGateway } from '../application/transactionGateway'
import type { ExpenseAdvice } from '../domain/advice'
import type { MonthTransactions, Transaction } from '../domain/transaction'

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

export const httpTransactionGateway: TransactionGateway = {
  listMonth: (year, month) => send<MonthTransactions>(`/api/transactions?year=${year}&month=${month}`),
  create: (input) => send<Transaction[]>('/api/transactions', json('POST', input)),
  update: (id, input) => send<void>(`/api/transactions/${id}`, json('PUT', input)),
  settle: (id, amount, leaveRemainderPending, paymentDate) =>
    send<void>(`/api/transactions/${id}/settle`, json('POST', {
      amount: amount ?? null, leaveRemainderPending: leaveRemainderPending ?? false, paymentDate: paymentDate ?? null,
    })),
  advice: (id) => send<ExpenseAdvice>(`/api/transactions/${id}/advice`),
  skip: (id) => send<void>(`/api/transactions/${id}/skip`, { method: 'POST' }),
  remove: (id) => send<void>(`/api/transactions/${id}`, { method: 'DELETE' }),
}
