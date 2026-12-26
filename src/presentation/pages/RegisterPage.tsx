import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../application/AuthContext'
import { formatCpf, isValidCpf } from '../../domain/cpf'
import '../components/components.css'
import './RegisterPage.css'

export function RegisterPage() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (user.registered) return <Navigate to="/" replace />
  // O formulário só monta com o usuário carregado, para o pré-preenchimento funcionar.
  return <RegisterForm initialName={user.name} initialEmail={user.email} />
}

function RegisterForm({ initialName, initialEmail }: { initialName: string; initialEmail: string }) {
  const { register, logout } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(initialName)
  const [email, setEmail] = useState(initialEmail)
  const [cpf, setCpf] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (name.trim().length < 3) return setError('Informe seu nome completo.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('E-mail inválido.')
    if (!isValidCpf(cpf)) return setError('CPF inválido.')
    if (!accepted) return setError('É necessário aceitar os termos.')

    setSubmitting(true)
    try {
      await register({ name, email, cpf, acceptedTerms: accepted })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="register screen">
      <form className="register__card" onSubmit={onSubmit} noValidate>
        <h1>Complete seu cadastro</h1>
        <p>Falta pouco para acessar a Contabilidade.</p>

        {error && <div role="alert" className="register__error">{error}</div>}

        <label>
          Nome completo
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
        </label>
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label>
          CPF
          <input
            value={cpf}
            onChange={(e) => setCpf(formatCpf(e.target.value))}
            inputMode="numeric"
            placeholder="000.000.000-00"
            autoComplete="off"
            required
          />
        </label>
        <label className="register__terms">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          <span>Li e aceito os termos de uso e a política de privacidade.</span>
        </label>

        <button type="submit" className="register__submit" disabled={submitting}>
          {submitting ? 'Salvando…' : 'Concluir cadastro'}
        </button>
        <button type="button" className="register__link" onClick={logout}>
          Sair
        </button>
      </form>
    </main>
  )
}
