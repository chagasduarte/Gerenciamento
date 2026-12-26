import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import type { CardGateway } from '../../application/cardGateway'
import { usageRatio, type Card, type CardInput } from '../../domain/card'
import { CardFormModal } from '../cards/CardFormModal'
import { Toast, type ToastMessage } from '../components/Toast'
import { IonIcon } from '../components/IonIcon'
import { brl2 } from '../dashboard/format'
import '../components/components.css'
import './CardsPage.css'

export function CardsPage({ gateway }: { gateway: CardGateway }) {
  const [cards, setCards] = useState<Card[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ open: boolean; card: Card | null }>({ open: false, card: null })
  const navigate = useNavigate()
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const load = useCallback(() => {
    setLoadError(null)
    gateway.list().then(setCards).catch(() => setLoadError('Erro ao carregar cartões.'))
  }, [gateway])

  useEffect(() => {
    let cancelled = false
    gateway.list().then((c) => !cancelled && setCards(c)).catch(() => !cancelled && setLoadError('Erro ao carregar cartões.'))
    return () => { cancelled = true }
  }, [gateway])

  const open = (card: Card | null) => setEditing({ open: true, card })
  const close = () => setEditing((e) => ({ ...e, open: false }))

  async function save(input: CardInput, id: string | null) {
    if (id) await gateway.update(id, input)
    else await gateway.create(input)
    close()
    setToast({ text: id ? 'Cartão atualizado com sucesso!' : 'Cartão de crédito cadastrado com sucesso!', tone: 'success' })
    load()
  }

  const loading = cards === null && !loadError

  return (
    <div className="cards-page screen">
      <header className="screen-header">
        <h1>Cartões de Crédito</h1>
        <button type="button" className="screen-header__btn" onClick={() => open(null)} aria-label="Novo Cartão"><IonIcon name="add-outline" /></button>
      </header>

      <div className="cards-content">
        {loading && (
          <div className="screen-state" role="status"><span className="spinner" /><p>Carregando cartões...</p></div>
        )}

        {loadError && !cards && (
          <div className="screen-state screen-state--error" role="alert">
            <IonIcon name="alert-circle-outline" />
            <h2>Erro ao carregar</h2>
            <p>{loadError}</p>
            <button type="button" className="btn btn--outline" onClick={load}>Tentar Novamente</button>
          </div>
        )}

        {cards && cards.length > 0 && (
          <div className="cards-list">
            {cards.map((c) => {
              const ratio = usageRatio(c.committed, c.limit)
              return (
                <div key={c.id} className="card-tile" role="button" tabIndex={0} aria-label={`Abrir detalhes do cartão ${c.name}`}
                  style={{ '--card-color': c.color || 'var(--color-line-strong)' } as CSSProperties}
                  onClick={() => navigate(`/cartoes/${c.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/cartoes/${c.id}`) } }}>
                  <div className="card-tile__top">
                    <div className="card-tile__brand"><IonIcon name="card-outline" /><span>{c.brand || 'Crédito'}</span></div>
                    <IonIcon name="chevron-forward-outline" className="card-tile__arrow" />
                  </div>
                  <div className="card-tile__middle">
                    <h3>{c.name}</h3>
                    <span className="card-tile__dates">Fecha dia {c.invoiceDay} • Vence dia {c.dueDay ?? '—'}</span>
                  </div>
                  <div className="card-tile__bottom">
                    <div className="card-tile__bar-header">
                      <span>Disponível: <strong>{brl2.format(c.available)}</strong></span>
                      <span className="card-tile__total">Total: {brl2.format(c.limit)}</span>
                    </div>
                    <div className={`segbar segbar--${ratio > 0.85 ? 'out' : 'in'}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} aria-label="Limite utilizado">
                      <span style={{ width: `${ratio * 100}%` }} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {cards && cards.length === 0 && (
          <div className="screen-state">
            <IonIcon name="card-outline" />
            <h2>Nenhum cartão cadastrado</h2>
            <p>Cadastre seus cartões de crédito para acompanhar faturas abertas, parcelamentos e limites em tempo real.</p>
            <button type="button" className="btn btn--primary" onClick={() => open(null)}><IonIcon name="add-outline" /> Novo Cartão</button>
          </div>
        )}
      </div>

      <button type="button" className="screen-fab" onClick={() => open(null)} aria-label="Novo Cartão"><IonIcon name="add-outline" /></button>

      <CardFormModal open={editing.open} card={editing.card} onClose={close} onSave={save} />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  )
}
