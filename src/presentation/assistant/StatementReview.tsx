import { useEffect, useMemo, useState } from 'react'
import type { StatementGateway } from '../../application/statementGateway'
import type { Card } from '../../domain/card'
import type { Category } from '../../domain/category'
import {
  STATEMENT_KINDS, descriptionKey, isExcludedKind, monthLabel, purchaseCount, type StatementItem, type StatementPreview,
} from '../../domain/statement'
import type { TransactionType } from '../../domain/transaction'
import { IonIcon } from '../components/IonIcon'
import { brl2 } from '../dashboard/format'

interface Props {
  preview: StatementPreview
  categories: Category[]
  gateway: StatementGateway
  /** Fatura de cartão: cartões do usuário e como recarregar a prévia quando ele troca o cartão. */
  cards?: Card[]
  onCardChange?(cardId: string): Promise<void>
}

interface Row { include: boolean; categoryId: string; type: TransactionType; byAi: boolean; touched: boolean }

const BATCH = 20
const dateBr = (iso: string) => iso.split('-').reverse().join('/')

/** Conferência do extrato: o usuário escolhe o que importar e ajusta categorias antes de gravar. */
export function StatementReview({ preview, categories, gateway, cards = [], onCardChange }: Props) {
  const invoice = preview.invoice ?? null
  // Duplicatas e movimentações que não são gasto/receita (transferência, fatura, aplicação) começam desmarcadas.
  const [rows, setRows] = useState<Row[]>(() =>
    preview.items.map((i) => ({
      include: !i.duplicate && !isExcludedKind(i.kind), categoryId: i.categoryId ?? '', type: i.type, byAi: false, touched: false,
    })))
  // saving = entregando à fila; waiting = na fila/gravando (acompanhando o recibo); done/error = fim.
  const [state, setState] = useState<{ kind: 'idle' | 'saving' | 'waiting' | 'done' | 'error'; text?: string }>({ kind: 'idle' })
  const [jobId, setJobId] = useState<string | null>(null)
  // Fatura: se o vencimento já passou, sugere que ela já foi paga (o usuário confirma).
  const [invoicePaid, setInvoicePaid] = useState(invoice?.suggestPaid ?? false)
  const [switching, setSwitching] = useState<string | null>(null)

  // Descrições sem categoria (uma por grupo parecido) que a IA local vai tentar categorizar.
  const aiGroups = useMemo(() => {
    const groups = new Map<string, { description: string; type: TransactionType }>()
    for (const item of preview.items) {
      if (!item.needsAi || item.categoryId) continue
      const key = `${item.type}:${descriptionKey(item.description)}`
      if (!groups.has(key)) groups.set(key, { description: item.description, type: item.type })
    }
    return [...groups.entries()]
  }, [preview])
  const [ai, setAi] = useState<{ done: number; failed: string | null; running: boolean }>({ done: 0, failed: null, running: aiGroups.length > 0 })

  useEffect(() => {
    if (aiGroups.length === 0) return
    let cancelled = false
    void (async () => {
      for (let start = 0; start < aiGroups.length; start += BATCH) {
        const slice = aiGroups.slice(start, start + BATCH)
        try {
          const result = await gateway.categorize(slice.map(([, g]) => ({ description: g.description, type: g.type })))
          if (cancelled) return
          const found = new Map<string, string>()
          slice.forEach(([key], idx) => { if (result[idx]?.categoryId) found.set(key, result[idx].categoryId as string) })
          setRows((list) => list.map((row, i) => {
            const item = preview.items[i]
            const id = found.get(`${item.type}:${descriptionKey(item.description)}`)
            return id && !row.touched && row.categoryId === '' ? { ...row, categoryId: id, byAi: true } : row
          }))
          setAi((s) => ({ ...s, done: Math.min(aiGroups.length, start + BATCH) }))
        } catch (e) {
          if (!cancelled) setAi((s) => ({ ...s, running: false, failed: e instanceof Error ? e.message : 'A IA não respondeu.' }))
          return
        }
      }
      if (!cancelled) setAi((s) => ({ ...s, running: false }))
    })()
    return () => { cancelled = true }
  }, [aiGroups, gateway, preview])

  // Acompanha a importação até a API terminar de gravar. Falhas passageiras de rede não interrompem o acompanhamento.
  useEffect(() => {
    if (!jobId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const startedAt = Date.now()
    const poll = async () => {
      try {
        const job = await gateway.job(jobId)
        if (cancelled) return
        if (job.status === 'Completed') {
          setState({ kind: 'done', text: `${job.processed} ${job.processed === 1 ? 'lançamento importado' : 'lançamentos importados'}.` })
          return
        }
        if (job.status === 'Failed') {
          setState({ kind: 'error', text: job.error ?? 'A importação falhou. Nenhum lançamento foi gravado.' })
          return
        }
      } catch { /* tenta de novo no próximo ciclo */ }
      if (cancelled) return
      if (Date.now() - startedAt > 180_000) {
        setState({ kind: 'done', text: 'A importação continua em segundo plano e será concluída em instantes.' })
        return
      }
      timer = setTimeout(() => void poll(), 1200)
    }
    timer = setTimeout(() => void poll(), 600)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [jobId, gateway])

  const picked = preview.items.filter((_, i) => rows[i].include)
  const typeOf = (item: StatementItem) => rows[preview.items.indexOf(item)].type
  const income = picked.filter((i) => typeOf(i) === 'Income').reduce((s, i) => s + i.amount, 0)
  const expense = picked.filter((i) => typeOf(i) === 'Expense').reduce((s, i) => s + i.amount, 0)
  const createdCount = picked.reduce((s, i) => s + purchaseCount(i), 0)
  const needsCard = invoice !== null && !invoice.cardId
  const locked = state.kind === 'saving' || state.kind === 'waiting' || state.kind === 'done'
  const excluded = preview.items.filter((i) => isExcludedKind(i.kind)).length

  function update(index: number, partial: Partial<Row>) {
    setRows((list) => list.map((r, i) => (i === index ? { ...r, ...partial } : r)))
  }
  const setAll = (include: boolean) => setRows((list) => list.map((r) => ({ ...r, include })))

  async function changeCard(cardId: string) {
    if (!onCardChange || !cardId) return
    setSwitching(cardId)
    try { await onCardChange(cardId) }
    catch (e) { setSwitching(null); setState({ kind: 'error', text: e instanceof Error ? e.message : 'Não foi possível trocar o cartão.' }) }
  }

  async function confirm() {
    setState({ kind: 'saving' })
    try {
      const job = await gateway.import(picked.map((item) => ({
        type: typeOf(item), description: item.description, amount: item.amount, date: item.date,
        categoryId: rows[preview.items.indexOf(item)].categoryId || null,
        card: invoice?.cardId ? {
          cardId: invoice.cardId, invoiceMonth: invoice.invoiceMonth, invoicePaid,
          installmentNumber: item.installmentNumber ?? null, installmentTotal: item.installmentTotal ?? null,
        } : undefined,
      })))
      setState({ kind: 'waiting' })
      setJobId(job.id)
    } catch (e) {
      setState({ kind: 'error', text: e instanceof Error ? e.message : 'Não foi possível importar.' })
    }
  }

  return (
    <div className="statement" aria-label={invoice ? 'Conferência da fatura' : 'Conferência do extrato'}>
      {invoice && (
        <div className="statement__invoice">
          <p className="statement__summary">
            <strong>Fatura de cartão</strong> · fecha em {monthLabel(invoice.invoiceMonth, 0, true)} · vence em {dateBr(invoice.dueDate)}
            {invoice.invoiceTotal !== null && <> · a pagar {brl2.format(invoice.invoiceTotal)}</>}
          </p>
          <div className="form-group">
            <label htmlFor="invoice-card">Lançar as despesas no cartão</label>
            <select id="invoice-card" value={invoice.cardId ?? ''} disabled={locked || switching !== null || cards.length === 0}
              aria-invalid={needsCard} onChange={(e) => void changeCard(e.target.value)}>
              {needsCard && <option value="">Escolha o cartão…</option>}
              {cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {cards.length === 0 && <small className="field-error">Cadastre um cartão em Cartões antes de importar a fatura.</small>}
            {needsCard && cards.length > 0 && <small className="field-error">Escolha o cartão para ver o que já está lançado.</small>}
          </div>
          <label className="check-row">
            <input type="checkbox" checked={invoicePaid} disabled={locked} onChange={(e) => setInvoicePaid(e.target.checked)} />
            <span>Esta fatura já foi paga. As compras dela entram como pagas; parcelas de faturas anteriores sempre entram como pagas e as próximas ficam pendentes.</span>
          </label>
          {invoice.ignoredCredits > 0 && (
            <p className="statement__summary">
              {invoice.ignoredCredits} crédito(s) de {brl2.format(invoice.ignoredCreditsTotal)} não importado(s) (pagamento da fatura anterior): só as despesas entram.
            </p>
          )}
        </div>
      )}
      <p className="statement__summary">
        {preview.items.length} {invoice ? 'despesas lidas' : 'lançamentos lidos'}
        {excluded > 0 && <> · <strong>{excluded}</strong> transferências, faturas e aplicações (desmarcadas)</>}
        {preview.duplicates > 0 && <> · <strong>{preview.duplicates}</strong> possível(is) duplicata(s) (desmarcadas)</>}
        {preview.skipped > 0 && <> · {preview.skipped} linha(s) ignorada(s)</>}
      </p>

      {preview.warning && <p className="statement__warning" role="note"><IonIcon name="alert-circle-outline" /> {preview.warning}</p>}
      {aiGroups.length > 0 && (
        <p className="statement__ai" role="status">
          {ai.running && <><span className="dots" aria-hidden="true" /> Categorizando com a IA do servidor… {ai.done}/{aiGroups.length}</>}
          {!ai.running && !ai.failed && <><IonIcon name="sparkles-outline" /> Categorias sugeridas pela IA estão marcadas com "IA". Confira antes de importar.</>}
          {ai.failed && <><IonIcon name="alert-circle-outline" /> {ai.failed} As linhas sem categoria ficam assim; você pode escolher manualmente.</>}
        </p>
      )}

      <div className="statement__bulk">
        <button type="button" className="btn btn--outline btn--small" disabled={locked} onClick={() => setAll(true)}>Marcar todas</button>
        <button type="button" className="btn btn--outline btn--small" disabled={locked} onClick={() => setAll(false)}>Desmarcar todas</button>
      </div>

      <ul className="statement__list">
        {preview.items.map((item, i) => {
          const row = rows[i]
          const options = categories.filter((c) => c.type === row.type)
          const kindLabel = item.kind ? STATEMENT_KINDS[item.kind].label : null
          return (
            <li key={`${item.date}-${i}`} className={`statement__item${row.include ? '' : ' statement__item--off'}`}>
              <label className="statement__check">
                <input type="checkbox" checked={row.include} disabled={locked}
                  aria-label={`Importar ${item.description}`} onChange={(e) => update(i, { include: e.target.checked })} />
              </label>
              <div className="statement__main">
                <span className="statement__desc">{item.description}</span>
                <span className="statement__meta">
                  {dateBr(item.date)}
                  {item.cardEnding && <> · cartão final {item.cardEnding}</>}
                  {item.duplicate && <em> · {invoice ? 'já lançada: não será importada de novo' : 'já lançado?'}</em>}
                  {kindLabel && <em className="statement__kind"> · {kindLabel}</em>}
                </span>
                {invoice && item.installmentTotal && item.installmentNumber && (
                  <span className="statement__installments">
                    Parcela {item.installmentNumber} de {item.installmentTotal}: serão lançadas as {item.installmentTotal} parcelas,
                    de {monthLabel(invoice.invoiceMonth, 1 - item.installmentNumber)} a {monthLabel(invoice.invoiceMonth, item.installmentTotal - item.installmentNumber)}
                  </span>
                )}
                <div className="statement__controls">
                  {!invoice && (
                    <select aria-label={`Tipo de ${item.description}`} value={row.type} disabled={locked || !row.include}
                      onChange={(e) => update(i, { type: e.target.value as TransactionType, categoryId: '', touched: true, byAi: false })}>
                      <option value="Expense">Saída</option>
                      <option value="Income">Entrada</option>
                    </select>
                  )}
                  <select aria-label={`Categoria de ${item.description}`} value={row.categoryId} disabled={locked || !row.include}
                    onChange={(e) => update(i, { categoryId: e.target.value, touched: true, byAi: false })}>
                    <option value="">Sem categoria</option>
                    {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  {row.byAi && <span className="statement__ai-chip" title="Sugerida pela IA">IA</span>}
                </div>
              </div>
              <strong className={row.type === 'Income' ? 'statement__in' : 'statement__out'}>
                {row.type === 'Income' ? '+' : '−'}{brl2.format(item.amount)}
              </strong>
            </li>
          )
        })}
      </ul>

      <div className="statement__footer">
        {invoice ? (
          <span>
            Despesas <strong className="statement__out">{brl2.format(expense)}</strong>
            {createdCount !== picked.length && <> · {createdCount} lançamentos no cartão, contando as parcelas</>}
          </span>
        ) : (
          <span>Entradas <strong className="statement__in">{brl2.format(income)}</strong> · Saídas <strong className="statement__out">{brl2.format(expense)}</strong></span>
        )}
        {state.kind === 'done' ? (
          <p className="suggestion__ok"><IonIcon name="checkmark-circle-outline" /> {state.text} Veja em {invoice ? <a href="/cartoes">Cartões</a> : <a href="/lancamentos">Lançamentos</a>}.</p>
        ) : (
          <button type="button" className="sg-btn" disabled={locked || picked.length === 0 || needsCard} onClick={() => void confirm()}>
            {state.kind === 'saving' ? 'Enviando...' : invoice ? `Importar ${picked.length} despesa(s)` : `Importar ${picked.length} lançamento(s)`}
          </button>
        )}
        {state.kind === 'waiting' && (
          <p className="statement__ai" role="status"><span className="dots" aria-hidden="true" /> Importação na fila de processamento. Seus lançamentos estão sendo gravados com segurança; pode acompanhar aqui.</p>
        )}
        {state.kind === 'error' && <p className="sg-error" role="alert">{state.text}</p>}
      </div>
    </div>
  )
}
