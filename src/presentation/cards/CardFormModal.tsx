import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BRANDS, DEFAULT_COLOR, validateCard, type Card, type CardInput } from '../../domain/card'
import { IonIcon } from '../components/IonIcon'
import './cardModal.css'

interface Props {
  open: boolean
  /** Cartão em edição; null para um novo. */
  card: Card | null
  onClose(): void
  onSave(input: CardInput, id: string | null): Promise<void>
}

const toNumber = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')))

/** Modal "Novo Cartão de Crédito" (portado do cards.page do Ionic). */
export function CardFormModal({ open, card, onClose, onSave }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className="card-modal" aria-labelledby="card-modal-title" onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      {open && <CardForm key={card?.id ?? 'new'} card={card} onClose={onClose} onSave={onSave} />}
    </dialog>
  )
}

function CardForm({ card, onClose, onSave }: Omit<Props, 'open'>) {
  const [name, setName] = useState(card?.name ?? '')
  const [brand, setBrand] = useState(card?.brand ?? 'Mastercard')
  const [limit, setLimit] = useState(card ? String(card.limit) : '')
  const [invoiceDay, setInvoiceDay] = useState(String(card?.invoiceDay ?? 20))
  const [dueDay, setDueDay] = useState(String(card?.dueDay ?? 28))
  const [color, setColor] = useState(card?.color ?? DEFAULT_COLOR)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const input = { name: name.trim(), limit: toNumber(limit), invoiceDay: toNumber(invoiceDay), dueDay: toNumber(dueDay) }
    const invalid = validateCard(input) ?? (input.dueDay == null ? 'Informe o dia do vencimento.' : null)
    if (invalid) return setError(invalid)
    setSaving(true)
    setError(null)
    try {
      await onSave({ name: input.name, limit: input.limit!, invoiceDay: input.invoiceDay!, dueDay: input.dueDay, brand, color }, card?.id ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar cartão.')
      setSaving(false)
    }
  }

  return (
    <>
      <header className="card-modal__header">
        <div className="card-modal__title">
          <IonIcon name="card-outline" />
          <h2 id="card-modal-title">{card ? 'Editar Cartão de Crédito' : 'Novo Cartão de Crédito'}</h2>
        </div>
        <button type="button" className="card-modal__close" onClick={onClose} aria-label="Fechar"><IonIcon name="close-outline" /></button>
      </header>

      <form className="card-modal__form" onSubmit={submit} noValidate>
        {error && <div role="alert" className="card-modal__error">{error}</div>}

        <div className="cf-field">
          <label htmlFor="cartao-nome">Nome do Cartão</label>
          <input id="cartao-nome" type="text" value={name} maxLength={60} placeholder="Ex: Nubank Ultravioleta, Itaú Click" onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="cf-row">
          <div className="cf-field">
            <label htmlFor="cartao-bandeira">Bandeira</label>
            <select id="cartao-bandeira" value={brand} onChange={(e) => setBrand(e.target.value)}>
              {BRANDS.map((b) => <option key={b} value={b}>{b}</option>)}
              {!(BRANDS as readonly string[]).includes(brand) && <option value={brand}>{brand}</option>}
            </select>
          </div>
          <div className="cf-field">
            <label htmlFor="cartao-limite">Limite Total (R$)</label>
            <input id="cartao-limite" type="number" step="0.01" min="100" inputMode="decimal" value={limit} placeholder="5.000,00" onChange={(e) => setLimit(e.target.value)} />
          </div>
        </div>

        <div className="cf-row">
          <div className="cf-field">
            <label htmlFor="cartao-fechamento">Dia Fechamento</label>
            <input id="cartao-fechamento" type="number" min="1" max="31" inputMode="numeric" value={invoiceDay} placeholder="20" onChange={(e) => setInvoiceDay(e.target.value)} />
          </div>
          <div className="cf-field">
            <label htmlFor="cartao-vencimento">Dia Vencimento</label>
            <input id="cartao-vencimento" type="number" min="1" max="31" inputMode="numeric" value={dueDay} placeholder="28" onChange={(e) => setDueDay(e.target.value)} />
          </div>
        </div>

        <div className="cf-field">
          <label htmlFor="cartao-cor">Cor do Cartão</label>
          <div className="cf-color">
            <input id="cartao-cor" type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            <span>Selecione uma cor para personalizar o visual do cartão</span>
          </div>
        </div>

        <footer className="card-modal__footer">
          <button type="button" className="cf-btn cf-btn--secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="cf-btn cf-btn--primary" disabled={saving}>{saving ? 'Salvando…' : 'Salvar Cartão'}</button>
        </footer>
      </form>
    </>
  )
}
