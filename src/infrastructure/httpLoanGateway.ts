import { ApiError } from '../application/authGateway'
import type { LoanGateway } from '../application/loanGateway'
import type { Loan, LoanDetail } from '../domain/loan'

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

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })

export const httpLoanGateway: LoanGateway = {
  list: () => send<Loan[]>('/api/loans'),
  get: (id) => send<LoanDetail>(`/api/loans/${id}`),
  create: (input) => send<LoanDetail>('/api/loans', post(input)),
  remove: (id) => send<void>(`/api/loans/${id}`, { method: 'DELETE' }),
  pay: (loanId, installmentId, input) =>
    send<LoanDetail>(`/api/loans/${loanId}/installments/${installmentId}/pay`, post(input)),
}
