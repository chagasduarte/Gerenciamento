import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ReceitasDespesasChart } from './ReceitasDespesasChart'

const render = (revenues: number, expenses: number) =>
  renderToStaticMarkup(<ReceitasDespesasChart revenues={revenues} expenses={expenses} previousSurplus={0} />)

describe('ReceitasDespesasChart', () => {
  it('acima de 100%: mostra o percentual real, barra cheia e estado de alerta', () => {
    const html = render(1000, 2500)
    expect(html).toContain('monthly-balance--over')
    expect(html).toContain('250,00%')
    expect(html).toContain('aria-valuenow="100"')
    expect(html).toContain('aria-valuetext="250,00%"')
    expect(html).toContain('width:100%')
  })
  it('até 100%: sem estado de alerta', () => {
    expect(render(1000, 1000)).not.toContain('monthly-balance--over')
  })
  it('sobra negativa aparece marcada', () => {
    expect(render(1000, 1500)).toMatch(/Sobra deste mês<\/dt><dd class="is-negative">-R\$\s500,00/)
  })
})
