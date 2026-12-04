import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Toast } from './components/ui'

type ToastState = { message: string; actionLabel?: string; onAction?: () => void }

interface ToastApi {
  toast: (message: string, opts?: { actionLabel?: string; onAction?: () => void }) => void
  dismiss: () => void
}

const Ctx = createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ToastState | null>(null)
  const dismiss = useCallback(() => setState(null), [])
  const toast = useCallback((message: string, opts?: { actionLabel?: string; onAction?: () => void }) => {
    setState({ message, actionLabel: opts?.actionLabel, onAction: opts?.onAction })
  }, [])
  useEffect(() => {
    const onRoute = () => setState(null)
    window.addEventListener('hashchange', onRoute)
    return () => window.removeEventListener('hashchange', onRoute)
  }, [])
  return (
    <Ctx.Provider value={{ toast, dismiss }}>
      {children}
      {state && (
        <Toast
          message={state.message}
          actionLabel={state.actionLabel}
          onAction={state.onAction}
          onDismiss={dismiss}
        />
      )}
    </Ctx.Provider>
  )
}

export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast outside ToastProvider')
  return c
}
