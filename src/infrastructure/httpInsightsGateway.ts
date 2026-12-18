import { ApiError } from '../application/authGateway'
import type { InsightsGateway } from '../application/insightsGateway'
import type { SavingsTips } from '../domain/savings'

export const httpInsightsGateway: InsightsGateway = {
  savings: async () => {
    const res = await fetch('/api/insights/savings', { credentials: 'include' })
    if (res.ok) return (await res.json()) as SavingsTips
    if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
    throw new ApiError('Não foi possível carregar as dicas.')
  },
}
