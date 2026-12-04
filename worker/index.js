/**
 * 家務好溝通 API — Cloudflare Worker + D1 + R2
 * Free plan only. Sessions are bearer tokens (no cross-site cookies).
 */
const INVITE_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 180 * 24 * 60 * 60 * 1000;
const PBKDF2_ITERATIONS = 10000;
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_MEDIA_BYTES = 80 * 1024 * 1024;
const CODE_IP_LIMIT = 10;
const CODE_VALUE_LIMIT = 8;
const AUTH_IP_LIMIT = 15;
const RATE_WINDOW_MS = 10 * 60 * 1000;

const MSG = {
  invalidEmail: '請輸入正確嘅電郵地址',
  passwordShort: '密碼至少要 6 個字',
  passwordMismatch: '兩次輸入嘅密碼唔一致',
  emailExists: '呢個電郵已經有帳戶，請改用「登入」',
  noAccount: '未有帳戶，請先「開戶」',
  wrongPassword: '密碼唔正確',
  googleNoAccount: '未有帳戶請先開戶',
  googleUseSignIn: '呢個電郵已經有帳戶，請改用「登入」',
  passwordGoogleOnly: '呢個帳戶係用 Google 電郵開嘅，未設定密碼。請用「用 Google 電郵」登入。',
  unauthorized: '請先登入',
  forbidden: '冇權限做呢個動作',
  notFound: '搵唔到',
  badRequest: '資料唔正確',
  rateLimited: '試得太多次，請稍後再試',
  conflict: '已有新嘅改動，請重新載入後再試',
  mediaMissing: '搵唔到呢段影片',
  mediaTooLarge: '影片太大，請壓縮或分段（上限約 80 MB）',
  mediaEmpty: '檔案係空嘅',
  householdInvalid: '家庭資料格式唔正確',
};

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (err) {
      console.error(err);
      return json({ error: '伺服器暫時出現問題，請稍後再試' }, 500, request);
    }
  },
};

async function handle(request, env) {
  const origin = request.headers.get('Origin');
  if (request.method === 'OPTIONS') {
    return cors(new Response(null, { status: 204 }), origin);
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();

  if (method === 'GET' && path === '/health') {
    return json({ ok: true }, 200, request);
  }

  if (method === 'POST' && path === '/auth/signup') return signupPassword(request, env);
  if (method === 'POST' && path === '/auth/signin') return signinPassword(request, env);
  if (method === 'POST' && path === '/auth/google-signup') return signupGoogle(request, env);
  if (method === 'POST' && path === '/auth/google-signin') return signinGoogle(request, env);
  if (method === 'POST' && path === '/auth/logout') return logout(request, env);
  if (method === 'GET' && path === '/me') return me(request, env);

  if (method === 'GET' && path === '/invites/current') return currentInvite(request, env);
  if (method === 'POST' && path === '/invites') return createInvite(request, env);
  if (method === 'POST' && path === '/invites/lookup-code') return lookupCode(request, env);
  if (method === 'POST' && path === '/invites/lookup-token') return lookupToken(request, env);
  if (method === 'POST' && path === '/invites/join-code') return joinCode(request, env);
  if (method === 'POST' && path === '/invites/join-token') return joinToken(request, env);

  if (method === 'GET' && path === '/household') return getHousehold(request, env);
  if (method === 'PUT' && path === '/household') return putHousehold(request, env);
  if (method === 'POST' && path === '/household/reset') return resetHousehold(request, env);
  if (method === 'POST' && path === '/translate') return translateRoute(request, env);

  if (method === 'POST' && path === '/media') return uploadMedia(request, env);
  const mediaMatch = path.match(/^\/media\/([0-9a-f-]{36})$/i);
  if (method === 'GET' && mediaMatch) return getMedia(request, env, mediaMatch[1]);

  return json({ error: MSG.notFound }, 404, request);
}

/* ---------- CORS ---------- */

function isAllowedOrigin(origin) {
  if (!origin) return false;
  try {
    const u = new URL(origin);
    if (origin === 'https://el2133.github.io') return true;
    if (u.hostname === 'el2133.github.io') return true;
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1') return true;
    if (/^10\./.test(u.hostname) || /^192\.168\./.test(u.hostname) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(u.hostname)) return true;
  } catch {
    return false;
  }
  return false;
}

function cors(res, origin) {
  const headers = new Headers(res.headers);
  if (origin && isAllowedOrigin(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
  }
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  headers.set('Access-Control-Max-Age', '86400');
  return new Response(res.body, { status: res.status, headers });
}

function json(body, status, request) {
  const origin = request?.headers?.get?.('Origin') ?? null;
  const res = new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
  return cors(res, origin);
}

/* ---------- crypto / ids ---------- */

const enc = new TextEncoder();

function newId(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

function bytesToB64(buf) {
  const bytes = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf;
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64ToBytes(s) {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  );
  return `pbkdf2$sha256$${PBKDF2_ITERATIONS}$${bytesToB64(salt)}$${bytesToB64(bits)}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 5 || parts[0] !== 'pbkdf2' || parts[1] !== 'sha256') return false;
  const iterations = Number(parts[2]);
  if (!Number.isFinite(iterations) || iterations < 1000) return false;
  const salt = b64ToBytes(parts[3]);
  const expected = b64ToBytes(parts[4]);
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    expected.length * 8,
  );
  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

function randomDigits(n) {
  const buf = new Uint32Array(n);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < n; i++) out += String(buf[i] % 10);
  return out;
}

function randomToken(bytes = 18) {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomSessionToken() {
  const buf = new Uint8Array(32);
  crypto.getRandomValues(buf);
  return bytesToB64(buf);
}

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 && !email.includes('..');
}

function normalizeCode(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 6);
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || '0.0.0.0';
}

function todayTaipei() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
}

/* ---------- rate limit ---------- */

async function rateLimit(env, key, limit) {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT window_start, count FROM rate_limits WHERE key = ?').bind(key).first();
  if (!row || now - row.window_start >= RATE_WINDOW_MS) {
    await env.DB.prepare('INSERT OR REPLACE INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)').bind(key, now).run();
    return { ok: true, count: 1 };
  }
  if (row.count >= limit) return { ok: false, count: row.count };
  await env.DB.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').bind(key).run();
  return { ok: true, count: row.count + 1 };
}

/* ---------- body / auth helpers ---------- */

async function readJson(request) {
  const text = await request.text();
  if (text.length > MAX_JSON_BYTES) throw Object.assign(new Error('too large'), { httpStatus: 413 });
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error(MSG.badRequest), { httpStatus: 400 });
  }
}

function publicAccount(row) {
  return {
    id: row.id,
    email: row.email || '',
    displayName: row.display_name || undefined,
    provider: row.provider,
    lockedRole: row.locked_role || undefined,
    createdAt: row.created_at,
    householdId: row.household_id,
  };
}

async function issueSession(env, account) {
  const token = randomSessionToken();
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, account_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  )
    .bind(tokenHash, account.id, now, now + SESSION_TTL_MS)
    .run();
  return { token, account: publicAccount(account), expiresAt: now + SESSION_TTL_MS };
}

function bearerFrom(request) {
  const header = request.headers.get('Authorization') || '';
  const m = header.match(/^Bearer\s+(.+)$/i);
  if (m) return m[1].trim();
  const url = new URL(request.url);
  const t = url.searchParams.get('t');
  return t ? t.trim() : '';
}

async function requireSession(request, env) {
  const token = bearerFrom(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  const row = await env.DB.prepare(
    `SELECT a.*, s.expires_at AS session_expires
     FROM sessions s JOIN accounts a ON a.id = s.account_id
     WHERE s.token_hash = ?`,
  )
    .bind(tokenHash)
    .first();
  if (!row || row.session_expires < now) return null;
  return { account: row, token };
}

function isEmployer(account) {
  return account.locked_role !== 'helper' && account.provider !== 'invite';
}

function isHelper(account) {
  return account.locked_role === 'helper' || account.provider === 'invite';
}

/* ---------- household seed / validate ---------- */

function minimalHousehold(employerName, today) {
  const name = employerName?.trim() ? `${employerName.trim()} 家` : '我的家庭';
  const memberName = employerName?.trim() || '僱主';
  return {
    version: 1,
    household: {
      name,
      restDays: [0],
      members: [
        { id: 'm_ethan', role: 'employer', name: memberName, avatar: '👨🏻', uiLang: 'zh' },
        { id: 'm_maria', role: 'helper', name: 'Maria', avatar: '👩🏽', uiLang: 'zh' },
      ],
    },
    templates: [],
    defaultSlots: [],
    slotsByDate: {},
    dayTasks: [],
    reports: [],
    weekdayPlan: [],
  };
}

function applyEmployerName(data, displayName) {
  const name = displayName?.trim();
  if (!name) return data;
  const employer = data.household.members.find((m) => m.role === 'employer');
  if (employer && (employer.name === 'Ethan' || !employer.name)) employer.name = name;
  if (data.household.name === 'Law 家') data.household.name = `${name} 家`;
  return data;
}

function validateAppData(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== 1) return null;
  if (!raw.household || typeof raw.household !== 'object') return null;
  if (!Array.isArray(raw.household.members)) return null;
  if (!raw.household.members.some((m) => m && m.role === 'employer')) return null;
  if (!raw.household.members.some((m) => m && m.role === 'helper')) return null;
  const data = {
    version: 1,
    household: raw.household,
    templates: Array.isArray(raw.templates) ? raw.templates : [],
    dayTasks: Array.isArray(raw.dayTasks) ? raw.dayTasks : [],
    defaultSlots: Array.isArray(raw.defaultSlots) ? raw.defaultSlots : [],
    slotsByDate: raw.slotsByDate && typeof raw.slotsByDate === 'object' ? raw.slotsByDate : {},
    reports: Array.isArray(raw.reports) ? raw.reports : [],
    weekdayPlan: Array.isArray(raw.weekdayPlan) ? raw.weekdayPlan : [],
  };
  if (!data.household.name) data.household.name = '我的家庭';
  if (!Array.isArray(data.household.restDays)) data.household.restDays = [0];
  return data;
}

async function createHousehold(env, data) {
  const id = newId('hh');
  const now = Date.now();
  const name = data.household.name || '我的家庭';
  await env.DB.prepare(
    'INSERT INTO households (id, name, data_json, updated_at, created_at) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, name, JSON.stringify(data), now, now)
    .run();
  return { id, name, data, updatedAt: now };
}

async function loadHousehold(env, householdId) {
  const row = await env.DB.prepare(
    'SELECT id, name, data_json, updated_at, created_at FROM households WHERE id = ?',
  )
    .bind(householdId)
    .first();
  if (!row) return null;
  let data;
  try {
    data = JSON.parse(row.data_json);
  } catch {
    data = minimalHousehold('', todayTaipei());
  }
  return { id: row.id, name: row.name, data, updatedAt: row.updated_at, createdAt: row.created_at };
}

async function saveHousehold(env, householdId, data, now = Date.now()) {
  const name = data.household?.name || '我的家庭';
  await env.DB.prepare(
    'UPDATE households SET name = ?, data_json = ?, updated_at = ? WHERE id = ?',
  )
    .bind(name, JSON.stringify(data), now, householdId)
    .run();
  return now;
}

/* ---------- auth routes ---------- */

async function signupPassword(request, env) {
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  const confirm = String(body.confirmPassword ?? body.confirm ?? password);
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
  if (!isValidEmail(email)) return json({ error: MSG.invalidEmail }, 400, request);
  if (password.length < 6) return json({ error: MSG.passwordShort }, 400, request);
  if (password !== confirm) return json({ error: MSG.passwordMismatch }, 400, request);
  const existing = await env.DB.prepare('SELECT id FROM accounts WHERE email = ?').bind(email).first();
  if (existing) return json({ error: MSG.emailExists }, 409, request);

  let data = validateAppData(body.seed) || minimalHousehold(displayName, todayTaipei());
  data = applyEmployerName(structuredClone(data), displayName);
  const hh = await createHousehold(env, data);
  const account = {
    id: newId('acc'),
    email,
    display_name: displayName || null,
    provider: 'password',
    locked_role: null,
    password_hash: await hashPassword(password),
    household_id: hh.id,
    created_at: Date.now(),
  };
  await env.DB.prepare(
    `INSERT INTO accounts (id, email, display_name, provider, locked_role, password_hash, household_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(account.id, account.email, account.display_name, account.provider, null, account.password_hash, account.household_id, account.created_at)
    .run();
  const session = await issueSession(env, account);
  return json(session, 201, request);
}

async function signinPassword(request, env) {
  const ip = clientIp(request);
  const limited = await rateLimit(env, `auth:${ip}`, AUTH_IP_LIMIT);
  if (!limited.ok) return json({ error: MSG.rateLimited }, 429, request);

  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  if (!isValidEmail(email)) return json({ error: MSG.invalidEmail }, 400, request);
  if (password.length < 6) return json({ error: MSG.passwordShort }, 400, request);
  const existing = await env.DB.prepare('SELECT * FROM accounts WHERE email = ?').bind(email).first();
  if (!existing) return json({ error: MSG.noAccount }, 401, request);
  if (!existing.password_hash) return json({ error: MSG.passwordGoogleOnly }, 401, request);
  const ok = await verifyPassword(password, existing.password_hash);
  if (!ok) return json({ error: MSG.wrongPassword }, 401, request);
  const session = await issueSession(env, existing);
  return json(session, 200, request);
}

async function signupGoogle(request, env) {
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
  if (!isValidEmail(email)) return json({ error: MSG.invalidEmail }, 400, request);
  const existing = await env.DB.prepare('SELECT id FROM accounts WHERE email = ?').bind(email).first();
  if (existing) return json({ error: MSG.googleUseSignIn }, 409, request);

  let data = validateAppData(body.seed) || minimalHousehold(displayName, todayTaipei());
  data = applyEmployerName(structuredClone(data), displayName);
  const hh = await createHousehold(env, data);
  const account = {
    id: newId('acc'),
    email,
    display_name: displayName || null,
    provider: 'google',
    locked_role: null,
    password_hash: null,
    household_id: hh.id,
    created_at: Date.now(),
  };
  await env.DB.prepare(
    `INSERT INTO accounts (id, email, display_name, provider, locked_role, password_hash, household_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(account.id, account.email, account.display_name, account.provider, null, null, account.household_id, account.created_at)
    .run();
  const session = await issueSession(env, account);
  return json({ ...session, unverifiedEmail: true }, 201, request);
}

async function signinGoogle(request, env) {
  const ip = clientIp(request);
  const limited = await rateLimit(env, `auth:${ip}`, AUTH_IP_LIMIT);
  if (!limited.ok) return json({ error: MSG.rateLimited }, 429, request);

  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  if (!isValidEmail(email)) return json({ error: MSG.invalidEmail }, 400, request);
  const existing = await env.DB.prepare('SELECT * FROM accounts WHERE email = ?').bind(email).first();
  if (!existing) return json({ error: MSG.googleNoAccount }, 401, request);
  const session = await issueSession(env, existing);
  return json({ ...session, unverifiedEmail: true }, 200, request);
}

async function logout(request, env) {
  const token = bearerFrom(request);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  return json({ ok: true }, 200, request);
}

async function me(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  return json({ account: publicAccount(session.account) }, 200, request);
}

/* ---------- invites ---------- */

function invitePublic(row) {
  return {
    code: row.code,
    token: row.token,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at || null,
    fresh: !row.revoked_at && Date.now() < row.expires_at,
  };
}

async function latestInvite(env, householdId) {
  return env.DB.prepare(
    'SELECT * FROM invites WHERE household_id = ? ORDER BY created_at DESC LIMIT 1',
  )
    .bind(householdId)
    .first();
}

async function ensureHelperAccount(env, householdId) {
  const existing = await env.DB.prepare(
    `SELECT * FROM accounts WHERE household_id = ? AND (locked_role = 'helper' OR provider = 'invite') LIMIT 1`,
  )
    .bind(householdId)
    .first();
  if (existing) return existing;
  const account = {
    id: newId('acc'),
    email: null,
    display_name: null,
    provider: 'invite',
    locked_role: 'helper',
    password_hash: null,
    household_id: householdId,
    created_at: Date.now(),
  };
  await env.DB.prepare(
    `INSERT INTO accounts (id, email, display_name, provider, locked_role, password_hash, household_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(account.id, null, null, account.provider, account.locked_role, null, account.household_id, account.created_at)
    .run();
  return account;
}

async function issueInvite(env, householdId) {
  await ensureHelperAccount(env, householdId);
  const now = Date.now();
  await env.DB.prepare(
    'UPDATE invites SET revoked_at = ? WHERE household_id = ? AND revoked_at IS NULL',
  )
    .bind(now, householdId)
    .run();

  let code = randomDigits(6);
  for (let i = 0; i < 8; i++) {
    const clash = await env.DB.prepare(
      'SELECT id FROM invites WHERE code = ? AND revoked_at IS NULL AND expires_at > ?',
    )
      .bind(code, now)
      .first();
    if (!clash) break;
    code = randomDigits(6);
  }

  const row = {
    id: newId('inv'),
    household_id: householdId,
    code,
    token: randomToken(18),
    created_at: now,
    expires_at: now + INVITE_TTL_MS,
    revoked_at: null,
  };
  await env.DB.prepare(
    `INSERT INTO invites (id, household_id, code, token, created_at, expires_at, revoked_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL)`,
  )
    .bind(row.id, row.household_id, row.code, row.token, row.created_at, row.expires_at)
    .run();
  return row;
}

async function currentInvite(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  if (!isEmployer(session.account)) return json({ error: MSG.forbidden }, 403, request);
  const row = await latestInvite(env, session.account.household_id);
  return json({ invite: row ? invitePublic(row) : null }, 200, request);
}

async function createInvite(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  if (!isEmployer(session.account)) return json({ error: MSG.forbidden }, 403, request);
  const row = await issueInvite(env, session.account.household_id);
  return json({ invite: invitePublic(row) }, 201, request);
}

async function findFreshInviteByCode(env, code) {
  if (code.length !== 6) return { reason: 'invalid' };
  const now = Date.now();
  const row = await env.DB.prepare(
    'SELECT * FROM invites WHERE code = ? ORDER BY created_at DESC LIMIT 1',
  )
    .bind(code)
    .first();
  if (!row || row.revoked_at) return { reason: 'invalid' };
  if (row.expires_at <= now) return { reason: 'expired' };
  return { invite: row };
}

async function findFreshInviteByToken(env, token) {
  const t = String(token || '').trim();
  if (!t) return { reason: 'invalid' };
  const now = Date.now();
  const row = await env.DB.prepare('SELECT * FROM invites WHERE token = ?').bind(t).first();
  if (!row || row.revoked_at) return { reason: 'invalid' };
  if (row.expires_at <= now) return { reason: 'expired' };
  return { invite: row };
}

async function guardCodeGuess(request, env, code) {
  const ip = clientIp(request);
  const a = await rateLimit(env, `invite-ip:${ip}`, CODE_IP_LIMIT);
  if (!a.ok) return 'rate_limited';
  if (code) {
    const b = await rateLimit(env, `invite-code:${code}`, CODE_VALUE_LIMIT);
    if (!b.ok) return 'rate_limited';
  }
  return null;
}

function lookupError(reason, request) {
  if (reason === 'rate_limited') return json({ ok: false, reason, error: MSG.rateLimited }, 429, request);
  if (reason === 'expired') return json({ ok: false, reason }, 410, request);
  return json({ ok: false, reason: 'invalid' }, 404, request);
}

async function lookupCode(request, env) {
  const body = await readJson(request);
  const code = normalizeCode(body.code);
  const limited = await guardCodeGuess(request, env, code);
  if (limited) return lookupError(limited, request);
  const found = await findFreshInviteByCode(env, code);
  if (!found.invite) return lookupError(found.reason, request);
  return json({ ok: true, token: found.invite.token, expiresAt: found.invite.expires_at }, 200, request);
}

async function lookupToken(request, env) {
  const body = await readJson(request);
  const found = await findFreshInviteByToken(env, body.token);
  if (!found.invite) return lookupError(found.reason, request);
  return json({ ok: true, token: found.invite.token, expiresAt: found.invite.expires_at }, 200, request);
}

async function joinFromInvite(env, invite, lang) {
  const helper = await ensureHelperAccount(env, invite.household_id);
  if (lang && ['zh', 'en', 'tl', 'id'].includes(lang)) {
    const hh = await loadHousehold(env, invite.household_id);
    if (hh) {
      hh.data.household.members = hh.data.household.members.map((m) =>
        m.role === 'helper' ? { ...m, uiLang: lang } : m,
      );
      await saveHousehold(env, hh.id, hh.data);
    }
  }
  return issueSession(env, helper);
}

async function joinCode(request, env) {
  const body = await readJson(request);
  const code = normalizeCode(body.code);
  const limited = await guardCodeGuess(request, env, code);
  if (limited) return lookupError(limited, request);
  const found = await findFreshInviteByCode(env, code);
  if (!found.invite) return lookupError(found.reason, request);
  const session = await joinFromInvite(env, found.invite, body.lang);
  return json(session, 200, request);
}

async function joinToken(request, env) {
  const body = await readJson(request);
  const found = await findFreshInviteByToken(env, body.token);
  if (!found.invite) return lookupError(found.reason, request);
  const session = await joinFromInvite(env, found.invite, body.lang);
  return json(session, 200, request);
}

/* ---------- household sync ---------- */

async function getHousehold(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  const hh = await loadHousehold(env, session.account.household_id);
  if (!hh) return json({ error: MSG.notFound }, 404, request);
  return json({ data: hh.data, updatedAt: hh.updatedAt }, 200, request);
}

async function putHousehold(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  const body = await readJson(request);
  let data = validateAppData(body.data);
  if (!data) return json({ error: MSG.householdInvalid }, 400, request);
  const hh = await loadHousehold(env, session.account.household_id);
  if (!hh) return json({ error: MSG.notFound }, 404, request);
  const base = Number(body.updatedAt ?? body.baseUpdatedAt ?? 0);
  if (base && hh.updatedAt !== base) {
    return json({ error: MSG.conflict, reason: 'conflict', data: hh.data, updatedAt: hh.updatedAt }, 409, request);
  }
  data = await enrichTranslations(env, data, hh.data);
  const updatedAt = await saveHousehold(env, hh.id, data);
  return json({ data, updatedAt }, 200, request);
}

async function resetHousehold(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  if (!isEmployer(session.account)) return json({ error: MSG.forbidden }, 403, request);
  const body = await readJson(request);
  let data = validateAppData(body.data);
  if (!data) data = minimalHousehold(session.account.display_name || '', todayTaipei());
  data = applyEmployerName(data, session.account.display_name || '');
  const updatedAt = await saveHousehold(env, session.account.household_id, data);
  return json({ data, updatedAt }, 200, request);
}

/* ---------- auto translation (Workers AI m2m100) ---------- */

const TR_LANGS = ['zh', 'en', 'tl', 'id'];
const TR_TARGETS_FROM = {
  zh: ['en', 'tl', 'id'],
  en: ['zh', 'tl', 'id'],
};
const TR_MODEL = '@cf/meta/m2m100-1.2b';
const TR_MAX_CALLS = 60;

const LANG_ALIASES = {
  en: ['en', 'english'],
  tl: ['tl', 'tagalog', 'fil'],
  id: ['id', 'indonesian'],
  zh: ['zh', 'chinese'],
};

/** Detect whether employer source is Chinese or English. Prefer CJK when mixed. */
function detectSourceLang(text) {
  const s = String(text || '').trim();
  if (!s) return null;
  const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
  const latin = (s.match(/[A-Za-z]/g) || []).length;
  if (cjk === 0 && latin === 0) return null;
  if (cjk > 0 && cjk >= latin) return 'zh';
  if (latin > 0) return 'en';
  return null;
}

function normalizeMl(raw) {
  if (!raw || typeof raw !== 'object') return { zh: '' };
  const out = {};
  for (const lang of TR_LANGS) {
    if (typeof raw[lang] === 'string') out[lang] = raw[lang];
  }
  if (typeof out.zh !== 'string') out.zh = '';
  if (raw._src && typeof raw._src === 'object') {
    const src = {};
    for (const lang of TR_LANGS) {
      if (raw._src[lang] === 'auto' || raw._src[lang] === 'manual') src[lang] = raw._src[lang];
    }
    if (Object.keys(src).length) out._src = src;
  }
  if (raw._sourceLang === 'zh' || raw._sourceLang === 'en') out._sourceLang = raw._sourceLang;
  return out;
}

/**
 * Resolve the employer-authored source string.
 * English typed into the primary `zh` input is still detected as English.
 */
function sourceTextOf(ml) {
  if (!ml) return { lang: null, text: '', field: 'zh' };
  if (ml._sourceLang === 'en') {
    const en = (ml.en || '').trim();
    if (en) return { lang: 'en', text: en, field: 'en' };
    const zh = (ml.zh || '').trim();
    if (zh && detectSourceLang(zh) === 'en') return { lang: 'en', text: zh, field: 'zh' };
  }
  if (ml._sourceLang === 'zh') {
    const zh = (ml.zh || '').trim();
    if (zh) return { lang: 'zh', text: zh, field: 'zh' };
  }
  const zh = (ml.zh || '').trim();
  if (zh) {
    const lang = detectSourceLang(zh);
    if (lang) return { lang, text: zh, field: 'zh' };
  }
  const en = (ml.en || '').trim();
  if (en) return { lang: detectSourceLang(en) || 'en', text: en, field: 'en' };
  return { lang: null, text: '', field: 'zh' };
}

function needsTranslate(next, prev, lang, source) {
  if (!source.text || !source.lang) return false;
  if (lang === source.lang) return false;
  const nextVal = (next[lang] || '').trim();
  const prevSource = sourceTextOf(prev || { zh: '' });
  const sourceChanged = source.text !== prevSource.text || source.lang !== prevSource.lang;
  const mark = next._src?.[lang] || prev?._src?.[lang];

  if (mark === 'manual' && nextVal) return false;
  if (mark === 'manual' && !nextVal) return true;
  if (nextVal && !sourceChanged) return false;
  if (nextVal && sourceChanged && mark === 'auto') return true;
  if (nextVal && sourceChanged && mark === 'manual') return false;
  if (nextVal && sourceChanged && !mark) return false;
  if (!nextVal) return true;
  return false;
}

function keepExisting(next, prev, lang) {
  const nextVal = typeof next[lang] === 'string' ? next[lang] : '';
  if (nextVal.trim()) return nextVal;
  const prevVal = typeof prev?.[lang] === 'string' ? prev[lang] : '';
  return prevVal;
}

async function aiTranslateOne(env, text, sourceLang, target, cache) {
  const key = `${sourceLang}->${target}::${text}`;
  if (cache.has(key)) return cache.get(key);
  if (!env.AI || typeof env.AI.run !== 'function') {
    cache.set(key, null);
    return null;
  }
  if (cache.calls >= TR_MAX_CALLS) {
    cache.set(key, null);
    return null;
  }
  cache.calls += 1;
  const targets = LANG_ALIASES[target] || [target];
  const sources = LANG_ALIASES[sourceLang] || [sourceLang];
  let translated = null;
  for (const source_lang of sources) {
    for (const target_lang of targets) {
      try {
        const res = await env.AI.run(TR_MODEL, { text, source_lang, target_lang });
        const out = typeof res?.translated_text === 'string' ? res.translated_text.trim() : '';
        if (out) {
          translated = out;
          break;
        }
      } catch (err) {
        console.error('translate fail', source_lang, target_lang, err?.message || err);
      }
    }
    if (translated) break;
  }
  cache.set(key, translated);
  return translated;
}

async function mergeMlField(env, nextRaw, prevRaw, cache) {
  const nextIn = normalizeMl(nextRaw);
  const prev = normalizeMl(prevRaw);
  const source = sourceTextOf(nextIn);
  const next = { ...nextIn };
  const srcMarks = { ...(prev._src || {}), ...(nextIn._src || {}) };
  const out = { zh: typeof nextIn.zh === 'string' ? nextIn.zh : '' };

  // Materialize English original out of the primary field when needed.
  if (source.lang === 'en') {
    out.en = source.text;
    srcMarks.en = 'manual';
    out._sourceLang = 'en';
    const prevSource = sourceTextOf(prev);
    const sameSource = prevSource.lang === 'en' && prevSource.text === source.text;
    // Primary field may still hold English; for Chinese UI we want zh = Chinese translation.
    if (detectSourceLang(out.zh) === 'en') {
      if (sameSource && (prev.zh || '').trim() && detectSourceLang(prev.zh) === 'zh') {
        out.zh = prev.zh;
        if (prev._src?.zh) srcMarks.zh = prev._src.zh;
      } else {
        out.zh = '';
        delete srcMarks.zh;
      }
    }
  } else if (source.lang === 'zh') {
    out.zh = source.text;
    out._sourceLang = 'zh';
    // Keep any existing en/tl/id for merge below
    if (typeof nextIn.en === 'string') out.en = nextIn.en;
  } else {
    if (typeof nextIn.en === 'string') out.en = nextIn.en;
  }
  if (typeof nextIn.tl === 'string') out.tl = nextIn.tl;
  if (typeof nextIn.id === 'string') out.id = nextIn.id;

  // Recompute needs against the adjusted `out` as next
  const nextForNeeds = { ...out, _src: { ...srcMarks } };
  const targets = source.lang ? TR_TARGETS_FROM[source.lang] || [] : [];

  for (const lang of targets) {
    const current = keepExisting(nextForNeeds, null, lang);
    if ((nextIn._src?.[lang] === 'manual' || (prev._src?.[lang] === 'manual' && nextIn._src?.[lang] !== 'auto')) && current.trim()) {
      const prevSource = sourceTextOf(prev);
      const sourceChanged = source.text !== prevSource.text || source.lang !== prevSource.lang;
      if (nextIn._src?.[lang] === 'manual' || !sourceChanged || current.trim() !== (prev[lang] || '').trim()) {
        out[lang] = current;
        srcMarks[lang] = 'manual';
        continue;
      }
    }
    if (
      current.trim() &&
      prev._src?.[lang] === 'auto' &&
      current.trim() !== (prev[lang] || '').trim() &&
      nextIn._src?.[lang] !== 'auto'
    ) {
      out[lang] = current;
      srcMarks[lang] = 'manual';
      continue;
    }

    if (!needsTranslate(nextForNeeds, prev, lang, source)) {
      const kept = keepExisting(nextForNeeds, prev, lang);
      if (kept.trim()) {
        out[lang] = kept;
        if (srcMarks[lang] !== 'manual') {
          if (prev._src?.[lang]) srcMarks[lang] = prev._src[lang];
          else if (nextIn._src?.[lang]) srcMarks[lang] = nextIn._src[lang];
        }
      }
      continue;
    }

    const translated = await aiTranslateOne(env, source.text, source.lang, lang, cache);
    if (translated) {
      out[lang] = translated;
      srcMarks[lang] = 'auto';
    } else {
      const kept = keepExisting(nextForNeeds, prev, lang);
      if (kept.trim()) {
        out[lang] = kept;
        if (prev._src?.[lang]) srcMarks[lang] = prev._src[lang];
      }
    }
  }

  const cleanSrc = {};
  for (const lang of TR_LANGS) {
    if (srcMarks[lang] === 'auto' || srcMarks[lang] === 'manual') cleanSrc[lang] = srcMarks[lang];
  }
  if (Object.keys(cleanSrc).length) out._src = cleanSrc;
  return out;
}

async function enrichTranslations(env, data, prevData) {
  const cache = new Map();
  cache.calls = 0;
  const prevTemplates = new Map((prevData?.templates || []).map((t) => [t.id, t]));
  const templates = [];
  for (const tpl of data.templates || []) {
    const prev = prevTemplates.get(tpl.id);
    const title = await mergeMlField(env, tpl.title, prev?.title, cache);
    const description = await mergeMlField(env, tpl.description, prev?.description, cache);
    const steps = [];
    const prevSteps = new Map((prev?.steps || []).map((s) => [s.id, s]));
    for (const step of tpl.steps || []) {
      const prevStep = prevSteps.get(step.id);
      const text = await mergeMlField(env, step.text, prevStep?.text, cache);
      steps.push({ ...step, text });
    }
    templates.push({ ...tpl, title, description, steps });
  }
  data.templates = templates;

  const prevReports = new Map((prevData?.reports || []).map((r) => [r.id, r]));
  const reports = [];
  for (const rep of data.reports || []) {
    const prev = prevReports.get(rep.id);
    const next = { ...rep };
    if (rep.reply && typeof rep.reply === 'object') {
      const reply = { ...rep.reply };
      const rawText = typeof reply.text === 'string' ? reply.text : '';
      const baseMl =
        reply.textML && typeof reply.textML === 'object'
          ? { ...reply.textML, zh: reply.textML.zh || rawText }
          : { zh: rawText };
      const prevMl = prev?.reply?.textML || (prev?.reply?.text ? { zh: prev.reply.text } : { zh: '' });
      const prevText = typeof prev?.reply?.text === 'string' ? prev.reply.text : '';
      if (rawText.trim() && rawText.trim() !== prevText.trim()) {
        for (const lang of ['zh', 'en', 'tl', 'id']) {
          if (baseMl._src?.[lang] !== 'manual') {
            if (lang !== 'zh') delete baseMl[lang];
            if (baseMl._src) delete baseMl._src[lang];
          }
        }
        delete baseMl._sourceLang;
      }
      baseMl.zh = rawText;
      reply.textML = await mergeMlField(env, baseMl, prevMl, cache);
      next.reply = reply;
    }
    reports.push(next);
  }
  data.reports = reports;
  return data;
}

async function translateRoute(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  if (!isEmployer(session.account)) return json({ error: MSG.forbidden }, 403, request);
  if (!env.AI || typeof env.AI.run !== 'function') {
    return json({ error: 'Workers AI 未接上，暫時唔可以自動翻譯', reason: 'ai_unbound' }, 503, request);
  }
  const body = await readJson(request);
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) return json({ error: MSG.badRequest }, 400, request);
  const sourceLang = body.source_lang === 'en' || body.source_lang === 'zh' ? body.source_lang : detectSourceLang(text);
  if (!sourceLang) return json({ error: MSG.badRequest, reason: 'undetectable_lang' }, 400, request);
  const defaultTargets = TR_TARGETS_FROM[sourceLang] || [];
  const targets =
    Array.isArray(body.targets) && body.targets.length
      ? body.targets.filter((t) => defaultTargets.includes(t))
      : defaultTargets.slice();
  const cache = new Map();
  cache.calls = 0;
  const out = { text, source_lang: sourceLang, translations: {}, model: TR_MODEL };
  for (const lang of targets) {
    out.translations[lang] = await aiTranslateOne(env, text, sourceLang, lang, cache);
  }
  out.ok = Object.values(out.translations).some((v) => typeof v === 'string' && v.trim());
  if (!out.ok) return json({ ...out, error: '翻譯失敗', reason: 'ai_failed' }, 502, request);
  return json(out, 200, request);
}

/* ---------- media ---------- */

async function uploadMedia(request, env) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: MSG.unauthorized }, 401, request);
  if (!isEmployer(session.account)) return json({ error: MSG.forbidden }, 403, request);

  const ct = request.headers.get('Content-Type') || 'application/octet-stream';
  let bytes;
  let contentType = 'application/octet-stream';
  let fileName = 'video';
  if (ct.includes('multipart/form-data')) {
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: MSG.mediaEmpty }, 400, request);
    fileName = file.name || 'video';
    contentType = file.type || 'video/mp4';
    bytes = await file.arrayBuffer();
  } else {
    contentType = ct.split(';')[0].trim() || 'application/octet-stream';
    bytes = await request.arrayBuffer();
    const name = request.headers.get('X-File-Name');
    if (name) fileName = name;
  }
  if (!bytes || bytes.byteLength === 0) return json({ error: MSG.mediaEmpty }, 400, request);
  if (bytes.byteLength > MAX_MEDIA_BYTES) return json({ error: MSG.mediaTooLarge }, 413, request);

  const id = crypto.randomUUID();
  await env.MEDIA.put(id, bytes, { httpMetadata: { contentType } });
  await env.DB.prepare(
    'INSERT INTO media (id, household_id, content_type, size_bytes, created_at) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, session.account.household_id, contentType, bytes.byteLength, Date.now())
    .run();
  return json(
    { id, url: `/media/${id}`, fileName, sizeKB: Math.round(bytes.byteLength / 1024), contentType },
    201,
    request,
  );
}

async function getMedia(request, env, id) {
  const session = await requireSession(request, env);
  if (!session) return cors(new Response('Unauthorized', { status: 401 }), request.headers.get('Origin'));
  const row = await env.DB.prepare('SELECT * FROM media WHERE id = ?').bind(id).first();
  if (!row) return cors(new Response('Not found', { status: 404 }), request.headers.get('Origin'));
  if (row.household_id !== session.account.household_id) {
    return cors(new Response('Forbidden', { status: 403 }), request.headers.get('Origin'));
  }

  const range = request.headers.get('Range');
  const object = await env.MEDIA.get(id, range ? { range } : undefined);
  if (!object) return cors(new Response('Not found', { status: 404 }), request.headers.get('Origin'));

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Content-Type', row.content_type || object.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', 'private, max-age=3600');
  if (object.etag) headers.set('ETag', object.etag);
  const status = range && object.range ? 206 : 200;
  return cors(new Response(object.body, { status, headers }), request.headers.get('Origin'));
}
