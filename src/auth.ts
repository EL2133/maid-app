/** Device-local accounts (demo). Not a server, and not official Google sign-in. */

export type AuthProviderKind = 'google' | 'password' | 'invite'

export interface Account {
  id: string
  email: string
  displayName?: string
  provider: AuthProviderKind
  /** Invite-created helper accounts are locked to the helper role. */
  lockedRole?: 'helper'
  passwordHash?: string
  createdAt: number
}

export type AuthResult = { ok: true; account: Account } | { ok: false; error: string }

const ACCOUNTS_KEY = 'helper-app:accounts:v1'
const SESSION_KEY = 'helper-app:session:v1'
const HELPER_SESSION_KEY = 'helper-app:helper-session:v1'

export const AUTH_MSG = {
  invalidEmail: '請輸入正確嘅電郵地址',
  passwordShort: '密碼至少要 6 個字',
  passwordMismatch: '兩次輸入嘅密碼唔一致',
  emailExists: '呢個電郵已經有帳戶，請改用「登入」',
  noAccount: '未有帳戶，請先「開戶」',
  wrongPassword: '密碼唔正確',
  googleNoAccount: '未有帳戶請先開戶',
  googleUseSignIn: '呢個電郵已經有帳戶，請改用「登入」',
  passwordGoogleOnly: '呢個帳戶係用 Google 電郵開嘅，未設定密碼。請用「用 Google 電郵」登入。',
} as const

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function isValidEmail(email: string): boolean {
  // Practical check only — this demo does not verify the mailbox.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 && !email.includes('..')
}

export async function hashPassword(password: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function loadAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Account[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveAccounts(accounts: Account[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

export function findAccountByEmail(email: string): Account | undefined {
  const key = normalizeEmail(email)
  if (!key) return undefined
  return loadAccounts().find((a) => a.email === key)
}

export function isHelperAccount(account: Account | null | undefined): boolean {
  return !!account && (account.lockedRole === 'helper' || account.provider === 'invite')
}

export function findAccountById(id: string): Account | undefined {
  return loadAccounts().find((a) => a.id === id)
}

export function getHelperSessionAccount(): Account | null {
  try {
    const id = localStorage.getItem(HELPER_SESSION_KEY)
    if (!id) return null
    const account = loadAccounts().find((a) => a.id === id) ?? null
    return isHelperAccount(account) ? account : null
  } catch {
    return null
  }
}

export function setHelperSession(accountId: string) {
  localStorage.setItem(HELPER_SESSION_KEY, accountId)
}

export function clearHelperSession() {
  localStorage.removeItem(HELPER_SESSION_KEY)
}

/** Create or reuse the employer-made helper account (no email required). */
export function ensureHelperInviteAccount(displayName?: string): Account {
  const accounts = loadAccounts()
  const existing = accounts.find((a) => isHelperAccount(a))
  const name = displayName?.trim()
  if (existing) {
    if (name && existing.displayName !== name) {
      existing.displayName = name
      saveAccounts(accounts)
    }
    return existing
  }
  const account: Account = {
    id: newId(),
    email: '',
    provider: 'invite',
    lockedRole: 'helper',
    createdAt: Date.now(),
    ...(name ? { displayName: name } : {}),
  }
  accounts.push(account)
  saveAccounts(accounts)
  return account
}

export function getSessionAccount(): Account | null {
  try {
    const id = localStorage.getItem(SESSION_KEY)
    if (!id) return null
    const account = loadAccounts().find((a) => a.id === id) ?? null
    return account && !isHelperAccount(account) ? account : null
  } catch {
    return null
  }
}

export function setSession(accountId: string) {
  localStorage.setItem(SESSION_KEY, accountId)
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `acc_${crypto.randomUUID()}`
  return `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

function persistNew(account: Account): Account {
  const accounts = loadAccounts()
  accounts.push(account)
  saveAccounts(accounts)
  setSession(account.id)
  return account
}

export async function signUpWithPassword(opts: {
  email: string
  password: string
  confirmPassword: string
  displayName?: string
}): Promise<AuthResult> {
  const email = normalizeEmail(opts.email)
  if (!isValidEmail(email)) return { ok: false, error: AUTH_MSG.invalidEmail }
  if (opts.password.length < 6) return { ok: false, error: AUTH_MSG.passwordShort }
  if (opts.password !== opts.confirmPassword) return { ok: false, error: AUTH_MSG.passwordMismatch }
  if (findAccountByEmail(email)) return { ok: false, error: AUTH_MSG.emailExists }

  const name = opts.displayName?.trim()
  const account: Account = {
    id: newId(),
    email,
    provider: 'password',
    passwordHash: await hashPassword(opts.password),
    createdAt: Date.now(),
    ...(name ? { displayName: name } : {}),
  }
  return { ok: true, account: persistNew(account) }
}

export async function signInWithPassword(opts: { email: string; password: string }): Promise<AuthResult> {
  const email = normalizeEmail(opts.email)
  if (!isValidEmail(email)) return { ok: false, error: AUTH_MSG.invalidEmail }
  if (opts.password.length < 6) return { ok: false, error: AUTH_MSG.passwordShort }

  const existing = findAccountByEmail(email)
  if (!existing) return { ok: false, error: AUTH_MSG.noAccount }
  if (!existing.passwordHash) return { ok: false, error: AUTH_MSG.passwordGoogleOnly }

  const hash = await hashPassword(opts.password)
  if (hash !== existing.passwordHash) return { ok: false, error: AUTH_MSG.wrongPassword }

  setSession(existing.id)
  return { ok: true, account: existing }
}

export function signUpWithGoogleEmail(emailRaw: string): AuthResult {
  const email = normalizeEmail(emailRaw)
  if (!isValidEmail(email)) return { ok: false, error: AUTH_MSG.invalidEmail }
  if (findAccountByEmail(email)) return { ok: false, error: AUTH_MSG.googleUseSignIn }

  const account: Account = {
    id: newId(),
    email,
    provider: 'google',
    createdAt: Date.now(),
  }
  return { ok: true, account: persistNew(account) }
}

export function signInWithGoogleEmail(emailRaw: string): AuthResult {
  const email = normalizeEmail(emailRaw)
  if (!isValidEmail(email)) return { ok: false, error: AUTH_MSG.invalidEmail }

  const existing = findAccountByEmail(email)
  if (!existing) return { ok: false, error: AUTH_MSG.googleNoAccount }

  // One account per email: a password account can also be opened with the Google email button.
  setSession(existing.id)
  return { ok: true, account: existing }
}
