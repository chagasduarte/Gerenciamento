import type { StatementImportItem, StatementPreview } from '../domain/statement'

export interface StatementGateway {
  /** Lê o CSV no servidor e devolve a prévia. Não grava nada. */
  preview(csv: string): Promise<StatementPreview>
  /** Grava os itens confirmados (como já pagos). Devolve quantos foram criados. */
  import(items: StatementImportItem[]): Promise<number>
}
