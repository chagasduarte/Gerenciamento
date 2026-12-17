import type { Category } from './category'
import type { TransactionType } from './transaction'

/** Lançamento que a IA extraiu do texto/foto; só vira lançamento quando o usuário confirma. */
export interface SuggestedTransaction {
  type: TransactionType
  description: string
  amount: number
  /** Nome sugerido pela IA (pode não existir entre as categorias do usuário). */
  category: string
  date: string
  isCard: boolean
}

export interface AiRequest {
  message?: string
  /** Foto do recibo em data URL (JPEG reduzido). */
  base64Image?: string
}

/** Turno anterior da conversa, enviado ao agente para ele manter o contexto. */
export interface AgentTurn {
  role: 'user' | 'assistant'
  text: string
}

/** Resposta do agente: texto e, quando o usuário quis registrar algo, uma proposta (nunca gravada sozinha). */
export interface AgentReply {
  answer: string
  suggestion: SuggestedTransaction | null
}

export const MAX_MESSAGE = 2000

/** Normaliza para comparar nomes sem acento/caixa. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
}

/** Converte o nome sugerido pela IA no id de uma categoria do tipo informado (exata, senão parcial). */
export function matchCategory(categories: Category[], name: string, type: TransactionType): string | null {
  const wanted = normalize(name || '')
  if (!wanted) return null
  const pool = categories.filter((c) => c.type === type)
  const exact = pool.find((c) => normalize(c.name) === wanted)
  if (exact) return exact.id
  return pool.find((c) => normalize(c.name).includes(wanted) || wanted.includes(normalize(c.name)))?.id ?? null
}
