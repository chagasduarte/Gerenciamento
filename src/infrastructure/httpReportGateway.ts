import { ApiError } from '../application/authGateway'
import type { ReportGateway } from '../application/reportGateway'
import type { ReportItem } from '../domain/report'

export const httpReportGateway: ReportGateway = {
  async transactions(from, to) {
    const res = await fetch(`/api/reports/transactions?from=${from}&to=${to}`, { credentials: 'include' })
    if (res.ok) return (await res.json()) as ReportItem[]
    if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
    const body = await res.json().catch(() => null)
    throw new ApiError(body?.error ?? 'Não foi possível carregar os dados do relatório.')
  },
}
