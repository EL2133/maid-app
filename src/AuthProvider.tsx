import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  clearHelperSession,
  clearSession,
  getHelperSessionAccount,
  getSessionAccount,
  isHelperAccount,
  setHelperSession,
  setSession,
  type Account,
} from './auth'

interface AuthContextValue {
  account: Account | null
  setAccount: (account: Account | null) => void
  joinHelper: (account: Account) => void
  signOut: () => void
}

const AuthCtx = createContext<AuthContextValue | null>(null)

const ROLE_KEY = 'helper-app:role'

function readInitialAccount(): Account | null {
  const role = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(ROLE_KEY) : null
  const helper = getHelperSessionAccount()
  const employer = getSessionAccount()
  if (role === 'helper') return helper
  if (role === 'employer') return employer
  if (helper && !employer) return helper
  if (employer && !helper) return employer
  if (helper && employer) return employer
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccountState] = useState<Account | null>(() => readInitialAccount())

  const setAccount = useCallback((next: Account | null) => {
    if (next) {
      if (isHelperAccount(next)) setHelperSession(next.id)
      else setSession(next.id)
    } else {
      clearSession()
    }
    setAccountState(next)
  }, [])

  const joinHelper = useCallback((next: Account) => {
    setHelperSession(next.id)
    setAccountState(next)
  }, [])

  const signOut = useCallback(() => {
    if (isHelperAccount(account)) clearHelperSession()
    else clearSession()
    setAccountState(null)
  }, [account])

  const value = useMemo(() => ({ account, setAccount, joinHelper, signOut }), [account, setAccount, joinHelper, signOut])
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}
