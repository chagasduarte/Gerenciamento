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
}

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

export const MAX_CSV_BYTES = 1_000_000
export const MAX_PDF_BYTES = 10_000_000

/** O arquivo enviado: CSV como texto ou PDF em base64. */
export type StatementFile = { csv: string } | { pdfBase64: string }
