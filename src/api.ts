import { API_BASE } from './config'
import type { Account } from './auth'
import type { AppData, Lang } from './types'
import type { Invite } from './invite'

export class ApiError extends Error {
  status: number
  reason?: string
  data?: unknown
  updatedAt?: number
  constructor(message: string, status: number, extra?: { reason?: string; data?: unknown; updatedAt?: number }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.reason = extra?.reason
    this.data = extra?.data
    this.updatedAt = extra?.updatedAt
  }
}

export const API_MSG = {
  network: '連唔到伺服器，請檢查網絡後再試',
  unauthorized: '登入已過期，請重新登入',
} as const

type SessionResponse = { token: string; account: Account; expiresAt: number }

async function parseBody(res: Response): Promise<any> {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { error: text }
  }
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; token?: string | null; form?: FormData; raw?: BodyInit; headers?: Record<string, string> } = {},
): Promise<T> {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) }
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`
  let body: BodyInit | undefined
  if (opts.form) body = opts.form
  else if (opts.raw) body = opts.raw
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(opts.body)
  }
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { method: opts.method ?? 'GET', headers, body })
  } catch {
    throw new ApiError(API_MSG.network, 0)
  }
  const data = await parseBody(res)
  if (!res.ok) {
    throw new ApiError(typeof data.error === 'string' ? data.error : API_MSG.network, res.status, {
      reason: data.reason,
      data: data.data,
      updatedAt: data.updatedAt,
    })
  }
  return data as T
}

export async function apiSignupPassword(body: {
  email: string
  password: string
  confirmPassword: string
  displayName?: string
  seed?: AppData
}): Promise<SessionResponse> {
  return api('/auth/signup', { method: 'POST', body })
}

export async function apiSigninPassword(body: { email: string; password: string }): Promise<SessionResponse> {
  return api('/auth/signin', { method: 'POST', body })
}

export async function apiSignupGoogle(body: { email: string; displayName?: string; seed?: AppData }): Promise<SessionResponse> {
  return api('/auth/google-signup', { method: 'POST', body })
}

export async function apiSigninGoogle(body: { email: string }): Promise<SessionResponse> {
  return api('/auth/google-signin', { method: 'POST', body })
}

export async function apiLogout(token: string): Promise<void> {
  try {
    await api('/auth/logout', { method: 'POST', token })
  } catch {
    /* still clear locally */
  }
}

export async function apiMe(token: string): Promise<{ account: Account }> {
  return api('/me', { token })
}

export async function apiGetInvite(token: string): Promise<{ invite: Invite | null }> {
  return api('/invites/current', { token })
}

export async function apiCreateInvite(token: string): Promise<{ invite: Invite }> {
  return api('/invites', { method: 'POST', token })
}

export async function apiLookupCode(code: string): Promise<{ ok: true; token: string; expiresAt: number }> {
  return api('/invites/lookup-code', { method: 'POST', body: { code } })
}

export async function apiLookupToken(inviteToken: string): Promise<{ ok: true; token: string; expiresAt: number }> {
  return api('/invites/lookup-token', { method: 'POST', body: { token: inviteToken } })
}

export async function apiJoinCode(code: string, lang?: Lang): Promise<SessionResponse> {
  return api('/invites/join-code', { method: 'POST', body: { code, lang } })
}

export async function apiJoinToken(inviteToken: string, lang?: Lang): Promise<SessionResponse> {
  return api('/invites/join-token', { method: 'POST', body: { token: inviteToken, lang } })
}

export async function apiGetHousehold(token: string): Promise<{ data: AppData; updatedAt: number }> {
  return api('/household', { token })
}

export async function apiPutHousehold(
  token: string,
  data: AppData,
  updatedAt: number,
): Promise<{ data: AppData; updatedAt: number }> {
  return api('/household', { method: 'PUT', token, body: { data, updatedAt } })
}

export async function apiResetHousehold(token: string, data: AppData): Promise<{ data: AppData; updatedAt: number }> {
  return api('/household/reset', { method: 'POST', token, body: { data } })
}

export async function apiUploadMedia(
  token: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<{ id: string; url: string; fileName: string; sizeKB: number }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE}/media`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)))
    }
    xhr.onload = () => {
      let body: any = {}
      try {
        body = JSON.parse(xhr.responseText || '{}')
      } catch {
        body = {}
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body)
      else reject(new ApiError(typeof body.error === 'string' ? body.error : API_MSG.network, xhr.status))
    }
    xhr.onerror = () => reject(new ApiError(API_MSG.network, 0))
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
}

/** Attach the session token so <video src> can load private R2 clips. */
export function mediaUrlWithToken(url: string | undefined, token: string | null | undefined): string | undefined {
  if (!url || !token) return url
  if (!url.startsWith(API_BASE) && !url.startsWith('/media/')) return url
  const abs = url.startsWith('/') ? `${API_BASE}${url}` : url
  try {
    const u = new URL(abs)
    u.searchParams.set('t', token)
    return u.toString()
  } catch {
    return url
  }
}

export async function apiTranslate(
  token: string,
  body: { text: string; source_lang?: 'zh' | 'en'; targets?: Array<'zh' | 'en' | 'tl' | 'id'> },
): Promise<{ text: string; source_lang: 'zh' | 'en'; translations: Partial<Record<'zh' | 'en' | 'tl' | 'id', string | null>>; model: string; ok: boolean }> {
  return api('/translate', { method: 'POST', token, body })
}
