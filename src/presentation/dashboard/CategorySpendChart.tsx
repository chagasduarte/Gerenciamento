import { useMemo } from 'react'
import type { ExpenseItem } from '../../domain/dashboard'
import { brl0, brl2 } from './format'
import { axisScale } from './scale'

const MAX_CATEGORIES = 6
const OTHERS = 'Outras'

interface Row { name: string; paid: number; pending: number }

/** Soma as despesas do mês por categoria (pago × pendente), das maiores para as menores; o resto vai em "Outras". */
function spendByCategory(items: ExpenseItem[]): Row[] {
  const map = new Map<string, Row>()
  for (const it of items) {
    const name = it.category ?? 'Geral'
    const row = map.get(name) ?? { name, paid: 0, pending: 0 }
    if (it.status === 'Paid') row.paid += it.amount
    else row.pending += it.amount
    map.set(name, row)
  }
  const rows = [...map.values()].sort((a, b) => b.paid + b.pending - (a.paid + a.pending))
  if (rows.length <= MAX_CATEGORIES) return rows
  const head = rows.slice(0, MAX_CATEGORIES - 1)
  const rest = rows.slice(MAX_CATEGORIES - 1).reduce<Row>(
    (acc, r) => ({ name: OTHERS, paid: acc.paid + r.paid, pending: acc.pending + r.pending }),
    { name: OTHERS, paid: 0, pending: 0 })
  return [...head, rest]
}

/** "Despesas por Categoria": quanto do mês foi para cada categoria, separando o que já foi pago do que está pendente. */
export function CategorySpendChart({ items, unavailable, loading }: { items: ExpenseItem[]; unavailable?: boolean; loading?: boolean }) {
  const rows = useMemo(() => spendByCategory(items), [items])
  const total = useMemo(() => rows.reduce((s, r) => s + r.paid + r.pending, 0), [rows])
  // Todas as barras usam a mesma escala, a da régua.
  const scale = axisScale(rows.reduce((m, r) => Math.max(m, r.paid + r.pending), 0))
  const width = (n: number) => `${scale.max > 0 ? (n / scale.max) * 100 : 0}%`
  const tickLabel = (n: number) => (Number.isInteger(n) ? brl0 : brl2).format(n)
  const share = (n: number) => `${(total > 0 ? (n / total) * 100 : 0).toFixed(1)}%`

  return (
    <section className="category-chart panel" aria-labelledby="category-chart-title">
      <header className="panel__header">
        <div>
          <h2 id="category-chart-title" className="panel__title">Despesas por Categoria</h2>
          <p className="panel__subtitle">{unavailable ? '——' : brl2.format(total)} no mês</p>
        </div>
        <div className="category-chart__legend" aria-label="Legenda do gráfico">
          <span><i className="category-chart__marker category-chart__marker--paid" />Pago</span>
          <span><i className="category-chart__marker category-chart__marker--pending" />Pendente</span>
        </div>
      </header>
      {rows.length === 0 ? (
        <p className="panel__empty">
          {unavailable ? (loading ? 'Carregando despesas...' : 'Despesas indisponíveis.') : 'Nenhuma despesa neste período.'}
        </p>
      ) : (
        <>
        <div className="category-axis" aria-hidden="true">
          <div className="category-axis__ruler">
            {scale.ticks.map((t) => (
              <span key={t} className="category-axis__tick" style={{ left: width(t) }}>{tickLabel(t)}</span>
            ))}
          </div>
        </div>
        <ul className="category-list">
          {rows.map((r) => (
            <li key={r.name} title={`${r.name}: pago ${brl2.format(r.paid)} (${share(r.paid)} do total), pendente ${brl2.format(r.pending)} (${share(r.pending)} do total)`}>
              <span className="category-list__name">{r.name}</span>
              <span className="category-list__bar" aria-hidden="true">
                <i className="category-list__paid" style={{ width: width(r.paid) }} />
                <i className="category-list__pending" style={{ width: width(r.pending) }} />
              </span>
              <span className="category-list__value category-list__value--paid"><span className="category-list__key">Pago </span>{brl2.format(r.paid)}</span>
              <span className="category-list__value category-list__value--pending"><span className="category-list__key">Pendente </span>{brl2.format(r.pending)}</span>
              <strong className="category-list__total">{brl2.format(r.paid + r.pending)}</strong>
              <span className="category-list__share">{share(r.paid + r.pending)}</span>
            </li>
          ))}
        </ul>
        </>
      )}
    </section>
  )
}
