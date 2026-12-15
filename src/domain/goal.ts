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
}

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
