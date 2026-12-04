import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, apiCreateInvite, apiGetInvite } from '../../api'
import { useAuth } from '../../AuthProvider'
import { IconRefresh } from '../../components/icons'
import { Button } from '../../components/ui'
import { buildInviteUrl, formatCode, formatCountdown, isInviteFresh, remainingMs, type Invite } from '../../invite'
import { useToast } from '../../toast'

export function InvitePanel() {
  const { token } = useAuth()
  const { toast } = useToast()
  const [invite, setInvite] = useState<Invite | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loadingRef = useRef(false)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const load = useCallback(async () => {
    if (!token || loadingRef.current) return
    loadingRef.current = true
    try {
      const res = await apiGetInvite(token)
      if (res.invite) setInvite(res.invite)
      else {
        const created = await apiCreateInvite(token)
        setInvite(created.invite)
      }
      setError(null)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '連唔到伺服器，載入唔到邀請碼')
    } finally {
      loadingRef.current = false
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  async function refresh() {
    if (!token || busy) return
    setBusy(true)
    try {
      const created = await apiCreateInvite(token)
      setInvite(created.invite)
      setNow(Date.now())
      setError(null)
      toast('已產生新嘅邀請碼同連結，舊嘅即刻失效')
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : '重新整理失敗，請檢查網絡後再試'
      setError(msg)
      toast(msg)
    } finally {
      setBusy(false)
    }
  }

  async function copy(text: string, ok: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast(ok)
    } catch {
      toast('複製失敗，請手動揀取')
    }
  }

  const fresh = invite ? isInviteFresh(invite, now) : false
  const remain = invite ? remainingMs(invite, now) : 0
  const link = invite ? buildInviteUrl(invite.token) : ''

  return (
    <div className="space-y-3">
      <h2 className="font-semibold text-lg">邀請工人姐姐</h2>
      <p className="text-sm text-soft">姐姐用邀請連結或 6 位碼加入，唔使自己開電郵帳戶。加入之後呢部機會保持登入。邀請會鎖死做工人姐姐，唔會出現角色選擇頁。</p>

      {error && (
        <p className="text-sm text-danger leading-relaxed" role="alert">
          {error}
        </p>
      )}

      <div className="rounded-[2px] bg-paper p-3 border border-hairline space-y-3">
        <div>
          <div className="text-xs font-semibold text-soft mb-1">邀請碼</div>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono font-bold tracking-widest text-2xl tabular-nums ${fresh ? 'text-ink' : 'text-soft line-through decoration-danger'}`}
              aria-live="polite"
            >
              {invite ? formatCode(invite.code) : '— — —'}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={busy || !token}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border-2 border-primary text-primary hover:bg-primary/5 active:bg-primary/10 disabled:opacity-50"
              aria-label="重新整理邀請碼"
              title="重新整理邀請碼"
            >
              <IconRefresh width="1.35em" height="1.35em" />
            </button>
          </div>
          <div className={`mt-1 text-sm font-semibold ${fresh ? 'text-primary' : 'text-danger'}`} aria-live="polite">
            {fresh ? `剩餘時間 ${formatCountdown(remain)}` : '已過期，請撳旁邊嘅重新整理掣'}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-soft mb-1">邀請連結</div>
          <div className={`break-all font-mono text-xs leading-relaxed ${fresh ? 'text-ink' : 'text-soft'}`}>{link || '—'}</div>
          {!fresh && <div className="text-sm font-semibold text-danger mt-1">連結已過期，同邀請碼一齊失效</div>}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" disabled={!fresh || !invite} onClick={() => invite && copy(formatCode(invite.code), '已複製邀請碼')}>
            複製邀請碼
          </Button>
          <Button type="button" variant="secondary" size="sm" disabled={!fresh || !link} onClick={() => copy(link, '已複製連結')}>
            複製連結
          </Button>
        </div>
      </div>

      <div className="text-xs text-soft space-y-1 leading-relaxed">
        <p>邀請碼同連結共同有效 5 分鐘。撳重新整理會產生新碼同新連結，舊嘅即刻失效。5 分鐘內可以重複使用，唔係一次性。</p>
        <p>姐姐成功加入之後，邀請過期唔會令佢被登出。如果佢登出、清瀏覽器資料，或換一部手機，就要用仍然有效嘅邀請再加入。</p>
        <p>邀請連結會帶姐姐去家務好溝通嘅網頁，喺另一部裝置都可以加入同一個家庭。</p>
      </div>
    </div>
  )
}
