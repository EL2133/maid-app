/** Employer and helper accounts live on the Cloudflare API. Session tokens stay in this browser. */

import {
  API_MSG,
  ApiError,
  apiLogout,
  apiSigninGoogle,
  apiSigninPassword,
  apiSignupGoogle,
  apiSignupPassword,
} from './api'
import { createSeed } from './seed'

export type AuthProviderKind = 'google' | 'password' | 'invite'

export interface Account {
  id: string
  email: string
  displayName?: string
  provider: AuthProviderKind
  /** Invite-created helper accounts are locked to the helper role. */
  lockedRole?: 'helper'
  createdAt: number
  householdId?: string
}

export type AuthResult = { ok: true; account: Account; token: string } | { ok: false; error: string }

export const EMPLOYER_TOKEN_KEY = 'helper-app:employer-token:v1'
export const HELPER_TOKEN_KEY = 'helper-app:helper-token:v1'
export const EMPLOYER_ACCOUNT_KEY = 'helper-app:employer-account:v1'
export const HELPER_ACCOUNT_KEY = 'helper-app:helper-account:v1'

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
  network: API_MSG.network,
} as const

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function isValidEmail(email: string): boolean {
  // Practical check only — typed Google emails are not verified with Google.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 && !email.includes('..')
}

export function isHelperAccount(account: Account | null | undefined): boolean {
  return !!account && (account.lockedRole === 'helper' || account.provider === 'invite')
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function getEmployerToken(): string | null {
  return localStorage.getItem(EMPLOYER_TOKEN_KEY)
}

export function getHelperToken(): string | null {
  return localStorage.getItem(HELPER_TOKEN_KEY)
}

export function getSessionAccount(): Account | null {
  const account = readJson<Account>(EMPLOYER_ACCOUNT_KEY)
  return account && !isHelperAccount(account) && getEmployerToken() ? account : null
}

export function getHelperSessionAccount(): Account | null {
  const account = readJson<Account>(HELPER_ACCOUNT_KEY)
  return account && isHelperAccount(account) && getHelperToken() ? account : null
}

export function setEmployerSession(account: Account, token: string) {
  localStorage.setItem(EMPLOYER_TOKEN_KEY, token)
  localStorage.setItem(EMPLOYER_ACCOUNT_KEY, JSON.stringify(account))
}

export function setHelperSession(account: Account, token: string) {
  localStorage.setItem(HELPER_TOKEN_KEY, token)
  localStorage.setItem(HELPER_ACCOUNT_KEY, JSON.stringify(account))
}

export function clearSession() {
  localStorage.removeItem(EMPLOYER_TOKEN_KEY)
  localStorage.removeItem(EMPLOYER_ACCOUNT_KEY)
}

export function clearHelperSession() {
  localStorage.removeItem(HELPER_TOKEN_KEY)
  localStorage.removeItem(HELPER_ACCOUNT_KEY)
}

export function tokenForAccount(account: Account | null | undefined): string | null {
  if (!account) return null
  return isHelperAccount(account) ? getHelperToken() : getEmployerToken()
}

function fail(e: unknown): AuthResult {
  if (e instanceof ApiError) return { ok: false, error: e.message }
  return { ok: false, error: AUTH_MSG.network }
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
  try {
    const res = await apiSignupPassword({
      email,
      password: opts.password,
      confirmPassword: opts.confirmPassword,
      displayName: opts.displayName,
      seed: createSeed(),
    })
    setEmployerSession(res.account, res.token)
    return { ok: true, account: res.account, token: res.token }
  } catch (e) {
    return fail(e)
  }
}

export async function signInWithPassword(opts: { email: string; password: string }): Promise<AuthResult> {
  const email = normalizeEmail(opts.email)
  if (!isValidEmail(email)) return { ok: false, error: AUTH_MSG.invalidEmail }
  if (opts.password.length < 6) return { ok: false, error: AUTH_MSG.passwordShort }
  try {
    const res = await apiSigninPassword({ email, password: opts.password })
    setEmployerSession(res.account, res.token)
    return { ok: true, account: res.account, token: res.token }
  } catch (e) {
    return fail(e)
  }
}

export async function signUpWithGoogleEmail(emailRaw: string): Promise<AuthResult> {
  const email = normalizeEmail(emailRaw)
  if (!isValidEmail(email)) return { ok: false, error: AUTH_MSG.invalidEmail }
  try {
    const res = await apiSignupGoogle({ email, seed: createSeed() })
    setEmployerSession(res.account, res.token)
    return { ok: true, account: res.account, token: res.token }
  } catch (e) {
    return fail(e)
  }
}

export async function signInWithGoogleEmail(emailRaw: string): Promise<AuthResult> {
  const email = normalizeEmail(emailRaw)
  if (!isValidEmail(email)) return { ok: false, error: AUTH_MSG.invalidEmail }
  try {
    const res = await apiSigninGoogle({ email })
    setEmployerSession(res.account, res.token)
    return { ok: true, account: res.account, token: res.token }
  } catch (e) {
    return fail(e)
  }
}

export async function logoutRemote(account: Account | null) {
  const token = tokenForAccount(account)
  if (token) await apiLogout(token)
}
