// lib/admin-key.ts — 관리자 확인 (2026-12-09, 로그인을 걷어내며 새로 둠)
//
// 회원 로그인(Supabase Auth)을 없앴다. Cloudflare 무료 워커에 올리려고 무게를 덜어낸 것이다.
// 관리자 화면만은 막아야 하므로, 환경변수 ADMIN_KEY 를 아는 사람에게 쿠키를 하나 준다.
//
// 지켜야 할 선
//  1. 쿠키에는 키 자체가 아니라 HMAC 값을 담는다. 쿠키가 새어도 키는 안 샌다.
//  2. ADMIN_KEY 가 없으면 아무도 관리자가 아니다(열어 두지 않는다).
//  3. 미들웨어(엣지)와 서버 양쪽에서 같은 함수를 쓴다. Web Crypto 만 쓴다.
export const ADMIN_COOKIE = 'nk_admin';
export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

async function hmacHex(key: string, msg: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(msg));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** 쿠키에 넣을 값. ADMIN_KEY 가 없으면 null */
export async function adminToken(adminKey = process.env.ADMIN_KEY): Promise<string | null> {
  if (!adminKey || adminKey.length < 12) return null;
  return hmacHex(adminKey, 'nakchal-admin-v1');
}

function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** 쿠키 값이 관리자 것인가 */
export async function isAdminToken(value: string | undefined | null, adminKey = process.env.ADMIN_KEY): Promise<boolean> {
  const want = await adminToken(adminKey);
  return !!want && !!value && sameText(value, want);
}

/** 입력한 키가 맞는가 */
export async function isAdminKey(input: string, adminKey = process.env.ADMIN_KEY): Promise<boolean> {
  if (!adminKey || adminKey.length < 12) return false;
  // 길이로 새지 않게 양쪽 다 HMAC 으로 바꿔서 비교한다
  return sameText(await hmacHex(adminKey, 'cmp:' + input), await hmacHex(adminKey, 'cmp:' + adminKey));
}
