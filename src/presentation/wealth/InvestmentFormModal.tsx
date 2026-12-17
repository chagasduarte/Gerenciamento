import { useState } from 'react'
import { INVESTMENT_TYPES, type Investment, type InvestmentType, type SaveInvestmentInput } from '../../domain/wealth'
import { Modal } from '../components/Modal'

interface Props {
  open: boolean
  editing: Investment | null
  saving: boolean
  error: string | null
  onSave(input: SaveInvestmentInput): void
  onClose(): void
}

export function InvestmentFormModal(props: Props) {
  return (
    <Modal open={props.open} title={props.editing ? 'Editar investimento' : 'Novo investimento'} onClose={props.onClose}>
      <Form {...props} />
    </Modal>
  )
}

function Form({ editing, saving, error, onSave, onClose }: Props) {
  const [name, setName] = useState(editing?.name ?? '')
  const [type, setType] = useState<InvestmentType>(editing?.type ?? 'FixedIncome')
  const [institution, setInstitution] = useState(editing?.institution ?? '')
  const [invested, setInvested] = useState(editing ? String(editing.investedAmount) : '')
  const [current, setCurrent] = useState(editing ? String(editing.currentValue) : '')
  const valid = name.trim() !== '' && Number(invested) >= 0 && invested !== '' && Number(current) >= 0 && current !== ''

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      if (valid) onSave({ name: name.trim(), type, institution: institution.trim() || null, investedAmount: Number(invested), currentValue: Number(current) })
    }} noValidate>
      <div className="form-group">
        <label htmlFor="inv-name">Nome</label>
        <input id="inv-name" value={name} maxLength={80} autoFocus placeholder="Ex: Tesouro Selic, CDB 110% CDI" onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="wealth-form__row">
        <div className="form-group">
          <label htmlFor="inv-type">Tipo</label>
          <select id="inv-type" value={type} onChange={(e) => setType(e.target.value as InvestmentType)}>
            {INVESTMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="inv-inst">Instituição (opcional)</label>
          <input id="inv-inst" value={institution} maxLength={80} placeholder="Ex: Nubank, XP" onChange={(e) => setInstitution(e.target.value)} />
        </div>
      </div>
      <div className="wealth-form__row">
        <div className="form-group">
          <label htmlFor="inv-invested">Valor aplicado (R$)</label>
          <input id="inv-invested" type="number" step="0.01" min="0" inputMode="decimal" value={invested} placeholder="0,00" onChange={(e) => setInvested(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="inv-current">Valor atual (R$)</label>
          <input id="inv-current" type="number" step="0.01" min="0" inputMode="decimal" value={current} placeholder="0,00" onChange={(e) => setCurrent(e.target.value)} />
        </div>
      </div>
      <small className="form-hint">Atualize o valor atual de tempos em tempos para acompanhar a rentabilidade.</small>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn--primary" disabled={saving || !valid}>{saving ? 'Salvando...' : editing ? 'Atualizar' : 'Salvar'}</button>
      </div>
    </form>
  )
}
