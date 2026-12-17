import { ApiError, type AuthGateway } from '../application/authGateway'
import type { User } from '../domain/user'

export const httpAuthGateway: AuthGateway = {
  async getCurrentUser() {
    const res = await fetch('/api/auth/me', { credentials: 'include' })
    if (res.status === 401) return null
    if (!res.ok) throw new Error('Falha ao carregar usuário')
    return (await res.json()) as User
  },
  startLogin(provider) {
    // Navegação completa: o backend conduz o Authorization Code + PKCE.
    window.location.assign(`/api/auth/login/${provider}`)
  },
  async register(data) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) return (await res.json()) as User
    if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
    const body = await res.json().catch(() => null)
    throw new ApiError(body?.error ?? 'Não foi possível concluir o cadastro.')
  },
  async updateProfile(data) {
    const res = await fetch('/api/auth/me', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) return (await res.json()) as User
    if (res.status === 401) throw new ApiError('Sessão expirada. Entre novamente.')
    const body = await res.json().catch(() => null)
    throw new ApiError(body?.error ?? 'Erro ao salvar seu perfil.')
  },
  async logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
  },
}
