import { describe, expect, it, vi } from 'vitest';
import { GET as open, POST as calculate } from '@/app/api/report/get/route';
import { GET as paid } from '@/app/api/report/paid/route';
import { POST as pdf } from '@/app/api/report/pdf/route';
import { getReportAccess, getReport } from '../store';
import { entitlement } from '../entitle';

vi.mock('../store', () => ({
  getReportAccess: vi.fn(async () => ({ owner: null, token: 'access' })),
  getReport: vi.fn(async () => ({ cat: 'daepyo', birth: '1993-09-24' })),
}));
vi.mock('../supabase/server', () => ({ requireUser: async () => null, authEnabled: () => true }));
vi.mock('../buyer-report-access', () => ({ buyerCanViewReport: async () => false }));
vi.mock('../entitle', () => ({
  adminBypass: async () => false,
  entitlement: vi.fn(async () => ({ level: 2, bpass: false, admin: false })),
}));

function read() {
  return new Request('https://test.invalid/api/report/get?id=sample&t=access');
}
function write() {
  return new Request('https://test.invalid/api/report/get', {
    method: 'POST', body: new URLSearchParams({ id: 'sample', t: 'access', gender: 'M' }),
  });
}

describe('이미 결제한 사주의 조회 일시 중단', () => {
  it.each([open, paid])('소유권 조회 실패 시 재결제를 요구하거나 본문을 반환하지 않는다', async (handler) => {
    vi.mocked(getReportAccess).mockRejectedValueOnce(new Error('offline'));
    const res = await handler(read());
    expect(res.status).toBe(503);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(await res.json()).toEqual({ error: 'report_unavailable' });
  });
  it('보관함 조회 실패와 실제 기록 없음은 다르다', async () => {
    vi.mocked(getReport).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(null);
    expect((await open(read())).status).toBe(503);
    expect((await open(read())).status).toBe(404);
  });
  it('결제 단계 조회 오류는 성별 보완에 재결제를 요구하지 않는다', async () => {
    vi.mocked(entitlement).mockRejectedValueOnce(new Error('offline'));
    expect((await calculate(write())).status).toBe(503);
  });
  it('PDF에 재결제 방지 안내를 보여 준다', async () => {
    vi.mocked(entitlement).mockRejectedValueOnce(new Error('offline'));
    const res = await pdf(write());
    expect(res.status).toBe(503);
    expect(await res.text()).toContain('다시 결제하지 말고');
  });
});
