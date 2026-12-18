import type { SavingsTips } from '../domain/savings'

export interface InsightsGateway {
  /** Dicas de economia calculadas sobre os últimos meses do usuário. */
  savings(): Promise<SavingsTips>
}
