import { useEffect, useRef } from 'react'
import { ArcElement, Chart, DoughnutController, Tooltip } from 'chart.js'
import { COLOR_OTHERS } from '../../domain/report'
import { brl2 } from '../dashboard/format'
import { token } from './chartTheme'

Chart.register(DoughnutController, ArcElement, Tooltip)

export interface Slice { key: string; name: string; total: number; color: string }

interface Props {
  slices: Slice[]
  total: number
  ariaLabel: string
  onSelect(key: string): void
}

/** Rosca de categorias (clicar numa fatia filtra, como a lista ao lado). */
export function DoughnutChart({ slices, total, ariaLabel, onSelect }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const chart = useRef<Chart<'doughnut', number[], string> | null>(null)
  // Dados atuais em refs: o gráfico é criado uma vez e os callbacks sempre leem o estado mais recente.
  const latest = useRef({ slices, total, onSelect })

  useEffect(() => {
    latest.current = { slices, total, onSelect }
    const c = chart.current
    if (!c) return
    c.data.labels = slices.map((s) => s.name)
    c.data.datasets[0].data = slices.map((s) => s.total)
    c.data.datasets[0].backgroundColor = slices.map((s) => s.color)
    c.update()
  }, [slices, total, onSelect])

  useEffect(() => {
    if (!canvas.current) return
    const { slices: s } = latest.current
    const c = new Chart<'doughnut', number[], string>(canvas.current, {
      type: 'doughnut',
      data: {
        labels: s.map((x) => x.name),
        datasets: [{ data: s.map((x) => x.total), backgroundColor: s.map((x) => x.color), borderWidth: 2, borderColor: token('--color-bg'), hoverOffset: 6 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        onClick: (_e, elements) => {
          const slice = latest.current.slices[elements[0]?.index ?? -1]
          if (slice && slice.color !== COLOR_OTHERS) latest.current.onSelect(slice.key)
        },
        onHover: (e, elements) => {
          const target = e.native?.target as HTMLElement | undefined
          if (target) target.style.cursor = elements.length ? 'pointer' : 'default'
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const t = latest.current.total
                return ` ${brl2.format(ctx.parsed)} (${t > 0 ? ((ctx.parsed / t) * 100).toFixed(1) : '0'}%)`
              },
            },
          },
        },
      },
    })
    chart.current = c
    return () => { c.destroy(); chart.current = null }
  }, [])

  return <canvas ref={canvas} role="img" aria-label={ariaLabel} />
}
