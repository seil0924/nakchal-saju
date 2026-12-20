import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/payment/prepare/route';
import { sameReading } from '../matching-purchase';
import { buyerKeyFromCookie } from '../buyer';
import { checkoutReport, confirmOrder, createOrder, failOrder, purchasedInputs, saveReport, unlockLevel } from '../store';
import { requireUser } from '../supabase/server';
import type { ReportInput } from '../report';

vi.mock('../supabase/server', () => ({ requireUser: vi.fn() }));
vi.mock('../buyer', async importOriginal => ({
  ...await importOriginal<typeof import('../buyer')>(), buyerKeyFromCookie: vi.fn(),
}));
vi.mock('../store', async importOriginal => {
  const store = await importOriginal<typeof import('../store')>();
  return { ...store, createOrder: vi.fn(store.createOrder), purchasedInputs: vi.fn(store.purchasedInputs) };
});

const base: ReportInput = {
  name: '대표', birth: '1971-07-16', gender: 'F', time: '09:20', city: '안양', cal: 'solar',
  cat: 'daepyo', ownerStage: 'running', focusId: 'card-business',
};
const topics = ['card-money', 'card-partner', 'card-business', 'card-contract'];
describe('동일 풀이 판정', () => {
  it.each(topics)('%s에서 홈의 다른 질문을 골라도 한 권이다', focusId => {
    for (const to of topics) expect(sameReading({ ...base, focusId }, { ...base, focusId: to })).toBe(true);
  });
  it.each(['ceo-role', 'ceo', 'preview', 'card-growth', undefined])('대표 사주 특별·이전 질문 %s은 차단하지 않는다', focusId => {
    expect(sameReading({ ...base, focusId }, base)).toBe(false);
    expect(sameReading({ ...base, focusId }, { ...base, focusId })).toBe(false);
  });
  it('원장에 저장된 실제 질문이 우선하고, 입력 경로는 비교하지 않는다', () => {
    const focus = { id: 'ceo-role', question: '역할', open: false, mk: '人' };
    expect(sameReading({ ...base, focus }, base)).toBe(false);
    expect(sameReading({ ...base, continuedFrom: 'calendar', cal: undefined, leap: false }, base)).toBe(true);
  });
  it('다른 대상·출생 조건·사업 상황·상대·회사이면 같은 상품이어도 허용한다', () => {
    const changes: Partial<ReportInput>[] = [
      { name: '동명이인 아님' }, { birth: '1971-07-17' }, { gender: 'M' }, { time: undefined }, { time: '09:21' },
      { city: '서울' }, { cal: 'lunar' }, { ownerStage: 'starting' }, { ownerStage: undefined },
      { situation: '공동도급' }, { worry: '첫 수주' }, { partner: '1974-05-16' }, { legal: '2005-04-06' },
    ];
    for (const change of changes) expect(sameReading(base, { ...base, ...change })).toBe(false);
    expect(sameReading({ ...base, cal: 'lunar' }, { ...base, cal: 'lunar', leap: true })).toBe(false);
    const pair = { ...base, cat: 'duo', partner: '1977-02-19', partnerName: '상대' };
    expect(sameReading(pair, { ...pair, partnerName: '다른 상대' })).toBe(false);
    expect(sameReading(pair, { ...pair, partner: '1977-02-20' })).toBe(false);
  });
  it('비슷한 이름의 상품·패키지·다른 달력 또는 대상 외 상품은 막지 않는다', () => {
    for (const cat of ['calendar', 'calendar_year', 'annual', 'duo', 'strategy']) {
      expect(sameReading({ ...base, cat }, base)).toBe(false);
    }
    for (const cat of ['daeun', 'sajeong', 'gunghap', 'balju', 'ijeon', 'bigyo']) {
      expect(sameReading({ ...base, cat }, { ...base, cat })).toBe(false);
    }
    expect(sameReading({ ...base, cat: 'calendar' }, { ...base, cat: 'calendar_year' })).toBe(false);
  });
});

const fields = { buyerName: '주문자', buyerPhone: '01000000000', agree: true };
let seq = 0;
let account: string;
let device: string;
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline test')));
  vi.clearAllMocks();
  account = 'user-' + (++seq);
  device = seq.toString(16).padStart(64, '0');
  vi.mocked(requireUser).mockResolvedValue(null);
  vi.mocked(buyerKeyFromCookie).mockReturnValue(null);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
async function paid(input: ReportInput, user?: string, owner = user) {
  const { id } = await saveReport(input, owner);
  const o = await createOrder(id, 3900, 2, user, '기존 상품', { name: fields.buyerName, phone: fields.buyerPhone, key: device });
  await confirmOrder(o.paymentId, o.amount);
  vi.mocked(createOrder).mockClear();
  return id;
}
function prepare(reportId: string, t?: string, cat?: string) {
  return POST(new Request('https://test.invalid/api/payment/prepare', {
    method: 'POST', body: JSON.stringify({ ...fields, reportId, t, cat }),
  }));
}
describe('재구매 전 서버 확인', () => {
  it('계정 소유자가 질문만 바꾸면 주문과 새 권한 없이 재열람 안내만 보낸다', async () => {
    await paid(base, account);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const fresh = await saveReport({ ...base, focusId: 'card-money' }, account);
    const response = await prepare(fresh.id);
    expect(response.status).toBe(409);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.json()).toEqual({ error: 'matching_purchase' });
    expect(createOrder).not.toHaveBeenCalled();
    expect(await unlockLevel(fresh.id)).toBe(0);
  });
  it.each(['daepyo', 'calendar', 'calendar_year', 'duo', 'annual', 'strategy'])(
    '%s는 구매 기기 쿠키와 신규 발급 토큰이 있으면 동일 상품을 중복 청구하지 않는다', async cat => {
      const input = { ...base, cat, focusId: cat === 'daepyo' ? 'card-contract' : undefined,
        partner: cat === 'duo' || cat === 'strategy' ? '1970-02-15' : undefined };
      await paid(input);
      vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
      const fresh = await saveReport(input);
      const response = await prepare(fresh.id, fresh.token);
      expect(await response.json()).toEqual({ error: 'matching_purchase' });
      expect(createOrder).not.toHaveBeenCalled();
    });
  it('계정·기기 구매 기록이 없으면 입력한 성함과 번호만으로 과거 주문을 찾지 않는다', async () => {
    await paid(base);
    const fresh = await saveReport(base);
    expect((await prepare(fresh.id, fresh.token)).status).toBe(200);
    expect(purchasedInputs).not.toHaveBeenCalled();
  });
  it('새 원장 소유자나 정상 토큰을 확인할 수 없으면 이전 기록을 조회하지 않는다', async () => {
    await paid(base);
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const fresh = await saveReport(base);
    await prepare(fresh.id);
    expect(purchasedInputs).not.toHaveBeenCalled();
  });
  it('다른 계정의 구매이거나, 본인 계정으로 결제했어도 열람권이 없는 기록이면 막지 않는다', async () => {
    await paid(base, 'other', 'other');
    await paid(base, account, 'other');
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const fresh = await saveReport(base, account);
    expect((await prepare(fresh.id)).status).toBe(200);
  });
  it('통합 리포트에서 고른 상품도 검사하고, 현재 주문의 보류 상태를 우선한다', async () => {
    await paid({ ...base, cat: 'calendar', focusId: undefined });
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const fresh = await saveReport({ ...base, cat: undefined, focusId: undefined });
    expect(await (await prepare(fresh.id, fresh.token, 'calendar')).json()).toEqual({ error: 'matching_purchase' });
    const order = await createOrder(fresh.id, 990);
    await failOrder(order.paymentId, 'approve_unknown:timeout');
    expect(await (await prepare(fresh.id, fresh.token, 'calendar')).json()).toEqual({ error: 'payment_pending' });
  });
  it('구매 조회에 실패하면 새 주문을 만들지 않고 로그와 응답에 원문을 남기지 않는다', async () => {
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const fresh = await saveReport(base);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(purchasedInputs).mockRejectedValueOnce({ code: fresh.token, message: fresh.id, payload: base });
    const response = await prepare(fresh.id, fresh.token);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain(fresh.token);
    expect(log.mock.calls).toEqual([['[payment/prepare]', 'prepare_failed']]);
    expect(createOrder).not.toHaveBeenCalled();
    expect((await checkoutReport(fresh.id))?.level).toBe(0);
  });
});
