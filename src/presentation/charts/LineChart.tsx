import { useState } from 'react'
import { axisLabel, brl, labelStep, niceTicks, useElementWidth } from './chartUtils'

export interface LineSeries {
  name: string
  color: string
  values: number[]
}

const WIDE = 520 // abaixo disso: sem rótulos de fim de linha (os valores ficam no tooltip e na tabela)
const M = { top: 14, right: 96, bottom: 26, left: 52 }
const LABEL_MIN_GAP = 16 // rótulos finais mais próximos que isso colidem: o de baixo fica só no tooltip/tabela
const HEIGHT = 260

/** Linhas de 2px, marcadores de 8px com anel, cursor que acha o mês e um tooltip com todas as séries. */
export function LineChart({ labels, series, ariaLabel }: { labels: string[]; series: LineSeries[]; ariaLabel: string }) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)

  const all = series.flatMap((s) => s.values)
  const lo = Math.min(0, ...all)
  const hi = Math.max(0, ...all)
  const ticks = niceTicks(lo, hi === lo ? lo + 1 : hi)
  const yMin = ticks[0]
  const yMax = ticks[ticks.length - 1]
  const useCompact = Math.max(Math.abs(yMin), Math.abs(yMax)) >= 10000

  const narrow = width < WIDE
  const right = narrow ? 16 : M.right
  const innerW = Math.max(0, width - M.left - right)
  const innerH = HEIGHT - M.top - M.bottom
  const x = (i: number) => M.left + (labels.length === 1 ? innerW / 2 : (i * innerW) / (labels.length - 1))
  const y = (v: number) => M.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH

  function indexFromPointer(clientX: number, el: Element) {
    const rect = el.getBoundingClientRect()
    const rel = clientX - rect.left - M.left
    return Math.max(0, Math.min(labels.length - 1, Math.round((rel / (innerW || 1)) * (labels.length - 1))))
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowRight') setActive((a) => Math.min(labels.length - 1, (a ?? -1) + 1))
    else if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? labels.length) - 1))
    else if (e.key === 'Escape') setActive(null)
    else return
    e.preventDefault()
  }

  // Rótulos de fim de linha na margem direita, sem empilhar: os que colidem são omitidos.
  const lastIdx = labels.length - 1
  const endLabels = narrow ? [] : series
    .map((s) => ({ s, y: y(s.values[lastIdx]) }))
    .sort((a, b) => a.y - b.y)
    .reduce<{ s: LineSeries; y: number }[]>((kept, e) => (kept.length && e.y - kept[kept.length - 1].y < LABEL_MIN_GAP ? kept : [...kept, e]), [])

  const tipLeft = active === null ? 0 : Math.min(Math.max(x(active) - 80, 4), Math.max(4, width - 164))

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
          onFocus={() => setActive((a) => a ?? labels.length - 1)}
          onBlur={() => setActive(null)}
          onPointerDown={(e) => setActive(indexFromPointer(e.clientX, e.currentTarget))}
          onPointerMove={(e) => setActive(indexFromPointer(e.clientX, e.currentTarget))}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - right} y1={y(t)} y2={y(t)} className="grid" />
              <text x={M.left - 8} y={y(t)} className="tick" textAnchor="end" dominantBaseline="middle">{axisLabel(t, useCompact)}</text>
            </g>
          ))}
          {labels.map((l, i) => i % labelStep(innerW / (labels.length - 1)) === 0 && (
            <text key={l} x={x(i)} y={HEIGHT - 8} className="tick" textAnchor="middle">{l}</text>
          ))}

          {active !== null && <line x1={x(active)} x2={x(active)} y1={M.top} y2={M.top + innerH} className="crosshair" />}

          {endLabels.map(({ s, y: ey }) => (
            <text key={s.name} x={x(lastIdx) + 10} y={ey} className="end-label" dominantBaseline="middle">
              {brl.format(s.values[lastIdx])}
            </text>
          ))}

          {series.map((s) => (
            <g key={s.name}>
              <polyline
                fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
                points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
              />
              {/* Marcador só no mês ativo e no último ponto (rótulo seletivo: o valor final). */}
              {[s.values.length - 1, ...(active !== null && active !== s.values.length - 1 ? [active] : [])].map((i) => (
                <circle key={i} cx={x(i)} cy={y(s.values[i])} r={4} fill={s.color} className="dot" />
              ))}
            </g>
          ))}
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
