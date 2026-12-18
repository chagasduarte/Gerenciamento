import type { CategorizeRequestItem, CategorizedItem, ImportJob, StatementFile, StatementImportItem, StatementPreview } from '../domain/statement'

export interface StatementGateway {
  /** Lê o CSV ou PDF no servidor e devolve a prévia. Não grava nada. */
  preview(file: StatementFile): Promise<StatementPreview>
  /** Pede à IA local a categoria de descrições (até 25 por vez). */
  categorize(items: CategorizeRequestItem[]): Promise<CategorizedItem[]>
  /** Entrega os itens confirmados à fila de importação (gravados como já pagos pela API). Devolve o recibo. */
  import(items: StatementImportItem[]): Promise<ImportJob>
  /** Andamento de uma importação enviada. */
  job(id: string): Promise<ImportJob>
}
