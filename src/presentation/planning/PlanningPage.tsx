import { useCallback, useEffect, useMemo, useState } from 'react'
import type { BudgetGateway } from '../../application/budgetGateway'
import { usePeriod } from '../../application/period'
import type { CategoryGateway } from '../../application/categoryGateway'
import { barWidth, toRows, type BudgetLine, type BudgetRow, type BudgetSummary, type BudgetType } from '../../domain/budget'
import type { Category } from '../../domain/category'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { brl2 } from '../dashboard/format'
import { MonthSelector } from '../dashboard/MonthSelector'
import { BudgetFormModal, type BudgetFormValue } from './BudgetFormModal'
import { AiPlanModal } from './AiPlanModal'
import { TemplatePanel } from './TemplatePanel'
import '../components/components.css'
import './planning.css'

const num0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

interface FormState {
  editing: { line: BudgetLine; categoryId: string; categoryName: string } | null
  presetCategoryId: string | null
}

export function PlanningPage({ gateway, categoryGateway }: { gateway: BudgetGateway; categoryGateway: CategoryGateway }) {
  const [period, setPeriod] = usePeriod()
  const [mode, setMode] = useState<'month' | 'template'>('month')
  const [type, setType] = useState<BudgetType>('Expense')
  const [reload, setReload] = useState(0)
  const key = `${period.year}-${period.month}-${type}-${reload}`
  // O resultado guarda a chave de origem: "carregando" é derivado (chave pedida ≠ chave carregada).
  const [result, setResult] = useState<{ key: string; data: BudgetSummary | null; error: string | null } | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)
  const [confirmSave, setConfirmSave] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [templateVersion, setTemplateVersion] = useState(0)
  const [pendingDelete, setPendingDelete] = useState<{ line: BudgetLine; label: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.summary(period.year, period.month, type)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ key, data: null, error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, key, period.year, period.month, type])

  useEffect(() => {
    void categoryGateway.list().then(setCategories).catch(() => setCategories([]))
  }, [categoryGateway])

  const refresh = useCallback(() => setReload((n) => n + 1), [])
  const data = result?.key === key ? result.data : null
  const error = result?.key === key ? result.error : null
  const loading = result?.key !== key && !data
  const rows = useMemo(() => (data ? toRows(data) : []), [data])

  const planned = data?.totals.planned ?? 0
  const realized = (data?.totals.paid ?? 0) + (data?.totals.pending ?? 0)
  const paid = data?.totals.paid ?? 0
  const remaining = planned - realized
  const percent = planned > 0 ? (realized / planned) * 100 : null
  const isExpense = type === 'Expense'
  // Sem dados (carregando ou erro) não se mostra zero falso.
  const money = (n: number) => (data ? brl2.format(n) : '——')

  const shift = (delta: number) => setPeriod((p) => {
    const d = new Date(p.year, p.month - 1 + delta, 1)
    return { month: d.getMonth() + 1, year: d.getFullYear() }
  })
  const message = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir a operação.')

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  const openNew = (categoryId: string | null = null) => { setFormError(null); setForm({ editing: null, presetCategoryId: categoryId }) }
  const openEdit = (row: BudgetRow, line: BudgetLine) => {
    setFormError(null)
    setForm({ editing: { line, categoryId: row.categoryId, categoryName: row.name }, presetCategoryId: null })
  }

  async function save(value: BudgetFormValue) {
    setSaving(true)
    setFormError(null)
    try {
      const editing = form?.editing?.line
      // A API recusa orçamento repetido no mês; se a linha já existe, atualizamos o valor (como no original).
      const existing = editing ?? rows.find((r) => r.categoryId === value.categoryId)
        ?.lines.find((l) => l.subcategoryId === value.subcategoryId)
      if (existing) await gateway.update(existing.id, value.amount)
      else await gateway.create({ ...value, year: period.year, month: period.month })
      setForm(null)
      setToast({
        text: existing && !editing ? 'Esta categoria já tinha orçamento no mês: o valor foi substituído.' : 'Planejamento salvo.',
        tone: 'success',
      })
      refresh()
    } catch (e) {
      setFormError(message(e))
    } finally {
      setSaving(false)
    }
  }

  async function applyTemplate() {
    setApplying(true)
    try {
      const { copied, skipped } = await gateway.applyTemplate(period.year, period.month)
      if (copied === 0 && skipped === 0) {
        setToast({ text: 'O planejamento padrão está vazio. Cadastre-o na aba "Padrão".', tone: 'danger' })
      } else if (copied === 0) {
        setToast({ text: 'Este mês já tinha todo o planejamento padrão.', tone: 'success' })
      } else {
        setToast({
          text: `${copied} ${copied === 1 ? 'orçamento aplicado' : 'orçamentos aplicados'} do padrão`
            + (skipped > 0 ? ` (${skipped} já existiam e foram mantidos).` : '.'),
          tone: 'success',
        })
      }
      refresh()
    } catch (e) {
      setToast({ text: message(e), tone: 'danger' })
    } finally {
      setApplying(false)
    }
  }

  function aiSaved(count: number) {
    setAiOpen(false)
    setMode('template')
    setType('Expense')
    setTemplateVersion((n) => n + 1)
    setToast({ text: `Planejamento padrão atualizado com ${count} ${count === 1 ? 'categoria' : 'categorias'}. Use "Aplicar padrão" nos meses.`, tone: 'success' })
  }

  async function saveAsTemplate() {
    setConfirmSave(false)
    try {
      const { saved } = await gateway.saveMonthAsTemplate(period.year, period.month)
      setToast(saved === 0
        ? { text: 'Este mês não tem orçamento para salvar. O padrão foi mantido.', tone: 'danger' }
        : { text: `Padrão atualizado com ${saved} ${saved === 1 ? 'orçamento' : 'orçamentos'} deste mês.`, tone: 'success' })
    } catch (e) {
      setToast({ text: message(e), tone: 'danger' })
    }
  }

  async function confirmDelete() {
    const pending = pendingDelete
    setPendingDelete(null)
    if (!pending) return
    try {
      await gateway.remove(pending.line.id)
      setToast({ text: 'Planejamento excluído.', tone: 'success' })
      refresh()
    } catch (e) {
      setToast({ text: message(e), tone: 'danger' })
    }
  }

  return (
    <div className="plan-page-wrap screen">
      <div className="plan-page__top-bar">
        <header className="plan-page__header">
          <div>
            <h1 id="plan-title">Planejamento</h1>
            <p className="plan-page__intro">
              {mode === 'month' ? 'Orçamento do mês por categoria: planejado x realizado.' : 'Modelo de orçamento aplicado a cada mês.'}
            </p>
          </div>
          <div className="plan-page__controls">
            <button type="button" className="plan-page__copy-btn" onClick={() => setAiOpen(true)}>
              <IonIcon name="sparkles-outline" /><span>Sugerir com IA</span>
            </button>
            {mode === 'month' && (
              <>
                <button type="button" className="plan-page__copy-btn" disabled={applying} onClick={() => void applyTemplate()}>
                  <IonIcon name="copy-outline" /><span>{applying ? 'Aplicando...' : 'Aplicar padrão'}</span>
                </button>
                <button type="button" className="plan-page__copy-btn" onClick={() => setConfirmSave(true)}>
                  <IonIcon name="bookmark-outline" /><span>Salvar este mês como padrão</span>
                </button>
                <button type="button" className="plan-page__add-btn" onClick={() => openNew()}>
                  <IonIcon name="add-outline" /><span>Novo orçamento</span>
                </button>
                <MonthSelector month={period.month} year={period.year}
                  onMonth={(month) => setPeriod((p) => ({ ...p, month }))} onPrev={() => shift(-1)} onNext={() => shift(1)} />
              </>
            )}
          </div>
        </header>
      </div>

      <section className="plan-page" aria-labelledby="plan-title">
        <div className="plan-segment plan-segment--mode" role="tablist" aria-label="Visão do planejamento">
          {([['month', 'Mês'], ['template', 'Padrão']] as const).map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={mode === value}
              className={`plan-segment__button${mode === value ? ' plan-segment__button--active' : ''}`}
              onClick={() => setMode(value)}>{label}</button>
          ))}
        </div>

        <div className="plan-segment" role="tablist" aria-label="Tipo de orçamento">
          {([['Expense', 'Despesas'], ['Income', 'Receitas']] as const).map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={type === value}
              className={`plan-segment__button${type === value ? ' plan-segment__button--active' : ''}`}
              onClick={() => setType(value)}>{label}</button>
          ))}
        </div>

        {mode === 'template' && <TemplatePanel key={templateVersion} onSuggest={() => setAiOpen(true)} gateway={gateway} categories={categories} type={type} onToast={setToast} />}

        {mode === 'month' && (<>
        <article className="plan-total" aria-label="Resumo do orçamento do mês">
          <div className="plan-total__row">
            <div><span>{isExpense ? 'Gasto' : 'Recebido'}</span><strong>{money(realized)}</strong></div>
            <div className="plan-total__right"><span>Planejado</span><strong>{money(planned)}</strong></div>
          </div>
          {percent !== null && (
            <>
              <div className={`barra${isExpense && remaining < 0 ? ' barra--over' : ''}`} role="progressbar"
                aria-label="Uso do orçamento total" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(barWidth(percent))}>
                <span style={{ width: `${barWidth(percent)}%` }} />
              </div>
              <p className="plan-total__hint">
                {isExpense
                  ? remaining >= 0 ? `Restam ${brl2.format(remaining)} no orçamento.` : `Orçamento estourado em ${brl2.format(-remaining)}.`
                  : `${num0.format(percent)}% da meta de receitas.`}
                {realized > paid && (
                  <><br /><small>{brl2.format(paid)} {isExpense ? 'pagos' : 'recebidos'} · {brl2.format(realized - paid)} pendentes</small></>
                )}
              </p>
            </>
          )}
        </article>

        <section className="plan-list" aria-labelledby="plan-list-title">
          <h2 id="plan-list-title" className="sr-only">Categorias</h2>

          {loading && <div className="plan-list__state" role="status"><span className="spinner" /><span>Carregando planejamento...</span></div>}

          {error && !data && (
            <div className="plan-list__state plan-list__state--error" role="alert">
              <IonIcon name="alert-circle-outline" />
              <span>Não foi possível carregar o planejamento. {error}</span>
              <button type="button" className="btn btn--outline btn--small" onClick={refresh}>Tentar novamente</button>
            </div>
          )}

          {data && rows.length === 0 && (
            <div className="plan-list__state">
              <IonIcon name="pie-chart-outline" />
              <span>Nenhum orçamento de {isExpense ? 'despesas' : 'receitas'} para este mês.</span>
              <button type="button" className="link" onClick={() => openNew()}>Definir orçamento</button>
              <button type="button" className="link" disabled={applying} onClick={() => void applyTemplate()}>Aplicar padrão</button>
              <button type="button" className="link" onClick={() => setMode('template')}>Cadastrar ou ajustar o padrão</button>
            </div>
          )}

          {rows.length > 0 && (
            <ul className="plan-list__items">
              {rows.map((row) => (
                <CategoryRow key={row.categoryId} row={row} isExpense={isExpense} expanded={expanded.has(row.categoryId)}
                  onToggle={() => toggle(row.categoryId)} onNew={() => openNew(row.categoryId)}
                  onEdit={(line) => openEdit(row, line)}
                  onDelete={(line) => setPendingDelete({ line, label: line.subcategory || row.name })} />
              ))}
            </ul>
          )}
        </section>
        </>)}
      </section>

      {mode === 'month' && <button type="button" className="plan-page__fab" aria-label="Novo orçamento" onClick={() => openNew()}>
        <IonIcon name="add-outline" />
      </button>}

      <BudgetFormModal open={form !== null} type={type} month={period.month} year={period.year} categories={categories}
        editing={form?.editing ?? null} presetCategoryId={form?.presetCategoryId ?? null}
        saving={saving} error={formError} onSave={(v) => void save(v)} onClose={() => setForm(null)} />
      <AiPlanModal open={aiOpen} gateway={gateway} onClose={() => setAiOpen(false)} onSaved={aiSaved} />
      <ConfirmDialog open={confirmSave} title="Salvar como padrão?" confirmLabel="Salvar" cancelLabel="Voltar"
        message={`O planejamento padrão atual será substituído pelos orçamentos de ${new Date(period.year, period.month - 1, 1)
          .toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} (despesas e receitas). Meses já preenchidos não mudam.`}
        onConfirm={() => void saveAsTemplate()} onCancel={() => setConfirmSave(false)} />
      <ConfirmDialog open={pendingDelete !== null} title="Excluir planejamento?" cancelLabel="Voltar"
        message={pendingDelete ? `O orçamento de "${pendingDelete.label}" neste mês será removido.` : ''}
        onConfirm={() => void confirmDelete()} onCancel={() => setPendingDelete(null)} />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}

function CategoryRow({ row, isExpense, expanded, onToggle, onNew, onEdit, onDelete }: {
  row: BudgetRow; isExpense: boolean; expanded: boolean
  onToggle(): void; onNew(): void; onEdit(line: BudgetLine): void; onDelete(line: BudgetLine): void
}) {
  const panelId = `cat-linhas-${row.categoryId}`
  return (
    <li className="cat" data-status={row.status}>
      <button type="button" className="cat__head" aria-expanded={expanded} aria-controls={panelId} onClick={onToggle}>
        <span className="cat__nome">{row.name}</span>
        <span className="cat__valores">
          {brl2.format(row.realized)}
          {row.planned > 0 && <small>de {brl2.format(row.planned)}</small>}
        </span>
        <IonIcon name="chevron-down-outline" className="cat__chevron" />
      </button>

      {row.status !== 'none' && (
        <div className="barra" role="progressbar" aria-label={`Uso do orçamento de ${row.name}`}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(barWidth(row.percent))}>
          <span style={{ width: `${barWidth(row.percent)}%` }} />
        </div>
      )}

      <p className="cat__status">
        {row.status === 'over' && <>Estourou {brl2.format(-row.difference)} ({num0.format(row.percent ?? 0)}%)</>}
        {row.status === 'none' && <>Sem orçamento definido. <button type="button" className="link" onClick={onNew}>Definir</button></>}
        {row.status === 'reached' && <>Meta atingida ({num0.format(row.percent ?? 0)}%)</>}
        {(row.status === 'ok' || row.status === 'warning') && (
          <>{isExpense ? 'Restam' : 'Faltam'} {brl2.format(row.difference)} ({num0.format(row.percent ?? 0)}% usado)</>
        )}
        {row.pending > 0 && <span className="cat__pendente"> · {brl2.format(row.pending)} pendente</span>}
      </p>

      {expanded && (
        <ul className="cat__linhas" id={panelId}>
          {row.lines.map((line) => (
            <li key={line.id}>
              <span>{line.subcategory || 'Categoria inteira'}</span>
              <strong>{brl2.format(line.amount)}</strong>
              <button type="button" className="icon-btn" aria-label={`Editar orçamento de ${line.subcategory || row.name}`} onClick={() => onEdit(line)}>
                <IonIcon name="create-outline" />
              </button>
              <button type="button" className="icon-btn icon-btn--danger" aria-label={`Excluir orçamento de ${line.subcategory || row.name}`} onClick={() => onDelete(line)}>
                <IonIcon name="trash-outline" />
              </button>
            </li>
          ))}
          {row.lines.length === 0 && <li className="cat__vazio">Nenhum orçamento cadastrado para esta categoria.</li>}
          <li><button type="button" className="link" onClick={onNew}>+ Adicionar orçamento nesta categoria</button></li>
        </ul>
      )}
    </li>
  )
}
