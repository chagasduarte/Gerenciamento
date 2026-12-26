import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { LoanGateway } from '../../application/loanGateway'
import { formatDate, type CreateLoanInput, type Loan } from '../../domain/loan'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { brl2, pct } from '../dashboard/format'
import { LoanFormModal } from './LoanFormModal'
import '../components/components.css'
import './loans.css'

export function LoansPage({ gateway }: { gateway: LoanGateway }) {
  const [reload, setReload] = useState(0)
  // O resultado guarda a requisição de origem: "carregando" é derivado (pedida ≠ carregada).
  const [result, setResult] = useState<{ n: number; data: Loan[] | null; error: string | null } | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.list()
      .then((data) => !cancelled && setResult({ n: reload, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ n: reload, data: null, error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, reload])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const loans = result?.n === reload ? result.data : (result?.data ?? null)
  const error = result?.n === reload ? result.error : null
  const loading = result?.n !== reload && !loans

  async function create(input: CreateLoanInput) {
    setSaving(true)
    setFormError(null)
    try {
      await gateway.create(input)
      setFormOpen(false)
      setToast({ text: 'Empréstimo cadastrado.', tone: 'success' })
      refresh()
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Não foi possível concluir a operação.')
    } finally {
      setSaving(false)
    }
  }

  const openForm = () => { setFormError(null); setFormOpen(true) }

  return (
    <div className="loans-wrap screen">
      <div className="loans__top-bar">
        <header className="loans__header">
          <h1>Empréstimos &amp; Financiamentos</h1>
          <button type="button" className="loans__add-btn" onClick={openForm}>
            <IonIcon name="add-outline" /><span>Novo Empréstimo</span>
          </button>
        </header>
      </div>

      <section className="loans" aria-label="Empréstimos">
        {loading && <div className="loans__state" role="status"><span className="spinner" /><p>Carregando empréstimos...</p></div>}

        {error && !loans && (
          <div className="loans__state loans__state--error" role="alert">
            <IonIcon name="alert-circle-outline" />
            <h2>Erro ao carregar</h2>
            <p>{error}</p>
            <button type="button" className="btn btn--outline" onClick={refresh}>Tentar Novamente</button>
          </div>
        )}

        {loans && loans.length > 0 && (
          <ul className="loans__list">
            {loans.map((loan) => (
              <li key={loan.id}>
                <Link to={`/emprestimos/${loan.id}`} className="loan-item">
                  <span className="loan-item__icon"><IonIcon name="business-outline" /></span>
                  <span className="loan-item__details">
                    <span className="loan-item__title">
                      <h3>{loan.institution}</h3>
                      <span className={`badge badge--${loan.status === 'PaidOff' ? 'success' : 'primary'}`}>
                        {loan.status === 'PaidOff' ? 'Quitado' : 'Ativo'}
                      </span>
                    </span>
                    <span className="loan-item__sub">
                      <strong>{brl2.format(loan.principal)}</strong>
                      <span>Taxa: {pct.format(loan.monthlyRate)}% a.m.</span>
                      <span>{formatDate(loan.contractedAt)}</span>
                    </span>
                  </span>
                  <IonIcon name="chevron-forward-outline" className="loan-item__chevron" />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {loans && loans.length === 0 && (
          <div className="loans__empty">
            <span className="loans__empty-icon"><IonIcon name="cash-outline" /></span>
            <h2>Nenhum empréstimo cadastrado</h2>
            <p>Cadastre seus contratos para acompanhar o cronograma de parcelas e abater juros em antecipações.</p>
            <button type="button" className="btn btn--success" onClick={openForm}><IonIcon name="add-outline" /> Novo Empréstimo</button>
          </div>
        )}
      </section>

      <button type="button" className="screen-fab loans__fab" aria-label="Novo Empréstimo" onClick={openForm}>
        <IonIcon name="add-outline" />
      </button>

      <LoanFormModal open={formOpen} saving={saving} error={formError} onSave={(i) => void create(i)} onClose={() => setFormOpen(false)} />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
