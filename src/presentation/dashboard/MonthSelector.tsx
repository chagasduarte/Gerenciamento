import { MONTH_NAMES } from '../../domain/dashboard'
import './MonthSelector.css'

interface Props {
  month: number
  year: number
  onMonth(month: number): void
  onPrev(): void
  onNext(): void
}

export function MonthSelector({ month, year, onMonth, onPrev, onNext }: Props) {
  return (
    <div className="month-selector" role="group" aria-label="Navegação por mês">
      <button type="button" className="month-selector__nav" onClick={onPrev} aria-label="Mês anterior">‹</button>
      <div className="month-selector__label">
        <svg className="month-selector__cal" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
        <select value={month} onChange={(e) => onMonth(Number(e.target.value))} aria-label="Selecionar mês">
          {MONTH_NAMES.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
        </select>
        <span className="month-selector__year">{year}</span>
      </div>
      <button type="button" className="month-selector__nav" onClick={onNext} aria-label="Próximo mês">›</button>
    </div>
  )
}
