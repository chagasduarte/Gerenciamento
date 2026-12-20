import { useState } from 'react'
import type { BudgetGateway } from '../../application/budgetGateway'
import type { BudgetPlanSuggestion } from '../../domain/budget'
import { Modal } from '../components/Modal'
import { brl2 } from '../dashboard/format'

interface Props {
  open: boolean
  gateway: BudgetGateway
  onClose(): void
  /** Chamado depois que o usuário aceitou e o padrão foi gravado. */
  onSaved(count: number): void
}

/** A IA sugere um orçamento ideal para a renda; o usuário revisa os valores e só então vira o padrão. */
export function AiPlanModal(props: Props) {
  return (
    <Modal open={props.open} title="Planejamento ideal com IA" onClose={props.onClose}>
      <Flow {...props} />
    </Modal>
  )
}

function Flow({ gateway, onClose, onSaved }: Props) {
  const [income, setIncome] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [plan, setPlan] = useState<BudgetPlanSuggestion | null>(null)
  const [amounts, setAmounts] = useState<Record<string, string>>({})

  const incomeValue = Number(income)
  const incomeInvalid = !(incomeValue > 0)
  const message = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir a operação.')

  async function generate(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (incomeInvalid) return
    setBusy(true)
    setError(null)
    try {
      const result = await gateway.suggestPlan(incomeValue)
      setPlan(result)
      setAmounts(Object.fromEntries(result.lines.map((l) => [l.categoryId, String(l.amount)])))
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  const lines = plan?.lines.filter((l) => Number(amounts[l.categoryId]) > 0) ?? []
  const total = lines.reduce((sum, l) => sum + Number(amounts[l.categoryId]), 0)
  const over = plan ? total > plan.income + 0.005 : false

  async function accept() {
    if (!plan || lines.length === 0 || over) return
    setBusy(true)
    setError(null)
    try {
      const { saved } = await gateway.replaceExpenseTemplate(
        lines.map((l) => ({ categoryId: l.categoryId, amount: Number(amounts[l.categoryId]) })))
      onSaved(saved)
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  if (!plan) {
    return (
      <form onSubmit={(e) => void generate(e)} noValidate>
        <p className="hint">
          A IA monta um orçamento ideal para a sua renda, seguindo boas práticas de finanças pessoais (regra 50/30/20,
          reserva de emergência, limites por categoria). Ela recebe apenas a renda e os nomes das suas categorias de despesa.
        </p>
        <div className="form-group">
          <label htmlFor="ai-renda">Renda líquida mensal (R$)</label>
          <input id="ai-renda" type="number" inputMode="decimal" min="0.01" step="0.01" value={income} autoFocus
            aria-invalid={touched && incomeInvalid} onChange={(e) => setIncome(e.target.value)} />
          {touched && incomeInvalid && <small className="field-error">Informe a renda maior que zero.</small>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-buttons">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Gerando… pode levar um pouco' : 'Gerar sugestão'}</button>
        </div>
      </form>
    )
  }

  return (
    <div className="ai-plan">
      {plan.summary && <p className="hint">{plan.summary}</p>}
      <ul className="ai-plan__lines">
        {plan.lines.map((l) => (
          <li key={l.categoryId}>
            <label htmlFor={`ai-${l.categoryId}`}>
              {l.name}
              <small>{Math.round((Number(amounts[l.categoryId] || 0) / plan.income) * 1000) / 10}% da renda</small>
            </label>
            <input id={`ai-${l.categoryId}`} type="number" inputMode="decimal" min="0" step="0.01"
              value={amounts[l.categoryId] ?? ''} onChange={(e) => setAmounts((a) => ({ ...a, [l.categoryId]: e.target.value }))} />
          </li>
        ))}
      </ul>
      <p className={`ai-plan__total${over ? ' ai-plan__total--over' : ''}`}>
        <span>Total planejado</span>
        <strong>{brl2.format(total)} <small>de {brl2.format(plan.income)}</small></strong>
      </p>
      <p className="hint">
        {over ? 'O total passa da renda. Reduza algum valor para continuar.'
          : `Sobram ${brl2.format(plan.income - total)} sem categoria. Ao aceitar, o planejamento padrão de despesas é substituído por este (as receitas do padrão não mudam). Valores que você zerar ficam de fora.`}
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-buttons">
        <button type="button" className="btn btn--outline" disabled={busy} onClick={() => { setPlan(null); setError(null) }}>Refazer</button>
        <button type="button" className="btn btn--primary" disabled={busy || over || lines.length === 0} onClick={() => void accept()}>
          {busy ? 'Salvando…' : 'Usar como padrão'}
        </button>
      </div>
    </div>
  )
}
