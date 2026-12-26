import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CategoryGateway } from '../../application/categoryGateway'
import type { Category, CategoryInput, CategoryType, Subcategory, SubcategoryInput } from '../../domain/category'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { IonIcon } from '../components/IonIcon'
import { Toast, type ToastMessage } from '../components/Toast'
import { CategoryFormModal } from './CategoryFormModal'
import { CategoryItem } from './CategoryItem'
import { SubcategoryFormModal } from './SubcategoryFormModal'
import '../components/components.css'
import './categories.css'

type Filter = 'all' | 'Expense' | 'Income'
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'Expense', label: 'Despesas' },
  { value: 'Income', label: 'Receitas' },
]

type Pending =
  | { kind: 'category'; item: Category }
  | { kind: 'subcategory'; item: Subcategory }

export function CategoriesPage({ gateway }: { gateway: CategoryGateway }) {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set())
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const [categoryForm, setCategoryForm] = useState<{ editing: Category | null } | null>(null)
  const [subForm, setSubForm] = useState<{ parent: Category; editing: Subcategory | null } | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Pending | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setCategories(await gateway.list())
      setLoadError(null)
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Não foi possível carregar as categorias.')
    }
  }, [gateway])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial dos dados da API
    void load()
  }, [load])

  const visible = useMemo(
    () => (categories ?? []).filter((c) => filter === 'all' || c.type === filter),
    [categories, filter],
  )

  const defaultType: CategoryType = filter === 'Income' ? 'Income' : 'Expense'
  const message = (e: unknown) => (e instanceof Error ? e.message : 'Não foi possível concluir a operação.')

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  async function saveCategory(input: CategoryInput) {
    setSaving(true)
    setFormError(null)
    try {
      const editing = categoryForm?.editing
      if (editing) await gateway.update(editing.id, input)
      else await gateway.create(input)
      setCategoryForm(null)
      await load()
    } catch (e) {
      setFormError(message(e))
    } finally {
      setSaving(false)
    }
  }

  async function saveSubcategory(input: SubcategoryInput) {
    if (!subForm) return
    setSaving(true)
    setFormError(null)
    try {
      if (subForm.editing) await gateway.updateSubcategory(subForm.editing.id, input)
      else await gateway.createSubcategory(subForm.parent.id, input)
      setExpanded((prev) => new Set(prev).add(subForm.parent.id))
      setSubForm(null)
      await load()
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
      if (pending.kind === 'category') await gateway.remove(pending.item.id)
      else await gateway.removeSubcategory(pending.item.id)
      setToast({ text: pending.kind === 'category' ? 'Categoria excluída.' : 'Subcategoria excluída.', tone: 'success' })
      await load()
    } catch (e) {
      setToast({ text: message(e), tone: 'danger' })
    }
  }

  const openCategoryForm = (editing: Category | null) => { setFormError(null); setCategoryForm({ editing }) }
  const openSubForm = (parent: Category, editing: Subcategory | null) => { setFormError(null); setSubForm({ parent, editing }) }

  const loading = categories === null && loadError === null

  return (
    <div className="categorias-page screen">
      <header className="screen-header"><h1>Categorias &amp; Subcategorias</h1></header>

      <main className="categorias-container">
        <div className="segment" role="tablist" aria-label="Filtrar por tipo">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" role="tab" aria-selected={filter === f.value}
              className={`segment__button${filter === f.value ? ' segment__button--active' : ''}`}
              onClick={() => setFilter(f.value)}>
              {f.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="state" role="status"><span className="spinner" /><p>Carregando categorias...</p></div>
        )}

        {loadError && categories === null && (
          <div className="state state--card state--error" role="alert">
            <IonIcon name="alert-circle-outline" className="state__icon" />
            <h3>Não foi possível carregar as categorias</h3>
            <p>{loadError}</p>
            <button type="button" className="btn btn--outline" onClick={() => void load()}>Tentar novamente</button>
          </div>
        )}

        {categories && visible.length === 0 && (
          <div className="state state--card">
            <IonIcon name="folder-open-outline" className="state__icon" />
            <h3>Nenhuma categoria encontrada</h3>
            <p>Cadastre suas categorias usando o botão adicionar no canto inferior.</p>
          </div>
        )}

        {visible.length > 0 && (
          <ul className="category-list">
            {visible.map((cat) => (
              <CategoryItem
                key={cat.id}
                category={cat}
                expanded={expanded.has(cat.id)}
                onToggle={() => toggle(cat.id)}
                onEdit={() => openCategoryForm(cat)}
                onDelete={() => setPendingDelete({ kind: 'category', item: cat })}
                onNewSub={() => openSubForm(cat, null)}
                onEditSub={(sub) => openSubForm(cat, sub)}
                onDeleteSub={(sub) => setPendingDelete({ kind: 'subcategory', item: sub })}
              />
            ))}
          </ul>
        )}
      </main>

      <button type="button" className="screen-fab" aria-label="Nova categoria" onClick={() => openCategoryForm(null)}>
        <IonIcon name="add-outline" />
      </button>

      <CategoryFormModal
        open={categoryForm !== null}
        editing={categoryForm?.editing ?? null}
        defaultType={defaultType}
        saving={saving}
        error={formError}
        onSave={(input) => void saveCategory(input)}
        onClose={() => setCategoryForm(null)}
      />
      <SubcategoryFormModal
        open={subForm !== null}
        editing={subForm?.editing ?? null}
        parent={subForm?.parent ?? null}
        saving={saving}
        error={formError}
        onSave={(input) => void saveSubcategory(input)}
        onClose={() => setSubForm(null)}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        title={pendingDelete ? `Excluir "${pendingDelete.item.name}"?` : ''}
        message={pendingDelete?.kind === 'category'
          ? 'As subcategorias dela também serão excluídas e os lançamentos que a usam ficarão sem categoria. Esta ação não pode ser desfeita.'
          : 'Esta ação não pode ser desfeita.'}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
