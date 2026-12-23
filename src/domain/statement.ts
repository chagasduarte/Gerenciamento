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
  /** Fatura de cartão: parcela desta fatura (ex.: 3 de 6). Nulos = compra à vista. */
  installmentNumber?: number | null
  installmentTotal?: number | null
  /** Fatura de cartão: final do cartão (físico/virtual) em que a compra foi feita. */
  cardEnding?: string | null
}

/** Dados da fatura de cartão lida do PDF. */
export interface InvoiceInfo {
  /** Cartão do sistema em que as despesas serão lançadas (sugerido pelo servidor ou escolhido); nulo = escolher. */
  cardId: string | null
  cardName: string | null
  dueDate: string
  /** Mês da fatura (yyyy-MM-01), o do fechamento. */
  invoiceMonth: string
  invoiceTotal: number | null
  expensesTotal: number
  ignoredCredits: number
  ignoredCreditsTotal: number
  /** O vencimento já passou: provavelmente a fatura já foi paga. */
  suggestPaid: boolean
}

const MONTH_ABBR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MONTH_FULL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "set/2026": o mês de `isoMonth` (yyyy-MM-dd) deslocado em `offset` meses. */
export function monthLabel(isoMonth: string, offset = 0, full = false): string {
  const [y, m] = isoMonth.split('-').map(Number)
  const d = new Date(y, m - 1 + offset, 1)
  return `${(full ? MONTH_FULL : MONTH_ABBR)[d.getMonth()]}/${d.getFullYear()}`
}

/** Quantos lançamentos a compra vira no cartão: uma por parcela (a fatura traz a parcela N, mas todas são criadas). */
export const purchaseCount = (item: Pick<StatementItem, 'installmentTotal'>) => item.installmentTotal ?? 1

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
  /** Preenchido quando o arquivo é uma fatura de cartão (e não um extrato de conta). */
  invoice?: InvoiceInfo | null
}

/** Despesa de fatura: onde ela entra (cartão e fatura) e qual parcela é. */
export interface StatementCardPurchase {
  cardId: string
  invoiceMonth: string
  installmentNumber: number | null
  installmentTotal: number | null
  invoicePaid: boolean
}

export interface StatementImportItem {
  type: TransactionType
  description: string
  amount: number
  date: string
  categoryId: string | null
  card?: StatementCardPurchase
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
/** `cardId` só vale para fatura de cartão: o cartão em que lançar as despesas. */
export type StatementFile = { csv: string } | { pdfBase64: string; cardId?: string }
