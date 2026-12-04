import { useState } from 'react'
import type { Lang, ProblemReply } from '../types'
import { QUICK_REPLIES, canSpeak, speak, t } from '../i18n'
import { translateEmployerText } from '../translateReply'
import { Button } from './ui'

/** Renders an employer reply for the helper: quick-key label + stored/phrase-map translation + TTS */
export function HelperReplyBody({ reply, lang, className = '' }: { reply: ProblemReply; lang: Lang; className?: string }) {
  const [showOrig, setShowOrig] = useState(false)

  let quickLabel = ''
  if (reply.quickKey && reply.quickKey !== 'thanks') {
    quickLabel = QUICK_REPLIES[reply.quickKey].label[lang]
  } else if (reply.quickKey === 'thanks' && !reply.text) {
    quickLabel = QUICK_REPLIES.thanks.label[lang]
  }

  const tr = translateEmployerText(reply.text, lang, reply.textML)
  const displayFree = showOrig ? tr.original : tr.text
  const speakText = [quickLabel, displayFree].filter(Boolean).join('. ')

  return (
    <div className={className}>
      {quickLabel && <div className="text-lg font-medium">{quickLabel}</div>}
      {tr.original && (
        <div className={quickLabel ? 'mt-1' : ''}>
          <div className="text-lg font-medium leading-snug">{displayFree}</div>
          {lang !== 'zh' && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-soft">
              {tr.translated && !tr.partial && <span>{t('autoTranslated', lang)}</span>}
              {tr.partial && <span>{t('partialTranslated', lang)}</span>}
              {tr.missing && <span>{t('notTranslated', lang)}</span>}
              {tr.translated && tr.original !== tr.text && (
                <button type="button" className="underline underline-offset-2 text-indigo min-h-6" onClick={() => setShowOrig((o) => !o)}>
                  {showOrig ? t('hideEmployerOriginal', lang) : t('showEmployerOriginal', lang)}
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {canSpeak(lang) && speakText && (
        <Button size="sm" variant="ghostViolet" className="mt-2" onClick={() => speak(speakText, lang)}>
          {t('speakReply', lang)}
        </Button>
      )}
    </div>
  )
}
