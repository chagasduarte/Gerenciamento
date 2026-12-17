import { ApiError } from '../application/authGateway'
import type { CardGateway } from '../application/cardGateway'
import type { Card, CardInvoice } from '../domain/card'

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

export const httpCardGateway: CardGateway = {
  list: () => send<Card[]>('/api/cards'),
  create: (input) => send<Card>('/api/cards', { method: 'POST', body: JSON.stringify(input) }),
  update: (id, input) => send<Card>(`/api/cards/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  invoice: (id, year, month) => send<CardInvoice>(`/api/cards/${id}/invoice?year=${year}&month=${month}`),
  payInvoice: (id, year, month) => send<void>(`/api/cards/${id}/invoice/pay`, { method: 'POST', body: JSON.stringify({ year, month }) }),
  createPurchase: (cardId, p) =>
    send<unknown>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify({
        type: 'Expense', description: p.description, amount: p.amount, date: p.date, status: 'Pending',
        categoryId: p.categoryId, subcategoryId: p.subcategoryId, cardId,
        installments: p.installments && p.installments > 1 ? p.installments : null, installmentAmount: null,
      }),
    }).then(() => undefined),
  updatePurchase: (itemId, p) =>
    send<void>(`/api/cards/purchases/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ description: p.description, amount: p.amount, categoryId: p.categoryId, subcategoryId: p.subcategoryId }),
    }),
  deletePurchase: (itemId) => send<void>(`/api/cards/purchases/${itemId}`, { method: 'DELETE' }),
}
