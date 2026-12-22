import { useEffect, useMemo, useRef, useState } from 'react'
import type { Card } from '../../domain/card'
import type { Category } from '../../domain/category'
import {
  installmentValue, todayIso, type CreateTransactionInput, type Transaction, type TransactionStatus, type TransactionType,
} from '../../domain/transaction'
import { IonIcon } from '../components/IonIcon'

interface Props {
  open: boolean
  editing: Transaction | null
  categories: Category[]
  cards: Card[]
  saving: boolean
  error: string | null
  onSave(input: CreateTransactionInput): void
  onClose(): void
}

export function TransactionFormModal(props: Props) {
  const { open, onClose } = props
  const ref = useDialog(open)
  return (
    <dialog ref={ref} className="tx-modal" aria-labelledby="modal-title" onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      {open && <Form {...props} />}
    </dialog>
  )
}

function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return ref
}

function Form({ editing, categories, cards, saving, error, onSave, onClose }: Props) {
  const [type, setType] = useState<TransactionType>(editing?.type ?? 'Expense')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [amount, setAmount] = useState(editing ? String(editing.amount) : '')
  const [date, setDate] = useState(editing?.date ?? todayIso())
  const [categoryId, setCategoryId] = useState<string | null>(editing?.categoryId ?? null)
  const [subcategoryId, setSubcategoryId] = useState<string | null>(editing?.subcategoryId ?? null)
  const [status, setStatus] = useState<TransactionStatus>(editing?.status ?? 'Paid')
  const [isCard, setIsCard] = useState(false)
  const [cardId, setCardId] = useState<string | null>(null)
  const [isInstallment, setIsInstallment] = useState(false)
  const [count, setCount] = useState('2')
  const [eachOverride, setEachOverride] = useState<string | null>(null)
  const [repeat, setRepeat] = useState<'NONE' | 'MENSAL'>('NONE')
  const [repeatEnd, setRepeatEnd] = useState('')
  const [updateMode, setUpdateMode] = useState<'single' | 'allfuture'>('single')
  // Dia do pagamento (só na edição de lançamento pago): começa no dia já registrado; pendente que vira pago, em hoje.
  const [today] = useState(() => todayIso())
  const initialPaidOn = editing?.status === 'Paid' ? (editing.settledOn ?? editing.date) : today
  const [paidOn, setPaidOn] = useState(initialPaidOn)

  const isIncome = type === 'Income'
  const available = useMemo(() => {
    const wanted = isIncome ? 'Income' : 'Expense'
    const filtered = categories.filter((c) => c.type === wanted)
    return filtered.length > 0 ? filtered : categories
  }, [categories, isIncome])

  // Sem categoria escolhida (ou de outro tipo), cai na primeira disponível, como no original.
  const effectiveCategoryId = available.some((c) => c.id === categoryId) ? categoryId : (available[0]?.id ?? null)
  const subcategories = categories.find((c) => c.id === effectiveCategoryId)?.subcategories ?? []
  const effectiveSubId = subcategories.some((s) => s.id === subcategoryId) ? subcategoryId : (subcategories[0]?.id ?? null)

  const total = Number(amount)
  const parts = Number(count)
  const calculated = installmentValue(total, parts)
  const each = eachOverride ?? (calculated > 0 ? String(calculated) : '')
  const monthly = !editing && repeat === 'MENSAL'
  const effectiveCardId = isCard && !monthly ? (cardId ?? cards[0]?.id ?? null) : null
  const showPaidOn = !!editing && !editing.isReadOnly && status === 'Paid' && !isCard && !isInstallment
  const paidOnInvalid = showPaidOn && (!paidOn || paidOn > today)
  const canSubmit = description.trim().length >= 2 && total > 0 && !!date && !paidOnInvalid && !saving

  function changeType(next: TransactionType) {
    setType(next)
    if (next === 'Income') { setIsCard(false); setIsInstallment(false); setStatus('Pending') }
    else if (!editing) setStatus('Paid')
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const installments = !editing && !isIncome && isInstallment && !monthly ? parts : null
    onSave({
      type, description: description.trim(), amount: total, date, status: monthly ? 'Pending' : status,
      categoryId: effectiveCategoryId, subcategoryId: effectiveSubId,
      cardId: !editing && !isIncome ? effectiveCardId : null,
      installments,
      installmentAmount: installments ? Number(each) || calculated : null,
      recurrence: monthly ? 'monthly' : null,
      recurrenceEnd: monthly && repeatEnd ? repeatEnd : null,
      updateMode: editing?.isRecurring ? updateMode : undefined,
      // Só envia o dia do pagamento quando mudou ou quando o lançamento acabou de virar pago; senão a API o mantém.
      settledOn: showPaidOn && (editing?.status !== 'Paid' || paidOn !== initialPaidOn) ? paidOn : undefined,
    })
  }

  const showAdvanced = isIncome === false && !editing && !monthly

  return (
    <>
      <header className="tx-modal__header">
        <div className="tx-modal__title-group">
          <IonIcon name={isIncome ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'}
            className={isIncome ? 'tx-modal__icon--income' : 'tx-modal__icon--expense'} />
          <div>
            <h2 id="modal-title">{editing ? 'Editar Lançamento' : 'Nova Transação'}</h2>
            <p>{editing ? 'Atualize os dados do lançamento selecionado' : 'Adicione receita, despesa à vista, parcelada ou recorrente'}</p>
          </div>
        </div>
        <button type="button" className="tx-modal__close" onClick={onClose} aria-label="Fechar modal">
          <IonIcon name="close-outline" />
        </button>
      </header>

      <div className="tx-modal__body">
        <div className="tx-modal__type-toggle" role="radiogroup" aria-label="Tipo de Transação">
          <button type="button" role="radio" aria-checked={!isIncome}
            className={`tx-modal__type-btn${!isIncome ? ' tx-modal__type-btn--expense' : ''}`} onClick={() => changeType('Expense')}>
            <IonIcon name="arrow-up-circle-outline" /><span>Saída (Despesa)</span>
          </button>
          <button type="button" role="radio" aria-checked={isIncome}
            className={`tx-modal__type-btn${isIncome ? ' tx-modal__type-btn--income' : ''}`} onClick={() => changeType('Income')}>
            <IonIcon name="arrow-down-circle-outline" /><span>Entrada (Receita)</span>
          </button>
        </div>

        {error && <div className="tx-modal__alert tx-modal__alert--error" role="alert">{error}</div>}

        <form className="tx-modal__form" onSubmit={submit}>
          <div className="tx-field">
            <label htmlFor="modal-tx-descricao">Descrição</label>
            <div className="tx-input">
              <IonIcon name="wallet-outline" />
              <input id="modal-tx-descricao" value={description} required maxLength={200} autoFocus
                placeholder="Ex: Supermercado, Salário, Internet" onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <div className="tx-row">
            <div className="tx-field">
              <label htmlFor="modal-tx-valor">Valor Total (R$)</label>
              <div className="tx-input">
                <span className="tx-prefix">R$</span>
                <input id="modal-tx-valor" type="number" step="0.01" min="0.01" required inputMode="decimal"
                  placeholder="0,00" value={amount} onChange={(e) => { setAmount(e.target.value); setEachOverride(null) }} />
              </div>
            </div>
            <div className="tx-field">
              <label htmlFor="modal-tx-data">{editing && status === 'Paid' ? 'Data programada' : 'Data'}</label>
              <div className="tx-input">
                <IonIcon name="calendar-outline" />
                <input id="modal-tx-data" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="tx-row">
            <div className="tx-field">
              <label htmlFor="modal-tx-categoria">Categoria</label>
              <div className="tx-input">
                <IonIcon name="pricetag-outline" />
                <select id="modal-tx-categoria" value={effectiveCategoryId ?? ''} onChange={(e) => { setCategoryId(e.target.value || null); setSubcategoryId(null) }}>
                  {available.length === 0 && <option value="">Sem categorias</option>}
                  {available.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="tx-field">
              <label htmlFor="modal-tx-subcategoria">Subcategoria</label>
              <div className="tx-input">
                <IonIcon name="pricetag-outline" />
                <select id="modal-tx-subcategoria" value={effectiveSubId ?? ''} onChange={(e) => setSubcategoryId(e.target.value || null)}>
                  {subcategories.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  {subcategories.length === 0 && <option value="">Padrão da Categoria</option>}
                </select>
              </div>
            </div>
          </div>

          <div className="tx-row">
            {!(isCard || isInstallment || monthly) && (
              <div className="tx-field">
                <label htmlFor="modal-tx-status">Situação</label>
                <div className="tx-input">
                  <IonIcon name="checkmark-circle-outline" />
                  <select id="modal-tx-status" value={status} onChange={(e) => setStatus(e.target.value as TransactionStatus)}>
                    <option value="Pending">{isIncome ? 'Pendente / A receber' : 'Pendente / A pagar'}</option>
                    <option value="Paid">{isIncome ? 'Recebido / Concluído' : 'Pago / Concluído'}</option>
                  </select>
                </div>
              </div>
            )}
            {!editing && (
              <div className="tx-field">
                <label htmlFor="modal-tx-recorrencia">Repetição</label>
                <div className="tx-input">
                  <IonIcon name="repeat-outline" />
                  <select id="modal-tx-recorrencia" value={repeat} onChange={(e) => setRepeat(e.target.value as 'NONE' | 'MENSAL')}>
                    <option value="NONE">Não repete</option>
                    <option value="MENSAL">Mensal (fixo)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {monthly && (
            <div className="tx-field">
              <label htmlFor="modal-tx-limite-recorrencia">Repetir até (opcional)</label>
              <div className="tx-input">
                <IonIcon name="calendar-outline" />
                <input id="modal-tx-limite-recorrencia" type="date" min={date} value={repeatEnd} onChange={(e) => setRepeatEnd(e.target.value)} />
              </div>
            </div>
          )}

          {showPaidOn && (
            <div className="tx-field">
              <label htmlFor="modal-tx-paid-on">{isIncome ? 'Data do recebimento' : 'Data do pagamento'}</label>
              <div className="tx-input">
                <IonIcon name="checkmark-circle-outline" />
                <input id="modal-tx-paid-on" type="date" required max={today} value={paidOn} aria-invalid={paidOnInvalid}
                  onChange={(e) => setPaidOn(e.target.value)} />
              </div>
              {paidOnInvalid && <small className="field-error">Informe o dia em que {isIncome ? 'recebeu' : 'pagou'} (não pode ser futuro).</small>}
            </div>
          )}

          {editing?.isRecurring && (
            <div className="tx-field">
              <label htmlFor="modal-tx-update-mode">Aplicar alteração em</label>
              <div className="tx-input">
                <IonIcon name="repeat-outline" />
                <select id="modal-tx-update-mode" value={updateMode} onChange={(e) => setUpdateMode(e.target.value as 'single' | 'allfuture')}>
                  <option value="single">Somente esta ocorrência</option>
                  <option value="allfuture">Esta e todas as próximas</option>
                </select>
              </div>
            </div>
          )}

          {showAdvanced && (
            <div className="tx-advanced">
              <label className="tx-check">
                <input type="checkbox" checked={isCard} onChange={(e) => setIsCard(e.target.checked)} />
                <span className="tx-check__title"><IonIcon name="card-outline" /> Pago com cartão de crédito</span>
              </label>
              {isCard && (
                <div className="tx-subfield">
                  <label htmlFor="modal-tx-cartao-select">Cartão de Crédito</label>
                  <div className="tx-input">
                    <IonIcon name="card-outline" />
                    <select id="modal-tx-cartao-select" value={effectiveCardId ?? ''} onChange={(e) => setCardId(e.target.value || null)}>
                      {cards.map((c) => <option key={c.id} value={c.id}>{c.name} (Fecha dia {c.invoiceDay})</option>)}
                      {cards.length === 0 && <option value="">Nenhum cartão cadastrado</option>}
                    </select>
                  </div>
                </div>
              )}

              <label className="tx-check">
                <input type="checkbox" checked={isInstallment} onChange={(e) => setIsInstallment(e.target.checked)} />
                <span className="tx-check__title"><IonIcon name="layers-outline" /> Compra parcelada</span>
              </label>
              {isInstallment && (
                <div className="tx-parcelas">
                  <div className="tx-row">
                    <div className="tx-field">
                      <label htmlFor="modal-tx-qtd-parcelas">Nº de Parcelas</label>
                      <div className="tx-input">
                        <input id="modal-tx-qtd-parcelas" type="number" min="1" max="72" placeholder="Ex: 3" value={count}
                          onChange={(e) => { setCount(e.target.value); setEachOverride(null) }} />
                      </div>
                    </div>
                    <div className="tx-field">
                      <label htmlFor="modal-tx-valor-parcela">Valor por Parcela (R$)</label>
                      <div className="tx-input">
                        <span className="tx-prefix">R$</span>
                        <input id="modal-tx-valor-parcela" type="number" step="0.01" placeholder="0,00" value={each}
                          onChange={(e) => setEachOverride(e.target.value)} />
                      </div>
                    </div>
                  </div>
                  <p className="tx-hint">O valor de cada parcela é recalculado automaticamente com base no valor total.</p>
                </div>
              )}
            </div>
          )}

          <footer className="tx-modal__footer">
            <button type="button" className="tx-btn tx-btn--cancel" onClick={onClose} disabled={saving}>Cancelar</button>
            <button type="submit" className="tx-btn tx-btn--save" disabled={!canSubmit}>
              {saving ? 'Salvando...' : editing ? 'Salvar Alterações' : 'Salvar Transação'}
            </button>
          </footer>
        </form>
      </div>
    </>
  )
}
