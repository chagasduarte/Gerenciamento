import type { MonthProjection, MonthSummary } from '../domain/dashboard'

export interface DashboardGateway {
  projection(year: number): Promise<MonthProjection[]>
  summary(year: number, month: number): Promise<MonthSummary>
}
