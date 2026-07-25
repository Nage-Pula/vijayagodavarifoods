import { useState, useEffect, createContext, useContext } from 'react'
import { apiGet, apiPost, getToken, setToken } from '@/lib/api'

export interface CustomUser {
  id: string
  email: string
  name?: string
  phone?: string
  roles?: string[]
  user_metadata?: {
    name?: string
  }
}

interface AuthContextType {
  user: CustomUser | null
  session: { user: CustomUser; token: string } | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (email: string, password: string, name: string, phone?: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  loginWithToken: (token: string, user: CustomUser) => void
}

export const AuthContext = createContext<AuthContextType | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function useAuthState() {
  const [user, setUser] = useState<CustomUser | null>(null)
  const [session, setSession] = useState<{ user: CustomUser; token: string } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setLoading(false)
      return
    }
    apiGet('/auth/me')
      .then(res => {
        if (res?.user) {
          const u = { ...res.user, user_metadata: { name: res.user.name } }
          setUser(u)
          setSession({ user: u, token })
        } else {
          setToken(null)
          setUser(null)
          setSession(null)
        }
      })
      .catch(() => {
        setToken(null)
        setUser(null)
        setSession(null)
      })
      .finally(() => setLoading(false))
  }, [])

  const signIn = async (email: string, password: string) => {
    try {
      const res = await apiPost('/auth/login', { email, password })
      if (res.token && res.user) {
        setToken(res.token)
        const u = { ...res.user, user_metadata: { name: res.user.name } }
        setUser(u)
        setSession({ user: u, token: res.token })
        return { error: null }
      }
      return { error: new Error('Invalid login response') }
    } catch (err: any) {
      return { error: err instanceof Error ? err : new Error(err?.message || 'Login failed') }
    }
  }

  const signUp = async (email: string, password: string, name: string, phone?: string) => {
    try {
      const res = await apiPost('/auth/register', { email, password, name, phone })
      if (res.token && res.user) {
        setToken(res.token)
        const u = { ...res.user, user_metadata: { name: res.user.name } }
        setUser(u)
        setSession({ user: u, token: res.token })
        return { error: null }
      }
      return { error: new Error('Invalid registration response') }
    } catch (err: any) {
      return { error: err instanceof Error ? err : new Error(err?.message || 'Registration failed') }
    }
  }

  const signOut = async () => {
    setToken(null)
    setUser(null)
    setSession(null)
  }

  const loginWithToken = (token: string, rawUser: CustomUser) => {
    setToken(token)
    const u = { ...rawUser, user_metadata: { name: rawUser.name } }
    setUser(u)
    setSession({ user: u, token })
  }

  return { user, session, loading, signIn, signUp, signOut, loginWithToken }
}
