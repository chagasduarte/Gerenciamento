import type { TransactionType } from './transaction'

/** Linha do extrato lida do CSV, com a categoria sugerida. Nada é gravado até o usuário confirmar. */
export interface StatementItem {
  date: string
  description: string
  amount: number
  type: TransactionType
  categoryId: string | null
  categoryName: string | null
  /** Já existe um lançamento com mesmo tipo, valor e dia. */
  duplicate: boolean
  /** O que a linha é, além de entrada/saída (ver STATEMENT_KINDS). Nulo = lançamento comum. */
  kind?: StatementKind | null
  /** Sem categoria pelo histórico/palavras-chave: candidata à categorização por IA. */
  needsAi?: boolean
}

export type StatementKind = 'OwnTransfer' | 'CardInvoice' | 'Investment' | 'PersonPix'

export const STATEMENT_KINDS: Record<StatementKind, { label: string; excluded: boolean }> = {
  OwnTransfer: { label: 'Transferência entre suas contas', excluded: true },
  CardInvoice: { label: 'Pagamento de fatura (as compras já estão no cartão)', excluded: true },
  Investment: { label: 'Aplicação / resgate', excluded: true },
  PersonPix: { label: 'PIX de pessoa · sem categoria', excluded: false },
}

export const isExcludedKind = (kind?: StatementKind | null) => (kind ? STATEMENT_KINDS[kind].excluded : false)

export interface CategorizeRequestItem { description: string; type: TransactionType }
export interface CategorizedItem { description: string; type: TransactionType; categoryId: string | null; categoryName: string | null }

/** Chave para agrupar descrições parecidas e pedir a categoria uma vez só. */
export const descriptionKey = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()

export interface StatementPreview {
  items: StatementItem[]
  skipped: number
  duplicates: number
  /** Aviso do servidor (ex.: tipo entrada/saída deduzido pela descrição em PDF sem sinal). */
  warning?: string | null
}

export interface StatementImportItem {
  type: TransactionType
  description: string
  amount: number
  date: string
  categoryId: string | null
}

/** Recibo da importação: ela vai para uma fila e é gravada em segundo plano pela API. */
export interface ImportJob {
  id: string
  status: 'Queued' | 'Processing' | 'Completed' | 'Failed'
  total: number
  processed: number
  error?: string | null
}

export const MAX_CSV_BYTES = 1_000_000
export const MAX_PDF_BYTES = 10_000_000

/** O arquivo enviado: CSV como texto ou PDF em base64. */
export type StatementFile = { csv: string } | { pdfBase64: string }
