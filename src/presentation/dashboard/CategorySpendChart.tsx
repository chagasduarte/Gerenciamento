import { useEffect, useMemo, useRef } from 'react'
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js'
import type { ExpenseItem } from '../../domain/dashboard'
import { brl0, brl2 } from './format'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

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
export function CategorySpendChart({ items }: { items: ExpenseItem[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<Chart<'bar', number[], string>>(null)
  const rows = useMemo(() => spendByCategory(items), [items])
  const total = useMemo(() => rows.reduce((s, r) => s + r.paid + r.pending, 0), [rows])
  const totalRef = useRef(total)

  useEffect(() => {
    if (!canvas.current) return
    const bar = { borderRadius: 3, barPercentage: 0.78, categoryPercentage: 0.9 }
    const c = new Chart<'bar', number[], string>(canvas.current, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          { label: 'Pago', data: [], backgroundColor: '#56b68b', stack: 's', ...bar },
          { label: 'Pendente', data: [], backgroundColor: '#f06a5b', stack: 's', ...bar },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const share = totalRef.current > 0 ? ` (${((ctx.parsed.x ?? 0) / totalRef.current * 100).toFixed(1)}% do total)` : ''
                return `${ctx.dataset.label}: ${brl2.format(ctx.parsed.x ?? 0)}${share}`
              },
            },
          },
        },
        scales: {
          x: { stacked: true, beginAtZero: true, grid: { color: 'rgba(255, 255, 255, 0.09)' }, border: { display: false },
            ticks: { color: '#aeb4c0', maxTicksLimit: 5, callback: (v) => brl0.format(Number(v)) } },
          y: { stacked: true, grid: { display: false }, border: { color: 'rgba(255, 255, 255, 0.12)' },
            ticks: { color: '#dfe3ea', autoSkip: false } },
        },
      },
    })
    chart.current = c
    return () => { c.destroy(); chart.current = null }
  }, [])

  useEffect(() => {
    totalRef.current = total
    const c = chart.current
    if (!c) return
    c.data.labels = rows.map((r) => r.name)
    c.data.datasets[0].data = rows.map((r) => r.paid)
    c.data.datasets[1].data = rows.map((r) => r.pending)
    c.update()
  }, [rows, total])

  return (
    <section className="category-chart" aria-labelledby="category-chart-title">
      <header className="category-chart__header">
        <div>
          <h2 id="category-chart-title">Despesas por Categoria</h2>
          <p>{brl2.format(total)} no mês</p>
        </div>
        <div className="category-chart__legend" aria-label="Legenda do gráfico">
          <span><i className="category-chart__marker category-chart__marker--paid" />Pago</span>
          <span><i className="category-chart__marker category-chart__marker--pending" />Pendente</span>
        </div>
      </header>
      <div className="category-chart__chart">
        {rows.length === 0 && <p className="category-chart__empty">Nenhuma despesa neste período.</p>}
        <canvas ref={canvas} role="img" aria-label="Gráfico de barras com as despesas do mês por categoria, separando pago e pendente"
          style={{ visibility: rows.length === 0 ? 'hidden' : 'visible' }} />
      </div>
    </section>
  )
}
