import type { InstallmentPlan, MonthProjection } from '../domain/dashboard'

export interface DashboardGateway {
  projection(year: number): Promise<MonthProjection[]>
  installments(year: number): Promise<InstallmentPlan[]>
}
