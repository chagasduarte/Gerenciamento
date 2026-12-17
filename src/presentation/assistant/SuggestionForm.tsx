import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Card } from '../../domain/card'
import type { Category } from '../../domain/category'
import { matchCategory, type SuggestedTransaction } from '../../domain/assistant'
import type { CreateTransactionInput, TransactionStatus, TransactionType } from '../../domain/transaction'
import { IonIcon } from '../components/IonIcon'
import { brl2 } from '../dashboard/format'

type State = 'pending' | 'saving' | 'saved' | 'discarded'

interface Props {
  suggestion: SuggestedTransaction
  categories: Category[]
  cards: Card[]
  onSave(input: CreateTransactionInput): Promise<void>
}

/** Sugestão editável: só vira lançamento quando o usuário confirma. */
export function SuggestionForm({ suggestion, categories, cards, onSave }: Props) {
  const uid = useId()
  const [type, setType] = useState<TransactionType>(suggestion.type)
  const [description, setDescription] = useState(suggestion.description)
  const [amount, setAmount] = useState(suggestion.amount.toFixed(2))
  const [date, setDate] = useState(suggestion.date)
  const [categoryId, setCategoryId] = useState<string | null>(() => matchCategory(categories, suggestion.category, suggestion.type))
  const [status, setStatus] = useState<TransactionStatus>('Paid')
  const [isCard, setIsCard] = useState(suggestion.type === 'Expense' && suggestion.isCard)
  const [cardId, setCardId] = useState<string | null>(cards.length === 1 && suggestion.isCard ? cards[0].id : null)
  const [state, setState] = useState<State>('pending')
  const [error, setError] = useState<string | null>(null)

  const expense = type === 'Expense'
  const options = categories.filter((c) => c.type === type)
  // A categoria escolhida pode não valer para o tipo atual (a pessoa trocou Despesa/Receita).
  const effectiveCategory = options.some((c) => c.id === categoryId) ? categoryId : null
  const locked = state !== 'pending' && state !== 'saving'
  const value = Number(amount)
  const valid = description.trim().length > 0 && value >= 0.01 && !!date

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (state !== 'pending' || !valid) return
    if (expense && isCard && !cardId) { setError('Escolha o cartão da compra.'); return }
    setState('saving')
    setError(null)
    try {
      await onSave({
        type, description: description.trim(), amount: value, date,
        // Compra no cartão fica pendente até a fatura ser paga.
        status: expense && isCard ? 'Pending' : status,
        categoryId: effectiveCategory, subcategoryId: null,
        cardId: expense && isCard ? cardId : null,
        installments: null, installmentAmount: null,
      })
      setState('saved')
    } catch (err) {
      setState('pending')
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o lançamento.')
    }
  }

  return (
    <form className="suggestion" onSubmit={(e) => void submit(e)} aria-label="Sugestão de lançamento" noValidate>
      <fieldset className="suggestion__type" disabled={locked || state === 'saving'}>
        <legend className="sr-only">Tipo</legend>
        <label className={expense ? 'active' : ''}>
          <input type="radio" name={`${uid}-type`} checked={expense} onChange={() => { setType('Expense') }} /> Despesa
        </label>
        <label className={!expense ? 'active' : ''}>
          <input type="radio" name={`${uid}-type`} checked={!expense} onChange={() => { setType('Income'); setIsCard(false) }} /> Receita
        </label>
      </fieldset>

      <fieldset className="suggestion__fields" disabled={locked || state === 'saving'}>
        <div className="sg-group">
          <label htmlFor={`${uid}-desc`}>Descrição</label>
          <input id={`${uid}-desc`} value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="sg-row">
          <div className="sg-group">
            <label htmlFor={`${uid}-amount`}>Valor (R$)</label>
            <input id={`${uid}-amount`} type="number" inputMode="decimal" min="0.01" step="0.01" value={amount}
              aria-invalid={value < 0.01} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="sg-group">
            <label htmlFor={`${uid}-date`}>Data</label>
            <input id={`${uid}-date`} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="sg-group">
          <label htmlFor={`${uid}-cat`}>Categoria</label>
          <select id={`${uid}-cat`} value={effectiveCategory ?? ''} onChange={(e) => setCategoryId(e.target.value || null)}>
            <option value="">Sem categoria</option>
            {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {suggestion.category && effectiveCategory === null && (
            <small className="sg-hint">Sugerida: "{suggestion.category}" (não encontrada nas suas categorias).</small>
          )}
        </div>
        <div className="sg-row">
          {!(expense && isCard) && (
            <div className="sg-group">
              <label htmlFor={`${uid}-status`}>Situação</label>
              <select id={`${uid}-status`} value={status} onChange={(e) => setStatus(e.target.value as TransactionStatus)}>
                <option value="Paid">{expense ? 'Pago' : 'Recebido'}</option>
                <option value="Pending">Pendente</option>
              </select>
            </div>
          )}
          {expense && (
            <div className="sg-group sg-group--check">
              <label><input type="checkbox" checked={isCard} onChange={(e) => setIsCard(e.target.checked)} /> Compra no cartão</label>
            </div>
          )}
        </div>
        {expense && isCard && (
          <div className="sg-group">
            <label htmlFor={`${uid}-card`}>Cartão</label>
            <select id={`${uid}-card`} value={cardId ?? ''} onChange={(e) => setCardId(e.target.value || null)}>
              <option value="" disabled>Selecione</option>
              {cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
      </fieldset>

      {error && <p className="sg-error" role="alert">{error}</p>}

      {state === 'saved' && (
        <p className="suggestion__ok" role="status">
          <IonIcon name="checkmark-circle-outline" /> Lançamento de {brl2.format(value)} salvo. <Link to="/lancamentos">Ver em Lançamentos</Link>
        </p>
      )}
      {state === 'discarded' && <p className="suggestion__discarded">Sugestão descartada.</p>}
      {(state === 'pending' || state === 'saving') && (
        <div className="suggestion__actions">
          <button type="button" className="sg-btn sg-btn--outline" disabled={state === 'saving'} onClick={() => setState('discarded')}>Descartar</button>
          <button type="submit" className="sg-btn" disabled={state === 'saving' || !valid}>
            {state === 'saving' ? 'Salvando...' : 'Salvar lançamento'}
          </button>
        </div>
      )}
    </form>
  )
}
