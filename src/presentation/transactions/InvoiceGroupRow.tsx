import { useNavigate } from 'react-router-dom'
import type { InvoiceGroup } from '../../domain/transaction'
import { brl2 } from '../dashboard/format'
import { IonIcon } from '../components/IonIcon'

/** Linha única com todas as compras do cartão no mês. Abre a fatura detalhada na página de cartões. */
export function InvoiceGroupRow({ group }: { group: InvoiceGroup }) {
  const navigate = useNavigate()
  const open = () => navigate(`/cartoes/${group.cardId}`)
  const paid = group.pending === 0
  const purchases = `${group.count} compra${group.count === 1 ? '' : 's'}`

  return (
    <article className="transaction transaction--card" role="link" tabIndex={0}
      aria-label={`Fatura ${group.cardName}, ${purchases}, ${brl2.format(group.total)} — abrir fatura detalhada`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() }
      }}>
      <div className="transaction__date"><IonIcon name="card-outline" /></div>
      <div className="transaction__details">
        <strong>Fatura {group.cardName}</strong>
        <div className="transaction__meta">
          <span>{purchases}{group.pending > 0 && ` · ${group.pending} pendente${group.pending === 1 ? '' : 's'}`}</span>
        </div>
      </div>
      <span className="transaction__type transaction__type--expense">Saída</span>
      <strong className="transaction__amount transaction__amount--expense">− {brl2.format(group.total)}</strong>
      <span className={`transaction__status${paid ? '' : ' transaction__status--pending'}`}>{paid ? 'Paga' : 'Pendente'}</span>
      <div className="transaction__actions transaction__actions--static"><IonIcon name="chevron-forward-outline" /></div>
    </article>
  )
}
