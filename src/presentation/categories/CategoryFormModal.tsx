import { useState } from 'react'
import { DEFAULT_COLOR, INCOME_COLOR, type Category, type CategoryInput, type CategoryPriority, type CategoryType } from '../../domain/category'
import { DEFAULT_ICON } from '../components/ionIcons'
import { Modal } from '../components/Modal'
import { IconPicker } from './IconPicker'

interface Props {
  open: boolean
  editing: Category | null
  defaultType: CategoryType
  saving: boolean
  error: string | null
  onSave(input: CategoryInput): void
  onClose(): void
}

export function CategoryFormModal(props: Props) {
  // O formulário só existe com o modal aberto: ao reabrir, o estado inicial é recalculado.
  return (
    <Modal open={props.open} title={props.editing ? 'Editar Categoria' : 'Nova Categoria'} onClose={props.onClose}>
      <Form {...props} />
    </Modal>
  )
}

function Form({ editing, defaultType, saving, error, onSave, onClose }: Props) {
  const [name, setName] = useState(editing?.name ?? '')
  const [type, setType] = useState<CategoryType>(editing?.type ?? defaultType)
  const [color, setColor] = useState(editing?.color ?? (defaultType === 'Income' ? INCOME_COLOR : DEFAULT_COLOR))
  const [icon, setIcon] = useState(editing?.icon ?? DEFAULT_ICON)
  const [priority, setPriority] = useState<CategoryPriority | ''>(editing?.priority ?? '')

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ name: name.trim(), type, color, icon, priority: type === 'Expense' && priority ? priority : null }) }}>
      <div className="form-group">
        <label htmlFor="cat-nome">Nome da Categoria</label>
        <input id="cat-nome" value={name} maxLength={60} autoFocus placeholder="Ex: Alimentação, Transporte"
          onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="cat-tipo">Tipo</label>
        <select id="cat-tipo" value={type} onChange={(e) => setType(e.target.value as CategoryType)}>
          <option value="Expense">Despesa</option>
          <option value="Income">Receita</option>
        </select>
      </div>
      {type === 'Expense' && (
        <div className="form-group">
          <label htmlFor="cat-prioridade">Prioridade do gasto</label>
          <select id="cat-prioridade" value={priority} onChange={(e) => setPriority(e.target.value as CategoryPriority | '')}>
            <option value="">Não definida</option>
            <option value="Essential">Essencial (moradia, mercado, saúde)</option>
            <option value="Important">Importante</option>
            <option value="Superfluous">Supérflua (lazer, roupas, impulso)</option>
          </select>
          <small className="form-hint">Usada para avaliar se um gasto novo cabe no seu orçamento.</small>
        </div>
      )}
      <div className="form-group">
        <label htmlFor="cat-cor">Cor de Destaque</label>
        <input id="cat-cor" type="color" className="color-input" value={color} onChange={(e) => setColor(e.target.value)} />
      </div>
      <div className="form-group">
        <label id="cat-icone-label">Ícone</label>
        <IconPicker labelId="cat-icone-label" value={icon} color={color} onChange={setIcon} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn--primary" disabled={saving || !name.trim()}>
          {editing ? 'Atualizar' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
