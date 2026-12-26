import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { BudgetGateway } from '../../application/budgetGateway'
import { usePeriod } from '../../application/period'
import type { CardGateway } from '../../application/cardGateway'
import type { CategoryGateway } from '../../application/categoryGateway'
import type { TransactionGateway } from '../../application/transactionGateway'
import type { Card } from '../../domain/card'
import type { Category } from '../../domain/category'
import { MONTH_NAMES } from '../../domain/dashboard'
import { groupInvoices, type CreateTransactionInput, type MonthTransactions, type Transaction } from '../../domain/transaction'
import type { ExpenseAdvice } from '../../domain/advice'
import { ActionSheet } from '../components/ActionSheet'
import { AdviceCard } from '../components/AdviceCard'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { brl2 } from '../dashboard/format'
import { MonthSelector } from '../dashboard/MonthSelector'
import { InvoiceGroupRow } from './InvoiceGroupRow'
import { SettleModal } from './SettleModal'
import { TransactionFormModal } from './TransactionFormModal'
import { TransactionRow } from './TransactionRow'
import './transactions.css'

type TypeFilter = 'all' | 'Income' | 'Expense'
type StatusFilter = 'all' | 'Pending' | 'Paid'

const TYPE_CHIPS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Todos' }, { value: 'Income', label: 'Entradas' }, { value: 'Expense', label: 'Saídas' },
]
const STATUS_CHIPS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas situações' }, { value: 'Pending', label: 'Pendentes' }, { value: 'Paid', label: 'Pagos / Recebidos' },
]

interface Props {
  gateway: TransactionGateway
  categoryGateway: CategoryGateway
  cardGateway: CardGateway
  budgetGateway: BudgetGateway
}

export function TransactionsPage({ gateway, categoryGateway, cardGateway, budgetGateway }: Props) {
  const [period, setPeriod] = usePeriod()
  const [reload, setReload] = useState(0)
  const key = `${period.year}-${period.month}-${reload}`
  // O resultado guarda a chave de origem: "carregando" é derivado (chave pedida ≠ chave carregada).
  const [result, setResult] = useState<{ key: string; data: MonthTransactions | null; error: string | null } | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [cards, setCards] = useState<Card[]>([])
  // Teto de gastos do mês (Planejamento); o resultado guarda o mês de origem para não mostrar o de outro mês.
  const [budget, setBudget] = useState<{ month: string; planned: number } | null>(null)

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const [form, setForm] = useState<{ editing: Transaction | null } | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null)
  const [sheetFor, setSheetFor] = useState<Transaction | null>(null)
  const [advice, setAdvice] = useState<ExpenseAdvice | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.listMonth(period.year, period.month)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ key, data: null, error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, key, period.year, period.month])

  useEffect(() => {
    let cancelled = false
    budgetGateway.summary(period.year, period.month, 'Expense')
      .then((b) => !cancelled && setBudget({ month: `${period.year}-${period.month}`, planned: b.totals.planned }))
      .catch(() => !cancelled && setBudget(null))
    return () => { cancelled = true }
  }, [budgetGateway, period.year, period.month, reload])

  useEffect(() => {
    void categoryGateway.list().then(setCategories).catch(() => setCategories([]))
    void cardGateway.list().then(setCards).catch(() => setCards([]))
  }, [categoryGateway, cardGateway])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const loading = result?.key !== key
  const data = result?.key === key ? result.data : null
  const error = result?.key === key ? result.error : null
  const periodLabel = `${MONTH_NAMES[period.month - 1]} ${period.year}`

  const items = useMemo(() => (data?.items ?? []).filter((t) =>
    (typeFilter === 'all' || t.type === typeFilter) && (statusFilter === 'all' || t.status === statusFilter),
  ), [data, typeFilter, statusFilter])

  // As compras de cada cartão viram uma linha só ("Fatura {cartão}"), que leva à fatura detalhada.
  const rows = useMemo(() => groupInvoices(items), [items])

  const shift = (delta: number) => setPeriod((p) => {
    const d = new Date(p.year, p.month - 1 + delta, 1)
    return { month: d.getMonth() + 1, year: d.getFullYear() }
  })

  const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback)

  async function save(input: CreateTransactionInput) {
    setSaving(true)
    setFormError(null)
    try {
      const editing = form?.editing
      if (editing) {
        await gateway.update(editing.id, input)
        setToast({ text: 'Transação atualizada com sucesso!', tone: 'success' })
      } else {
        const created = await gateway.create(input)
        setToast({ text: created.length > 1 ? `${created.length} parcelas registradas com sucesso!` : 'Transação criada com sucesso!', tone: 'success' })
        // Parecer da despesa nova (só para um lançamento; falha do parecer nunca atrapalha o salvamento).
        if (created.length === 1 && created[0].type === 'Expense') {
          gateway.advice(created[0].id).then(setAdvice).catch(() => undefined)
        }
      }
      setForm(null)
      refresh()
    } catch (e) {
      setFormError(message(e, 'Erro ao salvar transação. Verifique os campos.'))
    } finally {
      setSaving(false)
    }
  }

  const [settling, setSettling] = useState<Transaction | null>(null)
  const [settleBusy, setSettleBusy] = useState(false)
  const [settleError, setSettleError] = useState<string | null>(null)

  function settle(tx: Transaction) {
    setSettleError(null)
    setSettling(tx)
  }

  async function confirmSettle(amount: number, leaveRemainderPending: boolean, paymentDate: string) {
    if (!settling) return
    setSettleBusy(true)
    setSettleError(null)
    try {
      await gateway.settle(settling.id, amount, leaveRemainderPending, paymentDate)
      const diff = settling.amount - amount
      const text = leaveRemainderPending ? `${settling.type === 'Income' ? 'Recebido' : 'Pago'} ${brl2.format(amount)}. Restam ${brl2.format(diff)} pendentes.`
        : diff === 0 ? 'Lançamento marcado como pago!'
        : settling.type === 'Expense' && diff > 0 ? `Pago! Você economizou ${brl2.format(diff)}.`
        : 'Lançamento marcado como pago com o valor informado.'
      setSettling(null)
      setToast({ text, tone: 'success' })
      refresh()
    } catch (e) {
      setSettleError(message(e, 'Erro ao efetivar lançamento.'))
    } finally {
      setSettleBusy(false)
    }
  }

  const [pendingSkip, setPendingSkip] = useState<Transaction | null>(null)

  async function confirmSkip() {
    const tx = pendingSkip
    setPendingSkip(null)
    if (!tx) return
    try {
      await gateway.skip(tx.id)
      setToast({ text: 'Ocorrência pulada neste mês.', tone: 'success' })
      refresh()
    } catch (e) {
      setToast({ text: message(e, 'Erro ao pular ocorrência.'), tone: 'danger' })
    }
  }

  async function confirmDelete() {
    const tx = pendingDelete
    setPendingDelete(null)
    if (!tx) return
    try {
      await gateway.remove(tx.id)
      setToast({ text: tx.isRecurring ? 'Conta recorrente cancelada.' : 'Lançamento excluído.', tone: 'success' })
      refresh()
    } catch (e) {
      setToast({ text: message(e, 'Erro ao excluir lançamento.'), tone: 'danger' })
    }
  }

  const openForm = (editing: Transaction | null) => { setFormError(null); setForm({ editing }) }
  const t = data?.totals
  const planned = budget?.month === `${period.year}-${period.month}` ? budget.planned : 0
  const executed = t?.expensePaid ?? 0
  const budgetPercent = data && planned > 0 ? Math.min(100, (executed / planned) * 100) : null
  // Sem dados (carregando ou erro) mostra um traço, nunca um zero falso.
  const money = (n: number) => (data ? brl2.format(n) : '——')

  return (
    <section className="transactions-page screen" aria-labelledby="transactions-title">
      <header className="transactions-page__header">
        <div>
          <p className="transactions-page__eyebrow">{periodLabel}</p>
          <h1 id="transactions-title">Lançamentos</h1>
          <p className="transactions-page__intro">Central de entradas, saídas, cartões e parcelas do mês.</p>
        </div>
        <div className="transactions-page__controls">
          <button type="button" className="transactions-page__add-btn" onClick={() => openForm(null)} aria-label="Nova Transação">
            <IonIcon name="add-outline" /><span>Nova Transação</span>
          </button>
          <MonthSelector month={period.month} year={period.year}
            onMonth={(month) => setPeriod((p) => ({ ...p, month }))} onPrev={() => shift(-1)} onNext={() => shift(1)} />
          <button type="button" className="transactions-page__refresh" onClick={refresh} aria-label="Atualizar lançamentos">
            <IonIcon name="refresh-outline" />
          </button>
        </div>
      </header>

      <div className="transactions-filters" role="region" aria-label="Filtros de lançamentos">
        <div className="transactions-filters__group" role="group" aria-label="Filtrar por tipo">
          {TYPE_CHIPS.map((c) => (
            <button key={c.value} type="button" aria-pressed={typeFilter === c.value}
              className={`transactions-filters__chip${typeFilter === c.value ? ' transactions-filters__chip--active' : ''}`}
              onClick={() => setTypeFilter(c.value)}>{c.label}</button>
          ))}
        </div>
        <div className="transactions-filters__group" role="group" aria-label="Filtrar por situação">
          {STATUS_CHIPS.map((c) => (
            <button key={c.value} type="button" aria-pressed={statusFilter === c.value}
              className={`transactions-filters__chip${statusFilter === c.value ? ' transactions-filters__chip--active' : ''}`}
              onClick={() => setStatusFilter(c.value)}>{c.label}</button>
          ))}
        </div>
      </div>

      <div className="transactions-summary" aria-label="Resumo do mês">
        <article className="transactions-summary__card transactions-summary__card--income">
          <span>Entradas no mês</span>
          <strong>{money(t?.income ?? 0)}</strong>
          <small className="transactions-summary__sub">Recebido: {money(t?.incomePaid ?? 0)} · A receber: {money(t?.incomePending ?? 0)}</small>
        </article>
        <article className="transactions-summary__card transactions-summary__card--expense">
          <span>Saídas no mês (inclui cartão)</span>
          <strong>{money(t?.expense ?? 0)}</strong>
          <small className="transactions-summary__sub">Pago: {money(t?.expensePaid ?? 0)} · A pagar: {money(t?.expensePending ?? 0)}</small>
        </article>
        <article className="transactions-summary__card transactions-summary__card--expense">
          <span>Cartão no mês</span>
          <strong>{money(t?.card ?? 0)}</strong>
          <small className="transactions-summary__sub">Pago: {money(t?.cardPaid ?? 0)} · A pagar: {money(t?.cardPending ?? 0)}</small>
          <small className="transactions-summary__sub">Já incluído nas saídas do mês</small>
        </article>
        <article className="transactions-summary__card transactions-summary__card--pending">
          <span>Lançamentos pendentes</span>
          <strong>{data ? t?.pendingCount ?? 0 : '——'}</strong>
          <small className="transactions-summary__sub">Itens aguardando baixa no mês</small>
        </article>
      </div>

      <div className="transactions-budget" aria-label="Orçamento planejado x executado">
        <div className="transactions-budget__top">
          <div className="transactions-budget__info">
            <IonIcon name="pie-chart-outline" />
            <span>
              Executado (saídas pagas): <strong>{money(executed)}</strong>
              {planned > 0
                ? <> de <strong>{brl2.format(planned)}</strong> planejados{budgetPercent !== null && ` (${Math.round(budgetPercent)}%)`}</>
                : <> — sem orçamento definido para o mês</>}
            </span>
          </div>
          <Link to="/planejamento" className="transactions-budget__link">Ajustar orçamento</Link>
        </div>
        {budgetPercent !== null && (
          <div className="transactions-budget__bar" role="progressbar" aria-valuenow={Math.round(budgetPercent)} aria-valuemin={0} aria-valuemax={100}>
            <div className={`transactions-budget__fill${executed > planned ? ' transactions-budget__fill--danger' : ''}`} style={{ width: `${budgetPercent}%` }} />
          </div>
        )}
      </div>

      <section className="transactions-list" aria-labelledby="transactions-list-title">
        <div className="transactions-list__header">
          <h2 id="transactions-list-title">Movimentações recentes</h2>
          <span>{data ? items.length : '——'} lançamentos</span>
        </div>

        {loading && <div className="transactions-list__state" role="status"><span className="spinner" /><span>Carregando lançamentos...</span></div>}

        {error && (
          <div className="transactions-list__state transactions-list__state--error" role="alert">
            <span>Não foi possível carregar os lançamentos. {error}</span>
            <button type="button" className="btn btn--outline" onClick={refresh}><IonIcon name="refresh-outline" /> Tentar novamente</button>
          </div>
        )}

        {data && items.length === 0 && (
          <div className="transactions-list__state"><span>Nenhum lançamento encontrado para {periodLabel}.</span></div>
        )}

        {data && items.length > 0 && (
          <div className="transactions-list__items">
            {rows.map((row) => row.kind === 'invoice'
              ? <InvoiceGroupRow key={`fatura-${row.group.cardId}`} group={row.group} />
              : (
                <TransactionRow key={row.tx.id} tx={row.tx}
                  onOpen={() => openForm(row.tx)} onEdit={() => openForm(row.tx)} onSettle={() => void settle(row.tx)}
                  onDelete={() => setPendingDelete(row.tx)} onSkip={() => setPendingSkip(row.tx)} onMore={() => setSheetFor(row.tx)} />
              ))}
          </div>
        )}
      </section>

      <button type="button" className="transactions-page__fab" onClick={() => openForm(null)} aria-label="Adicionar Nova Transação">
        <IonIcon name="add-outline" />
      </button>

      <TransactionFormModal open={form !== null} editing={form?.editing ?? null} categories={categories} cards={cards}
        saving={saving} error={formError} onSave={(input) => void save(input)} onClose={() => setForm(null)} />
      <ConfirmDialog open={pendingDelete !== null} title={pendingDelete?.isRecurring ? 'Cancelar conta?' : 'Excluir lançamento?'}
        message={pendingDelete ? (pendingDelete.isRecurring
          ? `"${pendingDelete.description}" deixará de aparecer neste mês. As próximas ocorrências continuam.`
          : `Deseja realmente excluir "${pendingDelete.description}"?`) : ''}
        confirmLabel={pendingDelete?.isRecurring ? 'Cancelar conta' : 'Excluir'} cancelLabel={pendingDelete?.isRecurring ? 'Voltar' : 'Cancelar'}
        onConfirm={() => void confirmDelete()} onCancel={() => setPendingDelete(null)} />
      <SettleModal tx={settling} saving={settleBusy} error={settleError} onConfirm={(a, leave, date) => void confirmSettle(a, leave, date)} onClose={() => setSettling(null)} />

      <ConfirmDialog open={pendingSkip !== null} title="Pular este mês?"
        message={pendingSkip ? `"${pendingSkip.description}" não será considerada neste mês. As próximas ocorrências continuam.` : ''}
        confirmLabel="Pular" cancelLabel="Voltar"
        onConfirm={() => void confirmSkip()} onCancel={() => setPendingSkip(null)} />
      <ActionSheet open={sheetFor !== null} title={sheetFor?.description ?? ''} onClose={() => setSheetFor(null)}
        actions={sheetFor ? [
          ...(sheetFor.status === 'Pending' ? [{ label: sheetFor.type === 'Income' ? 'Receber' : 'Pagar', onSelect: () => void settle(sheetFor) }] : []),
          ...(sheetFor.status === 'Pending' && sheetFor.isRecurring ? [{ label: 'Pular este mês', onSelect: () => setPendingSkip(sheetFor) }] : []),
          { label: 'Editar', onSelect: () => openForm(sheetFor) },
          { label: sheetFor.isRecurring ? 'Cancelar conta' : 'Excluir', destructive: true, onSelect: () => setPendingDelete(sheetFor) },
        ] : []} />
      <Modal open={advice !== null} title="Parecer do gasto" onClose={() => setAdvice(null)}>
        {advice && <>
          <AdviceCard advice={advice} />
          <div className="modal-buttons"><button type="button" className="btn btn--primary" onClick={() => setAdvice(null)}>Entendi</button></div>
        </>}
      </Modal>
      <Toast toast={toast} onDone={() => setToast(null)} />
    </section>
  )
}
