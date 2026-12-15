import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  title: string
  onClose(): void
  children: ReactNode
}

/** Modal acessível sobre <dialog>: foco preso, Esc fecha, clique no fundo fecha. */
export function Modal({ open, title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
    >
      {open && (
        <>
          <header className="modal__header">
            <h2 id="modal-title">{title}</h2>
            <button type="button" className="modal__close" onClick={onClose} aria-label="Fechar">×</button>
          </header>
          <div className="modal__body">{children}</div>
        </>
      )}
    </dialog>
  )
}
