import type { OAuthProvider, User } from '../domain/user'

/** Porta: a camada de aplicação depende desta interface, não do HTTP. */
export interface AuthGateway {
  getCurrentUser(): Promise<User | null>
  startLogin(provider: OAuthProvider): void
  logout(): Promise<void>
}
