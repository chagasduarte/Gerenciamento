import { useState } from 'react'
import type { BudgetLine, BudgetType } from '../../domain/budget'
import type { Category } from '../../domain/category'
import { Modal } from '../components/Modal'

export interface BudgetFormValue { categoryId: string; subcategoryId: string | null; amount: number }

interface Props {
  open: boolean
  type: BudgetType
  /** Sem mês/ano o orçamento é do planejamento padrão. */
  month?: number
  year?: number
  categories: Category[]
  /** Linha em edição: só o valor muda; categoria e subcategoria definem a linha. */
  editing: { line: BudgetLine; categoryId: string; categoryName: string } | null
  /** Categoria pré-selecionada ("Definir" / "+ Adicionar orçamento nesta categoria"). */
  presetCategoryId: string | null
  saving: boolean
  error: string | null
  onSave(value: BudgetFormValue): void
  onClose(): void
}

export function BudgetFormModal(props: Props) {
  return (
    <Modal open={props.open} title={props.editing ? 'Editar orçamento' : 'Novo orçamento'} onClose={props.onClose}>
      <Form {...props} />
    </Modal>
  )
}

function Form({ type, month, year, categories, editing, presetCategoryId, saving, error, onSave, onClose }: Props) {
  const ofType = categories.filter((c) => c.type === type)
  const [categoryId, setCategoryId] = useState<string>(editing?.categoryId ?? presetCategoryId ?? '')
  const [subcategoryId, setSubcategoryId] = useState<string>(editing?.line.subcategoryId ?? '')
  const [amount, setAmount] = useState(editing ? String(editing.line.amount) : '')
  const [touched, setTouched] = useState(false)

  const subs = categories.find((c) => c.id === categoryId)?.subcategories ?? []
  const amountInvalid = !(Number(amount) > 0)
  const categoryInvalid = !categoryId

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (amountInvalid || categoryInvalid) return
    onSave({ categoryId, subcategoryId: subcategoryId || null, amount: Number(amount) })
  }

  return (
    <form onSubmit={submit} noValidate>
      <p className="hint">
        {type === 'Expense' ? 'Teto de gastos' : 'Meta de receita'} {month && year ? `para ${month}/${year}` : 'do planejamento padrão, aplicado a cada mês'}.
      </p>

      <div className="form-group">
        <label htmlFor="plan-categoria">Categoria</label>
        {editing ? (
          <select id="plan-categoria" value={editing.categoryId} disabled>
            <option value={editing.categoryId}>{editing.categoryName}</option>
          </select>
        ) : (
          <select id="plan-categoria" value={categoryId} aria-invalid={touched && categoryInvalid}
            onChange={(e) => { setCategoryId(e.target.value); setSubcategoryId('') }}>
            <option value="" disabled>Selecione</option>
            {ofType.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
        {touched && categoryInvalid && <small className="field-error">Escolha a categoria.</small>}
      </div>

      {(editing ? editing.line.subcategoryId : subs.length > 0) && (
        <div className="form-group">
          <label htmlFor="plan-subcategoria">Subcategoria (opcional)</label>
          {editing ? (
            <select id="plan-subcategoria" value={subcategoryId} disabled>
              <option value={subcategoryId}>{editing.line.subcategory}</option>
            </select>
          ) : (
            <select id="plan-subcategoria" value={subcategoryId} onChange={(e) => setSubcategoryId(e.target.value)}>
              <option value="">Categoria inteira</option>
              {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="plan-valor">Valor (R$)</label>
        <input id="plan-valor" type="number" inputMode="decimal" min="0.01" step="0.01" value={amount}
          aria-invalid={touched && amountInvalid} autoFocus={!!editing} onChange={(e) => setAmount(e.target.value)} />
        {touched && amountInvalid && <small className="field-error">Informe um valor maior que zero.</small>}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Salvando…' : 'Salvar'}</button>
      </div>
    </form>
  )
}
