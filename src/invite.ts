/** Device-local helper invites (demo). Not a server, and not shared across devices. */

export const INVITE_TTL_MS = 5 * 60 * 1000
const INVITE_KEY = 'helper-app:invite:v1'

export interface Invite {
  code: string
  token: string
  helperAccountId: string
  createdAt: number
  expiresAt: number
}

export function normalizeCode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6)
}

export function formatCode(code: string): string {
  const d = normalizeCode(code)
  if (d.length <= 3) return d
  return `${d.slice(0, 3)} ${d.slice(3)}`
}

export function remainingMs(invite: Invite, now = Date.now()): number {
  return Math.max(0, invite.expiresAt - now)
}

export function isInviteFresh(invite: Invite, now = Date.now()): boolean {
  return now < invite.expiresAt
}

export type InviteLookup = { ok: true; invite: Invite } | { ok: false; reason: 'invalid' | 'expired' }

export function loadInvite(): Invite | null {
  try {
    const raw = localStorage.getItem(INVITE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Invite
    if (!parsed || typeof parsed.code !== 'string' || typeof parsed.token !== 'string') return null
    if (typeof parsed.expiresAt !== 'number' || typeof parsed.helperAccountId !== 'string') return null
    return parsed
  } catch {
    return null
  }
}

export function saveInvite(invite: Invite) {
  localStorage.setItem(INVITE_KEY, JSON.stringify(invite))
}

function randomDigits(n: number): string {
  const buf = new Uint32Array(n)
  crypto.getRandomValues(buf)
  let out = ''
  for (let i = 0; i < n; i++) out += String(buf[i] % 10)
  return out
}

function randomToken(): string {
  const buf = new Uint8Array(18)
  crypto.getRandomValues(buf)
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function createInvite(helperAccountId: string, now = Date.now()): Invite {
  const invite: Invite = {
    code: randomDigits(6),
    token: randomToken(),
    helperAccountId,
    createdAt: now,
    expiresAt: now + INVITE_TTL_MS,
  }
  saveInvite(invite)
  return invite
}

export function lookupByCode(input: string, now = Date.now()): InviteLookup {
  const code = normalizeCode(input)
  if (code.length !== 6) return { ok: false, reason: 'invalid' }
  const invite = loadInvite()
  if (!invite || invite.code !== code) return { ok: false, reason: 'invalid' }
  if (!isInviteFresh(invite, now)) return { ok: false, reason: 'expired' }
  return { ok: true, invite }
}

export function lookupByToken(token: string, now = Date.now()): InviteLookup {
  const t = token.trim()
  if (!t) return { ok: false, reason: 'invalid' }
  const invite = loadInvite()
  if (!invite || invite.token !== t) return { ok: false, reason: 'invalid' }
  if (!isInviteFresh(invite, now)) return { ok: false, reason: 'expired' }
  return { ok: true, invite }
}

export function buildInviteUrl(token: string, loc: Pick<Location, 'href'> = window.location): string {
  const url = new URL(loc.href)
  url.hash = `/join/${token}`
  return url.toString()
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}
