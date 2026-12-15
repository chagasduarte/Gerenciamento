import { useState } from 'react'
import type { CreateLoanInput } from '../../domain/loan'
import { IonIcon } from '../components/IonIcon'
import { Modal } from '../components/Modal'

interface Props {
  open: boolean
  saving: boolean
  error: string | null
  onSave(input: CreateLoanInput): void
  onClose(): void
}

export function LoanFormModal(props: Props) {
  return (
    <Modal open={props.open} title="Novo Empréstimo" onClose={props.onClose}>
      <Form {...props} />
    </Modal>
  )
}

/** Mesmo dia do mês seguinte (ou o último dia dele), como sugestão do 1º vencimento. */
function nextMonthIso(today = new Date()): string {
  const last = new Date(today.getFullYear(), today.getMonth() + 2, 0).getDate()
  const d = new Date(today.getFullYear(), today.getMonth() + 1, Math.min(today.getDate(), last))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Form({ saving, error, onSave, onClose }: Props) {
  const [institution, setInstitution] = useState('')
  const [principal, setPrincipal] = useState('')
  const [rate, setRate] = useState('1.5')
  const [count, setCount] = useState('12')
  const [amount, setAmount] = useState('')
  const [due, setDue] = useState(nextMonthIso)
  const [touched, setTouched] = useState(false)

  const invalid = {
    institution: institution.trim().length < 2,
    principal: !(Number(principal) >= 1),
    rate: rate === '' || !(Number(rate) >= 0),
    count: !(Number.isInteger(Number(count)) && Number(count) >= 1 && Number(count) <= 360),
    amount: !(Number(amount) > 0),
    due: !due,
  }
  const hasError = Object.values(invalid).some(Boolean)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (hasError) return
    onSave({
      institution: institution.trim(), principal: Number(principal), monthlyRate: Number(rate),
      installments: Number(count), installmentAmount: Number(amount), firstDueDate: due,
    })
  }

  const bad = (k: keyof typeof invalid) => touched && invalid[k]

  return (
    <form onSubmit={submit} noValidate>
      <p className="hint">Cadastre contrato, taxa e cronograma de amortização.</p>

      <div className="form-group">
        <label htmlFor="loan-inst">Instituição Financeira</label>
        <input id="loan-inst" type="text" maxLength={120} placeholder="Ex: Nubank, Banco do Brasil, Santander, Caixa"
          value={institution} aria-invalid={bad('institution')} onChange={(e) => setInstitution(e.target.value)} />
        {bad('institution') && <small className="field-error">Informe a instituição.</small>}
      </div>

      <div className="loan-form__row">
        <div className="form-group">
          <label htmlFor="loan-principal">Valor Principal (R$)</label>
          <input id="loan-principal" type="number" inputMode="decimal" min="1" step="0.01" placeholder="10000,00"
            value={principal} aria-invalid={bad('principal')} onChange={(e) => setPrincipal(e.target.value)} />
          {bad('principal') && <small className="field-error">Informe um valor de pelo menos R$ 1,00.</small>}
        </div>
        <div className="form-group">
          <label htmlFor="loan-rate">Taxa de Juros Mensal (%)</label>
          <input id="loan-rate" type="number" inputMode="decimal" min="0" step="0.01" placeholder="1.85"
            value={rate} aria-invalid={bad('rate')} onChange={(e) => setRate(e.target.value)} />
          {bad('rate') && <small className="field-error">A taxa não pode ser negativa.</small>}
        </div>
      </div>

      <div className="loan-form__row">
        <div className="form-group">
          <label htmlFor="loan-count">Quantidade de Parcelas</label>
          <input id="loan-count" type="number" inputMode="numeric" min="1" max="360" step="1" placeholder="Ex: 24"
            value={count} aria-invalid={bad('count')} onChange={(e) => setCount(e.target.value)} />
          {bad('count') && <small className="field-error">Entre 1 e 360 parcelas.</small>}
        </div>
        <div className="form-group">
          <label htmlFor="loan-amount">Valor da Parcela (R$)</label>
          <input id="loan-amount" type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="Valor de cada parcela"
            value={amount} aria-invalid={bad('amount')} onChange={(e) => setAmount(e.target.value)} />
          {bad('amount') && <small className="field-error">Informe o valor da parcela.</small>}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="loan-due">Data do 1º Vencimento</label>
        <input id="loan-due" type="date" value={due} aria-invalid={bad('due')} onChange={(e) => setDue(e.target.value)} />
        {bad('due') && <small className="field-error">Informe a data.</small>}
      </div>

      <p className="hint"><IonIcon name="calendar-outline" /> O cronograma decomporá automaticamente a amortização do saldo e os juros de cada cota.</p>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={saving}>Cancelar</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Cadastrando…' : 'Criar Empréstimo'}</button>
      </div>
    </form>
  )
}
