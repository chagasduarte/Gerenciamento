import type { ReactNode } from 'react'
import { brl0 } from './format'

interface Props {
  title: string
  icon: ReactNode
  currentAmount: number
  targetAmount: number
  descriptionLabel: string
  backgroundColor: string
  progressFillColor: string
  /** Mostra o valor de baixo mesmo quando é zero (por padrão só aparece se for diferente de zero). */
  showZeroTarget?: boolean
}

/** Cartão de métrica do Dashboard (Recebimentos, Progresso de despesas, Saldo projetado). */
export function MetricCard({ title, icon, currentAmount, targetAmount, descriptionLabel, backgroundColor, progressFillColor, showZeroTarget }: Props) {
  const progress = targetAmount > 0 ? Math.min(Math.max(currentAmount / targetAmount, 0), 1) : null
  return (
    <div className="metric-card" style={{ background: backgroundColor }}>
      <div className="metric-card__header">
        <span className="metric-card__icon" aria-hidden="true">{icon}</span>
        <h3 className="metric-card__title">{title}</h3>
      </div>
      <div className="metric-card__content">
        <div className="metric-card__values">
          <h2 className="metric-card__amount">{brl0.format(currentAmount)}</h2>
          <p className="metric-card__target">
            {descriptionLabel} {(targetAmount !== 0 || showZeroTarget) && brl0.format(targetAmount)}
          </p>
        </div>
        {progress !== null && (
          <div className="metric-card__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)} aria-label={title}>
            <div style={{ width: `${progress * 100}%`, background: progressFillColor }} />
          </div>
        )}
      </div>
    </div>
  )
}
