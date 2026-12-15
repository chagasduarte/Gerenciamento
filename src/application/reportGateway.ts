import type { ReportItem } from '../domain/report'

export interface ReportGateway {
  /** Lançamentos com data efetiva entre as duas datas (inclusive). */
  transactions(from: string, to: string): Promise<ReportItem[]>
}
