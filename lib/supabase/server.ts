// lib/supabase/server.ts — 로그인 없는 낙찰사주의 "누구인가" 판정 (2026-12-09)
//
// 회원 로그인(Supabase Auth)을 걷어냈다. Cloudflare 무료 워커(압축 3MB)에 올리려고
// @supabase/ssr 를 뺐다. 데이터(리포트·결제)는 그대로 Supabase DB 에 서비스 롤로 쓴다(lib/store).
//
// ⚠️ authEnabled() 는 이름과 달리 이제 "DB 가 붙어 있어 접근 검사를 켠다" 는 뜻이다.
//    false 면 canViewPaid 가 전부 통과시킨다(데모). 운영에서 이걸 false 로 만들면
//    리포트 번호만 알아도 남의 유료 리포트가 열린다. 로그인과 엮어 끄지 말 것.
// 구매자는 결제 때 넣은 성함·번호(lib/buyer)와 리포트 주소의 토큰으로 자기 것을 연다.
// 관리자는 ADMIN_KEY 쿠키로 확인한다(lib/admin-key).
import 'server-only';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE, isAdminToken } from '@/lib/admin-key';

export const authEnabled = () =>
  !!(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));

type User = { id: string; email?: string };

/** 로그인이 없으므로 회원은 늘 없다. 호출부는 비회원 경로(구매자 열쇠·토큰)로 간다 */
export async function requireUser(): Promise<User | null> {
  return null;
}

export async function isAdmin(): Promise<boolean> {
  try { return await isAdminToken(cookies().get(ADMIN_COOKIE)?.value); } catch { return false; }
}

export async function currentUserRole(): Promise<{ user: User | null; role: string | null; profile: any }> {
  return { user: null, role: (await isAdmin()) ? 'admin' : null, profile: null };
}
