import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { checkoutReport, failOrder, getOrder, getReportAccess, hasEntitlement, paymentBlock, purchasedInputs, purchasesOf, unlockLevel } from '../store';

// Supabase 쿼리 빌더의 실제 필터와 결과 처리를 로컬 응답으로 확인한다.
const response = vi.fn<typeof fetch>();
const report = { reportId: 'example' };
const pass = { passKey: 'pass:balju:example', buyerKey: 'buyer' };
function reply(data: unknown, status = 200) {
  response.mockResolvedValueOnce(Response.json(data, { status }));
}
function params() {
  return new URL(String(response.mock.lastCall?.[0])).searchParams;
}

beforeAll(() => {
  vi.stubGlobal('fetch', response);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://database.invalid');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test');
});
afterAll(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('결제 기록 확인', () => {
  it('신규 주문의 입력·소유권·열람 단계를 한 번에 읽는다', async () => {
    const input = { birth: '1971-08-10', cat: 'calendar' };
    reply([{ input, user_id: 'account', access_token: 'test', unlock_level: 0 }]);
    const before = response.mock.calls.length;
    expect(await checkoutReport('example')).toEqual({ id: 'example', input, owner: 'account', token: 'test', level: 0 });
    expect(response.mock.calls.length).toBe(before + 1);
  });
  it('계정과 기기 주문을 한 번에 읽되 구매자와 열람 단계가 확인된 입력만 돌려준다', async () => {
    const own = { birth: '1982-04-21', cat: 'calendar' };
    const guest = { birth: '1979-09-07', cat: 'annual' };
    const row = { user_id: 'me', buyer_key: null, level: 2, report: { input: own, user_id: 'me', unlock_level: 2 } };
    reply([
      row,
      { ...row, user_id: null, buyer_key: 'device', report: { input: guest, user_id: null, unlock_level: 2 } },
      { ...row, user_id: 'other' }, { ...row, report: { ...row.report, user_id: 'other' } },
      { ...row, level: 1 }, { ...row, report: { ...row.report, unlock_level: 0 } }, { ...row, report: null },
    ]);
    const before = response.mock.calls.length;
    expect(await purchasedInputs('me', 'device')).toEqual([own, guest]);
    expect(response.mock.calls.length).toBe(before + 1);
    const query = params();
    expect(query.get('status')).toBe('eq.paid');
    expect(query.get('or')).toBe('(user_id.eq.me,buyer_key.eq.device)');
    expect(query.get('limit')).toBe('100');
    expect(query.get('select')).not.toMatch(/access_token|report_id|buyer_name|buyer_phone/);
    expect(query.toString()).not.toContain(own.birth);
  });
  it.each([
    ['failed', 'amount:1000!=990', 'payment_pending'],
    ['pending', 'approve_unknown:timeout', 'payment_pending'],
    ['pending', 'confirm:order_not_saved', 'payment_pending'],
    ['pending', null, null],
    ['failed', 'auth:3001', null],
    ['cancelled', 'refund:admin', null],
    ['paid', null, 'already_paid'],
  ] as const)('기존 주문 %s / %s', async (status, fail_reason, expected) => {
    reply([{status, fail_reason}]);
    expect(await paymentBlock(report)).toBe(expected);
    expect(params().get('report_id')).toBe('eq.example');
    reply([{status, fail_reason}]);
    expect(await paymentBlock(pass)).toBe(expected === 'already_paid' ? null : expected);
    expect(params().get('pass_key')).toBe('like.pass:balju:%');
    expect(params().get('or')).toContain('buyer_key.eq.buyer');
  });

  it('주문 확인 오류를 미결제로 간주하지 않는다', async () => {
    reply({ code: 'TEST', message: 'read failed' }, 400);
    await expect(paymentBlock(report)).rejects.toMatchObject({ code: 'TEST' });
  });
  it('토큰 열이 없는 이전 원장만 별도로 소유자를 다시 조회한다', async () => {
    reply({ code: '42703', message: 'missing column' }, 400);
    reply([{ user_id: 'account' }]);
    expect(await getReportAccess('example')).toEqual({ owner: 'account', token: null });
    expect(params().get('select')).toBe('user_id');
  });
  it('일시 장애를 레거시·미결제·이용권 없음으로 오인하지 않는다', async () => {
    for (const query of [getReportAccess, purchasesOf, unlockLevel, hasEntitlement]) {
      reply({ code: 'TEST', message: 'read failed' }, 400);
      await expect(query('example')).rejects.toMatchObject({ code: 'TEST' });
    }
  });

  it('금액 불일치는 보류로 남기고 후속 취소로 지우지 않는다', async () => {
    reply(null);
    await failOrder('test', 'amount:1000!=990');
    expect(JSON.parse(String(response.mock.lastCall?.[1]?.body))).toMatchObject({ status: 'pending' });
    reply(null);
    await failOrder('test', 'auth:3001');
    expect(params().get('status')).toBe('in.(pending,failed)');
    expect(params().get('fail_reason')).toBe('is.null');
    reply([{status: 'pending', fail_reason: 'amount:1000!=990'}]);
    expect(await getOrder('test')).toMatchObject({ needsReview: true });
  });
});
