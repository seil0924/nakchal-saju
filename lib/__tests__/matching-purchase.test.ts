import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/payment/prepare/route';
import { sameReading } from '../matching-purchase';
import { ownerConcerns } from '../owner-concern';
import { topicFocus } from '../owner-topics';
import { buyerKey, buyerKeyFromCookie } from '../buyer';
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
  it.each(['ceo-role', 'ceo', 'card-growth'])('특별 질문 %s은 같은 질문을 반복하면 한 권이다', focusId => {
    expect(sameReading({ ...base, focusId }, base)).toBe(false);
    expect(sameReading({ ...base, focusId }, { ...base, focusId })).toBe(true);
  });
  it.each(ownerConcerns)('고민 $id 로 시작해도 같은 사업 상황과 명식이면 일곱 고민을 모두 읽는다', selected => {
    const input = { ...base, concern: selected.id, focusId: topicFocus(selected.topic) };
    for (const to of ownerConcerns) {
      expect(sameReading(input, { ...base, concern: to.id, focusId: topicFocus(to.topic) })).toBe(true);
    }
    expect(sameReading(input, { ...base, focusId: 'preview' })).toBe(true);
    expect(sameReading(input, { ...base, focusId: undefined })).toBe(true);
    expect(sameReading(input, { ...input, ownerStage: 'starting' })).toBe(false);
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
    for (const cat of ['calendar', 'calendar_year', 'annual', 'duo', 'strategy', 'decade', 'newyear']) {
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
async function paid(input: ReportInput, user?: string, owner = user, amount = 3900) {
  const { id } = await saveReport(input, owner);
  const o = await createOrder(id, amount, 2, user, '기존 상품', { name: fields.buyerName, phone: fields.buyerPhone, key: device });
  await confirmOrder(o.paymentId, o.amount);
  vi.mocked(createOrder).mockClear();
  return id;
}
function prepare(reportId: string, t?: string, cat?: string, differentSubject?: unknown,strategyAmount?:number) {
  return POST(new Request('https://test.invalid/api/payment/prepare', {
    method: 'POST', body: JSON.stringify({ ...fields, reportId, t, cat, differentSubject,strategyAmount }),
  }));
}
describe('이전 구매와 일부 정보만 겹치는 주문', () => {
  const calendar: ReportInput = { ...base, cat: 'calendar', focusId: undefined, ownerStage: undefined };
  const continuation: ReportInput = { ...calendar, continuedFrom: 'daepyo', name: undefined };
  const bundle: ReportInput = { ...base, cat: 'strategy', partner: '1971-01-20', ownerStage: undefined, focusId: undefined };
  const duo: ReportInput = { ...calendar, cat: 'duo', partner: '1971-01-20' };
  const cases: [string, ReportInput, ReportInput, number][] = [
    ['대표 사주에서 이어 구매한 캘린더를 일반 신청서에서 재주문', continuation, calendar, 990],
    ['다른 화면에서 저장한 무명 캘린더를 뒤늦게 주문', calendar, continuation, 990],
    ['종합을 구매한 뒤 현직 대표로 계약 고민 선택', bundle, { ...base, concern: 'contracts' }, 3900],
    ['성별을 생략한 대표 사주에 성별만 입력', { ...base, gender: undefined }, base, 3900],
    ['대표 사주가 포함된 종합에서 성별을 생략', { ...bundle, gender: undefined }, base, 3900],
    ['성별을 생략한 종합과 같은 두 사람', { ...bundle, gender: undefined }, { ...bundle, gender: 'M' }, 0],
    ['두 사람의 이름이 빠진 궁합', { ...duo, name: undefined }, { ...duo, partnerName: '동업자' }, 3900],
  ];
  it.each(cases)('%s 시 구매 기록을 먼저 확인하고, 확인한 차액만으로 주문한다', async (_, prior, current, price) => {
    await paid(prior, account);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const fresh = await saveReport(current, account);
    const response = await prepare(fresh.id);
    expect(response.status).toBe(409);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.json()).toEqual({ error: 'possible_purchase' });
    expect((await prepare(fresh.id, undefined, undefined, 'true')).status).toBe(409);
    expect(createOrder).not.toHaveBeenCalled();
    expect(await unlockLevel(fresh.id)).toBe(0);
    const remaining=prior.cat==='daepyo'&&current.cat==='daepyo'?1000:0;
    const confirmed = await prepare(fresh.id, undefined, undefined, false,remaining);
    expect(confirmed.status).toBe(200);
    expect(await confirmed.json()).toMatchObject({ amount: remaining });
    expect(createOrder).toHaveBeenCalledTimes(1);
    expect(await unlockLevel(fresh.id)).toBe(remaining?0:2);
  });
  it('기기에서 구매한 비회원은 쿠키와 주문자 정보가 일치할 때만 확인한다', async () => {
    device = buyerKey(fields.buyerName, fields.buyerPhone);
    const otherCalendar={...calendar,birth:'1977-08-22'};
    await paid({...otherCalendar,name:undefined,continuedFrom:'daepyo'});
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const fresh = await saveReport(otherCalendar);
    expect(await (await prepare(fresh.id, fresh.token)).json()).toEqual({ error: 'possible_purchase' });
    expect(createOrder).not.toHaveBeenCalled();
  });
  it('다른 기기 구매자와 다른 회원의 기록으로는 유사 주문을 알리지 않는다', async () => {
    await paid(continuation, 'previous', 'previous');
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const guest = await saveReport(calendar);
    expect((await prepare(guest.id, guest.token)).status).toBe(200);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const owner = await saveReport(calendar, account);
    expect((await prepare(owner.id)).status).toBe(200);
    expect(purchasedInputs).toHaveBeenLastCalledWith(account, null);
  });
  it('다른 사람의 리포트 토큰을 가지고 있어도 유사한 내 구매 정보를 알리지 않는다', async () => {
    await paid(continuation, account);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const fresh = await saveReport(calendar, 'other');
    expect((await prepare(fresh.id, fresh.token)).status).toBe(403);
  });
  it('확인 후에 정확한 구매가 확인되면 다른 대상 표시보다 기존 구매 차단이 우선한다', async () => {
    await paid(continuation, account);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const fresh = await saveReport(calendar, account);
    expect(await (await prepare(fresh.id)).json()).toEqual({ error: 'possible_purchase' });
    await paid(calendar, account);
    expect(await (await prepare(fresh.id, undefined, undefined, true)).json()).toEqual({ error: 'matching_purchase' });
    expect(createOrder).not.toHaveBeenCalled();
  });
  it('유사 주문 확인 뒤에도 미확정 승인을 무시하지 않는다', async () => {
    await paid(continuation, account);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const fresh = await saveReport(calendar, account);
    const previous = await createOrder(fresh.id, 990);
    await failOrder(previous.paymentId, 'approve_unknown:timeout');
    expect(await (await prepare(fresh.id, undefined, undefined, true)).json()).toEqual({ error: 'payment_pending' });
    expect(createOrder).toHaveBeenCalledTimes(1);
  });
  it('서로 다른 이름, 성별, 상대 생일, 출생 시간, 명식은 구별한다', async () => {
    await paid(base, account);
    await paid(continuation, account);
    await paid(duo, account);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    const changes: ReportInput[] = [
      { ...base, name: '다른분' }, { ...base, gender: 'M' }, { ...base, birth:'1978-03-11' },
      { ...calendar, time: '10:00' }, { ...calendar, birth:'1970-02-01',cat: 'calendar_year' },
      { ...duo, name: undefined, partner: '1971-01-21' },
    ];
    for (const input of changes) {
      const fresh = await saveReport(input, account);
      expect((await prepare(fresh.id)).status).toBe(200);
    }
  });
});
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
  it.each(['daepyo', 'calendar', 'calendar_year', 'duo', 'annual', 'strategy', 'decade', 'newyear'])(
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
  it.each(['ceo-role', 'card-growth', 'preview', undefined])('기존 대표 사주 %s이 있으면 고민을 바꿔도 새로 청구하지 않는다', async focusId => {
    await paid({ ...base, focusId });
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    for (const choice of ownerConcerns) {
      const fresh = await saveReport({ ...base, concern: choice.id, focusId: topicFocus(choice.topic) });
      const response = await prepare(fresh.id, fresh.token);
      expect(await response.json()).toEqual({ error: 'matching_purchase' });
    }
    const repeat = await saveReport({ ...base, focusId });
    expect((await prepare(repeat.id, repeat.token)).status).toBe(409);
    expect(createOrder).not.toHaveBeenCalled();
  });
  it('기본 사주에 없는 별도 질문이나 사업 상황 변경은 허용한다', async () => {
    await paid({ ...base, concern: 'trust', focusId: 'card-partner' });
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    for (const input of [{ ...base, focusId: 'ceo-role' }, { ...base, ownerStage: 'starting' as const }]) {
      const fresh = await saveReport(input);
      expect((await prepare(fresh.id, fresh.token)).status).toBe(200);
    }
  });
  it('구 5,900원 동업자 궁합을 재청구하지 않고 다른 사람 또는 같은 가격 대운은 구분한다', async () => {
    const input = { ...base, cat: 'duo', partner: '1970-02-15', focusId: undefined };
    await paid(input, undefined, undefined, 5900);
    vi.mocked(buyerKeyFromCookie).mockReturnValue(device);
    const repeat = await saveReport(input);
    expect(await (await prepare(repeat.id, repeat.token)).json()).toEqual({ error: 'matching_purchase' });
    expect(createOrder).not.toHaveBeenCalled();
    const changed = await saveReport({ ...input, partner: '1970-02-16' });
    expect(await (await prepare(changed.id, changed.token)).json()).toMatchObject({ amount: 3900 });
    const decade = await saveReport({ ...base, cat: 'decade', focusId: undefined });
    expect(await (await prepare(decade.id, decade.token)).json()).toMatchObject({ amount: 4900 });
  });
  it('종합 결제자는 같은 조건의 세 권이 이미 포함되며 다른 동업자는 별도이며 신년은 0원이다', async () => {
    const input = { ...base, cat: 'strategy', ownerStage: undefined, focusId: undefined, partner: '1970-02-15' };
    await paid(input, account, account, 14900);
    vi.mocked(requireUser).mockResolvedValue({ id: account } as any);
    for (const cat of ['duo', 'annual', 'daepyo']) {
      const fresh = await saveReport({ ...input, cat, partner: cat === 'duo' ? input.partner : undefined }, account);
      expect(await (await prepare(fresh.id)).json()).toEqual({ error: 'matching_purchase' });
    }
    expect(createOrder).not.toHaveBeenCalled();
    for (const item of [{ ...input, cat: 'duo', partner: '1970-02-16' }, { ...input, cat: 'newyear', partner: undefined }]) {
      const fresh = await saveReport(item, account);
      const remaining=item.cat==='newyear'?0:3900;
      expect(await (await prepare(fresh.id,undefined,undefined,false,remaining)).json()).toMatchObject({amount:remaining});
    }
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
