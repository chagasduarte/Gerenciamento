import { useEffect, useRef, useState } from 'react'

export const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** Eixo: valor inteiro abaixo de 10 mil, compacto a partir daí (um estilo por eixo). */
export function axisLabel(n: number, useCompact: boolean): string {
  return useCompact ? compact.format(n) : full.format(n)
}

/** Ticks "redondos" entre min e max (inclui 0 quando faz sentido). */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) return [min]
  const raw = (max - min) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag
  const start = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let v = start; v <= max + step * 0.999; v += step) ticks.push(Math.round(v * 100) / 100)
  return ticks
}

/** Largura atual do elemento (px), acompanhando redimensionamento. */
export function useElementWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}

/** De quantos em quantos rótulos do eixo X exibir, para não sobrepor texto em telas estreitas. */
export function labelStep(spacingPx: number): number {
  return spacingPx >= 30 ? 1 : spacingPx >= 15 ? 2 : 3
}
