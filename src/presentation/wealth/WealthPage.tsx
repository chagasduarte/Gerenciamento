import { useCallback, useEffect, useState } from 'react'
import type { WealthGateway } from '../../application/wealthGateway'
import {
  accountTypeLabel, investmentTypeLabel,
  type Account, type Investment, type NetWorth, type SaveAccountInput, type SaveInvestmentInput,
} from '../../domain/wealth'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { brl2 } from '../dashboard/format'
import { AccountFormModal } from './AccountFormModal'
import { InvestmentFormModal } from './InvestmentFormModal'
import '../components/components.css'
import './wealth.css'

interface Loaded { n: number; worth: NetWorth | null; accounts: Account[]; investments: Investment[]; error: string | null }

export function WealthPage({ gateway }: { gateway: WealthGateway }) {
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState<Loaded | null>(null)
  const [accountForm, setAccountForm] = useState<{ editing: Account | null } | null>(null)
  const [investmentForm, setInvestmentForm] = useState<{ editing: Investment | null } | null>(null)
  const [deleting, setDeleting] = useState<{ kind: 'account'; item: Account } | { kind: 'investment'; item: Investment } | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([gateway.netWorth(), gateway.listAccounts(), gateway.listInvestments()])
      .then(([worth, accounts, investments]) => !cancelled && setResult({ n: reload, worth, accounts, investments, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ n: reload, worth: null, accounts: [], investments: [], error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, reload])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const loading = result === null
  const error = result?.error ?? null
  const worth = result?.worth ?? null
  const accounts = result?.accounts ?? []
  const investments = result?.investments ?? []
  const message = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir a operação.')

  async function run(action: () => Promise<unknown>, done: string, close: () => void) {
    setSaving(true)
    setFormError(null)
    try { await action(); setToast({ text: done, tone: 'success' }); close(); refresh() }
    catch (e) { setFormError(message(e)) }
    finally { setSaving(false) }
  }

  const saveAccount = (input: SaveAccountInput) => run(
    () => (accountForm?.editing ? gateway.updateAccount(accountForm.editing.id, input) : gateway.createAccount(input)),
    accountForm?.editing ? 'Conta atualizada.' : 'Conta criada.', () => setAccountForm(null))
  const saveInvestment = (input: SaveInvestmentInput) => run(
    () => (investmentForm?.editing ? gateway.updateInvestment(investmentForm.editing.id, input) : gateway.createInvestment(input)),
    investmentForm?.editing ? 'Investimento atualizado.' : 'Investimento criado.', () => setInvestmentForm(null))

  async function confirmDelete() {
    const target = deleting
    setDeleting(null)
    if (!target) return
    try {
      if (target.kind === 'account') await gateway.removeAccount(target.item.id)
      else await gateway.removeInvestment(target.item.id)
      setToast({ text: 'Removido.', tone: 'success' })
      refresh()
    } catch (e) {
      setToast({ text: message(e), tone: 'danger' })
    }
  }

  return (
    <div className="wealth-wrap screen">
      <div className="wealth__top-bar">
        <header className="wealth__header">
          <div>
            <h1 id="wealth-title">Contas e Investimentos</h1>
            <p className="wealth__intro">Onde seu dinheiro está e quanto ele rende.</p>
          </div>
        </header>
      </div>

      <section className="wealth" aria-labelledby="wealth-title">
        {loading && <div className="wealth__state" role="status"><span className="spinner" /><span>Carregando...</span></div>}
        {error && (
          <div className="wealth__state wealth__state--error" role="alert">
            <IonIcon name="alert-circle-outline" /><span>Não foi possível carregar. {error}</span>
            <button type="button" className="btn btn--outline btn--small" onClick={refresh}>Tentar novamente</button>
          </div>
        )}

        {worth && (
          <article className="net-worth" aria-label="Patrimônio">
            <div className="net-worth__total">
              <span>Patrimônio</span>
              <strong className={worth.total < 0 ? 'neg' : ''}>{brl2.format(worth.total)}</strong>
            </div>
            <dl className="net-worth__parts">
              <div><dt>Em contas</dt><dd>{brl2.format(worth.accounts)}</dd></div>
              <div><dt>Investido (valor atual)</dt><dd>{brl2.format(worth.investmentsValue)}</dd></div>
              <div><dt>Lucro dos investimentos</dt><dd className={worth.investmentsProfit < 0 ? 'neg' : 'pos'}>{brl2.format(worth.investmentsProfit)}</dd></div>
              <div><dt>Dívida de empréstimos</dt><dd className={worth.loanDebt > 0 ? 'neg' : ''}>{worth.loanDebt > 0 ? '−' : ''}{brl2.format(worth.loanDebt)}</dd></div>
            </dl>
          </article>
        )}

        {result && !error && (
          <>
            <div className="wealth__section-head">
              <h2>Contas bancárias</h2>
              <button type="button" className="btn btn--primary btn--small" onClick={() => { setFormError(null); setAccountForm({ editing: null }) }}>
                <IonIcon name="add-outline" /> Nova conta
              </button>
            </div>
            {accounts.length === 0 ? (
              <div className="wealth__state"><IonIcon name="wallet-outline" /><span>Nenhuma conta ainda. Cadastre onde seu dinheiro está guardado.</span></div>
            ) : (
              <ul className="wealth__list">
                {accounts.map((a) => (
                  <li key={a.id} className="wealth-item">
                    <div className="wealth-item__main">
                      <h3>{a.name}</h3>
                      <span className="wealth-item__chip">{accountTypeLabel(a.type)}</span>
                    </div>
                    <strong className={`wealth-item__value${a.balance < 0 ? ' neg' : ''}`}>{brl2.format(a.balance)}</strong>
                    <div className="wealth-item__actions">
                      <button type="button" className="icon-btn" aria-label={`Editar ${a.name}`} onClick={() => { setFormError(null); setAccountForm({ editing: a }) }}><IonIcon name="create-outline" /></button>
                      <button type="button" className="icon-btn icon-btn--danger" aria-label={`Excluir ${a.name}`} onClick={() => setDeleting({ kind: 'account', item: a })}><IonIcon name="trash-outline" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="wealth__section-head">
              <h2>Investimentos</h2>
              <button type="button" className="btn btn--primary btn--small" onClick={() => { setFormError(null); setInvestmentForm({ editing: null }) }}>
                <IonIcon name="add-outline" /> Novo investimento
              </button>
            </div>
            {investments.length === 0 ? (
              <div className="wealth__state"><IonIcon name="trending-up-outline" /><span>Nenhum investimento ainda. Cadastre o que você tem aplicado.</span></div>
            ) : (
              <ul className="wealth__list">
                {investments.map((i) => (
                  <li key={i.id} className="wealth-item wealth-item--invest">
                    <div className="wealth-item__main">
                      <h3>{i.name}</h3>
                      <span className="wealth-item__chip">{investmentTypeLabel(i.type)}{i.institution ? ` · ${i.institution}` : ''}</span>
                      <p className="wealth-item__meta">Aplicado {brl2.format(i.investedAmount)}</p>
                    </div>
                    <div className="wealth-item__values">
                      <strong className="wealth-item__value">{brl2.format(i.currentValue)}</strong>
                      <span className={i.profit < 0 ? 'neg' : 'pos'}>
                        {i.profit >= 0 ? '+' : '−'}{brl2.format(Math.abs(i.profit))} ({i.profitPercent.toLocaleString('pt-BR')}%)
                      </span>
                    </div>
                    <div className="wealth-item__actions">
                      <button type="button" className="icon-btn" aria-label={`Editar ${i.name}`} onClick={() => { setFormError(null); setInvestmentForm({ editing: i }) }}><IonIcon name="create-outline" /></button>
                      <button type="button" className="icon-btn icon-btn--danger" aria-label={`Excluir ${i.name}`} onClick={() => setDeleting({ kind: 'investment', item: i })}><IonIcon name="trash-outline" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <AccountFormModal open={accountForm !== null} editing={accountForm?.editing ?? null} saving={saving} error={formError}
        onSave={(i) => void saveAccount(i)} onClose={() => setAccountForm(null)} />
      <InvestmentFormModal open={investmentForm !== null} editing={investmentForm?.editing ?? null} saving={saving} error={formError}
        onSave={(i) => void saveInvestment(i)} onClose={() => setInvestmentForm(null)} />
      <ConfirmDialog open={deleting !== null} title={deleting?.kind === 'account' ? 'Excluir conta?' : 'Excluir investimento?'} cancelLabel="Voltar"
        message={deleting ? `"${deleting.item.name}" será removido do seu patrimônio.` : ''}
        onConfirm={() => void confirmDelete()} onCancel={() => setDeleting(null)} />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
