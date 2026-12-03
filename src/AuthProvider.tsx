import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { clearSession, getSessionAccount, setSession, type Account } from './auth'

interface AuthContextValue {
  account: Account | null
  setAccount: (account: Account | null) => void
  signOut: () => void
}

const AuthCtx = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccountState] = useState<Account | null>(() => getSessionAccount())

  const setAccount = useCallback((next: Account | null) => {
    if (next) setSession(next.id)
    else clearSession()
    setAccountState(next)
  }, [])

  const signOut = useCallback(() => {
    clearSession()
    setAccountState(null)
  }, [])

  const value = useMemo(() => ({ account, setAccount, signOut }), [account, setAccount, signOut])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}
