export interface Goal {
  id: string
  name: string
  type: string
  targetAmount: number
  monthlyPlan: number
  savedAmount: number
  /** AAAA-MM-DD */
  deadline: string
  /** 0–100; passa de 100 se o guardado superar a meta. */
  progressPercent: number
  remainingAmount: number
  monthsRemaining: number
  /** Quanto guardar por mês para chegar lá; nulo se não há mais meses. */
  monthlyNeeded: number | null
  /** Arrecadação ativa: há saídas mensais pendentes ligadas a este objetivo. */
  collecting: boolean
  collectingAmount: number
  /** Dia do mês do vencimento das saídas. */
  collectingDay: number
  pendingCount: number
  /** Data (AAAA-MM-DD) da próxima saída pendente. */
  nextDueDate: string | null
}

export interface StartCollectionInput {
  amount?: number
  day?: number
}

export const DEFAULT_COLLECTION_DAY = 5
const MAX_COLLECTION_MONTHS = 60

/** Prévia das saídas que a arrecadação criaria (mesma regra do servidor: do mês atual até o prazo, sem passar do que falta). */
export function previewCollection(g: Pick<Goal, 'remainingAmount' | 'deadline'>, monthly: number, day: number, today = new Date()) {
  let remaining = g.remainingAmount
  let count = 0
  let total = 0
  let first: string | null = null
  const [dy, dm, dd] = g.deadline.split('-').map(Number)
  for (let i = 0; i < MAX_COLLECTION_MONTHS && remaining > 0 && monthly > 0; i++) {
    const y = today.getFullYear() + Math.floor((today.getMonth() + i) / 12)
    const m = (today.getMonth() + i) % 12
    const d = Math.min(day, new Date(y, m + 1, 0).getDate())
    const date = new Date(y, m, d)
    if (date < new Date(today.getFullYear(), today.getMonth(), today.getDate())) continue
    if (date > new Date(dy, dm - 1, dd)) break
    const amount = Math.min(monthly, remaining)
    remaining -= amount
    total += amount
    count++
    first ??= `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }
  return { count, total: Math.round(total * 100) / 100, first }
}

/** 2027-06-30 → "30/06". */
export const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

export interface SaveGoalInput {
  name: string
  type: string
  targetAmount: number
  monthlyPlan: number
  savedAmount: number
  deadline: string
}

export type GoalStatus = 'done' | 'overdue' | 'on-track' | 'below'

export const SUGGESTED_TYPES = ['Reserva de emergência', 'Viagem', 'Imóvel', 'Veículo', 'Educação', 'Aposentadoria', 'Outro'] as const

export function goalStatus(g: Goal): GoalStatus {
  if (g.progressPercent >= 100) return 'done'
  if (g.monthsRemaining <= 0 || g.monthlyNeeded == null) return 'overdue'
  return g.monthlyPlan >= g.monthlyNeeded ? 'on-track' : 'below'
}

/** Concluídos por último; os demais pelo prazo mais próximo. */
export function sortGoals(goals: Goal[]): Goal[] {
  return [...goals].sort((a, b) =>
    Number(a.progressPercent >= 100) - Number(b.progressPercent >= 100) || a.deadline.localeCompare(b.deadline))
}

export function totals(goals: Goal[]) {
  return {
    saved: goals.reduce((acc, g) => acc + g.savedAmount, 0),
    target: goals.reduce((acc, g) => acc + g.targetAmount, 0),
  }
}

export const barWidth = (percent: number) => Math.max(0, Math.min(100, percent || 0))

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** 2027-06-30 → "junho de 2027" (sem passar por Date, para não deslocar o mês por fuso). */
export function monthYear(iso: string): string {
  const [y, m] = iso.split('-')
  return `${MONTHS[Number(m) - 1]} de ${y}`
}
