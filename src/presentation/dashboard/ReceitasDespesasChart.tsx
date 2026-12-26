import { commitmentOf } from '../../domain/commitment'
import { brl2, pct } from './format'

interface Props {
  revenues: number
  expenses: number
  /** Soma das sobras de todos os meses anteriores. */
  previousSurplus: number
  /** Ainda não há dados (carregando ou erro). */
  unavailable?: boolean
}

/** "Relação Receitas vs Despesas do Mês": barra de quanto da receita está comprometida, com os valores ao lado. */
export function ReceitasDespesasChart({ revenues, expenses, previousSurplus, unavailable }: Props) {
  const monthlySurplus = revenues - expenses
  const accumulatedBalance = previousSurplus + monthlySurplus
  const commitment = commitmentOf(revenues, expenses)
  const over = !unavailable && commitment.over
  const money = (n: number) => (unavailable ? '——' : brl2.format(n))
  const sign = (n: number) => (!unavailable && n < 0 ? 'is-negative' : undefined)
  const commitmentText = unavailable ? '——' : `${pct.format(commitment.percent)}%`
  const filled = unavailable ? 0 : commitment.filled

  return (
    <section className={`monthly-balance panel${over ? ' monthly-balance--over' : ''}`} aria-labelledby="monthly-balance-title">
      <header className="panel__header">
        <h2 id="monthly-balance-title" className="panel__title">Relação Receitas vs Despesas do Mês</h2>
        <p className="monthly-balance__commitment">
          <strong className={over ? 'is-negative' : undefined}>{commitmentText}</strong> Comprometido
        </p>
      </header>

      <div className="segbar segbar--out segbar--large" role="progressbar" aria-label="Receita comprometida com despesas"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(filled)} aria-valuetext={commitmentText}>
        <span style={{ width: `${filled}%` }} />
      </div>

      <dl className="monthly-balance__figures">
        <div><dt>Despesas</dt><dd className="is-negative">{money(expenses)}</dd></div>
        <div><dt>Sobra deste mês</dt><dd className={sign(monthlySurplus) ?? 'is-positive'}>{money(monthlySurplus)}</dd></div>
        <div><dt>Sobras de meses anteriores</dt><dd className={sign(previousSurplus)}>{money(previousSurplus)}</dd></div>
      </dl>

      <p className="monthly-balance__footer">
        + <strong>{money(monthlySurplus)}</strong> (este mês) = <strong className={sign(accumulatedBalance)}>{money(accumulatedBalance)}</strong> em Caixa
      </p>
    </section>
  )
}
