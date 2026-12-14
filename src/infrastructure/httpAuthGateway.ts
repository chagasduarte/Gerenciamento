import type { AuthGateway } from '../application/authGateway'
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
  async logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
  },
}
