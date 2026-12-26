import { useEffect, useRef } from 'react'
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js'
import type { ReportKind } from '../../domain/report'
import { brl2 } from '../dashboard/format'
import { chartFont, token } from './chartTheme'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

const compact = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })

interface Props {
  labels: string[]
  values: number[]
  kind: ReportKind
  seriesName: string
  ariaLabel: string
}

const barColor = (kind: ReportKind) => token(kind === 'Expense' ? '--color-out' : '--color-accent')

/** Evolução no período: barras por dia (ou por mês em períodos longos). */
export function TimelineChart({ labels, values, kind, seriesName, ariaLabel }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<Chart<'bar', number[], string> | null>(null)
  const latest = useRef({ labels, values, kind, seriesName })

  useEffect(() => {
    latest.current = { labels, values, kind, seriesName }
    const c = chart.current
    if (!c) return
    c.data.labels = labels
    c.data.datasets[0].data = values
    c.data.datasets[0].backgroundColor = barColor(kind)
    c.data.datasets[0].hoverBackgroundColor = token('--color-text-strong')
    c.update()
  }, [labels, values, kind, seriesName])

  useEffect(() => {
    if (!canvas.current) return
    const { labels: l, values: v, kind: k } = latest.current
    const ticks = { color: token('--color-muted'), font: chartFont() }
    const c = new Chart<'bar', number[], string>(canvas.current, {
      type: 'bar',
      data: { labels: l, datasets: [{ data: v, backgroundColor: barColor(k), hoverBackgroundColor: token('--color-text-strong'), borderRadius: 0, barPercentage: 0.75, categoryPercentage: 0.9 }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: { displayColors: false, callbacks: { label: (ctx) => ` ${latest.current.seriesName}: ${brl2.format(ctx.parsed.y ?? 0)}` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { ...ticks, autoSkip: true, maxRotation: 0, autoSkipPadding: 8 } },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: token('--color-line') },
            ticks: { ...ticks, maxTicksLimit: 5, callback: (val) => compact.format(Number(val)) },
          },
        },
      },
    })
    chart.current = c
    return () => { c.destroy(); chart.current = null }
  }, [])

  return <canvas ref={canvas} role="img" aria-label={ariaLabel} />
}
