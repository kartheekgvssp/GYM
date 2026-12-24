// Password and session helpers.
//
// The browser stretches the password (600,000 rounds of PBKDF2, see src/lib/password.ts) and sends
// only the result, because the free Workers plan allows 10 ms of CPU per request. The server then
// salts and hashes that result again, so nothing in the database can be used to sign in.

const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array(s.match(/../g)!.map((x) => parseInt(x, 16)));

export const SESSION_DAYS = 90;
export const KEY_RE = /^[0-9a-f]{64}$/;

export const randomHex = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)));

export async function sha256(s: string) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}

export async function hashKey(key: string, salt: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: 5000 }, k, 256));
}

export function sameHash(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const COOKIE = 'aurafit_session';

export function readToken(req: Request) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)aurafit_session=([0-9a-f]{64})/);
  return m ? m[1] : null;
}

export function sessionCookie(token: string, secure: boolean) {
  const age = token ? SESSION_DAYS * 86400 : 0;
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`;
}
