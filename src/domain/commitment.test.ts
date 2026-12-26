import { describe, expect, it } from 'vitest'
import { commitmentOf } from './commitment'

describe('commitmentOf', () => {
  it('sem receita e sem despesa: 0%', () => {
    expect(commitmentOf(0, 0)).toEqual({ percent: 0, filled: 0, over: false })
  })
  it('sem receita e com despesa: 100% e acima do limite', () => {
    expect(commitmentOf(0, 50)).toEqual({ percent: 100, filled: 100, over: true })
  })
  it('71,68% (números da demonstração)', () => {
    const c = commitmentOf(8500, 6093)
    expect(c.percent).toBeCloseTo(71.68, 2)
    expect(c.filled).toBe(c.percent)
    expect(c.over).toBe(false)
  })
  it('exatamente 100% não passa do limite', () => {
    expect(commitmentOf(8500, 8500)).toEqual({ percent: 100, filled: 100, over: false })
  })
  it('100,01%', () => {
    const c = commitmentOf(10000, 10001)
    expect(c.percent).toBeCloseTo(100.01, 6)
    expect(c.filled).toBe(100)
    expect(c.over).toBe(true)
  })
  it('250%: barra limitada a 100, percentual real preservado', () => {
    expect(commitmentOf(1000, 2500)).toEqual({ percent: 250, filled: 100, over: true })
  })
})
