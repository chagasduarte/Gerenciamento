import { useEffect } from 'react'

export interface ToastMessage { text: string; tone: 'success' | 'danger' }

/** Aviso temporário no rodapé (equivale ao ion-toast). */
export function Toast({ toast, onDone }: { toast: ToastMessage | null; onDone(): void }) {
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(onDone, toast.tone === 'danger' ? 4000 : 2500)
    return () => clearTimeout(id)
  }, [toast, onDone])

  if (!toast) return null
  return (
    <div className={`toast toast--${toast.tone}`} role={toast.tone === 'danger' ? 'alert' : 'status'}>
      <span>{toast.text}</span>
      <button type="button" onClick={onDone}>OK</button>
    </div>
  )
}
