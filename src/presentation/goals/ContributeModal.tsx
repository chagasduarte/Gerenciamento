import { useState } from 'react'
import type { Goal } from '../../domain/goal'
import { Modal } from '../components/Modal'

interface Props {
  goal: Goal | null
  saving: boolean
  error: string | null
  onConfirm(amount: number): void
  onClose(): void
}

export function ContributeModal({ goal, saving, error, onConfirm, onClose }: Props) {
  return (
    <Modal open={goal !== null} title="Guardar dinheiro" onClose={onClose}>
      {goal && <Form goal={goal} saving={saving} error={error} onConfirm={onConfirm} onClose={onClose} />}
    </Modal>
  )
}

function Form({ goal, saving, error, onConfirm, onClose }: Omit<Props, 'goal'> & { goal: Goal }) {
  // Sugere o plano mensal, como o original.
  const [value, setValue] = useState(goal.monthlyPlan > 0 ? String(goal.monthlyPlan) : '')
  const [touched, setTouched] = useState(false)
  const invalid = !(Number(value) > 0)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!invalid) onConfirm(Math.round(Number(value) * 100) / 100)
  }

  return (
    <form onSubmit={submit} noValidate>
      <p className="hint"><strong>{goal.name}</strong><br />Quanto você guardou agora para este objetivo?</p>
      <div className="form-group">
        <label htmlFor="contrib-value">Valor guardado (R$)</label>
        <input id="contrib-value" type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="Valor (R$)" autoFocus
          value={value} aria-invalid={touched && invalid} onChange={(e) => setValue(e.target.value)} />
        {touched && invalid && <small className="field-error">Informe um valor maior que zero.</small>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
      </div>
    </form>
  )
}
