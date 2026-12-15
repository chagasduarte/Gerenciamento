import { useEffect, useRef } from 'react'
import {
  BarController, BarElement, CategoryScale, Chart, LinearScale, LineController, LineElement, PointElement, Tooltip,
} from 'chart.js'
import { MONTH_LABELS, type MonthProjection } from '../../domain/dashboard'
import { brl0 } from './format'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip)

function series(projection: MonthProjection[]) {
  const income = new Array<number>(12).fill(0)
  const expense = new Array<number>(12).fill(0)
  const progress = new Array<number>(12).fill(0)
  for (const m of projection) {
    const i = m.month - 1
    if (i >= 0 && i < 12) { income[i] = m.income; expense[i] = m.expense; progress[i] = m.accumulated }
  }
  return { income, expense, progress }
}

/** "Fluxo de Caixa (Entradas vs. Saídas)": colunas de entradas/saídas + linha de progressão. */
export function FluxoCaixaChart({ projection }: { projection: MonthProjection[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<Chart<'bar' | 'line', number[], string>>(null)

  useEffect(() => {
    if (!canvas.current) return
    const bar = { borderRadius: 3, barPercentage: 0.82, categoryPercentage: 0.72 }
    const c = new Chart<'bar' | 'line', number[], string>(canvas.current, {
      type: 'bar',
      data: {
        labels: [...MONTH_LABELS],
        datasets: [
          { type: 'bar', label: 'Entradas', data: [], backgroundColor: '#56b68b', ...bar },
          { type: 'bar', label: 'Saídas', data: [], backgroundColor: '#f06a5b', ...bar },
          { type: 'line', label: 'Progressão', data: [], borderColor: '#9fd2ff', backgroundColor: '#9fd2ff',
            borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, tension: 0.38 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => (ctx.parsed.y === null ? (ctx.dataset.label ?? 'Valor') : `${ctx.dataset.label ?? 'Valor'}: ${brl0.format(ctx.parsed.y)}`),
            },
          },
        },
        scales: {
          x: { grid: { display: false }, border: { color: 'rgba(255, 255, 255, 0.12)' },
            ticks: { color: '#aeb4c0', maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
          y: { beginAtZero: true, grid: { color: 'rgba(255, 255, 255, 0.09)' }, border: { display: false },
            ticks: { color: '#aeb4c0', precision: 0, callback: (v) => brl0.format(Number(v)) } },
        },
      },
    })
    chart.current = c
    return () => { c.destroy(); chart.current = null }
  }, [])

  useEffect(() => {
    const c = chart.current
    if (!c) return
    const { income, expense, progress } = series(projection)
    c.data.datasets[0].data = income
    c.data.datasets[1].data = expense
    c.data.datasets[2].data = progress
    c.update()
  }, [projection])

  return (
    <section className="cash-flow" aria-labelledby="cash-flow-title">
      <header className="cash-flow__header">
        <h2 id="cash-flow-title">Fluxo de Caixa (Entradas vs. Saídas)</h2>
        <div className="cash-flow__legend" aria-label="Legenda do gráfico">
          <span><i className="cash-flow__marker cash-flow__marker--income" />Entradas</span>
          <span><i className="cash-flow__marker cash-flow__marker--expense" />Saídas</span>
          <span><i className="cash-flow__marker cash-flow__marker--progress" />Progressão</span>
        </div>
      </header>
      <div className="cash-flow__chart">
        <canvas ref={canvas} role="img" aria-label="Gráfico mensal de entradas, saídas e progressão financeira" />
      </div>
    </section>
  )
}
