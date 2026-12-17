import type { OAuthProvider, User } from '../domain/user'

export interface RegistrationData {
  name: string
  email: string
  cpf: string
  acceptedTerms: boolean
}

export interface ProfileData {
  name: string
  email: string
}

/** Erro de negócio devolvido pela API (mensagem exibível ao usuário). */
export class ApiError extends Error {}

/** Porta: a camada de aplicação depende desta interface, não do HTTP. */
export interface AuthGateway {
  getCurrentUser(): Promise<User | null>
  startLogin(provider: OAuthProvider): void
  register(data: RegistrationData): Promise<User>
  updateProfile(data: ProfileData): Promise<User>
  logout(): Promise<void>
}
