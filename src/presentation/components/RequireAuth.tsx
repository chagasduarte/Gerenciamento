import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../application/AuthContext'

/** Exige sessão e cadastro concluído; quem ainda não se cadastrou vai para /cadastro. */
export function RequireAuth() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (!user.registered) return <Navigate to="/cadastro" replace />
  return <Outlet />
}
