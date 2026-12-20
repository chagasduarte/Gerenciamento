export interface User {
  id: string
  name: string
  email: string
  pictureUrl?: string | null
  registered: boolean
}

export type OAuthProvider = 'github' | 'google'
