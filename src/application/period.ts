import { createContext, useContext, type Dispatch, type SetStateAction } from 'react'

export interface Period { month: number; year: number }

export const PeriodContext = createContext<[Period, Dispatch<SetStateAction<Period>>] | null>(null)

/** Mês e ano escolhidos, compartilhados por todas as telas: só mudam quando o usuário muda. Mesma interface do useState. */
export function usePeriod() {
  const ctx = useContext(PeriodContext)
  if (!ctx) throw new Error('usePeriod deve ser usado dentro de <PeriodProvider>.')
  return ctx
}
