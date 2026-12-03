import { useEffect, useState } from 'react'

export function useRoute(): string[] {
  const get = () => window.location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean)
  const [parts, setParts] = useState<string[]>(get)
  useEffect(() => {
    const on = () => {
      setParts(get())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return parts
}

export function go(path: string) {
  window.location.hash = path.startsWith('/') ? path : `/${path}`
}
