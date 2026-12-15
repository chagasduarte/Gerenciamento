import { useEffect, useRef } from 'react'
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js'
import type { ReportKind } from '../../domain/report'
import { brl2 } from '../dashboard/format'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

const compact = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })

interface Props {
  labels: string[]
  values: number[]
  kind: ReportKind
  seriesName: string
  ariaLabel: string
}

const colors = (kind: ReportKind) =>
  kind === 'Expense' ? { solid: '#f87171', soft: 'rgba(248, 113, 113, 0.75)' } : { solid: '#4ade80', soft: 'rgba(74, 222, 128, 0.75)' }

/** Evolução no período: barras por dia (ou por mês em períodos longos). */
export function TimelineChart({ labels, values, kind, seriesName, ariaLabel }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<Chart<'bar', number[], string> | null>(null)
  const latest = useRef({ labels, values, kind, seriesName })

  useEffect(() => {
    latest.current = { labels, values, kind, seriesName }
    const c = chart.current
    if (!c) return
    const col = colors(kind)
    c.data.labels = labels
    c.data.datasets[0].data = values
    c.data.datasets[0].backgroundColor = col.soft
    c.data.datasets[0].hoverBackgroundColor = col.solid
    c.update()
  }, [labels, values, kind, seriesName])

  useEffect(() => {
    if (!canvas.current) return
    const { labels: l, values: v, kind: k } = latest.current
    const col = colors(k)
    const c = new Chart<'bar', number[], string>(canvas.current, {
      type: 'bar',
      data: { labels: l, datasets: [{ data: v, backgroundColor: col.soft, hoverBackgroundColor: col.solid, borderRadius: 4, barPercentage: 0.75, categoryPercentage: 0.9 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: { displayColors: false, callbacks: { label: (ctx) => ` ${latest.current.seriesName}: ${brl2.format(ctx.parsed.y ?? 0)}` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#8fa0b1', autoSkip: true, maxRotation: 0, autoSkipPadding: 8 } },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: 'rgba(255, 255, 255, 0.06)' },
            ticks: { color: '#8fa0b1', maxTicksLimit: 5, callback: (val) => compact.format(Number(val)) },
          },
        },
      },
    })
    chart.current = c
    return () => { c.destroy(); chart.current = null }
  }, [])

  return <canvas ref={canvas} role="img" aria-label={ariaLabel} />
}
