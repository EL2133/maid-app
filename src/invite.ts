/** Helper invites are issued by the server. Formatting helpers stay local. */

import { PUBLIC_APP_URL } from './config'

export const INVITE_TTL_MS = 5 * 60 * 1000

export interface Invite {
  code: string
  token: string
  createdAt: number
  expiresAt: number
  revokedAt?: number | null
  fresh?: boolean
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
  if (invite.revokedAt) return false
  if (typeof invite.fresh === 'boolean') return invite.fresh && now < invite.expiresAt
  return now < invite.expiresAt
}

export type InviteLookup = { ok: true; token: string; expiresAt: number } | { ok: false; reason: 'invalid' | 'expired' | 'rate_limited' | 'network' }

export function buildInviteUrl(token: string, loc: Pick<Location, 'href' | 'hostname'> = window.location): string {
  const host = 'hostname' in loc ? loc.hostname : ''
  const isLocal = !host || host === 'localhost' || host === '127.0.0.1' || host === '::1'
  if (isLocal) return `${PUBLIC_APP_URL}#/join/${token}`
  try {
    const url = new URL(loc.href)
    url.hash = `/join/${token}`
    return url.toString()
  } catch {
    return `${PUBLIC_APP_URL}#/join/${token}`
  }
}

export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}
