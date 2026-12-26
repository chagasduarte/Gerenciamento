import { useState, type FormEvent } from 'react'
import { useAuth } from '../../application/AuthContext'
import type { User } from '../../domain/user'
import { Toast, type ToastMessage } from '../components/Toast'
import '../components/components.css'
import './profile.css'

export function ProfilePage() {
  const { user } = useAuth()
  // O formulário monta com o usuário já carregado (RequireAuth garante) e é recriado se ele mudar de conta.
  return user ? <ProfileForm key={user.id} user={user} /> : null
}

function ProfileForm({ user }: { user: User }) {
  const { updateProfile } = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [photoFailed, setPhotoFailed] = useState(false)

  const nameInvalid = name.trim().length < 2
  const emailInvalid = !/^\S+@\S+\.\S+$/.test(email.trim())
  const pristine = name === user.name && email === user.email
  const showPhoto = !!user.pictureUrl && !photoFailed

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (nameInvalid || emailInvalid) return
    const next = { name: name.trim(), email: email.trim().toLowerCase() }
    if (next.name === user.name && next.email.toLowerCase() === user.email.toLowerCase()) {
      setToast({ text: 'Nada para salvar.', tone: 'success' })
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateProfile(next)
      setName(next.name)
      setEmail(next.email)
      setToast({ text: 'Perfil atualizado.', tone: 'success' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar seu perfil.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="profile screen" aria-labelledby="profile-title">
      <h1 id="profile-title">Meu perfil</h1>

      <div className="profile__card">
        <div className="profile__avatar">
          {showPhoto ? (
            <img src={user.pictureUrl!} alt={`Foto de ${user.name}`} referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} />
          ) : (
            <span aria-hidden="true">{(user.name.trim()[0] ?? '?').toUpperCase()}</span>
          )}
        </div>
        <p className="profile__hint">A foto vem da sua conta de login (GitHub ou Google).</p>
      </div>

      <form className="profile__form" onSubmit={onSubmit} noValidate>
        <div className="profile__group">
          <label htmlFor="profile-name">Nome</label>
          <input id="profile-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)}
            aria-invalid={touched && nameInvalid} />
          {touched && nameInvalid && <small className="profile__error">O nome precisa ter pelo menos 2 caracteres.</small>}
        </div>
        <div className="profile__group">
          <label htmlFor="profile-email">E-mail</label>
          <input id="profile-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={touched && emailInvalid} />
          {touched && emailInvalid && <small className="profile__error">Informe um e-mail válido.</small>}
        </div>

        {error && <p className="profile__form-error" role="alert">{error}</p>}

        <button type="submit" className="btn btn--primary profile__submit" disabled={saving || pristine}>
          {saving ? 'Salvando…' : 'Salvar alterações'}
        </button>
      </form>

      <Toast toast={toast} onDone={() => setToast(null)} />
    </section>
  )
}
