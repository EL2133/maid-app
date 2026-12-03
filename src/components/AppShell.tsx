import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { go } from '../router'
import { BrandMark } from './Logo'
import { NavIcon } from './icons'

export interface NavItem {
  key: string
  icon?: string
  label: string
  path: string
  badge?: number
}

/**
 * Responsive navigation (feature design §1.3):
 *  - compact  (<600px):   bottom tab bar
 *  - medium   (600–1023): left navigation rail (icon + short label)
 *  - expanded (≥1024px):  left sidebar with full labels
 */
export function AppShell({ items, active, header, footer, children, accent = 'teal' }: { items: NavItem[]; active: string; header: ReactNode; footer?: ReactNode; children: ReactNode; accent?: 'teal' | 'violet' }) {
  const isEmployer = accent !== 'violet'
  const activeText = isEmployer ? 'text-ink' : 'text-indigo'
  const rule = isEmployer ? 'bg-ink' : 'bg-indigo'

  useEffect(() => {
    document.body.dataset.role = isEmployer ? 'employer' : 'helper'
    document.body.dataset.accent = accent
    return () => {
      delete document.body.dataset.role
      delete document.body.dataset.accent
    }
  }, [accent, isEmployer])

  return (
    <div className="min-h-full md:flex bg-paper" data-accent={accent}>
      {/* Rail / sidebar */}
      <nav className="hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen md:w-24 lg:w-60 shrink-0 border-r border-hairline bg-paper p-2 lg:p-4 gap-1">
        <div className="mb-6 flex items-center justify-center lg:justify-start px-2 pt-2">
          <BrandMark size={52} />
        </div>
        {items.map((it) => (
          <button
            key={it.key}
            onClick={() => go(it.path)}
            className={`relative flex flex-col lg:flex-row items-center lg:justify-start gap-1 lg:gap-3 rounded-[2px] px-2 lg:px-4 py-3 min-h-14 text-xs lg:text-base ${active === it.key ? `${activeText} font-medium` : 'text-soft hover:text-ink'}`}
          >
            {active === it.key && <span className={`absolute left-0 top-3 bottom-3 w-px ${rule}`} aria-hidden />}
            <NavIcon name={it.key} />
            <span className="text-center">{it.label}</span>
            {!!it.badge && (
              <span className="absolute top-1.5 right-3 lg:static lg:ml-auto min-w-5 h-5 px-0.5 text-seal font-serif text-sm tabular-nums grid place-items-center">{it.badge}</span>
            )}
          </button>
        ))}
        <div className="mt-auto text-soft">{footer}</div>
      </nav>

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 border-b border-hairline bg-paper">{header}</header>
        <main className="flex-1 w-full mx-auto max-w-6xl p-4 md:p-5 lg:p-6 pb-36 md:pb-8">{children}</main>
      </div>

      {/* Bottom tabs (phones) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-hairline bg-paper safe-bottom">
        <div className="flex">
          {items.map((it) => (
            <button
              key={it.key}
              onClick={() => go(it.path)}
              className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-16 text-xs font-medium ${active === it.key ? activeText : 'text-soft'}`}
            >
              {active === it.key && <span className={`absolute top-0 left-1/2 -translate-x-1/2 w-6 h-px ${rule}`} aria-hidden />}
              <NavIcon name={it.key} />
              <span className="leading-tight text-center px-1">{it.label}</span>
              {!!it.badge && (
                <span className="absolute top-1 right-[calc(50%-26px)] min-w-4 text-seal font-serif text-xs tabular-nums">{it.badge}</span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
