import type { StatementFile, StatementImportItem, StatementPreview } from '../domain/statement'

export interface StatementGateway {
  /** Lê o CSV ou PDF no servidor e devolve a prévia. Não grava nada. */
  preview(file: StatementFile): Promise<StatementPreview>
  /** Grava os itens confirmados (como já pagos). Devolve quantos foram criados. */
  import(items: StatementImportItem[]): Promise<number>
}
