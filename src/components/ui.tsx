import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Lang, Media, ML, TaskStatus } from '../types'
import { STATUS, t } from '../i18n'
import { mediaUrlWithToken } from '../api'
import { useAuth } from '../AuthProvider'
import { embedUrl, sessionBlobs, tr } from '../util'

export function StatusBadge({ status, lang = 'zh', big }: { status: TaskStatus; lang?: Lang; big?: boolean }) {
  const s = STATUS[status]
  return (
    <span className={`inline-flex items-center gap-1 rounded-[2px] border font-medium whitespace-nowrap ${s.cls} ${big ? 'px-3 py-1 text-base' : 'px-2 py-0.5 text-xs'}`}>
      <span aria-hidden>{s.icon}</span>
      {s.label[lang]}
    </span>
  )
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'warn' | 'danger' | 'violet' | 'success' | 'ghostViolet'; size?: 'sm' | 'md' | 'lg' }) {
  const v = {
    primary: 'bg-primary text-white hover:bg-[#163E6C] active:bg-[#123256] disabled:bg-hairline disabled:text-soft',
    secondary: 'bg-raised text-primary border border-primary hover:bg-primary/5 active:bg-primary/10 disabled:border-hairline disabled:text-soft',
    ghost: 'bg-transparent text-ink hover:underline disabled:text-soft disabled:no-underline',
    warn: 'bg-transparent text-danger border border-danger hover:bg-danger/5 active:bg-danger/10 disabled:border-hairline disabled:text-soft',
    danger: 'bg-transparent text-danger hover:underline disabled:text-soft disabled:no-underline',
    violet: 'bg-primary text-white hover:bg-[#163E6C] active:bg-[#123256] disabled:bg-hairline disabled:text-soft',
    success: 'bg-primary text-white hover:bg-[#163E6C] active:bg-[#123256] disabled:bg-hairline disabled:text-soft',
    ghostViolet: 'bg-transparent text-primary hover:underline disabled:text-soft disabled:no-underline',
  }[variant]
  const s = { sm: 'min-h-11 px-3 text-sm', md: 'min-h-11 px-4 text-base', lg: 'min-h-14 px-5 text-lg' }[size]
  return (
    <button className={`inline-flex items-center justify-center gap-2 rounded-[2px] font-semibold transition-colors text-center leading-tight ${v} ${s} ${className}`} {...rest}>
      {children}
    </button>
  )
}

export function Card({ children, className = '', ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-[2px] bg-raised border border-hairline ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="relative w-full md:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-[2px] md:rounded-[2px] bg-raised p-5 pb-8 border border-hairline">
        <div className="mx-auto mb-3 h-px w-10 bg-hairline md:hidden" />
        {title && <h2 className="mb-3 text-xl font-bold font-serif">{title}</h2>}
        {children}
      </div>
    </div>
  )
}

/** Show employer-written content in helper language with "translated · show original" toggle */
export function MLText({ ml, lang, className = '', as: Tag = 'span' }: { ml: ML; lang: Lang; className?: string; as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' }) {
  const [orig, setOrig] = useState(false)
  const r = tr(ml, lang)
  return (
    <Tag className={className}>
      {orig ? ml.zh : r.text}
      {lang !== 'zh' && (r.translated || r.missing) && (
        <span className="ml-2 inline-flex flex-wrap items-center gap-1 align-middle text-xs font-normal text-soft">
          {r.translated ? (
            <>
              <span>{t('translated', lang)} ·</span>
              <button
                type="button"
                className="underline underline-offset-2 text-indigo min-h-6"
                onClick={(e) => {
                  e.stopPropagation()
                  setOrig((o) => !o)
                }}
              >
                {orig ? t('showTranslated', lang) : t('showOriginal', lang)}
              </button>
            </>
          ) : (
            <span>{t('notTranslated', lang)}</span>
          )}
        </span>
      )}
    </Tag>
  )
}

export function VideoBox({ media, lang = 'zh', compact }: { media?: Media; lang?: Lang; compact?: boolean }) {
  const { token } = useAuth()
  const h = compact ? 'aspect-video' : 'aspect-video'
  if (!media || (media.kind === 'url' && !media.url)) {
    return (
      <div className={`${h} w-full rounded-[2px] bg-paper border border-hairline grid place-items-center text-center p-4 text-soft`}>
        <div className="text-sm">{t('noVideo', lang)}</div>
      </div>
    )
  }
  if (media.kind === 'upload' && media.localKey && sessionBlobs.has(media.localKey)) {
    return <video className={`${h} w-full rounded-[2px] bg-ink object-contain`} src={sessionBlobs.get(media.localKey)} controls playsInline preload="metadata" />
  }
  if (media.kind === 'upload' && !media.url) {
    return (
      <div className={`${h} w-full rounded-[2px] bg-ink text-paper grid place-items-center text-center p-4`}>
        <div>
          <div className="font-semibold break-all font-serif">{media.fileName}</div>
          <div className="text-sm text-paper/80 mt-1">{t('uploadedNoPreview', lang)}</div>
        </div>
      </div>
    )
  }
  const url = mediaUrlWithToken(media.url, token) || media.url!
  const embed = embedUrl(url)
  if (embed) {
    return <iframe className={`${h} w-full rounded-[2px] bg-ink`} src={embed} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title="video" />
  }
  return <video key={url} className={`${h} w-full rounded-[2px] bg-ink object-contain`} src={url} controls playsInline preload="metadata" />
}

export function Empty({ children }: { icon?: string; children: ReactNode }) {
  return (
    <div className="rounded-[2px] border border-dashed border-hairline bg-raised p-8 text-center text-soft">
      {children}
    </div>
  )
}

/** Task / slot emoji, presented as content inside a thin square — not app chrome. */
export function TaskIcon({ icon, size = 'md', className = '' }: { icon?: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  if (!icon) return null
  const box = { sm: 'h-7 w-7 text-sm', md: 'h-9 w-9 text-lg', lg: 'h-11 w-11 text-2xl' }[size]
  return (
    <span className={`inline-grid place-items-center shrink-0 border border-hairline rounded-[1px] leading-none ${box} ${className}`} aria-hidden>
      {icon}
    </span>
  )
}

/** Bottom snackbar with optional Undo — used after thank / reply / plan copy */
export function Toast({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: {
  message: string
  actionLabel?: string
  onAction?: () => void
  onDismiss: () => void
}) {
  useEffect(() => {
    const t = window.setTimeout(onDismiss, actionLabel ? 6000 : 3200)
    return () => window.clearTimeout(t)
  }, [message, actionLabel, onDismiss])
  return (
    <div className="fixed inset-x-0 z-[60] flex justify-center px-4 pointer-events-none bottom-[calc(6.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6" role="status">
      <div className="pointer-events-auto flex max-w-md w-full items-center gap-3 rounded-[2px] bg-ink text-paper px-4 py-3">
        <span className="flex-1 text-sm font-medium leading-snug">{message}</span>
        {actionLabel && onAction && (
          <button
            type="button"
            className="shrink-0 font-bold text-paper text-sm min-h-11 px-2 underline underline-offset-2"
            onClick={() => {
              onAction()
              onDismiss()
            }}
          >
            {actionLabel}
          </button>
        )}
        <button type="button" className="shrink-0 text-paper text-sm min-h-11 px-1" onClick={onDismiss} aria-label="Dismiss">
          ×
        </button>
      </div>
    </div>
  )
}
