// POST /api/auth/signout — 서버에서 세션 종료(httpOnly 쿠키도 확실히 제거)
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { BUYER_COOKIE, BUYER_COOKIE_OPTS } from '@/lib/buyer';

export async function POST(req: NextRequest) {
  if (req.headers.get('sec-fetch-site') === 'cross-site') return NextResponse.json({ ok: false }, { status: 403 });
  return signOut(req).catch(() => NextResponse.json({ ok: false }, { status: 503 }));
}

async function signOut(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const sb = createServerClient(url, key, {
      cookies: {
        getAll() { return req.cookies.getAll(); },
        setAll(list) { list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); },
      },
    });
    const current = await sb.auth.getUser();
    if (current.error && current.error.name !== 'AuthSessionMissingError') throw current.error;
    if (!current.data.user) return res;
    const { error } = await sb.auth.signOut();
    if (error) throw error;
    // 로그인 세션을 실제로 종료했을 때만 이전 구매자 쿠키까지 만료한다.
    if (req.cookies.has(BUYER_COOKIE)) res.cookies.set(BUYER_COOKIE, '', { ...BUYER_COOKIE_OPTS, maxAge: 0 });
  }
  return res;
}
