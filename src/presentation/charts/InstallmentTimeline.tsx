import { MONTH_LABELS, type InstallmentPlan } from '../../domain/dashboard'
import { brl } from './chartUtils'

/** Calendário de parcelamentos: uma linha por compra, uma coluna por mês. Parcela paga = cheia; pendente = contorno. */
export function InstallmentTimeline({ plans, year }: { plans: InstallmentPlan[]; year: number }) {
  return (
    <section className="chart-card">
      <header>
        <h2>Calendário de Parcelamentos</h2>
        <p>Acompanhe a duração e o término de suas compras parceladas em {year}.</p>
      </header>

      {plans.length === 0 ? (
        <div className="empty">Nenhuma compra parcelada com parcelas neste ano.</div>
      ) : (
        <>
          <ul className="legend" aria-label="Legenda">
            <li><span className="legend__key legend__key--paid" aria-hidden="true" />Parcela paga</li>
            <li><span className="legend__key legend__key--pending" aria-hidden="true" />Parcela pendente</li>
          </ul>
          <div className="table-scroll">
            <table className="timeline">
              <thead>
                <tr>
                  <th scope="col" className="timeline__desc">Descrição</th>
                  {MONTH_LABELS.map((m) => <th key={m} scope="col">{m}</th>)}
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => (
                  <tr key={plan.groupId}>
                    <th scope="row" className="timeline__desc">
                      <span className="timeline__name">{plan.description}</span>
                      <span className="timeline__badge">{plan.totalInstallments}x</span>
                    </th>
                    {MONTH_LABELS.map((m, i) => {
                      const payments = plan.payments.filter((p) => p.month === i + 1)
                      return (
                        <td key={m}>
                          {payments.map((p) => (
                            <div
                              key={p.number}
                              className={`timeline__bar${p.paid ? ' timeline__bar--paid' : ''}`}
                              title={`${plan.description} - parcela ${p.number}/${plan.totalInstallments}: ${p.paid ? 'paga' : 'pendente'}`}
                            >
                              {brl.format(p.amount)}
                              <span className="sr-only"> — parcela {p.number} de {plan.totalInstallments}, {p.paid ? 'paga' : 'pendente'}</span>
                            </div>
                          ))}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}
