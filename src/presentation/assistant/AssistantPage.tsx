import { useEffect, useRef, useState } from 'react'
import type { AiGateway } from '../../application/aiGateway'
import type { CardGateway } from '../../application/cardGateway'
import type { CategoryGateway } from '../../application/categoryGateway'
import type { StatementGateway } from '../../application/statementGateway'
import type { TransactionGateway } from '../../application/transactionGateway'
import { MAX_MESSAGE, type SuggestedTransaction } from '../../domain/assistant'
import type { Card } from '../../domain/card'
import { MAX_CSV_BYTES, MAX_PDF_BYTES, type StatementPreview } from '../../domain/statement'
import type { Category } from '../../domain/category'
import type { ExpenseAdvice } from '../../domain/advice'
import { AdviceCard } from '../components/AdviceCard'
import { IonIcon } from '../components/IonIcon'
import { shrinkImage } from './image'
import { StatementReview } from './StatementReview'
import { SuggestionForm } from './SuggestionForm'
import './assistant.css'

interface Message {
  id: number
  author: 'user' | 'assistant'
  text?: string
  photo?: string
  loading?: boolean
  error?: string
  suggestion?: SuggestedTransaction
  advice?: ExpenseAdvice
  statement?: StatementPreview
  /** PDF da fatura de cartão (base64), guardado para reler quando o usuário troca o cartão. */
  statementPdf?: string
}

interface Props {
  gateway: AiGateway
  transactionGateway: TransactionGateway
  categoryGateway: CategoryGateway
  cardGateway: CardGateway
  statementGateway: StatementGateway
}

const WELCOME: Message = {
  id: 0, author: 'assistant',
  text: 'Olá! Descreva um gasto ou uma receita (ex.: "almoço 42,90 hoje no débito"), pergunte sobre suas finanças (ex.: "quanto gastei este mês?") envie a foto de um recibo ou anexe o extrato do banco em CSV ou PDF. Eu só consulto seus dados; qualquer lançamento fica para você confirmar antes de salvar.',
}

/** Lê o arquivo como base64 (sem o prefixo data:). */
function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.readAsDataURL(file)
  })
}

export function AssistantPage({ gateway, transactionGateway, categoryGateway, cardGateway, statementGateway }: Props) {
  const [messages, setMessages] = useState<Message[]>([WELCOME])
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [sending, setSending] = useState(false)
  const [composerError, setComposerError] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [cards, setCards] = useState<Card[]>([])
  const seq = useRef(1)
  const fileInput = useRef<HTMLInputElement>(null)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void categoryGateway.list().then(setCategories).catch(() => setCategories([]))
    void cardGateway.list().then(setCards).catch(() => setCards([]))
  }, [categoryGateway, cardGateway])

  // Rola para a última mensagem sempre que a conversa muda.
  useEffect(() => { bottom.current?.scrollIntoView?.({ block: 'end', behavior: 'smooth' }) }, [messages])

  const canSend = !sending && !preparing && text.length <= MAX_MESSAGE && (text.trim().length > 0 || photo !== null)

  function patch(id: number, partial: Partial<Message>) {
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...partial } : m)))
  }

  /** Depois de salvar uma despesa, o assistente comenta se foi uma boa decisão. */
  async function giveAdvice(transactionId: string) {
    try {
      const advice = await transactionGateway.advice(transactionId)
      setMessages((l) => [...l, { id: seq.current++, author: 'assistant', advice }])
    } catch { /* o parecer é um extra: se falhar, o lançamento já está salvo */ }
  }

  /** Extrato em CSV ou PDF: o servidor lê e sugere; o usuário confere e confirma antes de qualquer gravação. */
  async function attachStatement(file: File, isPdf: boolean) {
    const userId = seq.current++
    const replyId = seq.current++
    setMessages((l) => [...l,
      { id: userId, author: 'user', text: `📄 ${file.name}` },
      { id: replyId, author: 'assistant', loading: true }])
    setSending(true)
    try {
      if (isPdf ? file.size > MAX_PDF_BYTES : file.size > MAX_CSV_BYTES)
        throw new Error(`O arquivo é grande demais (máximo ${isPdf ? '10' : '1'} MB). Divida o extrato por período.`)
      const pdfBase64 = isPdf ? await toBase64(file) : undefined
      const statement = await statementGateway.preview(pdfBase64 ? { pdfBase64 } : { csv: await file.text() })
      patch(replyId, statement.invoice
        ? { loading: false, statement, statementPdf: pdfBase64,
            text: 'Isto é uma fatura de cartão. Peguei só as despesas (créditos e o pagamento da fatura anterior ficam de fora). Parceladas viram todas as parcelas, a partir da primeira. Já lançadas vêm desmarcadas. Nada é salvo até você confirmar:' }
        : { loading: false, statement,
            text: 'Li o extrato. Confira as categorias e desmarque o que não quiser importar; nada é salvo até você confirmar:' })
    } catch (e) {
      patch(replyId, { loading: false, error: e instanceof Error ? e.message : 'Não consegui ler o extrato.' })
    } finally {
      setSending(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  /** Fatura: trocou o cartão, então as duplicatas e as datas precisam ser recalculadas para ele. */
  async function reloadInvoice(messageId: number, pdfBase64: string, cardId: string) {
    const statement = await statementGateway.preview({ pdfBase64, cardId })
    patch(messageId, { statement })
  }

  async function attach(file: File | undefined) {
    if (!file) return
    const name = file.name.toLowerCase()
    if (name.endsWith('.pdf') || file.type === 'application/pdf') { void attachStatement(file, true); return }
    if (name.endsWith('.csv') || file.type === 'text/csv') { void attachStatement(file, false); return }
    setComposerError(null)
    setPreparing(true)
    try { setPhoto(await shrinkImage(file)) }
    catch (e) { setComposerError(e instanceof Error ? e.message : 'Não foi possível ler a imagem.') }
    finally { setPreparing(false); if (fileInput.current) fileInput.current.value = '' }
  }

  async function send() {
    if (!canSend) return
    const message = text.trim()
    const image = photo
    const userId = seq.current++
    const replyId = seq.current++
    setMessages((l) => [...l,
      { id: userId, author: 'user', text: message || undefined, photo: image ?? undefined },
      { id: replyId, author: 'assistant', loading: true }])
    setText(''); setPhoto(null); setComposerError(null); setSending(true)
    try {
      if (image) {
        // Foto de recibo: extração direta (o agente trabalha só com texto).
        const suggestion = await gateway.suggest({ message: message || undefined, base64Image: image })
        patch(replyId, { loading: false, text: 'Encontrei este lançamento. Confira e ajuste antes de salvar:', suggestion })
      } else {
        // Contexto: as últimas trocas da conversa (sem a boas-vindas, erros nem propostas).
        const history = messages.filter((m) => m.id !== 0 && !m.loading && !m.error && m.text)
          .map((m) => ({ role: m.author, text: m.text as string })).slice(-6)
        const reply = await gateway.ask(message, history)
        patch(replyId, { loading: false, text: reply.answer, suggestion: reply.suggestion ?? undefined })
      }
    } catch (e) {
      patch(replyId, { loading: false, error: e instanceof Error ? e.message : 'O assistente não conseguiu responder agora.' })
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="assistant" aria-labelledby="assistant-title">
      <div className="assistant__chat">
        <header className="assistant__header">
          <span className="assistant__badge"><IonIcon name="sparkles-outline" /></span>
          <div>
            <h1 id="assistant-title">Assistente</h1>
            <p>Lançamentos por texto, foto de recibo ou extrato (CSV/PDF)</p>
          </div>
        </header>

        <ol className="assistant__list" aria-live="polite" aria-label="Conversa com o assistente">
          {messages.map((m) => (
            <li key={m.id} className={`msg${m.author === 'user' ? ' msg--user' : ''}`}>
              <span className="sr-only">{m.author === 'user' ? 'Você:' : 'Assistente:'}</span>
              {m.photo && <img className="msg__photo" src={m.photo} alt="Foto enviada do recibo" />}
              {m.loading && <div className="msg__bubble msg__bubble--loading" role="status"><span className="dots" aria-hidden="true" /> Analisando...</div>}
              {m.text && <div className="msg__bubble">{m.text}</div>}
              {m.error && <div className="msg__bubble msg__bubble--error" role="alert">{m.error}</div>}
              {m.suggestion && (
                <SuggestionForm suggestion={m.suggestion} categories={categories} cards={cards}
                  onSave={async (input) => {
                    const created = await transactionGateway.create(input)
                    if (created.length === 1 && created[0].type === 'Expense') void giveAdvice(created[0].id)
                  }} />
              )}
              {m.advice && <AdviceCard advice={m.advice} />}
              {m.statement && (
                <StatementReview key={m.statement.invoice?.cardId ?? 'extrato'} preview={m.statement} categories={categories}
                  gateway={statementGateway} cards={cards}
                  onCardChange={m.statementPdf ? (cardId) => reloadInvoice(m.id, m.statementPdf as string, cardId) : undefined} />
              )}
            </li>
          ))}
        </ol>
        <div ref={bottom} />
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); void send() }} noValidate>
        {photo && (
          <div className="composer__attachment">
            <img src={photo} alt="Foto que será enviada" />
            <button type="button" className="composer__remove" aria-label="Remover foto" onClick={() => setPhoto(null)}>
              <IonIcon name="close-circle" />
            </button>
          </div>
        )}
        {composerError && <p className="composer__error" role="alert">{composerError}</p>}
        <div className="composer__row">
          <input ref={fileInput} type="file" accept="image/*,.csv,text/csv,.pdf,application/pdf" hidden onChange={(e) => void attach(e.target.files?.[0])} />
          <button type="button" className="composer__btn" aria-label="Anexar foto do recibo ou extrato (CSV ou PDF)" disabled={sending || preparing}
            onClick={() => fileInput.current?.click()}>
            <IonIcon name="document-text-outline" />
          </button>
          <label htmlFor="chat-text" className="sr-only">Mensagem para o assistente</label>
          <textarea id="chat-text" rows={1} value={text} maxLength={MAX_MESSAGE} placeholder="Ex.: mercado 230,50 ontem no cartão"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} />
          <button type="submit" className="composer__btn composer__btn--send" aria-label="Enviar" disabled={!canSend}>
            <IonIcon name="send-outline" />
          </button>
        </div>
      </form>
    </section>
  )
}
