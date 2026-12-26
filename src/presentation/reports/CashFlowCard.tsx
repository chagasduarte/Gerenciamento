import { useEffect, useRef, useState } from 'react'
import {
  BarController, BarElement, CategoryScale, Chart, LinearScale, LineController, LineElement, PointElement, Tooltip,
} from 'chart.js'
import type { DashboardGateway } from '../../application/dashboardGateway'
import { MONTH_LABELS, type MonthProjection } from '../../domain/dashboard'
import { IonIcon } from '../components/IonIcon'
import { brl0, brl2 } from '../dashboard/format'
import { chartFont, token } from './chartTheme'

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

function FlowChart({ projection }: { projection: MonthProjection[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<Chart<'bar' | 'line', number[], string>>(null)

  useEffect(() => {
    if (!canvas.current) return
    const ticks = { color: token('--color-muted'), font: chartFont() }
    const bar = { borderRadius: 0, barPercentage: 0.82, categoryPercentage: 0.72 }
    const c = new Chart<'bar' | 'line', number[], string>(canvas.current, {
      type: 'bar',
      data: {
        labels: [...MONTH_LABELS],
        datasets: [
          { type: 'bar', label: 'Entradas', data: [], backgroundColor: token('--color-accent'), ...bar },
          { type: 'bar', label: 'Saídas', data: [], backgroundColor: token('--color-out'), ...bar },
          { type: 'line', label: 'Progressão', data: [], borderColor: token('--color-text-strong'), backgroundColor: token('--color-text-strong'),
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
              label: (ctx) => (ctx.parsed.y === null ? (ctx.dataset.label ?? 'Valor') : `${ctx.dataset.label ?? 'Valor'}: ${brl2.format(ctx.parsed.y)}`),
            },
          },
        },
        scales: {
          x: { grid: { display: false }, border: { color: token('--color-line-strong') },
            ticks: { ...ticks, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
          y: { beginAtZero: true, grid: { color: token('--color-line') }, border: { display: false },
            ticks: { ...ticks, precision: 0, callback: (v) => brl0.format(Number(v)) } },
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

  return <canvas ref={canvas} role="img" aria-label="Gráfico anual de entradas, saídas e progressão financeira por mês" />
}

/** "Fluxo de caixa anual": entradas, saídas e progressão mês a mês do ano do período em exibição. */
export function CashFlowCard({ gateway, year }: { gateway: DashboardGateway; year: number }) {
  const [reload, setReload] = useState(0)
  const key = `${year}|${reload}`
  // O resultado guarda a chave de origem: "carregando" é derivado e o gráfico anterior fica na tela até o novo chegar.
  const [result, setResult] = useState<{ key: string; data: MonthProjection[] | null; error: string | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.projection(year)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ key, data: null, error: e instanceof Error ? e.message : 'Não foi possível carregar o fluxo de caixa.' }))
    return () => { cancelled = true }
  }, [gateway, year, key])

  const loading = result?.key !== key
  const error = result?.key === key ? result.error : null
  const data = result?.data ?? null

  return (
    <section className="rep-card" aria-labelledby="flow-title" aria-busy={loading}>
      <header className="rep-card__header">
        <div>
          <h2 id="flow-title" className="rep-card__title">Fluxo de caixa anual</h2>
          <p className="rep-card__subtitle">Entradas vs. saídas em {year}</p>
        </div>
        <div className="rep-flow__legend" aria-label="Legenda do gráfico">
          <span><i className="rep-flow__marker rep-flow__marker--income" />Entradas</span>
          <span><i className="rep-flow__marker rep-flow__marker--expense" />Saídas</span>
          <span><i className="rep-flow__marker rep-flow__marker--progress" />Progressão</span>
        </div>
      </header>

      {error ? (
        <div className="rep-error" role="alert">
          <IonIcon name="alert-circle-outline" />
          <span>{error}</span>
          <button type="button" className="rep-link" onClick={() => setReload((n) => n + 1)}><IonIcon name="refresh-outline" /> Tentar novamente</button>
        </div>
      ) : (
        <div className={`rep-flow__chart${loading ? ' rep-flow__chart--loading' : ''}`}>
          {loading && <span className="rep-flow__wait" role="status"><span className="spinner" aria-hidden="true" />Carregando…</span>}
          <FlowChart projection={data ?? []} />
        </div>
      )}
    </section>
  )
}
