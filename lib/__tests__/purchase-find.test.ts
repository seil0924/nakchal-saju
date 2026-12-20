import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/report/find/route';
import { purchasesOf, findTooMany, getReportAccess, hasEntitlement, BALJU_PASS_KEY, BALJU_PASS_BUYER_KEY } from '../store';
import { buyerKey } from '../buyer';
import { canViewPaid } from '../report-access';
import { requireUser } from '../supabase/server';
vi.mock('../supabase/server', () => ({ requireUser: vi.fn() }));
vi.mock('../store', async importOriginal => ({
  ...await importOriginal<typeof import('../store')>(),
  purchasesOf: vi.fn(), findTooMany: vi.fn(), getReportAccess: vi.fn(), hasEntitlement: vi.fn(),
}));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(findTooMany).mockResolvedValue(false);
  vi.mocked(purchasesOf).mockResolvedValue([]);
  vi.mocked(requireUser).mockResolvedValue(null);
  vi.mocked(hasEntitlement).mockResolvedValue(false);
});
const post = (name = '테스트구매자', phone = '010-0000-0000') => POST(new Request('http://localhost/api/report/find', { method: 'POST', body: JSON.stringify({ name, phone }) }));
describe('다른 기기에서 구매 리포트 복구', () => {
  it('구매자 정보가 일치하는 완료 기록만 열람 토큰과 함께 돌려준다', async () => {
    vi.mocked(purchasesOf).mockResolvedValue([{ reportId: 'paid-report', passKey: null, item: '투찰 택일', amount: 990, paidAt: null }]);
    vi.mocked(getReportAccess).mockResolvedValue({ owner: null, token: 'private-report-token' });
    const response = await post(); const data = await response.json();
    expect(purchasesOf).toHaveBeenCalledWith(buyerKey('테스트구매자', '01000000000'));
    expect(getReportAccess).toHaveBeenCalledOnce(); expect(getReportAccess).toHaveBeenCalledWith('paid-report');
    expect(canViewPaid({ auth: true, userId: null, owner: null, token: 'private-report-token', reportId: 'paid-report', t: data.reports[0].token })).toBe(true);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.cookies.get('nk_buyer')).toBeDefined();
  });
  it('일치하는 구매가 없으면 어떤 리포트의 토큰도 조회하지 않는다', async () => {
    const response = await post('다른구매자'); expect((await response.json()).reports).toEqual([]);
    expect(getReportAccess).not.toHaveBeenCalled(); expect(response.cookies.get('nk_buyer')).toBeUndefined();
  });
  it('조회 횟수를 초과하면 구매 목록과 토큰을 반환하지 않는다', async () => {
    vi.mocked(findTooMany).mockResolvedValue(true); expect((await post()).status).toBe(429);
    expect(purchasesOf).not.toHaveBeenCalled(); expect(getReportAccess).not.toHaveBeenCalled();
  });
  it('불완전한 연락처는 기록 조회 전에 거절한다', async () => {
    expect((await post('테스트', '010123')).status).toBe(400); expect(purchasesOf).not.toHaveBeenCalled();
  });
  it.each(['구매', '저장본', '패스'])('%s 조회 장애를 빈 목록과 구별하고 기존 쿠키를 유지한다', async step => {
    const failure = new Error('private database detail');
    if (step === '구매') vi.mocked(purchasesOf).mockRejectedValueOnce(failure);
    else if (step === '저장본') {
      vi.mocked(purchasesOf).mockResolvedValueOnce([{ reportId: 'example', passKey: null, item: '리포트', amount: 990, paidAt: null }]);
      vi.mocked(getReportAccess).mockRejectedValueOnce(failure);
    } else {
      vi.mocked(purchasesOf).mockResolvedValueOnce([pass(BALJU_PASS_BUYER_KEY(customer))]);
      vi.mocked(hasEntitlement).mockRejectedValueOnce(failure);
    }
    const result = await post();
    expect(result.status).toBe(503);
    expect(result.cookies.get('nk_buyer')).toBeUndefined();
    expect(await result.json()).toEqual({ error: 'purchases_unavailable', message: expect.stringContaining('다시 결제하지 말고') });
  });
});

const customer = buyerKey('테스트구매자', '01000000000');
const pass = (passKey: string) => ({ reportId: null, passKey, item: '발주처 프리미엄 패스', amount: 9900, paidAt: null });

describe('발주처 패스 다시 찾기', () => {
  it('활성 비회원 패스는 구매자 기기에 복구한다', async () => {
    vi.mocked(purchasesOf).mockResolvedValueOnce([pass(BALJU_PASS_BUYER_KEY(customer))]);
    vi.mocked(hasEntitlement).mockResolvedValueOnce(true);
    const result = await post();
    expect(await result.json()).toEqual({ reports: [], pass: true });
    expect(result.cookies.get('nk_buyer')?.value).toBe(customer);
  });
  it.each([null, '다른계정'])('구매 계정 외의 세션(%s)은 패스를 열었다고 표시하지 않는다', async id => {
    vi.mocked(requireUser).mockResolvedValueOnce(id ? { id } as any : null);
    vi.mocked(purchasesOf).mockResolvedValueOnce([pass(BALJU_PASS_KEY('구매계정'))]);
    const result = await post();
    expect(await result.json()).toEqual({ reports: [], pass: false, passAction: 'login' });
    expect(result.cookies.get('nk_buyer')).toBeUndefined();
    expect(hasEntitlement).not.toHaveBeenCalled();
  });
  it.each([true, false])('본인 계정의 실제 이용 권한(%s)을 결제 기록과 구분한다', async active => {
    vi.mocked(requireUser).mockResolvedValueOnce({ id: '구매계정' } as any);
    vi.mocked(purchasesOf).mockResolvedValueOnce([pass(BALJU_PASS_KEY('구매계정'))]);
    vi.mocked(hasEntitlement).mockResolvedValueOnce(active);
    const result = await post();
    expect(await result.json()).toEqual({ reports: [], pass: active, ...(!active && { passAction: 'review' }) });
    expect(result.cookies.get('nk_buyer')).toBeUndefined();
  });
});
