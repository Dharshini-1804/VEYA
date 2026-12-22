import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import { apiRequest } from '../services/apiClient'
import { AuthContext, type AccountUser } from './AuthContext'

type TokenResponse = {
  access_token: string
  token_type: 'bearer'
  user: AccountUser
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<TokenResponse | null>(null)

  const signIn = useCallback(async (email: string, password: string) => {
    const nextSession = await apiRequest<TokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setSession(nextSession)
    return nextSession.user
  }, [])

  const register = useCallback(async (payload: Record<string, string>) => {
    const nextSession = await apiRequest<TokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setSession(nextSession)
    return nextSession.user
  }, [])

  const signOut = useCallback(() => {
    setSession(null)
  }, [])

  const request = useCallback(
    <T,>(path: string, init?: RequestInit) =>
      apiRequest<T>(path, init, session?.access_token),
    [session?.access_token],
  )

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      accessToken: session?.access_token ?? null,
      request,
      signIn,
      register,
      signOut,
    }),
    [request, register, session, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
