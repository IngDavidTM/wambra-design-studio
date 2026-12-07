/**
 * Private Admin Authentication for WAMBRA Design Studio (No public registration).
 * Credentials are verified against salted SHA-256 hashes (never stored in plaintext).
 */

const AUTH_SALT = 'wambra-quito-studio-v1::';
const SESSION_KEY = 'wambra_admin_session_v1';
const CUSTOM_AUTH_KEY = 'wambra_admin_custom_hash_v1';
const LOCKOUT_KEY = 'wambra_admin_lockout_v1';

// Pre-issued studio accounts (salted SHA-256 hashes)
const PREISSUED_ACCOUNTS = [
  {
    username: 'wambra',
    displayName: 'Equipo WAMBRA',
    hash: 'bec2037d71a740fb111a611b6b38b5dcbcbcaba434f07d3a60b3502ac242b182',
  },
  {
    username: 'admin',
    displayName: 'Dirección WAMBRA',
    hash: '50c109c3eeb3b4a7ee25ea983a75025e20f8947ee7a7b48314163efbd8a54060',
  },
];

// Minimal pure-JS SHA-256 fallback (for non-secure HTTP contexts where crypto.subtle is unavailable)
function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function hashCredential(username, password) {
  const normalized = `${AUTH_SALT}${username.trim().toLowerCase()}:${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const bytes = new TextEncoder().encode(normalized);
      const digest = await window.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return sha256Fallback(normalized);
    }
  }
  return sha256Fallback(normalized);
}

function getLockoutState() {
  try {
    const raw = sessionStorage.getItem(LOCKOUT_KEY);
    return raw ? JSON.parse(raw) : { attempts: 0, lockedUntil: 0 };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function setLockoutState(state) {
  try {
    sessionStorage.setItem(LOCKOUT_KEY, JSON.stringify(state));
  } catch {}
}

export async function verifyAdminLogin(username, password) {
  const lock = getLockoutState();
  const now = Date.now();
  if (lock.lockedUntil > now) {
    const secs = Math.ceil((lock.lockedUntil - now) / 1000);
    return {
      ok: false,
      error: `Demasiados intentos. Espera ${secs}s antes de intentar nuevamente.`,
    };
  }

  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser || !password) {
    return { ok: false, error: 'Ingresa tu usuario y contraseña.' };
  }

  const digest = await hashCredential(cleanUser, password);

  // Check custom local override first (if user updated password locally)
  let custom = null;
  try {
    const raw = localStorage.getItem(CUSTOM_AUTH_KEY);
    if (raw) custom = JSON.parse(raw);
  } catch {}

  const accounts = custom
    ? [custom, ...PREISSUED_ACCOUNTS.filter((a) => a.username !== custom.username)]
    : PREISSUED_ACCOUNTS;

  const matched = accounts.find((acc) => acc.username === cleanUser && acc.hash === digest);
  if (matched) {
    setLockoutState({ attempts: 0, lockedUntil: 0 });
    const session = {
      username: matched.username,
      displayName: matched.displayName || 'Equipo WAMBRA',
      loggedInAt: new Date().toISOString(),
    };
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {}
    return { ok: true, session };
  }

  const nextAttempts = lock.attempts + 1;
  const lockedUntil = nextAttempts >= 5 ? now + 15000 : 0;
  setLockoutState({ attempts: nextAttempts >= 5 ? 0 : nextAttempts, lockedUntil });

  return {
    ok: false,
    error:
      lockedUntil > 0
        ? 'Credenciales incorrectas. Acceso pausado por 15 segundos.'
        : 'Usuario o contraseña incorrectos.',
  };
}

export function getAdminSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function logoutAdmin() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {}
}

export async function setLocalPasswordOverride(username, newPassword) {
  const cleanUser = username.trim().toLowerCase();
  const hash = await hashCredential(cleanUser, newPassword);
  const entry = {
    username: cleanUser,
    displayName: 'Equipo WAMBRA',
    hash,
  };
  localStorage.setItem(CUSTOM_AUTH_KEY, JSON.stringify(entry));
  return entry;
}
