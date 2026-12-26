import { describe, expect, it } from 'vitest'
import { axisScale } from './scale'

describe('axisScale', () => {
  it('sem valores não há régua', () => {
    expect(axisScale(0)).toEqual({ max: 0, ticks: [] })
  })
  it('marcas redondas', () => {
    expect(axisScale(3155.3).ticks).toEqual([0, 1000, 2000, 3000, 4000])
  })
  it('sempre 4 ou 5 marcas, cobrindo o maior valor', () => {
    for (const v of [0.03, 1, 7, 99, 100, 101, 4100, 12500, 987654.32]) {
      const { max, ticks } = axisScale(v)
      expect(ticks.length).toBeGreaterThanOrEqual(4)
      expect(ticks.length).toBeLessThanOrEqual(5)
      expect(max).toBeGreaterThanOrEqual(v)
    }
  })
})
