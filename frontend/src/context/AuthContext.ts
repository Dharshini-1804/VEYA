import { createContext } from 'react'

export type AccountRole = 'customer' | 'farmer' | 'admin'

export type AccountUser = {
  id: string
  email: string
  role: AccountRole
  is_active: boolean
}

export type AuthContextValue = {
  user: AccountUser | null
  accessToken: string | null
  request: <T>(path: string, init?: RequestInit) => Promise<T>
  signIn: (email: string, password: string) => Promise<AccountUser>
  register: (payload: Record<string, string>) => Promise<AccountUser>
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
