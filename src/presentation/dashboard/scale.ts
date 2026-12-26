/** Escala de um eixo que começa em zero: de 4 a 5 marcas em passos redondos, com o fim em cima ou acima do maior valor. */
export function axisScale(largest: number): { max: number; ticks: number[] } {
  if (!(largest > 0)) return { max: 0, ticks: [] }
  const rough = largest / 4
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough)!
  const intervals = Math.max(3, Math.ceil(largest / step))
  return { max: step * intervals, ticks: Array.from({ length: intervals + 1 }, (_, i) => step * i) }
}
