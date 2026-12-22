import { useEffect, useState, type ReactNode } from 'react'
import { PeriodContext, type Period } from './period'

const STORAGE_KEY = 'contabilidade.period'

function current(): Period {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

/** O mês escolhido sobrevive a recarregar a página (sessionStorage); numa sessão nova volta para o mês atual. */
function initial(): Period {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<Period>
      if (Number.isInteger(p.month) && p.month! >= 1 && p.month! <= 12 && Number.isInteger(p.year) && p.year! >= 2000 && p.year! <= 2100) {
        return { month: p.month!, year: p.year! }
      }
    }
  } catch { /* armazenamento indisponível ou valor corrompido: usa o mês atual */ }
  return current()
}

export function PeriodProvider({ children }: { children: ReactNode }) {
  const state = useState<Period>(initial)
  const [period] = state
  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(period)) } catch { /* sem persistência */ }
  }, [period])
  return <PeriodContext.Provider value={state}>{children}</PeriodContext.Provider>
}
