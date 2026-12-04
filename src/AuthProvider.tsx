import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  clearHelperSession,
  clearSession,
  getHelperSessionAccount,
  getHelperToken,
  getSessionAccount,
  getEmployerToken,
  isHelperAccount,
  logoutRemote,
  setHelperSession,
  setEmployerSession,
  tokenForAccount,
  type Account,
} from './auth'

interface AuthContextValue {
  account: Account | null
  token: string | null
  setAccount: (account: Account | null, token?: string | null) => void
  joinHelper: (account: Account, token: string) => void
  signOut: () => void
}

const AuthCtx = createContext<AuthContextValue | null>(null)

const ROLE_KEY = 'helper-app:role'

function readInitial(): { account: Account | null; token: string | null } {
  const role = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(ROLE_KEY) : null
  const helper = getHelperSessionAccount()
  const employer = getSessionAccount()
  if (role === 'helper' && helper) return { account: helper, token: getHelperToken() }
  if (role === 'employer' && employer) return { account: employer, token: getEmployerToken() }
  if (helper && !employer) return { account: helper, token: getHelperToken() }
  if (employer && !helper) return { account: employer, token: getEmployerToken() }
  if (helper && employer) return { account: employer, token: getEmployerToken() }
  return { account: null, token: null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const initial = readInitial()
  const [account, setAccountState] = useState<Account | null>(initial.account)
  const [token, setTokenState] = useState<string | null>(initial.token)

  const setAccount = useCallback((next: Account | null, nextToken?: string | null) => {
    if (next) {
      const t = nextToken ?? tokenForAccount(next)
      if (t) {
        if (isHelperAccount(next)) setHelperSession(next, t)
        else setEmployerSession(next, t)
        setTokenState(t)
      } else {
        setTokenState(tokenForAccount(next))
      }
    } else {
      clearSession()
      setTokenState(null)
    }
    setAccountState(next)
  }, [])

  const joinHelper = useCallback((next: Account, nextToken: string) => {
    setHelperSession(next, nextToken)
    setTokenState(nextToken)
    setAccountState(next)
  }, [])

  const signOut = useCallback(() => {
    const current = account
    const isHelper = isHelperAccount(current)
    void logoutRemote(current)
    if (isHelper) clearHelperSession()
    else clearSession()
    setTokenState(null)
    setAccountState(null)
  }, [account])

  const value = useMemo(
    () => ({ account, token, setAccount, joinHelper, signOut }),
    [account, token, setAccount, joinHelper, signOut],
  )
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthCtx)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}
