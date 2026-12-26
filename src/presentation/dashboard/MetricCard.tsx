import type { CSSProperties, ReactNode } from 'react'
import { brl0 } from './format'
import { isSettled } from './metric'

interface Props {
  title: string
  currentAmount: number
  targetAmount: number
  descriptionLabel: ReactNode
  /** O cartão principal é maior e vem primeiro; os demais são secundários. */
  primary?: boolean
  /** Cor da barra: entrada (padrão) ou saída. */
  tone?: 'in' | 'out'
  /** Ainda não há dados (carregando ou erro): mostra um traço em vez de um zero falso. */
  unavailable?: boolean
  /** Mostra o valor de baixo mesmo quando é zero (por padrão só aparece se for diferente de zero). */
  showZeroTarget?: boolean
}

/** Cartão de métrica do Dashboard (Saldo acumulado, Recebimentos, Progresso de despesas, Saldo restante). */
export function MetricCard({ title, currentAmount, targetAmount, descriptionLabel, primary, tone = 'in', unavailable, showZeroTarget }: Props) {
  const progress = !unavailable && targetAmount > 0 ? Math.min(Math.max(currentAmount / targetAmount, 0), 1) : null
  const negative = !unavailable && currentAmount < 0
  // Os de apoio, quando o realizado já é igual ao previsto, mostram só o número grande.
  const settled = !primary && !unavailable && isSettled(currentAmount, targetAmount)
  const amount = unavailable ? '——' : brl0.format(currentAmount)
  return (
    <section className={`metric-card${primary ? ' metric-card--primary' : ''}`}>
      <h2 className="metric-card__title">{title}</h2>
      {/* --chars deixa o CSS reduzir a fonte quando o número não cabe no cartão. */}
      <p className={`metric-card__amount${negative ? ' is-negative' : ''}`} style={{ '--chars': amount.length } as CSSProperties}>
        {amount}
      </p>
      {!settled && (
        <p className="metric-card__target">
          {descriptionLabel} {(targetAmount !== 0 || showZeroTarget) && <span className="nowrap">{unavailable ? '——' : brl0.format(targetAmount)}</span>}
        </p>
      )}
      {!settled && progress !== null && (
        <div className={`segbar segbar--${tone}`} role="progressbar" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)} aria-label={title}>
          <span style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </section>
  )
}
