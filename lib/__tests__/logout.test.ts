import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/auth/signout/route';
import { BUYER_COOKIE } from '../buyer';

const auth = vi.hoisted(() => ({ getUser: vi.fn(), signOut: vi.fn() }));
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth }) }));

function logout(cookie = true, site = 'same-origin') {
  return POST(new NextRequest('https://test.invalid/api/auth/signout', {
    method: 'POST', headers: { 'sec-fetch-site': site, ...(cookie && { cookie: BUYER_COOKIE + '=test' }) },
  }));
}
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://database.invalid');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test');
  vi.clearAllMocks();
  auth.getUser.mockResolvedValue({ data: { user: { id: 'me' } }, error: null });
  auth.signOut.mockResolvedValue({ error: null });
});
afterEach(() => { vi.unstubAllEnvs(); });

describe('계정 로그아웃과 이전 구매자 쿠키', () => {
  it('로그인 세션이 실제로 종료된 경우에만 구매 쿠키를 만료한다', async () => {
    const response = await logout();
    expect(response.status).toBe(200);
    expect(auth.signOut).toHaveBeenCalledOnce();
    expect(response.cookies.get(BUYER_COOKIE)).toMatchObject({ value: '', path: '/', maxAge: 0, httpOnly: true });
  });
  it('비회원의 기존 구매 쿠키는 유지한다', async () => {
    auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: { name: 'AuthSessionMissingError' } });
    expect((await logout()).cookies.get(BUYER_COOKIE)).toBeUndefined();
    expect(auth.signOut).not.toHaveBeenCalled();
  });
  it('로그아웃이 실패하면 성공으로 표시하거나 쿠키를 지우지 않는다', async () => {
    auth.signOut.mockResolvedValueOnce({ error: new Error('offline') });
    const response = await logout();
    expect(response.status).toBe(503);
    expect(response.cookies.get(BUYER_COOKIE)).toBeUndefined();
  });
  it('저장한 구매 쿠키가 없으면 새 쿠키를 만들지 않는다', async () => {
    expect((await logout(false)).cookies.get(BUYER_COOKIE)).toBeUndefined();
  });
  it('데모 모드나 외부 페이지의 요청에서는 세션을 종료하지 않는다', async () => {
    expect((await logout(true, 'cross-site')).status).toBe(403);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    expect((await logout()).cookies.get(BUYER_COOKIE)).toBeUndefined();
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
