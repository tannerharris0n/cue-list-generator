// ─────────────────────────────────────────────────────────────
// API layer
//
// Three modes:
//   1. Open + server key: anyone can call /api/claude
//   2. Gated + server key: must login first, then /api/claude
//   3. BYO key (any mode): client calls Anthropic directly using user's key
//
// BYO key is stored in localStorage and overrides the proxy when set.
// ─────────────────────────────────────────────────────────────

let csrfToken = null;
let serverConfig = { gated: false, serverHasKey: false };

const BYO_KEY_LS = 'cuelist:byo_anthropic_key';
const MODEL_LS = 'cuelist:model';
const DEFAULT_MODEL = 'claude-sonnet-4-20250514';

export function setCsrfToken(token) { csrfToken = token; }
export function getCsrfToken() { return csrfToken; }
export function getServerConfig() { return serverConfig; }

export function getByoKey() {
  try { return localStorage.getItem(BYO_KEY_LS) || ''; } catch { return ''; }
}
export function setByoKey(key) {
  try {
    if (key) localStorage.setItem(BYO_KEY_LS, key);
    else localStorage.removeItem(BYO_KEY_LS);
  } catch {}
}

export function getModel() {
  try { return localStorage.getItem(MODEL_LS) || DEFAULT_MODEL; } catch { return DEFAULT_MODEL; }
}
export function setModel(m) {
  try {
    if (m) localStorage.setItem(MODEL_LS, m);
    else localStorage.removeItem(MODEL_LS);
  } catch {}
}

export async function fetchConfig() {
  try {
    const res = await fetch('/api/config', { credentials: 'include' });
    if (res.ok) serverConfig = await res.json();
  } catch {}
  return serverConfig;
}

export async function checkAuth() {
  if (!serverConfig.gated) return true;
  try {
    const res = await fetch('/api/auth/check', { credentials: 'include' });
    const data = await res.json();
    if (data.authenticated && data.csrf_token) { csrfToken = data.csrf_token; return true; }
    return false;
  } catch { return false; }
}

export async function login(password) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ password }),
  });
  const data = await res.json();
  if (data.ok && data.csrf_token) { csrfToken = data.csrf_token; return { ok: true }; }
  return { ok: false, error: data.error || 'Login failed' };
}

export async function logout() {
  if (!serverConfig.gated) return;
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  csrfToken = null;
}

// Call Claude. Prefers BYO key (direct browser call) when set.
// Falls back to server proxy at /api/claude.
export async function callClaude({ messages, max_tokens, system, model }) {
  const byo = getByoKey();
  const useModel = model || getModel();
  const body = { messages, model: useModel };
  if (max_tokens) body.max_tokens = max_tokens;
  if (system) body.system = system;

  if (byo) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': byo,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || err?.error || `API error: ${res.status}`);
    }
    return res.json();
  }

  const res = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken || '' },
    credentials: 'include',
    body: JSON.stringify(body),
  });

  if (res.status === 401) throw new Error('SESSION_EXPIRED');
  if (res.status === 503) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Server has no key configured. Add your own in Settings.');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `API error: ${res.status}`);
  }
  return res.json();
}
