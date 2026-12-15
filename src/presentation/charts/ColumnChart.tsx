import { useState } from 'react'
import { axisLabel, brl, labelStep, niceTicks, useElementWidth } from './chartUtils'

export interface ColumnSeries {
  name: string
  color: string
  values: number[]
}

const M = { top: 12, right: 12, bottom: 26, left: 52 }
const HEIGHT = 260
const MAX_BAR = 24 // espessura máxima (o resto da faixa é ar)
const GAP = 2 // vão da cor da superfície entre colunas vizinhas
const R = 4 // canto arredondado só na ponta dos dados

function topRounded(x: number, y: number, w: number, h: number) {
  const r = Math.min(R, h, w / 2)
  return `M${x},${y + h}L${x},${y + r}Q${x},${y} ${x + r},${y}L${x + w - r},${y}Q${x + w},${y} ${x + w},${y + r}L${x + w},${y + h}Z`
}

/** Colunas agrupadas por mês; a faixa do mês é o alvo do hover (maior que a coluna) e mostra todas as séries. */
export function ColumnChart({ labels, series, ariaLabel }: { labels: string[]; series: ColumnSeries[]; ariaLabel: string }) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const max = Math.max(1, ...series.flatMap((s) => s.values))
  const ticks = niceTicks(0, max)
  const yMax = ticks[ticks.length - 1]
  const useCompact = yMax >= 10000

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = HEIGHT - M.top - M.bottom
  const band = innerW / labels.length
  const barW = Math.max(3, Math.min(MAX_BAR, (band - 6 - GAP * (series.length - 1)) / series.length))
  const groupW = barW * series.length + GAP * (series.length - 1)
  const y = (v: number) => M.top + innerH - (v / yMax) * innerH

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowRight') setActive((a) => Math.min(labels.length - 1, (a ?? -1) + 1))
    else if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? labels.length) - 1))
    else if (e.key === 'Escape') setActive(null)
    else return
    e.preventDefault()
  }

  const tipLeft = active === null ? 0 : Math.min(Math.max(M.left + band * (active + 0.5) - 80, 4), Math.max(4, width - 164))

  return (
    <div className="chart" ref={ref} style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          onKeyDown={onKey}
          onFocus={() => setActive((a) => a ?? 0)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} className="grid" />
              <text x={M.left - 8} y={y(t)} className="tick" textAnchor="end" dominantBaseline="middle">{axisLabel(t, useCompact)}</text>
            </g>
          ))}
          {labels.map((l, i) => i % labelStep(band) === 0 && (
            <text key={l} x={M.left + band * (i + 0.5)} y={HEIGHT - 8} className="tick" textAnchor="middle">{l}</text>
          ))}

          {labels.map((_, i) => {
            const gx = M.left + band * (i + 0.5) - groupW / 2
            return (
              <g key={i} className={active === i ? 'col-group col-group--active' : 'col-group'}>
                {/* Faixa inteira do mês como alvo de ponteiro */}
                <rect x={M.left + band * i} y={M.top} width={band} height={innerH} fill="transparent" onPointerDown={() => setActive(i)} onPointerMove={() => setActive(i)} />
                {series.map((s, k) => {
                  const h = (s.values[i] / yMax) * innerH
                  return h > 0 ? <path key={s.name} d={topRounded(gx + k * (barW + GAP), y(s.values[i]), barW, h)} fill={s.color} pointerEvents="none" /> : null
                })}
              </g>
            )
          })}
        </svg>
      )}
      {active !== null && width > 0 && (
        <div className="tooltip" style={{ left: tipLeft, top: 8 }} role="status">
          <div className="tooltip__title">{labels[active]}</div>
          {series.map((s) => (
            <div className="tooltip__row" key={s.name}>
              <span className="tooltip__key" style={{ background: s.color }} aria-hidden="true" />
              <strong>{brl.format(s.values[active])}</strong>
              <span>{s.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
