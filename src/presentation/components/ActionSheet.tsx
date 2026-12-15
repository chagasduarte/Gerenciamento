import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export interface SheetAction { label: string; destructive?: boolean; onSelect(): void }

/** Lista de ações ancorada embaixo (equivale ao ion-action-sheet do original). */
export function ActionSheet({ open, title, actions, onClose }: {
  open: boolean; title: string; actions: SheetAction[]; onClose(): void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // No body: fora do contêiner de quem abre (ex.: o menu), para não herdar o estilo dele.
  return createPortal(
    <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      {open && (
        <>
          <h2 className="sheet__title">{title}</h2>
          {actions.map((a) => (
            <button key={a.label} type="button" className={`sheet__action${a.destructive ? ' sheet__action--danger' : ''}`}
              onClick={() => { onClose(); a.onSelect() }}>
              {a.label}
            </button>
          ))}
          <button type="button" className="sheet__action sheet__action--cancel" onClick={onClose}>Fechar</button>
        </>
      )}
    </dialog>,
    document.body,
  )
}
