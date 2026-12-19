import { useState } from 'react'
import { formatDate, todayIso, type LoanInstallment } from '../../domain/loan'
import { brl2 } from '../dashboard/format'
import { Modal } from '../components/Modal'

interface Props {
  installment: LoanInstallment | null
  saving: boolean
  error: string | null
  onConfirm(discount: number, method: string, paymentDate: string): void
  onClose(): void
}

export function PayInstallmentModal({ installment, saving, error, onConfirm, onClose }: Props) {
  return (
    <Modal open={installment !== null} title={installment ? `Antecipar Parcela #${installment.number}` : ''} onClose={onClose}>
      {installment && <Form installment={installment} saving={saving} error={error} onConfirm={onConfirm} onClose={onClose} />}
    </Modal>
  )
}

function Form({ installment, saving, error, onConfirm, onClose }: Omit<Props, 'installment'> & { installment: LoanInstallment }) {
  const [discount, setDiscount] = useState('0')
  const [method, setMethod] = useState('PIX')
  const today = todayIso()
  const [date, setDate] = useState(today)
  const d = Number(discount) || 0
  const invalid = d < 0 || d > installment.amount || method.trim() === '' || date === '' || date > today

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!invalid) onConfirm(d, method.trim(), date)
  }

  return (
    <form onSubmit={submit} noValidate>
      <p className="hint">
        <strong>Valor original: {brl2.format(installment.amount)}</strong><br />
        Informe o valor do desconto/abatimento concedido pela instituição para antecipação de juros futuros:
      </p>

      <div className="form-group">
        <label htmlFor="pay-discount">Desconto obtido (R$)</label>
        <input id="pay-discount" type="number" inputMode="decimal" min="0" max={installment.amount} step="0.01"
          value={discount} aria-invalid={d < 0 || d > installment.amount} onChange={(e) => setDiscount(e.target.value)} />
        {d > installment.amount && <small className="field-error">O desconto não pode ser superior ao valor da parcela.</small>}
      </div>

      <div className="form-group">
        <label htmlFor="pay-method">Método de pagamento</label>
        <input id="pay-method" type="text" maxLength={30} placeholder="Ex: PIX, Débito, Boleto"
          value={method} aria-invalid={method.trim() === ''} onChange={(e) => setMethod(e.target.value)} />
      </div>

      <div className="form-group">
        <label htmlFor="pay-date">Data do pagamento</label>
        <input id="pay-date" type="date" max={today} value={date} aria-invalid={date === '' || date > today}
          onChange={(e) => setDate(e.target.value)} />
        {date > today && <small className="field-error">A data não pode ser futura.</small>}
        {date !== '' && date <= today && date !== installment.dueDate && (
          <small className="hint">Vencimento da parcela: {formatDate(installment.dueDate)}.</small>
        )}
      </div>

      <p className="hint">Valor a pagar: <strong>{brl2.format(Math.max(0, installment.amount - d))}</strong></p>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={saving}>Cancelar</button>
        <button type="submit" className="btn btn--success" disabled={saving || invalid}>{saving ? 'Processando…' : 'Confirmar Pagamento'}</button>
      </div>
    </form>
  )
}
