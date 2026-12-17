import { useState } from 'react'
import type { StatementGateway } from '../../application/statementGateway'
import type { Category } from '../../domain/category'
import type { StatementPreview } from '../../domain/statement'
import type { TransactionType } from '../../domain/transaction'
import { IonIcon } from '../components/IonIcon'
import { brl2 } from '../dashboard/format'

interface Props {
  preview: StatementPreview
  categories: Category[]
  gateway: StatementGateway
}

interface Row { include: boolean; categoryId: string; type: TransactionType }

const dateBr = (iso: string) => iso.split('-').reverse().join('/')

/** Conferência do extrato: o usuário escolhe o que importar e ajusta categorias antes de gravar. */
export function StatementReview({ preview, categories, gateway }: Props) {
  // Duplicatas começam desmarcadas (provavelmente já foram lançadas à mão).
  const [rows, setRows] = useState<Row[]>(() =>
    preview.items.map((i) => ({ include: !i.duplicate, categoryId: i.categoryId ?? '', type: i.type })))
  const [state, setState] = useState<{ kind: 'idle' | 'saving' | 'done' | 'error'; text?: string }>({ kind: 'idle' })

  const picked = preview.items.filter((_, i) => rows[i].include)
  const typeOf = (item: StatementPreview['items'][number]) => rows[preview.items.indexOf(item)].type
  const income = picked.filter((i) => typeOf(i) === 'Income').reduce((s, i) => s + i.amount, 0)
  const expense = picked.filter((i) => typeOf(i) === 'Expense').reduce((s, i) => s + i.amount, 0)
  const locked = state.kind === 'saving' || state.kind === 'done'

  function update(index: number, partial: Partial<Row>) {
    setRows((list) => list.map((r, i) => (i === index ? { ...r, ...partial } : r)))
  }

  async function confirm() {
    setState({ kind: 'saving' })
    try {
      const created = await gateway.import(picked.map((item) => ({
        type: typeOf(item), description: item.description, amount: item.amount, date: item.date,
        categoryId: rows[preview.items.indexOf(item)].categoryId || null,
      })))
      setState({ kind: 'done', text: `${created} ${created === 1 ? 'lançamento importado' : 'lançamentos importados'}.` })
    } catch (e) {
      setState({ kind: 'error', text: e instanceof Error ? e.message : 'Não foi possível importar.' })
    }
  }

  return (
    <div className="statement" aria-label="Conferência do extrato">
      <p className="statement__summary">
        {preview.items.length} lançamentos lidos
        {preview.duplicates > 0 && <> · <strong>{preview.duplicates} possível(is) duplicata(s)</strong> (desmarcadas)</>}
        {preview.skipped > 0 && <> · {preview.skipped} linha(s) ignorada(s)</>}
      </p>

      {preview.warning && <p className="statement__warning" role="note"><IonIcon name="alert-circle-outline" /> {preview.warning}</p>}

      <ul className="statement__list">
        {preview.items.map((item, i) => {
          const row = rows[i]
          const options = categories.filter((c) => c.type === row.type)
          return (
            <li key={`${item.date}-${i}`} className={`statement__item${rows[i].include ? '' : ' statement__item--off'}`}>
              <label className="statement__check">
                <input type="checkbox" checked={rows[i].include} disabled={locked}
                  aria-label={`Importar ${item.description}`} onChange={(e) => update(i, { include: e.target.checked })} />
              </label>
              <div className="statement__main">
                <span className="statement__desc">{item.description}</span>
                <span className="statement__meta">
                  {dateBr(item.date)}{item.duplicate && <em> · já lançado?</em>}
                </span>
                <div className="statement__controls">
                <select aria-label={`Tipo de ${item.description}`} value={row.type} disabled={locked || !row.include}
                  onChange={(e) => update(i, { type: e.target.value as TransactionType, categoryId: '' })}>
                  <option value="Expense">Saída</option>
                  <option value="Income">Entrada</option>
                </select>
                <select aria-label={`Categoria de ${item.description}`} value={rows[i].categoryId} disabled={locked || !rows[i].include}
                  onChange={(e) => update(i, { categoryId: e.target.value })}>
                  <option value="">Sem categoria</option>
                  {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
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
        <span>Entradas <strong className="statement__in">{brl2.format(income)}</strong> · Saídas <strong className="statement__out">{brl2.format(expense)}</strong></span>
        {state.kind === 'done' ? (
          <p className="suggestion__ok"><IonIcon name="checkmark-circle-outline" /> {state.text} Veja em <a href="/lancamentos">Lançamentos</a>.</p>
        ) : (
          <button type="button" className="sg-btn" disabled={locked || picked.length === 0} onClick={() => void confirm()}>
            {state.kind === 'saving' ? 'Importando...' : `Importar ${picked.length} lançamento(s)`}
          </button>
        )}
        {state.kind === 'error' && <p className="sg-error" role="alert">{state.text}</p>}
      </div>
    </div>
  )
}
