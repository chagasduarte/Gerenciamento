import { PRIORITY_LABEL, type Category, type Subcategory } from '../../domain/category'
import { IonIcon } from '../components/IonIcon'

interface Props {
  category: Category
  expanded: boolean
  onToggle(): void
  onEdit(): void
  onDelete(): void
  onNewSub(): void
  onEditSub(sub: Subcategory): void
  onDeleteSub(sub: Subcategory): void
}

export function CategoryItem({ category: cat, expanded, onToggle, onEdit, onDelete, onNewSub, onEditSub, onDeleteSub }: Props) {
  const panelId = `cat-panel-${cat.id}`
  return (
    <li className={`category${expanded ? ' category--expanded' : ''}`}>
      <button type="button" className="category__header" aria-expanded={expanded} aria-controls={panelId} onClick={onToggle}>
        <span className="category__strip" style={{ backgroundColor: cat.color }} />
        <IonIcon name={cat.icon} className="category__icon" style={{ color: cat.color }} />
        <span className="category__label">
          <strong>{cat.name}</strong>
          <small>{cat.isSystem ? 'Padrão do sistema' : 'Personalizada'}{cat.type === 'Expense' && cat.priority ? ` · ${PRIORITY_LABEL[cat.priority]}` : ''}</small>
        </span>
        <span className={`badge badge--${cat.type === 'Income' ? 'success' : 'danger'}`}>
          {cat.type === 'Income' ? 'Receita' : 'Despesa'}
        </span>
        <IonIcon name="chevron-down-outline" className="category__chevron" />
      </button>

      {expanded && (
        <div className="category__content" id={panelId}>
          <div className="category__actions">
            <span className="section-title">Subcategorias</span>
            <div className="btn-group">
              {!cat.isSystem && (
                <>
                  <button type="button" className="btn btn--text btn--primary-text" onClick={onEdit}>
                    <IonIcon name="pencil-outline" /> Editar
                  </button>
                  <button type="button" className="btn btn--text btn--danger" onClick={onDelete}>
                    <IonIcon name="trash-outline" /> Excluir
                  </button>
                </>
              )}
              <button type="button" className="btn btn--text btn--success-text" onClick={onNewSub}>
                <IonIcon name="add-outline" /> Nova Subcategoria
              </button>
            </div>
          </div>

          <ul className="subcategories">
            {cat.subcategories.map((sub) => (
              <li key={sub.id} className="subcategory">
                <IonIcon name={sub.icon} className="subcategory__icon" style={{ color: sub.color || cat.color }} />
                <span className="subcategory__name">{sub.name}</span>
                {sub.isSystem ? (
                  <span className="note">Padrão</span>
                ) : (
                  <span className="subcategory__buttons">
                    <button type="button" className="icon-btn" aria-label={`Editar subcategoria ${sub.name}`} onClick={() => onEditSub(sub)}>
                      <IonIcon name="pencil-outline" />
                    </button>
                    <button type="button" className="icon-btn icon-btn--danger" aria-label={`Excluir subcategoria ${sub.name}`} onClick={() => onDeleteSub(sub)}>
                      <IonIcon name="trash-outline" />
                    </button>
                  </span>
                )}
              </li>
            ))}
            {cat.subcategories.length === 0 && (
              <li className="subcategory subcategory--empty"><span className="note">Nenhuma subcategoria vinculada ainda.</span></li>
            )}
          </ul>
        </div>
      )}
    </li>
  )
}
