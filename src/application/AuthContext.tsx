import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '../domain/user'
import type { AuthGateway, ProfileData, RegistrationData } from './authGateway'

interface AuthState {
  user: User | null
  loading: boolean
  gateway: AuthGateway
  logout: () => Promise<void>
  register: (data: RegistrationData) => Promise<void>
  updateProfile: (data: ProfileData) => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ gateway, children }: { gateway: AuthGateway; children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    gateway.getCurrentUser().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false))
  }, [gateway])

  const logout = useCallback(async () => {
    await gateway.logout()
    setUser(null)
  }, [gateway])

  const register = useCallback(
    async (data: RegistrationData) => setUser(await gateway.register(data)),
    [gateway],
  )

  const updateProfile = useCallback(
    async (data: ProfileData) => setUser(await gateway.updateProfile(data)),
    [gateway],
  )

  const value = useMemo(
    () => ({ user, loading, gateway, logout, register, updateProfile }),
    [user, loading, gateway, logout, register, updateProfile],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth fora do AuthProvider')
  return ctx
}
