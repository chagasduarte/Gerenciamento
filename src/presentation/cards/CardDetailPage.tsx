import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { CardGateway } from '../../application/cardGateway'
import { usePeriod } from '../../application/period'
import type { CategoryGateway } from '../../application/categoryGateway'
import { INVOICE_STATUS, invoiceMonthOf, usageRatio, type CardInput, type CardInvoice, type InvoiceItem, type PurchaseInput } from '../../domain/card'
import type { Category } from '../../domain/category'
import { MONTH_NAMES } from '../../domain/dashboard'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { brl2 } from '../dashboard/format'
import { MonthSelector } from '../dashboard/MonthSelector'
import { CardFormModal } from './CardFormModal'
import { PurchaseFormModal } from './PurchaseFormModal'
import '../components/components.css'
import './cardDetail.css'

const dateBr = (iso: string) => iso.split('-').reverse().join('/')

type Confirm = { kind: 'pay' } | { kind: 'delete'; item: InvoiceItem } | null

export function CardDetailPage({ gateway, categoryGateway }: { gateway: CardGateway; categoryGateway: CategoryGateway }) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [{ month, year }, setPeriod] = usePeriod()
  const [reload, setReload] = useState(0)
  const key = `${id}|${year}|${month}|${reload}`
  // "Carregando" é derivado: o resultado guarda a chave de origem e os dados antigos ficam na tela até os novos chegarem.
  const [result, setResult] = useState<{ key: string; data: CardInvoice | null; error: string | null } | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [purchase, setPurchase] = useState<{ open: boolean; item: InvoiceItem | null }>({ open: false, item: null })
  const [editCard, setEditCard] = useState(false)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.invoice(id, year, month)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ key, data: null, error: e instanceof Error ? e.message : 'Não foi possível carregar o cartão.' }))
    return () => { cancelled = true }
  }, [gateway, id, year, month, key])

  useEffect(() => {
    void categoryGateway.list().then(setCategories).catch(() => setCategories([]))
  }, [categoryGateway])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const data = result?.data ?? null
  const loading = result?.key !== key
  const error = result?.key === key ? result.error : null
  const card = data?.card
  const invoice = data?.invoice ?? null
  const ratio = card ? usageRatio(card.committed, card.limit) : 0
  const title = `${MONTH_NAMES[month - 1]} ${year}`
  const busyAny = busy || loading

  const goMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    setPeriod({ year: d.getFullYear(), month: d.getMonth() + 1 })
  }
  const failure = (e: unknown, fallback: string) => setToast({ text: e instanceof Error ? e.message : fallback, tone: 'danger' })

  async function savePurchase(input: PurchaseInput, item: InvoiceItem | null) {
    if (!card) return
    if (input.amount - (item?.amount ?? 0) > card.available) throw new Error('Limite insuficiente para este valor.')
    if (item) await gateway.updatePurchase(item.id, input)
    else {
      await gateway.createPurchase(card.id, input)
      const target = invoiceMonthOf(input.date!, card.invoiceDay)
      setPeriod({ year: target.year, month: target.month })
    }
    setPurchase({ open: false, item: null })
    setToast({ text: item ? 'Despesa atualizada.' : 'Compra registrada com sucesso!', tone: 'success' })
    refresh()
  }

  async function saveCard(input: CardInput, cardId: string | null) {
    if (!cardId) return
    await gateway.update(cardId, input)
    setEditCard(false)
    setToast({ text: 'Cartão atualizado com sucesso!', tone: 'success' })
    refresh()
  }

  async function runConfirmed() {
    const action = confirm
    setConfirm(null)
    if (!action) return
    setBusy(true)
    try {
      if (action.kind === 'pay') {
        await gateway.payInvoice(id, year, month)
        setToast({ text: 'Fatura quitada com sucesso! Seu limite foi restabelecido.', tone: 'success' })
      } else {
        await gateway.deletePurchase(action.item.id)
        setToast({ text: 'Compra e parcelas excluídas.', tone: 'success' })
      }
      refresh()
    } catch (e) {
      failure(e, action.kind === 'pay' ? 'Erro ao pagar fatura.' : 'Erro ao excluir despesa.')
    } finally {
      setBusy(false)
    }
  }

  const confirmCopy = useMemo(() => {
    if (confirm?.kind === 'pay' && invoice)
      return { title: 'Pagar Fatura', message: `${title} - Total: ${brl2.format(invoice.total)}. Deseja confirmar a liquidação desta fatura? O limite disponível do seu cartão será recomposto imediatamente.`, label: 'Confirmar Pagamento' }
    if (confirm?.kind === 'delete')
      return { title: 'Excluir despesa do cartão?', message: `${confirm.item.description}: a compra inteira e todas as suas ${confirm.item.installmentTotal ?? 1} parcela(s) serão excluídas definitivamente, inclusive as já pagas. Deseja continuar?`, label: 'Excluir compra' }
    return { title: '', message: '', label: '' }
  }, [confirm, invoice, title])

  return (
    <div className="cd-page screen">
      <header className="screen-header">
        <Link to="/cartoes" className="screen-header__btn" aria-label="Voltar"><IonIcon name="arrow-back-outline" /></Link>
        <h1>Gestão do Cartão</h1>
        {card && <button type="button" className="screen-header__btn" onClick={() => setEditCard(true)} aria-label="Editar Cartão"><IonIcon name="create-outline" /></button>}
        <button type="button" className="screen-header__btn" onClick={() => setPurchase({ open: true, item: null })} disabled={!card} aria-label="Nova Compra"><IonIcon name="add-outline" /></button>
      </header>

      <div className="cd-content">
        <div className="cd-toolbar">
          <MonthSelector month={month} year={year} onMonth={(m) => setPeriod((p) => ({ ...p, month: m }))} onPrev={() => goMonth(-1)} onNext={() => goMonth(1)} />
        </div>

        {!card && loading && <div className="screen-state" role="status"><span className="spinner" /><p>Carregando dados do cartão e faturas...</p></div>}

        {!card && error && (
          <div className="screen-state screen-state--error" role="alert">
            <IonIcon name="alert-circle-outline" />
            <h2>Não foi possível carregar o cartão</h2>
            <p>{error}</p>
            <button type="button" className="btn btn--outline" onClick={refresh}>Tentar Novamente</button>
            <button type="button" className="btn btn--outline" onClick={() => navigate('/cartoes')}>Voltar aos cartões</button>
          </div>
        )}

        {card && data && (
          <div className={loading ? 'cd-body cd-body--loading' : 'cd-body'} aria-busy={loading}>
            <section className="cd-surface" style={{ '--card-color': card.color || 'var(--color-line-strong)' } as CSSProperties}>
              <div className="cd-surface__top">
                <div className="cd-brand"><IonIcon name="card-outline" /><span>{card.brand || 'Crédito'}</span></div>
                <span className="cd-pill">Ativo</span>
              </div>
              <div className="cd-surface__middle">
                <h2>{card.name}</h2>
                <div className="cd-dates">
                  <div className="cd-chip"><span>Fechamento</span><strong>Dia {card.invoiceDay}</strong></div>
                  <div className="cd-chip"><span>Vencimento</span><strong>Dia {card.dueDay ?? '—'}</strong></div>
                  <div className="cd-chip cd-chip--best"><span>Melhor Compra</span><strong>Dia {data.bestPurchaseDay}</strong></div>
                </div>
              </div>
              <div className="cd-limits">
                <div className="cd-limits__row"><span>Consumo do Limite</span><span>{brl2.format(card.committed)} / {brl2.format(card.limit)}</span></div>
                <div className={`segbar segbar--large segbar--${ratio > 0.85 ? 'out' : ratio > 0.65 ? 'mid' : 'in'}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} aria-label="Limite utilizado">
                  <span style={{ width: `${ratio * 100}%` }} />
                </div>
                <div className="cd-limits__row cd-limits__row--foot">
                  <span>Disponível: <strong>{brl2.format(card.available)}</strong></span>
                  <span className="cd-limits__used">{(ratio * 100).toFixed(0)}% usado</span>
                </div>
              </div>
            </section>

            <section className="cd-invoice">
              <div className="cd-invoice__nav">
                <button type="button" className="cd-arrow" onClick={() => goMonth(-1)} aria-label="Mês anterior"><IonIcon name="chevron-back-outline" /></button>
                <div className="cd-invoice__head">
                  <span className="cd-invoice__title">{title}</span>
                  {invoice && <span className={`cd-badge cd-badge--${INVOICE_STATUS[invoice.status].tone}`}>{INVOICE_STATUS[invoice.status].label}</span>}
                </div>
                <button type="button" className="cd-arrow" onClick={() => goMonth(1)} aria-label="Próximo mês"><IonIcon name="chevron-forward-outline" /></button>
              </div>

              {invoice ? (
                <div className="cd-invoice__summary">
                  <div className="cd-invoice__amount"><span>Total da Fatura</span><strong>{brl2.format(invoice.total)}</strong></div>
                  <div className="cd-invoice__due">
                    <div><IonIcon name="time-outline" /><span>Fecha em: <strong>{dateBr(invoice.closingDate)}</strong></span></div>
                    <div><IonIcon name="calendar-outline" /><span>Vence em: <strong>{dateBr(invoice.dueDate)}</strong></span></div>
                  </div>
                  {invoice.status !== 'Paid' ? (
                    <button type="button" className="btn btn--primary cd-pay" onClick={() => setConfirm({ kind: 'pay' })} disabled={busyAny}>
                      <IonIcon name="checkmark-circle-outline" /> Pagar Fatura
                    </button>
                  ) : (
                    <div className="cd-paid"><IonIcon name="shield-checkmark-outline" /><span>Fatura Liquidada</span></div>
                  )}
                </div>
              ) : (
                <div className="cd-empty cd-empty--month">
                  <IonIcon name="calendar-outline" />
                  <p>Nenhuma fatura deste cartão vence em {title}.</p>
                </div>
              )}
            </section>

            <section className="cd-items">
              <div className="cd-items__head">
                <div><h3>Lançamentos da Fatura</h3><p>Compras à vista e cotas parceladas vinculadas a este período</p></div>
                <span className="cd-count"><IonIcon name="receipt-outline" /> {invoice?.items.length ?? 0} itens</span>
              </div>

              {invoice && invoice.items.length > 0 ? (
                <ul className="cd-list">
                  {invoice.items.map((item) => (
                    <li key={item.id} className="cd-item">
                      <div className="cd-item__icon" style={{ color: item.categoryColor || 'var(--color-muted)' }}><IonIcon name={item.categoryIcon || 'pricetag-outline'} /></div>
                      <div className="cd-item__main">
                        <span className="cd-item__title">{item.description}</span>
                        <div className="cd-item__meta">
                          <span>{dateBr(item.purchaseDate)}</span>
                          {item.installmentTotal && item.installmentTotal > 1
                            ? <span className="cd-tag cd-tag--parcel">Parcela {item.installmentNumber} de {item.installmentTotal}</span>
                            : <span className="cd-tag">À vista</span>}
                          {item.category && <span>• {item.category}{item.subcategory && ` · ${item.subcategory}`}</span>}
                        </div>
                      </div>
                      <div className="cd-item__amount">
                        <span>{brl2.format(item.amount)}</span>
                        <div className="cd-item__actions">
                          <button type="button" onClick={() => setPurchase({ open: true, item })} disabled={busyAny} aria-label={`Editar despesa ${item.description}`}><IonIcon name="create-outline" /> Editar</button>
                          <button type="button" className="cd-danger" onClick={() => setConfirm({ kind: 'delete', item })} disabled={busyAny} aria-label={`Remover compra ${item.description}`}><IonIcon name="trash-outline" /> Remover</button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="cd-empty"><IonIcon name="receipt-outline" /><p>Nenhum lançamento registrado nesta fatura até o momento.</p></div>
              )}
            </section>
          </div>
        )}
      </div>

      {card && <button type="button" className="screen-fab" onClick={() => setPurchase({ open: true, item: null })} aria-label="Nova Compra"><IonIcon name="add-outline" /></button>}

      <PurchaseFormModal open={purchase.open} item={purchase.item} categories={categories} onClose={() => setPurchase((p) => ({ ...p, open: false }))} onSave={savePurchase} />
      <CardFormModal open={editCard} card={card ?? null} onClose={() => setEditCard(false)} onSave={saveCard} />
      <ConfirmDialog open={confirm !== null} title={confirmCopy.title} message={confirmCopy.message} confirmLabel={confirmCopy.label}
        onConfirm={() => void runConfirmed()} onCancel={() => setConfirm(null)} />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
