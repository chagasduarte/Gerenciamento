import { useState } from 'react'
import { SUGGESTED_TYPES, type Goal, type SaveGoalInput } from '../../domain/goal'
import { Modal } from '../components/Modal'

interface Props {
  open: boolean
  editing: Goal | null
  saving: boolean
  error: string | null
  onSave(input: SaveGoalInput): void
  onClose(): void
}

export function GoalFormModal(props: Props) {
  return (
    <Modal open={props.open} title={props.editing ? 'Editar objetivo' : 'Novo objetivo'} onClose={props.onClose}>
      <Form {...props} />
    </Modal>
  )
}

/** Um ano à frente como prazo sugerido (mesmo padrão do original). */
function inOneYear(): string {
  const d = new Date()
  return `${d.getFullYear() + 1}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Form({ editing, saving, error, onSave, onClose }: Props) {
  const [name, setName] = useState(editing?.name ?? '')
  const [type, setType] = useState(editing?.type ?? '')
  const [target, setTarget] = useState(editing ? String(editing.targetAmount) : '')
  const [deadline, setDeadline] = useState(editing?.deadline ?? inOneYear())
  const [plan, setPlan] = useState(editing ? String(editing.monthlyPlan) : '0')
  const [saved, setSaved] = useState(editing ? String(editing.savedAmount) : '0')
  const [touched, setTouched] = useState(false)

  const invalid = {
    name: name.trim() === '',
    type: type.trim() === '' || type.length > 50,
    target: !(Number(target) > 0),
    deadline: !deadline,
    plan: Number(plan) < 0,
    saved: Number(saved) < 0,
  }
  const bad = (k: keyof typeof invalid) => touched && invalid[k]

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (Object.values(invalid).some(Boolean)) return
    onSave({
      name: name.trim(), type: type.trim(), targetAmount: Number(target),
      monthlyPlan: Number(plan) || 0, savedAmount: Number(saved) || 0, deadline,
    })
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="form-group">
        <label htmlFor="goal-name">Nome</label>
        <input id="goal-name" type="text" maxLength={255} autoComplete="off" placeholder="Ex.: Viagem para o Nordeste"
          value={name} aria-invalid={bad('name')} onChange={(e) => setName(e.target.value)} />
        {bad('name') && <small className="field-error">Informe o nome do objetivo.</small>}
      </div>

      <div className="form-group">
        <label htmlFor="goal-type">Tipo</label>
        <input id="goal-type" type="text" list="goal-types" maxLength={50} placeholder="Ex.: Viagem"
          value={type} aria-invalid={bad('type')} onChange={(e) => setType(e.target.value)} />
        <datalist id="goal-types">{SUGGESTED_TYPES.map((t) => <option key={t} value={t} />)}</datalist>
        {bad('type') && <small className="field-error">Informe o tipo (até 50 caracteres).</small>}
      </div>

      <div className="goal-form__row">
        <div className="form-group">
          <label htmlFor="goal-target">Meta (R$)</label>
          <input id="goal-target" type="number" inputMode="decimal" min="0.01" step="0.01"
            value={target} aria-invalid={bad('target')} onChange={(e) => setTarget(e.target.value)} />
          {bad('target') && <small className="field-error">Informe um valor maior que zero.</small>}
        </div>
        <div className="form-group">
          <label htmlFor="goal-deadline">Prazo</label>
          <input id="goal-deadline" type="date" value={deadline} aria-invalid={bad('deadline')} onChange={(e) => setDeadline(e.target.value)} />
        </div>
      </div>

      <div className="goal-form__row">
        <div className="form-group">
          <label htmlFor="goal-plan">Plano por mês (R$)</label>
          <input id="goal-plan" type="number" inputMode="decimal" min="0" step="0.01"
            value={plan} aria-invalid={bad('plan')} onChange={(e) => setPlan(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="goal-saved">Já guardado (R$)</label>
          <input id="goal-saved" type="number" inputMode="decimal" min="0" step="0.01"
            value={saved} aria-invalid={bad('saved')} onChange={(e) => setSaved(e.target.value)} />
        </div>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Salvando…' : editing ? 'Salvar alterações' : 'Criar objetivo'}
        </button>
      </div>
    </form>
  )
}
