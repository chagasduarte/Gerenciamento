import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { CardGateway } from '../../application/cardGateway'
import { dayInCurrentMonth, isPastDay, validateCard, type Card } from '../../domain/card'
import './CardsPage.css'

interface FormState {
  id: string | null
  name: string
  limit: string
  invoiceDay: string
  dueDay: string
}

const EMPTY: FormState = { id: null, name: '', limit: '', invoiceDay: '', dueDay: '' }
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const ddmm = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
const toNumber = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')))

export function CardsPage({ gateway }: { gateway: CardGateway }) {
  const [cards, setCards] = useState<Card[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    gateway.list().then(setCards).catch(() => setLoadError('Erro ao carregar cartões.'))
  }, [gateway])

  useEffect(load, [load])

  const set = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }))

  function edit(card: Card) {
    setNotice(null)
    setError(null)
    setForm({
      id: card.id,
      name: card.name,
      limit: String(card.limit),
      invoiceDay: String(card.invoiceDay),
      dueDay: card.dueDay ? String(card.dueDay) : '',
    })
  }

  function cancel() {
    setForm(EMPTY)
    setError(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)

    const input = {
      name: form.name.trim(),
      limit: toNumber(form.limit),
      invoiceDay: toNumber(form.invoiceDay),
      dueDay: toNumber(form.dueDay),
    }
    const invalid = validateCard(input)
    if (invalid) return setError(invalid)

    setSaving(true)
    try {
      const payload = { name: input.name, limit: input.limit!, invoiceDay: input.invoiceDay!, dueDay: input.dueDay }
      if (form.id) await gateway.update(form.id, payload)
      else await gateway.create(payload)
      setNotice(form.id ? 'Cartão atualizado com sucesso.' : 'Cartão adicionado com sucesso.')
      setForm(EMPTY)
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar cartão.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="cards">
      <div className="cards__list">
        <Link to="/" className="cards__back">← Início</Link>
        <h1 className="cards__title">Meus Cartões</h1>
        {loadError && <div role="alert" className="cards__alert cards__alert--error">{loadError}</div>}

        <div className="cards__grid">
          {cards.map((card) => (
            <article className="card-item" key={card.id}>
              <div className="card-item__bar" />
              <div className="card-item__body">
                <div className="card-item__head">
                  <h2>{card.name}</h2>
                  <button type="button" className="card-item__edit" onClick={() => edit(card)} aria-label={`Editar ${card.name}`}>
                    ✎
                  </button>
                </div>
                <p className="card-item__limit">Limite: {brl.format(card.limit)}</p>
                <p className={`card-item__date${isPastDay(card.invoiceDay) ? ' card-item__date--past' : ''}`}>
                  Dia Fatura: {ddmm(dayInCurrentMonth(card.invoiceDay))}
                </p>
                {card.dueDay ? (
                  <p className="card-item__date">Vencimento: {ddmm(dayInCurrentMonth(card.dueDay))}</p>
                ) : null}
              </div>
            </article>
          ))}
          {cards.length === 0 && !loadError && <div className="cards__empty">Nenhum cartão cadastrado.</div>}
        </div>
      </div>

      <form className="cards__form" onSubmit={onSubmit} noValidate>
        <h2>{form.id ? 'Editar Cartão' : 'Adicionar Cartão'}</h2>
        {error && <div role="alert" className="cards__alert cards__alert--error">{error}</div>}
        {notice && <div role="status" className="cards__alert cards__alert--ok">{notice}</div>}

        <label>
          Nome do Cartão
          <input value={form.name} onChange={set('name')} placeholder="Ex: Nubank" maxLength={60} />
        </label>
        <label>
          Limite (R$)
          <input type="number" inputMode="decimal" min="0" step="0.01" value={form.limit} onChange={set('limit')} placeholder="0,00" />
        </label>
        <div className="cards__row">
          <label>
            Dia Fatura
            <input type="number" inputMode="numeric" min="1" max="31" value={form.invoiceDay} onChange={set('invoiceDay')} placeholder="Dia" />
          </label>
          <label>
            Dia Vencimento
            <input type="number" inputMode="numeric" min="1" max="31" value={form.dueDay} onChange={set('dueDay')} placeholder="Dia" />
          </label>
        </div>

        <div className="cards__actions">
          {form.id && (
            <button type="button" className="btn btn--outline" onClick={cancel}>Cancelar</button>
          )}
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Salvando...' : form.id ? 'Atualizar' : 'Salvar'}
          </button>
        </div>
      </form>
    </main>
  )
}
