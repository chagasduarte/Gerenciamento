import { ApiError } from '../application/authGateway'
import type { DashboardGateway } from '../application/dashboardGateway'

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: 'include' })
  if (res.ok) return (await res.json()) as T
  if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
  const body = await res.json().catch(() => null)
  throw new ApiError(body?.error ?? 'Não foi possível carregar o dashboard.')
}

export const httpDashboardGateway: DashboardGateway = {
  projection: (year) => get(`/api/dashboard/projection?year=${year}`),
  summary: (year, month) => get(`/api/dashboard/summary?year=${year}&month=${month}`),
}
