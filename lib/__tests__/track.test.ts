import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readdirSync } from 'node:fs';
import { viewFor, isViewSlug, isKind } from '@/lib/view-routes';
import { pageOf } from '@/app/admin/views/page-name';

const routes = readdirSync('app', { recursive: true, encoding: 'utf8' })
  .map(f => f.replace(/\\/g, '/')).filter(f => /(^|\/)page\.[jt]sx?$/.test(f) && !f.startsWith('admin/'))
  .map(f => '/' + f.replace(/\/?page\.[jt]sx?$/, '').replace('[year]', '2027').replace('[ilgan]', '을목')
    .replace('[slug]', 'sample').replace('[count]', '3').replace('[id]', 'secret').replace('[topic]', 'sample'));

describe('방문자 화면 전체', () => {
  it.each(routes)('%s → 저장 가능한 분류와 관리자 표시', path => {
    const view = viewFor(encodeURI(path) + '?token=private#details');
    expect(view).toBeTruthy();
    expect(isKind(view!.kind)).toBe(true);
    if (view!.slug) expect(isViewSlug(view!.slug)).toBe(true);
    expect(JSON.stringify(view)).not.toMatch(/private|secret|details/);
    const page = pageOf(view!.kind, view!.slug ?? null);
    if (/^\/(report|ceo\/invite)\//.test(path)) expect(page.href).toBeNull();
    else expect(decodeURI(page.href!)).toBe(path);
  });
  it('각 페이지의 기록이 다른 화면에 합쳐지지 않는다', () => {
    expect(new Set(routes.map(path => JSON.stringify(viewFor(path)))).size).toBe(routes.length);
    expect(viewFor('/ceo/invite/secret/3')).toEqual({kind: 'ceo', slug: 'invite'});
    expect(viewFor('/report/secret')).toEqual({kind: 'report'});
    for (const p of ['/admin/views','/api/track','/auth/login','/guide/%zz','/guide/a%2Fb','/other/private'])
      expect(viewFor(p)).toBeNull();
  });
});

const send = vi.fn();
let store: Map<string, string>;
beforeEach(() => {
  vi.resetModules();
  store = new Map();
  vi.stubGlobal('window', { location: { search: '' } });
  vi.stubGlobal('document', { referrer: 'https://cafe.naver.com/test' });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k), setItem: (k: string, v: string) => store.set(k, v) });
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: vi.fn() });
  vi.stubGlobal('fetch', send.mockReset().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('track', () => {
  it('같은 화면의 동시 요청과 재방문은 한 번만 기록하고 유입원을 보낸다', async () => {
    const { track } = await import('@/lib/track');
    const first = track('tool', 'myeongdang');
    expect(store.size).toBe(0);
    await Promise.all([first, track('tool', 'myeongdang')]);
    await track('tool', 'myeongdang');
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toBe('/api/track');
    expect(send.mock.calls[0][1].keepalive).toBe(true);
    expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({ kind: 'tool', slug: 'myeongdang', src: 'naver' });
    expect(store.size).toBe(1);
    vi.resetModules();
    await (await import('@/lib/track')).track('tool', 'myeongdang');
    expect(send).toHaveBeenCalledTimes(1);
    await track('tool', 'manse');
    expect(send).toHaveBeenCalledTimes(2);
  });
  it('운영자 기기는 제외한다', async () => {
    const { track, markOperatorDevice } = await import('@/lib/track');
    markOperatorDevice();
    await track('home');
    vi.resetModules();
    await (await import('@/lib/track')).track('report');
    expect(send).not.toHaveBeenCalled();
  });
  it('한국 자정부터 다시 센다', async () => {
    const { track } = await import('@/lib/track');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-21T14:59:59Z'));
    await track('reading');
    vi.setSystemTime(new Date('2026-08-21T15:00:00Z'));
    await track('reading');
    expect(send).toHaveBeenCalledTimes(2);
  });
  it('저장소가 막혀도 현재 탭에서는 중복을 막는다', async () => {
    vi.stubGlobal('localStorage', undefined);
    const { track } = await import('@/lib/track');
    await track('home');
    await track('home');
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('실패와 봇 제외 응답은 완료로 표시하지 않는다', async () => {
    const { track } = await import('@/lib/track');
    send.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ok:false})
      .mockResolvedValueOnce({ok:true, json: async () => ({ok:false})})
      .mockResolvedValueOnce({ok:true, json: async () => ({ok:true, skipped:'bot'})});
    for (let i = 0; i < 4; i++) {
      await track('home');
      expect(store.size).toBe(0);
    }
    await track('home');
    expect(store.size).toBe(1);
  });
});
