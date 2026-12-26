import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { LoanGateway } from '../../application/loanGateway'
import { formatDate, progress, type LoanDetail, type LoanInstallment } from '../../domain/loan'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { brl2, pct } from '../dashboard/format'
import { PayInstallmentModal } from './PayInstallmentModal'
import '../components/components.css'
import './loans.css'

export function LoanDetailPage({ gateway }: { gateway: LoanGateway }) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [reload, setReload] = useState(0)
  const key = `${id}-${reload}`
  const [result, setResult] = useState<{ key: string; data: LoanDetail | null; error: string | null } | null>(null)
  const [paying, setPaying] = useState<LoanInstallment | null>(null)
  const [saving, setSaving] = useState(false)
  const [payError, setPayError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.get(id)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ key, data: null, error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, id, key])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const data = result?.key === key ? result.data : null
  const error = result?.key === key ? result.error : null
  const loading = result?.key !== key && !data

  async function confirmPay(discount: number, method: string, paymentDate: string) {
    if (!paying) return
    setSaving(true)
    setPayError(null)
    try {
      await gateway.pay(id, paying.id, { discount, method, paymentDate })
      setToast({
        text: discount > 0
          ? `Parcela #${paying.number} antecipada com sucesso! Economia de ${brl2.format(discount)} em juros.`
          : `Parcela #${paying.number} paga com sucesso!`,
        tone: 'success',
      })
      setPaying(null)
      refresh()
    } catch (e) {
      setPayError(e instanceof Error ? e.message : 'Erro ao processar o pagamento da parcela.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    setConfirmingDelete(false)
    try {
      await gateway.remove(id)
      navigate('/emprestimos', { replace: true })
    } catch (e) {
      setToast({ text: e instanceof Error ? e.message : 'Não foi possível excluir o empréstimo.', tone: 'danger' })
    }
  }

  const prog = data ? progress(data.installments) : null

  return (
    <div className="loans-wrap screen">
      <div className="loans__top-bar">
        <header className="loans__header">
          <div className="loans__title-group">
            <Link to="/emprestimos" className="loans__back" aria-label="Voltar para empréstimos"><IonIcon name="arrow-back-outline" /></Link>
            <h1>Gestão do Empréstimo</h1>
          </div>
          <div className="loans__header-actions">
            {data && (
              <button type="button" className="icon-btn icon-btn--danger" onClick={() => setConfirmingDelete(true)}
                aria-label={`Excluir empréstimo ${data.loan.institution}`} title="Excluir empréstimo">
                <IonIcon name="trash-outline" />
              </button>
            )}
            <button type="button" className="icon-btn loans__refresh" onClick={refresh} aria-label="Recarregar" title="Recarregar">
              <IonIcon name="refresh-outline" />
            </button>
          </div>
        </header>
      </div>

      <section className="loans loans--wide" aria-label="Gestão do empréstimo">
        {loading && <div className="loans__state" role="status"><span className="spinner" /><p>Carregando dados do empréstimo...</p></div>}

        {error && !data && (
          <div className="loans__state loans__state--error" role="alert">
            <IonIcon name="alert-circle-outline" />
            <h2>Não foi possível carregar o empréstimo</h2>
            <p>{error}</p>
            <button type="button" className="btn btn--outline" onClick={refresh}>Tentar Novamente</button>
          </div>
        )}

        {data && prog && (
          <>
            <article className="loan-card">
              <div className="loan-card__header">
                <div className="loan-card__institution">
                  <span className="loan-card__icon"><IonIcon name="business-outline" /></span>
                  <div>
                    <small>Instituição Financeira</small>
                    <h2>{data.loan.institution}</h2>
                  </div>
                </div>
                <span className={`badge badge--lg badge--${data.loan.status === 'PaidOff' ? 'success' : 'primary'}`}>
                  {data.loan.status === 'PaidOff' ? 'Quitado' : 'Em Andamento'}
                </span>
              </div>

              <div className="loan-card__meta">
                <div><span>Valor Principal</span><strong className="loan-card__principal">{brl2.format(data.loan.principal)}</strong></div>
                <div><span>Taxa Mensal</span><strong>{pct.format(data.loan.monthlyRate)}% a.m.</strong></div>
                <div><span>Data Contratação</span><strong>{formatDate(data.loan.contractedAt)}</strong></div>
              </div>

              <div className="loan-card__progress">
                <div className="loan-card__progress-head">
                  <span>Progresso da Quitação</span>
                  <strong>{prog.paid} de {prog.total} parcelas ({prog.label})</strong>
                </div>
                <div className="progress" role="progressbar" aria-label="Progresso da quitação"
                  aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(prog.ratio * 100)}>
                  <span style={{ width: `${prog.ratio * 100}%` }} />
                </div>
              </div>
            </article>

            <div className="loan-metrics">
              <article className="metric metric--paid">
                <span className="metric__icon"><IonIcon name="wallet-outline" /></span>
                <div><span className="metric__label">Total Pago</span><strong className="metric__amount">{brl2.format(data.totalPaid)}</strong><span className="metric__hint">Desembolso acumulado</span></div>
              </article>
              <article className="metric metric--remaining">
                <span className="metric__icon"><IonIcon name="time-outline" /></span>
                <div><span className="metric__label">Saldo Restante</span><strong className="metric__amount">{brl2.format(data.remainingBalance)}</strong><span className="metric__hint">A amortizar</span></div>
              </article>
              <article className="metric metric--economy">
                <span className="metric__tag"><IonIcon name="sparkles-outline" /> Economia Real</span>
                <div><span className="metric__label">Descontos Obtidos</span><strong className="metric__amount">{brl2.format(data.totalDiscounts)}</strong><span className="metric__hint">Economia com antecipação de parcelas</span></div>
              </article>
            </div>

            <section className="installments" aria-labelledby="installments-title">
              <div className="installments__header">
                <div>
                  <h2 id="installments-title">Cronograma de Parcelas</h2>
                  <p>Acompanhe o detalhamento entre amortização e juros de cada cota</p>
                </div>
                <span className="chip"><IonIcon name="receipt-outline" /> {data.installments.length} parcelas</span>
              </div>

              <ul className="installments__list">
                {data.installments.map((p) => (
                  <li key={p.id} className={`installment${p.status === 'Paid' ? ' installment--paid' : ''}`}>
                    <div className="installment__main">
                      <div className="installment__badges">
                        <span className="installment__number">Parcela #{p.number}</span>
                        {p.status === 'Paid'
                          ? <span className="badge badge--success"><IonIcon name="checkmark-circle" /> Quitada</span>
                          : <span className="badge badge--warning"><IonIcon name="time-outline" /> Pendente</span>}
                      </div>
                      <div className="installment__due"><IonIcon name="calendar-outline" /><span>Vencimento: <strong>{formatDate(p.dueDate)}</strong></span></div>
                      {p.status === 'Paid' && p.paidAt && (
                        <div className="installment__due installment__due--paid"><IonIcon name="checkmark-done-outline" /><span>Paga em: <strong>{formatDate(p.paidAt)}</strong>{p.amountPaid !== null && <> · {brl2.format(p.amountPaid)}</>}</span></div>
                      )}
                      <div className="installment__breakdown">
                        <span>Amortização: <strong>{brl2.format(p.principal)}</strong></span>
                        <span>Juros Previstos: <strong className="installment__interest">{brl2.format(p.interest)}</strong></span>
                      </div>
                    </div>
                    <div className="installment__action">
                      <div className="installment__total"><span>Valor da Parcela</span><strong>{brl2.format(p.amount)}</strong></div>
                      {p.status === 'Paid'
                        ? <span className="installment__done"><IonIcon name="shield-checkmark-outline" /> Liquidada</span>
                        : (
                          <button type="button" className="btn btn--success btn--small" onClick={() => { setPayError(null); setPaying(p) }}>
                            <IonIcon name="flash-outline" /> Antecipar / Pagar
                          </button>
                        )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </section>

      <PayInstallmentModal installment={paying} saving={saving} error={payError}
        onConfirm={(d, m, dt) => void confirmPay(d, m, dt)} onClose={() => setPaying(null)} />
      <ConfirmDialog open={confirmingDelete} title="Excluir empréstimo?" cancelLabel="Voltar"
        message={data ? `O contrato com ${data.loan.institution}, as parcelas e o histórico de pagamentos serão removidos. As despesas de parcelas já pagas continuam em Lançamentos.` : ''}
        onConfirm={() => void confirmDelete()} onCancel={() => setConfirmingDelete(false)} />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
