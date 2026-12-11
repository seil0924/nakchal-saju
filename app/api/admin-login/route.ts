// POST /api/admin-login — 관리자 열쇠가 맞으면 쿠키를 준다 (2026-12-09, lib/admin-key)
// 틀리면 1초 쉬고 돌려보낸다. 열쇠를 두드려 맞히는 속도를 늦춘다.
import { NextResponse } from 'next/server';
import { ADMIN_COOKIE, ADMIN_COOKIE_MAX_AGE, adminToken, isAdminKey } from '@/lib/admin-key';

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const key = String(form?.get('key') ?? '');
  const base = new URL(req.url);
  if (!(await isAdminKey(key))) {
    await new Promise(r => setTimeout(r, 1000));
    return NextResponse.redirect(new URL('/admin-login?e=1', base), 303);
  }
  const res = NextResponse.redirect(new URL('/admin', base), 303);
  res.cookies.set(ADMIN_COOKIE, (await adminToken())!, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: ADMIN_COOKIE_MAX_AGE });
  return res;
}
