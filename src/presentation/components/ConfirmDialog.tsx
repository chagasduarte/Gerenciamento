import { useEffect, useRef } from 'react'

interface Props {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm(): void
  onCancel(): void
}

/** Confirmação destrutiva (equivale ao ion-alert do original). */
export function ConfirmDialog({ open, title, message, confirmLabel = 'Excluir', cancelLabel = 'Cancelar', onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="confirm" aria-labelledby="confirm-title" onClose={onCancel}>
      {open && (
        <>
          <h2 id="confirm-title">{title}</h2>
          <p>{message}</p>
          <div className="confirm__actions">
            <button type="button" className="btn btn--text" onClick={onCancel}>{cancelLabel}</button>
            <button type="button" className="btn btn--text btn--danger" onClick={onConfirm}>{confirmLabel}</button>
          </div>
        </>
      )}
    </dialog>
  )
}
