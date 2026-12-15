import { useAuth } from '../../application/AuthContext'

export function HomePage() {
  const { user } = useAuth()
  return (
    <main style={{ padding: '24px' }}>
      <h1 style={{ margin: '0 0 8px' }}>Olá, {user?.name}</h1>
      <p style={{ margin: 0, color: '#94a3b8' }}>{user?.email}</p>
    </main>
  )
}
