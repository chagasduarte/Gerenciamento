import type { ExpenseItem } from '../../domain/dashboard'
import { brl2 } from './format'

const dateBr = (iso: string) => iso.split('-').reverse().join('/')

/** "Despesas e Obrigações do Mês": os 10 lançamentos de saída mais recentes do período. */
export function ExpensesCard({ items, period, loading }: { items: ExpenseItem[]; period: string; loading: boolean }) {
  const rows = items.slice(0, 10)
  return (
    <section className="expenses-card" aria-labelledby="expenses-card-title">
      <header className="expenses-card__header">
        <div className="expenses-card__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 0V6a2 2 0 0 1 2-2h12M16 13.5h2" />
          </svg>
        </div>
        <div>
          <h2 id="expenses-card-title">Despesas e Obrigações do Mês</h2>
          <p>10 lançamentos mais recentes de saídas e obrigações para {period}</p>
        </div>
      </header>

      {rows.length === 0 ? (
        <div className="expenses-card__empty">
          <span>{loading ? 'Carregando despesas...' : 'Nenhuma despesa registrada para este período.'}</span>
        </div>
      ) : (
        <div className="expenses-card__table-wrap">
          <table className="expenses-table">
            <thead>
              <tr>
                <th>Data</th><th>Descrição</th><th>Origem</th><th>Categoria</th><th>Status</th>
                <th className="right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id}>
                  <td className="date-cell">{dateBr(item.date)}</td>
                  <td className="desc-cell">
                    <strong>{item.description}</strong>
                    {item.installmentTotal && item.installmentTotal > 1 && (
                      <span className="installment-pill">{item.installmentNumber}/{item.installmentTotal}</span>
                    )}
                  </td>
                  <td>
                    <span className={`origin-badge origin-badge--${item.origin === 'Card' ? 'card' : 'account'}`}>
                      {item.originLabel}
                    </span>
                  </td>
                  <td><span className="category-badge">{item.category ?? 'Geral'}</span></td>
                  <td>
                    <span className={`status-badge status-badge--${item.status === 'Paid' ? 'paid' : 'pending'}`}>
                      {item.status === 'Paid' ? 'Pago' : 'Pendente'}
                    </span>
                  </td>
                  <td className="amount-cell right">− {brl2.format(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
