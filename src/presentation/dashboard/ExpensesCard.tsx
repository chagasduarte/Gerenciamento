import type { ExpenseItem } from '../../domain/dashboard'
import { brl2 } from './format'

const dateBr = (iso: string) => iso.split('-').reverse().join('/')

/** "Despesas e Obrigações do Mês": os 10 lançamentos de saída mais recentes do período. */
export function ExpensesCard({ items, period, loading, unavailable }: { items: ExpenseItem[]; period: string; loading: boolean; unavailable?: boolean }) {
  const rows = items.slice(0, 10)
  return (
    <section className="expenses-card panel" aria-labelledby="expenses-card-title">
      <header className="panel__header">
        <div>
          <h2 id="expenses-card-title" className="panel__title">Despesas e Obrigações do Mês</h2>
          <p className="panel__subtitle">10 lançamentos mais recentes de saídas e obrigações para {period}</p>
        </div>
      </header>

      {rows.length === 0 ? (
        <p className="panel__empty">
          {loading ? 'Carregando despesas...' : unavailable ? 'Despesas indisponíveis.' : 'Nenhuma despesa registrada para este período.'}
        </p>
      ) : (
        <div className="expenses-card__table-wrap">
          <table className="expenses-table" role="table">
            <thead>
              <tr role="row">
                <th role="columnheader">Data</th><th role="columnheader">Descrição</th><th role="columnheader">Origem</th><th role="columnheader">Categoria</th><th role="columnheader">Status</th>
                <th role="columnheader" className="right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} role="row">
                  <td role="cell" className="date-cell">{dateBr(item.date)}</td>
                  <td role="cell" className="desc-cell">
                    <strong>{item.description}</strong>
                    {item.installmentTotal && item.installmentTotal > 1 && (
                      <span className="installment-pill">{item.installmentNumber}/{item.installmentTotal}</span>
                    )}
                  </td>
                  <td role="cell" className="origin-cell">
                    <span className={`origin-badge origin-badge--${item.origin === 'Card' ? 'card' : 'account'}`}>
                      {item.originLabel}
                    </span>
                  </td>
                  <td role="cell" className="category-cell"><span className="category-badge">{item.category ?? 'Geral'}</span></td>
                  <td role="cell" className="status-cell">
                    <span className={`status-badge status-badge--${item.status === 'Paid' ? 'paid' : 'pending'}`}>
                      {item.status === 'Paid' ? 'Pago' : 'Pendente'}
                    </span>
                  </td>
                  <td role="cell" className="amount-cell right">− {brl2.format(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
