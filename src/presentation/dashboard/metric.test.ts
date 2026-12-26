import { describe, expect, it } from 'vitest'
import { isSettled } from './metric'

describe('isSettled', () => {
  it('é concluído quando o realizado é igual ao previsto', () => {
    expect(isSettled(200, 200)).toBe(true)
  })
  it('não é concluído enquanto falta ou passou do previsto', () => {
    expect(isSettled(150, 200)).toBe(false)
    expect(isSettled(200.01, 200)).toBe(false)
  })
  it('ignora diferença de ponto flutuante abaixo de um centavo', () => {
    expect(isSettled(0.1 + 0.2, 0.3)).toBe(true)
  })
  it('zero de zero também é concluído', () => {
    expect(isSettled(0, 0)).toBe(true)
  })
})
