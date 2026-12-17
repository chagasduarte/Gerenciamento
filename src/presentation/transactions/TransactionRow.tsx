import type { Transaction } from '../../domain/transaction'
import { brl2 } from '../dashboard/format'
import { IonIcon } from '../components/IonIcon'

interface Props {
  tx: Transaction
  onOpen(): void
  onSettle(): void
  onEdit(): void
  onDelete(): void
  onSkip(): void
  onMore(): void
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function TransactionRow({ tx, onOpen, onSettle, onEdit, onDelete, onSkip, onMore }: Props) {
  const income = tx.type === 'Income'
  const pending = tx.status === 'Pending'
  const [, m, d] = tx.date.split('-')
  const statusLabel = pending ? 'Pendente' : income ? 'Recebido' : 'Pago'
  const clickable = !tx.isReadOnly
  const stop = (fn: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); fn() }
  const installment = tx.installmentNumber && tx.installmentTotal && tx.installmentTotal > 1
    ? ` (${tx.installmentNumber}/${tx.installmentTotal})` : ''

  return (
    <article
      className={`transaction${clickable ? ' transaction--card' : ''}`}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={clickable ? `${tx.description} — editar lançamento` : undefined}
      onClick={clickable ? onOpen : undefined}
      onKeyDown={clickable ? (e) => {
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen() }
      } : undefined}
    >
      <div className="transaction__date">
        <strong>{d}</strong>
        <span>{MONTHS[Number(m) - 1]}</span>
      </div>
      <div className="transaction__details">
        <strong>{tx.description}{installment}</strong>
        <div className="transaction__meta">
          <span>{tx.category ?? 'Geral'}</span>
          {!tx.cardId && tx.isRecurring && (
            <span className="transaction__origin-badge"><IonIcon name="repeat-outline" /> Recorrente</span>
          )}
          {tx.cardId && (
            <span className="transaction__card-badge">
              <IonIcon name="card-outline" /> {tx.cardName ?? 'Cartão'}
            </span>
          )}
        </div>
      </div>
      <span className={`transaction__type transaction__type--${income ? 'income' : 'expense'}`}>{income ? 'Entrada' : 'Saída'}</span>
      <strong className={`transaction__amount transaction__amount--${income ? 'income' : 'expense'}`}>
        {income ? '+' : '−'} {brl2.format(tx.amount)}
      </strong>
      <span className={`transaction__status${pending ? ' transaction__status--pending' : ''}`}>{statusLabel}</span>

      <div className="transaction__actions">
        {!tx.isReadOnly && (
          <>
            {pending && (
              <button type="button" className="transaction__action-btn" onClick={stop(onSettle)}
                aria-label={`${income ? 'Receber' : 'Pagar'} ${tx.description}`}>
                <IonIcon name="checkmark-circle-outline" /><span>{income ? 'Receber' : 'Pagar'}</span>
              </button>
            )}
            {pending && tx.isRecurring && (
              <button type="button" className="transaction__icon-btn" onClick={stop(onSkip)} aria-label={`Pular ${tx.description} neste mês`} title="Pular este mês">
                <IonIcon name="play-skip-forward-outline" />
              </button>
            )}
            <button type="button" className="transaction__icon-btn" onClick={stop(onEdit)} aria-label={`Editar ${tx.description}`}>
              <IonIcon name="create-outline" />
            </button>
            <button type="button" className="transaction__icon-btn transaction__icon-btn--danger" onClick={stop(onDelete)}
              aria-label={`${tx.isRecurring ? 'Cancelar' : 'Excluir'} ${tx.description}`}>
              <IonIcon name="trash-outline" />
            </button>
            <button type="button" className="transaction__more-btn" onClick={stop(onMore)} aria-label={`Mais ações para ${tx.description}`}>
              <IonIcon name="ellipsis-vertical" />
            </button>
          </>
        )}
      </div>
    </article>
  )
}
