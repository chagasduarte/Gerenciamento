import { useEffect, useRef, useState } from 'react'
import { httpAiGateway } from '../../infrastructure/httpAiGateway'
import { httpCardGateway } from '../../infrastructure/httpCardGateway'
import { httpCategoryGateway } from '../../infrastructure/httpCategoryGateway'
import { httpStatementGateway } from '../../infrastructure/httpStatementGateway'
import { httpTransactionGateway } from '../../infrastructure/httpTransactionGateway'
import { IonIcon } from '../components/IonIcon'
import { AssistantChat } from './AssistantChat'
import '../components/components.css'
import './chatbot.css'

/**
 * Chatbot flutuante: botão no canto da tela, em qualquer página, que abre a conversa num painel.
 * Fica montado no layout, então a conversa continua ao navegar e ao fechar o painel.
 */
export function ChatbotLauncher() {
  const [open, setOpen] = useState(false)
  const [wide, setWide] = useState(false)
  const launcher = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const opened = useRef(false)

  // Ao abrir, o foco vai para o campo de mensagem; ao fechar, volta para o botão. Esc fecha.
  useEffect(() => {
    if (open) {
      opened.current = true
      panel.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus()
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
      document.addEventListener('keydown', onKey)
      return () => document.removeEventListener('keydown', onKey)
    }
    if (opened.current) launcher.current?.focus()
  }, [open])

  return (
    <>
      <div ref={panel} id="chatbot-panel" className={`chatbot screen${wide ? ' chatbot--wide' : ''}`} role="dialog" aria-label="Assistente" hidden={!open}>
        <header className="chatbot__header">
          <span className="chatbot__badge" aria-hidden="true"><IonIcon name="sparkles-outline" /></span>
          <div className="chatbot__title">
            <strong>Assistente</strong>
            <span>Texto, foto de recibo ou extrato (CSV/PDF)</span>
          </div>
          <button type="button" className="chatbot__icon chatbot__icon--wide" onClick={() => setWide((w) => !w)}
            aria-label={wide ? 'Reduzir o chat' : 'Ampliar o chat'} aria-pressed={wide}>
            <IonIcon name={wide ? 'contract-outline' : 'expand-outline'} />
          </button>
          <button type="button" className="chatbot__icon" onClick={() => setOpen(false)} aria-label="Fechar o chat">
            <IonIcon name="close-outline" />
          </button>
        </header>
        <div className="chatbot__body">
          <AssistantChat gateway={httpAiGateway} transactionGateway={httpTransactionGateway} categoryGateway={httpCategoryGateway}
            cardGateway={httpCardGateway} statementGateway={httpStatementGateway} />
        </div>
      </div>

      <button ref={launcher} type="button" className="chatbot-launcher" onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Fechar o assistente' : 'Abrir o assistente'} aria-expanded={open} aria-controls="chatbot-panel">
        <IonIcon name={open ? 'close-outline' : 'sparkles-outline'} />
      </button>
    </>
  )
}
