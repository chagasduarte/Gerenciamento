import { useState } from 'react'
import type { Category, Subcategory, SubcategoryInput } from '../../domain/category'
import { DEFAULT_ICON } from '../components/ionIcons'
import { Modal } from '../components/Modal'
import { IconPicker } from './IconPicker'

interface Props {
  open: boolean
  editing: Subcategory | null
  parent: Category | null
  saving: boolean
  error: string | null
  onSave(input: SubcategoryInput): void
  onClose(): void
}

export function SubcategoryFormModal(props: Props) {
  return (
    <Modal open={props.open} title={props.editing ? 'Editar Subcategoria' : 'Nova Subcategoria'} onClose={props.onClose}>
      <Form {...props} />
    </Modal>
  )
}

function Form({ editing, parent, saving, error, onSave, onClose }: Props) {
  const [name, setName] = useState(editing?.name ?? '')
  const [color, setColor] = useState(editing?.color ?? parent?.color ?? '#3880ff')
  const [icon, setIcon] = useState(editing?.icon ?? DEFAULT_ICON)

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ name: name.trim(), color, icon }) }}>
      <div className="form-group">
        <label htmlFor="sub-nome">Nome da Subcategoria</label>
        <input id="sub-nome" value={name} maxLength={60} autoFocus placeholder="Ex: Supermercado, Combustível"
          onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="sub-cor">Cor de Destaque</label>
        <input id="sub-cor" type="color" className="color-input" value={color} onChange={(e) => setColor(e.target.value)} />
      </div>
      <div className="form-group">
        <label id="sub-icone-label">Ícone</label>
        <IconPicker labelId="sub-icone-label" value={icon} color={color} onChange={setIcon} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn--success" disabled={saving || !name.trim()}>
          {editing ? 'Atualizar' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}
