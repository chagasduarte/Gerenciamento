import { useState } from 'react'
import type { Transaction } from '../../domain/transaction'
import { Modal } from '../components/Modal'
import { brl2 } from '../dashboard/format'

interface Props {
  tx: Transaction | null
  saving: boolean
  error: string | null
  onConfirm(amount: number): void
  onClose(): void
}

/** Baixa de um lançamento programado: o valor já vem preenchido e pode ser corrigido para o que realmente foi pago/recebido. */
export function SettleModal({ tx, saving, error, onConfirm, onClose }: Props) {
  const income = tx?.type === 'Income'
  return (
    <Modal open={tx !== null} title={tx ? `${income ? 'Receber' : 'Pagar'}: ${tx.description}` : ''} onClose={onClose}>
      {tx && <Form key={tx.id} tx={tx} income={income} saving={saving} error={error} onConfirm={onConfirm} onClose={onClose} />}
    </Modal>
  )
}

function Form({ tx, income, saving, error, onConfirm, onClose }: Omit<Props, 'tx'> & { tx: Transaction; income: boolean }) {
  const [value, setValue] = useState(String(tx.amount))
  const amount = Number(value.replace(',', '.'))
  const invalid = !Number.isFinite(amount) || amount <= 0
  const diff = invalid ? 0 : Math.round((tx.amount - amount) * 100) / 100

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!invalid) onConfirm(amount)
  }

  return (
    <form onSubmit={submit} noValidate>
      <p className="hint">Valor programado: <strong>{brl2.format(tx.amount)}</strong>. Se {income ? 'veio' : 'a conta veio'} diferente, informe o valor real.</p>

      <div className="form-group">
        <label htmlFor="settle-amount">{income ? 'Valor recebido (R$)' : 'Valor pago (R$)'}</label>
        <input id="settle-amount" type="number" inputMode="decimal" min="0.01" step="0.01" autoFocus
          value={value} aria-invalid={invalid} onChange={(e) => setValue(e.target.value)} />
        {invalid && <small className="field-error">Informe um valor maior que zero.</small>}
      </div>

      {!invalid && diff !== 0 && (
        <p className="hint" role="status">
          {income
            ? (diff > 0 ? `Você receberá ${brl2.format(diff)} a menos que o programado.` : `Você receberá ${brl2.format(-diff)} a mais que o programado.`)
            : (diff > 0 ? `Economia de ${brl2.format(diff)} em relação ao programado.` : `${brl2.format(-diff)} a mais que o programado.`)}
        </p>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose} disabled={saving}>Cancelar</button>
        <button type="submit" className="btn btn--success" disabled={saving || invalid}>
          {saving ? 'Salvando…' : income ? 'Confirmar recebimento' : 'Confirmar pagamento'}
        </button>
      </div>
    </form>
  )
}
