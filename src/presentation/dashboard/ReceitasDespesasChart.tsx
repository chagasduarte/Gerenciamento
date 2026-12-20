import { useEffect, useRef } from 'react'
import { ArcElement, Chart, PieController, Tooltip } from 'chart.js'
import { brl2, pct } from './format'

Chart.register(PieController, ArcElement, Tooltip)

interface Props {
  revenues: number
  expenses: number
  /** Soma das sobras de todos os meses anteriores. */
  previousSurplus: number
}

/** Pizza "Relação Receitas vs Despesas do Mês" (Chart.js, mesmas cores do original). */
export function ReceitasDespesasChart({ revenues, expenses, previousSurplus }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<Chart<'pie', number[], string>>(null)
  const revenuesRef = useRef(revenues)

  const monthlySurplus = revenues - expenses
  const accumulatedBalance = previousSurplus + monthlySurplus
  const commitment = revenues <= 0 ? (expenses > 0 ? 100 : 0) : (expenses / revenues) * 100

  useEffect(() => {
    if (!canvas.current) return
    const c = new Chart<'pie', number[], string>(canvas.current, {
      type: 'pie',
      data: {
        labels: ['Despesas', 'Sobra deste mês'],
        datasets: [{ data: [0, 0], backgroundColor: ['#4b9da3', '#83bd78'], borderWidth: 0, hoverOffset: 4 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        rotation: -0.5 * Math.PI,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const total = Math.max(1, revenuesRef.current)
                return `${ctx.label}: ${brl2.format(ctx.parsed)} (${((ctx.parsed / total) * 100).toFixed(2)}%)`
              },
            },
          },
        },
      },
    })
    chart.current = c
    return () => { c.destroy(); chart.current = null }
  }, [])

  useEffect(() => {
    revenuesRef.current = revenues
    const c = chart.current
    if (!c) return
    c.data.datasets[0].data = [Math.max(0, expenses), Math.max(0, monthlySurplus)]
    c.update()
  }, [revenues, expenses, monthlySurplus])

  return (
    <section className="monthly-balance" aria-labelledby="monthly-balance-title">
      <header><h2 id="monthly-balance-title">Relação Receitas vs Despesas do Mês</h2></header>

      <div className="monthly-balance__overview">
        <div className="monthly-balance__summary monthly-balance__summary--surplus">
          <strong>{brl2.format(monthlySurplus)}</strong>
          <span>Sobra deste mês</span>
        </div>
        <div className="monthly-balance__chart">
          <canvas ref={canvas} role="img" aria-label="Gráfico de pizza comparando despesas e sobra deste mês" />
          <div className="monthly-balance__commitment">
            <strong>{pct.format(commitment)}%</strong>
            <span>Comprometido</span>
          </div>
        </div>
        <div className="monthly-balance__summary monthly-balance__summary--expenses">
          <strong>{brl2.format(expenses)}</strong>
          <span>Despesas</span>
        </div>
      </div>

      <p className="monthly-balance__previous">
        <span aria-hidden="true">✓</span>
        <strong>{brl2.format(previousSurplus)}</strong>
        <span>Sobras de meses anteriores</span>
      </p>

      <footer className="monthly-balance__footer">
        <span>+</span>
        <strong>{brl2.format(monthlySurplus)}</strong>
        <span>(este mês) =</span>
        <strong>{brl2.format(accumulatedBalance)}</strong>
        <span>em Caixa</span>
      </footer>
    </section>
  )
}
