import { useState } from 'react'
import { ACCOUNT_TYPES, type Account, type AccountType, type SaveAccountInput } from '../../domain/wealth'
import { Modal } from '../components/Modal'

interface Props {
  open: boolean
  editing: Account | null
  saving: boolean
  error: string | null
  onSave(input: SaveAccountInput): void
  onClose(): void
}

export function AccountFormModal(props: Props) {
  return (
    <Modal open={props.open} title={props.editing ? 'Editar conta' : 'Nova conta'} onClose={props.onClose}>
      <Form {...props} />
    </Modal>
  )
}

function Form({ editing, saving, error, onSave, onClose }: Props) {
  const [name, setName] = useState(editing?.name ?? '')
  const [type, setType] = useState<AccountType>(editing?.type ?? 'Checking')
  const [balance, setBalance] = useState(editing ? String(editing.balance) : '')
  const valid = name.trim() !== '' && balance !== '' && Number.isFinite(Number(balance))

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (valid) onSave({ name: name.trim(), type, balance: Number(balance) }) }} noValidate>
      <div className="form-group">
        <label htmlFor="acc-name">Nome da conta</label>
        <input id="acc-name" value={name} maxLength={80} autoFocus placeholder="Ex: Nubank, Poupança Caixa" onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="acc-type">Tipo</label>
        <select id="acc-type" value={type} onChange={(e) => setType(e.target.value as AccountType)}>
          {ACCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label htmlFor="acc-balance">Saldo atual (R$)</label>
        <input id="acc-balance" type="number" step="0.01" inputMode="decimal" value={balance} placeholder="0,00" onChange={(e) => setBalance(e.target.value)} />
        <small className="form-hint">Pode ser negativo (cheque especial). Atualize quando o saldo mudar.</small>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn--primary" disabled={saving || !valid}>{saving ? 'Salvando...' : editing ? 'Atualizar' : 'Salvar'}</button>
      </div>
    </form>
  )
}
