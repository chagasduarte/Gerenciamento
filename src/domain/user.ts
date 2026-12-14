export interface User {
  id: string
  name: string
  email: string
  pictureUrl?: string | null
}

export type OAuthProvider = 'google'
