import { beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/track/route';
import { getViewStats } from '@/lib/admin-views';

const { insert, single, range, enabled } = vi.hoisted(() => ({
  insert: vi.fn(), single: vi.fn(), range: vi.fn(), enabled: vi.fn(),
}));
vi.mock('@/lib/supabase/admin', () => ({
  adminEnabled: enabled,
  supabaseAdmin: () => ({ from: () => ({
    insert, select() { return this; }, neq() { return this; }, order() { return this; }, range,
  }) }),
}));
const row = { kind: 'tool', slug: 'myeongdang', src: 'naver' };
const request = (data = row, ua = 'NAVER(inapp; search)') => POST(new Request('http://localhost/api/track', {
  method: 'POST', headers: { 'user-agent': ua, 'sec-fetch-site': 'same-origin' }, body: JSON.stringify(data),
}));
beforeEach(() => {
  vi.resetAllMocks();
  enabled.mockReturnValue(true);
  insert.mockReturnValue({ select: () => ({ single }) });
});
it('DB가 돌려준 값과 일치해야 성공한다', async () => {
  single.mockResolvedValueOnce({ data: row });
  expect(await (await request()).json()).toEqual({ ok: true });
  expect(insert).toHaveBeenCalledWith(row);
  single.mockResolvedValueOnce({ data: null }).mockResolvedValueOnce({ error: { code: '42501' } });
  expect((await request()).status).toBe(503);
  expect((await request()).status).toBe(503);
  expect(insert).toHaveBeenCalledTimes(3);
});
it('src 컬럼이 없을 때만 한 번 더 쓰고, 두 번째 실패를 숨기지 않는다', async () => {
  const missing = {error: {code: 'PGRST204', message: "Missing column 'src'"}};
  single.mockResolvedValueOnce(missing).mockResolvedValueOnce({data: {kind: row.kind, slug: row.slug}});
  expect((await request()).status).toBe(200);
  expect(insert).toHaveBeenLastCalledWith({kind: row.kind, slug: row.slug});
  single.mockResolvedValueOnce(missing).mockResolvedValueOnce({error: {code:'42501'}});
  expect((await request()).status).toBe(503);
});
it('봇과 잘못된 분류는 저장하지 않고 설정 오류는 503을 반환한다', async () => {
  expect((await (await request(row, 'Googlebot')).json()).skipped).toBe('bot');
  expect((await request({...row, kind: 'funnel_v1'})).status).toBe(400);
  expect((await request({...row, slug: 'invalid/private'})).status).toBe(400);
  enabled.mockReturnValue(false);
  expect((await request()).status).toBe(503);
  expect(insert).not.toHaveBeenCalled();
});
it('한국 자정과 최근 7일 구간이 일별 집계와 일치하고 21위도 상세 표에 남는다', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-25T19:00:00Z'));
  try {
    range.mockResolvedValueOnce({data: [
      ...Array.from({length:21}, (_, i) => ({...row, slug: 'item-' + i, created_at:'2026-12-25T15:00:00+00:00'})),
      {...row, created_at:'2026-12-19T15:00:00+00:00'},
      {...row, created_at:'2026-12-19T14:59:59.999+00:00'},
    ]});
    const s = await getViewStats();
    expect(s.kinds[0]).toMatchObject({today:21, d7:22, total:23});
    expect(s.days.reduce((n,d) => n+d.total, 0)).toBe(22);
    expect(s.pages).toHaveLength(22);
    expect(s.pages7).toHaveLength(20);
    expect(s.pages.find(p => p.slug === row.slug)).toMatchObject({today:0, count:1, total:2});
  } finally { vi.restoreAllMocks(); }
});
