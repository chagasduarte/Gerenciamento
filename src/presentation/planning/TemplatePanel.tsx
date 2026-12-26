import { useEffect, useState } from 'react'
import type { BudgetGateway } from '../../application/budgetGateway'
import type { BudgetLine, BudgetTemplate, BudgetTemplateCategory, BudgetType } from '../../domain/budget'
import type { Category } from '../../domain/category'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import type { ToastMessage } from '../components/Toast'
import { brl2 } from '../dashboard/format'
import { BudgetFormModal, type BudgetFormValue } from './BudgetFormModal'

interface FormState {
  editing: { line: BudgetLine; categoryId: string; categoryName: string } | null
  presetCategoryId: string | null
}

/** Planejamento padrão: o modelo que "Aplicar padrão" copia para cada mês. */
export function TemplatePanel({ gateway, categories, type, onToast, onSuggest }: {
  gateway: BudgetGateway; categories: Category[]; type: BudgetType; onToast(t: ToastMessage): void; onSuggest(): void
}) {
  const [reload, setReload] = useState(0)
  const key = `${type}-${reload}`
  const [result, setResult] = useState<{ key: string; data: BudgetTemplate | null; error: string | null } | null>(null)
  const [form, setForm] = useState<FormState | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<{ line: BudgetLine; label: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    gateway.template(type)
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((e: unknown) => !cancelled && setResult({ key, data: null, error: e instanceof Error ? e.message : 'Erro inesperado.' }))
    return () => { cancelled = true }
  }, [gateway, key, type])

  const refresh = () => setReload((n) => n + 1)
  const data = result?.key === key ? result.data : null
  const error = result?.key === key ? result.error : null
  const loading = result?.key !== key
  const message = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir a operação.')

  const openNew = (categoryId: string | null = null) => { setFormError(null); setForm({ editing: null, presetCategoryId: categoryId }) }
  const openEdit = (cat: BudgetTemplateCategory, line: BudgetLine) => {
    setFormError(null)
    setForm({ editing: { line, categoryId: cat.categoryId, categoryName: cat.name }, presetCategoryId: null })
  }

  async function save(value: BudgetFormValue) {
    setSaving(true)
    setFormError(null)
    try {
      const editing = form?.editing?.line
      if (editing) await gateway.updateTemplateItem(editing.id, value.amount)
      else await gateway.createTemplateItem(value)
      setForm(null)
      onToast({ text: 'Planejamento padrão salvo.', tone: 'success' })
      refresh()
    } catch (e) {
      setFormError(message(e))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    const pending = pendingDelete
    setPendingDelete(null)
    if (!pending) return
    try {
      await gateway.removeTemplateItem(pending.line.id)
      onToast({ text: 'Removido do planejamento padrão.', tone: 'success' })
      refresh()
    } catch (e) {
      onToast({ text: message(e), tone: 'danger' })
    }
  }

  const isExpense = type === 'Expense'
  return (
    <>
      <article className="plan-total" aria-label="Resumo do planejamento padrão">
        <div className="plan-total__row">
          <div><span>{isExpense ? 'Teto de gastos do padrão' : 'Meta de receitas do padrão'}</span><strong>{data ? brl2.format(data.total) : '——'}</strong></div>
          <div className="plan-total__right">
            <button type="button" className="plan-page__add-btn plan-page__add-btn--always" onClick={() => openNew()}>
              <IonIcon name="add-outline" /><span>Adicionar</span>
            </button>
          </div>
        </div>
        <p className="plan-total__hint">
          Este é o modelo dos seus meses. Use “Aplicar padrão” em um mês para preencher o planejamento com ele;
          depois você pode ajustar aquele mês sem alterar o padrão.
        </p>
      </article>

      <section className="plan-list" aria-label="Itens do planejamento padrão">
        {loading && <div className="plan-list__state" role="status"><span className="spinner" /><span>Carregando padrão...</span></div>}

        {error && !data && (
          <div className="plan-list__state plan-list__state--error" role="alert">
            <IonIcon name="alert-circle-outline" />
            <span>Não foi possível carregar o padrão. {error}</span>
            <button type="button" className="btn btn--outline btn--small" onClick={refresh}>Tentar novamente</button>
          </div>
        )}

        {data && data.categories.length === 0 && (
          <div className="plan-list__state">
            <IonIcon name="albums-outline" />
            <span>Nenhum item no padrão de {isExpense ? 'despesas' : 'receitas'}.</span>
            <button type="button" className="link" onClick={() => openNew()}>Cadastrar primeiro item</button>
            {isExpense && <button type="button" className="link" onClick={onSuggest}>Sugerir com IA</button>}
          </div>
        )}

        {data && data.categories.length > 0 && (
          <ul className="plan-list__items">
            {data.categories.map((cat) => (
              <li className="cat" key={cat.categoryId}>
                <div className="cat__head cat__head--static">
                  <span className="cat__nome">{cat.name}</span>
                  <span className="cat__valores">{brl2.format(cat.planned)}</span>
                </div>
                <ul className="cat__linhas">
                  {cat.lines.map((line) => (
                    <li key={line.id}>
                      <span>{line.subcategory || 'Categoria inteira'}</span>
                      <strong>{brl2.format(line.amount)}</strong>
                      <button type="button" className="icon-btn" aria-label={`Editar ${line.subcategory || cat.name} no padrão`} onClick={() => openEdit(cat, line)}>
                        <IonIcon name="create-outline" />
                      </button>
                      <button type="button" className="icon-btn icon-btn--danger" aria-label={`Remover ${line.subcategory || cat.name} do padrão`}
                        onClick={() => setPendingDelete({ line, label: line.subcategory || cat.name })}>
                        <IonIcon name="trash-outline" />
                      </button>
                    </li>
                  ))}
                  <li><button type="button" className="link" onClick={() => openNew(cat.categoryId)}>+ Adicionar nesta categoria</button></li>
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BudgetFormModal open={form !== null} type={type} categories={categories}
        editing={form?.editing ?? null} presetCategoryId={form?.presetCategoryId ?? null}
        saving={saving} error={formError} onSave={(v) => void save(v)} onClose={() => setForm(null)} />
      <ConfirmDialog open={pendingDelete !== null} title="Remover do padrão?" cancelLabel="Voltar"
        message={pendingDelete ? `"${pendingDelete.label}" deixa de ser incluído nos próximos meses. Meses já preenchidos não mudam.` : ''}
        onConfirm={() => void confirmDelete()} onCancel={() => setPendingDelete(null)} />
    </>
  )
}
