import { useState } from 'react'
import { DEFAULT_COLLECTION_DAY, dayMonth, monthYear, previewCollection, type Goal } from '../../domain/goal'
import { Modal } from '../components/Modal'
import { brl2 } from '../dashboard/format'

interface Props {
  goal: Goal | null
  saving: boolean
  error: string | null
  onConfirm(amount: number, day: number): void
  onClose(): void
}

/** Iniciar arrecadação: mostra quantas saídas serão criadas e permite ajustar o valor mensal e o dia do vencimento. */
export function CollectionModal({ goal, saving, error, onConfirm, onClose }: Props) {
  return (
    <Modal open={goal !== null} title={goal?.collecting ? 'Recalcular arrecadação' : 'Iniciar arrecadação'} onClose={onClose}>
      {goal && <Form key={goal.id} goal={goal} saving={saving} error={error} onConfirm={onConfirm} onClose={onClose} />}
    </Modal>
  )
}

function Form({ goal, saving, error, onConfirm, onClose }: Omit<Props, 'goal'> & { goal: Goal }) {
  const suggested = goal.collecting ? goal.collectingAmount : goal.monthlyPlan > 0 ? goal.monthlyPlan : goal.monthlyNeeded ?? 0
  const [value, setValue] = useState(suggested > 0 ? String(suggested) : '')
  const [day, setDay] = useState(String(goal.collecting ? goal.collectingDay : DEFAULT_COLLECTION_DAY))
  const amount = Number(value.replace(',', '.'))
  const dayNum = Math.floor(Number(day))
  const invalid = !(amount > 0) || !(dayNum >= 1 && dayNum <= 31)
  const preview = invalid ? { count: 0, total: 0, first: null } : previewCollection(goal, amount, dayNum)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!invalid && preview.count > 0) onConfirm(Math.round(amount * 100) / 100, dayNum)
  }

  return (
    <form onSubmit={submit} noValidate>
      <p className="hint">
        <strong>{goal.name}</strong><br />
        Faltam {brl2.format(goal.remainingAmount)} até {monthYear(goal.deadline)}. Serão criadas saídas mensais pendentes em Lançamentos;
        ao pagar cada uma, o valor entra no guardado do objetivo.
      </p>

      <div className="form-group">
        <label htmlFor="coll-amount">Valor por mês (R$)</label>
        <input id="coll-amount" type="number" inputMode="decimal" min="0.01" step="0.01" autoFocus
          value={value} aria-invalid={!(amount > 0)} onChange={(e) => setValue(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="coll-day">Dia do vencimento</label>
        <input id="coll-day" type="number" inputMode="numeric" min="1" max="31" step="1"
          value={day} aria-invalid={!(dayNum >= 1 && dayNum <= 31)} onChange={(e) => setDay(e.target.value)} />
      </div>

      {!invalid && (preview.count > 0
        ? <p className="hint" role="status">
            Serão <strong>{preview.count} {preview.count === 1 ? 'saída' : 'saídas'}</strong>, somando <strong>{brl2.format(preview.total)}</strong>,
            a partir de <strong>{preview.first ? dayMonth(preview.first) : ''}</strong>.
            {goal.collecting && ' As saídas pendentes atuais serão substituídas.'}
          </p>
        : <p className="form-error" role="alert">Nenhuma data de vencimento cabe até o prazo. Ajuste o dia ou o valor.</p>)}

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={saving}>Cancelar</button>
        <button type="submit" className="btn btn--success" disabled={saving || invalid || preview.count === 0}>
          {saving ? 'Criando…' : goal.collecting ? 'Recalcular' : 'Iniciar arrecadação'}
        </button>
      </div>
    </form>
  )
}
