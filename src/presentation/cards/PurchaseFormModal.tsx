import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Category } from '../../domain/category'
import type { InvoiceItem, PurchaseInput } from '../../domain/card'
import { IonIcon } from '../components/IonIcon'
import './cardModal.css'

interface Props {
  open: boolean
  /** Parcela em edição; null para uma compra nova. */
  item: InvoiceItem | null
  categories: Category[]
  onClose(): void
  onSave(input: PurchaseInput, item: InvoiceItem | null): Promise<void>
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Modal "Lançar Compra no Cartão" / "Editar despesa do cartão". */
export function PurchaseFormModal({ open, item, categories, onClose, onSave }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className="card-modal" aria-labelledby="purchase-title" onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      {open && <PurchaseForm key={item?.id ?? 'new'} item={item} categories={categories} onClose={onClose} onSave={onSave} />}
    </dialog>
  )
}

function PurchaseForm({ item, categories, onClose, onSave }: Omit<Props, 'open'>) {
  const editing = item !== null
  const [description, setDescription] = useState(item?.description ?? '')
  const [amount, setAmount] = useState(item ? String(item.amount) : '')
  const [installments, setInstallments] = useState(String(item?.installmentTotal ?? 1))
  const [date, setDate] = useState(item?.purchaseDate ?? today())
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? '')
  const [subcategoryId, setSubcategoryId] = useState(item?.subcategoryId ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const expenseCategories = useMemo(() => categories.filter((c) => c.type === 'Expense'), [categories])
  const subcategories = useMemo(() => expenseCategories.find((c) => c.id === categoryId)?.subcategories ?? [], [expenseCategories, categoryId])
  const paid = item?.status === 'Paid'

  async function submit(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount.replace(',', '.'))
    const parcels = Number(installments)
    if (description.trim().length < 2) return setError('Informe a descrição da compra.')
    if (!(value >= 0.01)) return setError('Informe um valor maior que zero.')
    if (!editing && (!Number.isInteger(parcels) || parcels < 1 || parcels > 36)) return setError('A quantidade de parcelas vai de 1 a 36.')
    if (!editing && !date) return setError('Informe a data da compra.')
    setSaving(true)
    setError(null)
    try {
      await onSave({
        description: description.trim(), amount: value, date, installments: parcels,
        categoryId: categoryId || null,
        subcategoryId: categoryId && subcategories.some((s) => s.id === subcategoryId) ? subcategoryId : null,
      }, item)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar despesa.')
      setSaving(false)
    }
  }

  return (
    <>
      <header className="card-modal__header">
        <div className="card-modal__title">
          <IonIcon name="card-outline" />
          <h2 id="purchase-title">{editing ? 'Editar despesa do cartão' : 'Lançar Compra no Cartão'}</h2>
        </div>
        <button type="button" className="card-modal__close" onClick={onClose} aria-label="Fechar"><IonIcon name="close-outline" /></button>
      </header>

      <form className="card-modal__form" onSubmit={submit} noValidate>
        {error && <div role="alert" className="card-modal__error">{error}</div>}

        <div className="cf-field">
          <label htmlFor="compra-desc">Descrição da Compra</label>
          <input id="compra-desc" type="text" value={description} maxLength={200} placeholder="Ex: Supermercado, Eletrônico, Passagem" onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="cf-row">
          <div className="cf-field">
            <label htmlFor="compra-valor">{editing ? 'Valor desta parcela (R$)' : 'Valor Total (R$)'}</label>
            <input id="compra-valor" type="number" step="0.01" min="0.01" inputMode="decimal" value={amount} placeholder="0,00" disabled={paid} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="cf-field">
            <label htmlFor="compra-parcelas">Qtd. Parcelas</label>
            <input id="compra-parcelas" type="number" min="1" max="36" inputMode="numeric" value={installments} placeholder="1" disabled={editing} onChange={(e) => setInstallments(e.target.value)} />
          </div>
        </div>

        <div className="cf-field">
          <label htmlFor="compra-data">Data da Compra</label>
          <input id="compra-data" type="date" value={date} disabled={editing} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="cf-field">
          <label htmlFor="compra-categoria">Categoria (opcional)</label>
          <select id="compra-categoria" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setSubcategoryId('') }}>
            <option value="">Sem categoria</option>
            {expenseCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="cf-field">
          <label htmlFor="compra-subcategoria">Subcategoria (opcional)</label>
          <select id="compra-subcategoria" value={subcategoryId} disabled={subcategories.length === 0} onChange={(e) => setSubcategoryId(e.target.value)}>
            <option value="">Sem subcategoria</option>
            {subcategories.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <p className="cf-hint">
          {editing
            ? 'O valor altera somente esta parcela. Descrição, categoria e subcategoria alteram a compra inteira. Valores de parcelas já pagas não podem ser alterados.'
            : 'As cotas serão alocadas automaticamente nas faturas seguintes respeitando o dia de fechamento do cartão.'}
        </p>

        <footer className="card-modal__footer">
          <button type="button" className="cf-btn cf-btn--secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="cf-btn cf-btn--primary" disabled={saving}>
            {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Confirmar Compra'}
          </button>
        </footer>
      </form>
    </>
  )
}
