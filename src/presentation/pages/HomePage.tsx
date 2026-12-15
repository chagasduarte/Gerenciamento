import { Link } from 'react-router-dom'
import { useAuth } from '../../application/AuthContext'

export function HomePage() {
  const { user, logout } = useAuth()
  return (
    <main style={{ padding: '2rem' }}>
      <h1>Olá, {user?.name}</h1>
      <p>{user?.email}</p>
      <p><Link to="/cartoes">Meus Cartões</Link></p>
      <button type="button" onClick={logout}>Sair</button>
    </main>
  )
}
