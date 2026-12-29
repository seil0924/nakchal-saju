import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as prepare } from '@/app/api/payment/prepare/route';
import { kcpReturnUrl } from '../kcp-return';
import { kcpApprove } from '../kcp';
import { notifyPayment } from '../notify';
import { requireUser } from '../supabase/server';
import { buyerKey } from '../buyer';
import { CAT_INFO } from '../report-categories';
import { paymentReturnState } from '../payment-status';
import {
  BALJU_PASS_BUYER_KEY, confirmOrder, createOrder, failOrder, getOrder, getReport, paymentBlock, recordTno, reportHasPayment, saveReport, unlockLevel,
} from '../store';

// 외부 승인·메시지·DB 호출 없이 결제 준비부터 서버 콜백까지 검사한다.
vi.mock('../kcp', () => ({ kcpApprove: vi.fn() }));
vi.mock('../notify', () => ({ notifyPayment: vi.fn() }));
vi.mock('../supabase/server', () => ({ requireUser: vi.fn(async () => null) }));
vi.mock('../store', async importOriginal => {
  const store = await importOriginal<typeof import('../store')>();
  return { ...store, confirmOrder: vi.fn(store.confirmOrder), recordTno: vi.fn(store.recordTno) };
});

const origin = 'https://test.invalid';
const buyer = { buyerName: '구매점검', buyerPhone: '01000000000', agree: true };
const amount = CAT_INFO.daepyo.price;
const accepted = { ok: true, unknown: false, amount, tno: 'test', res_cd: '0000', res_msg: '', raw: {} };
const fields = (paymentId: string) => ({ paymentId, enc_data: 'example', enc_info: 'example', tran_cd: 'test', res_cd: '0000' });
function order(reportId: string, sku = 'full', cat?: string, t?:string) {
  return prepare(new Request(origin + '/api/payment/prepare', {
    method: 'POST', body: JSON.stringify({ reportId, ...buyer, sku, cat, t }),
  }));
}
async function sample() {
  const { id,token } = await saveReport({ birth: '1980-02-12', cat: 'daepyo',gender:'M' });
  const response = await order(id,'full',undefined,token);
  expect(response.status).toBe(200);
  return { id, token, paymentId: (await response.json()).paymentId as string };
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline test')));
  vi.clearAllMocks();
  vi.mocked(kcpApprove).mockResolvedValue(accepted);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('저장된 무료 풀이에서 상품 선택', () => {
  it.each(['balju', 'daeun', 'decade', 'gunghap', 'duo', 'strategy', 'bigyo', 'ijeon'])(
    '%s에 필요한 입력이 없는 예전 기록으로는 주문을 만들지 않는다', async cat => {
      const { id } = await saveReport({ birth: '1980-02-12', cat });
      const result = await order(id);
      expect(result.status).toBe(400);
      expect(await result.json()).toMatchObject({ message: expect.stringContaining('결제하지 않았습니다') });
      expect(await unlockLevel(id)).toBe(0);
    });

  it.each(Object.keys(CAT_INFO))('%s의 주문 금액과 상품명은 보관된 상품 기준이다', async cat => {
    const { id,token } = await saveReport({
      birth: '1980-02-12', cat, gender: 'M', legal: '2001-12-10', partner: '1979-07-08', client: '1980-06-11',
      jari: { door: 0, desk: 7 }, cands: ['2027-02-15', '2027-02-21'],
    });
    const result = await order(id,'full',undefined,token);
    const product = CAT_INFO[cat];
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({ amount: product.price, orderName: '낙찰사주 ' + product.name });
    expect(await unlockLevel(id)).toBe(0);
  });

  it.each([{ partner: '1979-07-08' }, { ally: '2005-03-08' }])('통합 리포트의 상대가 한 명이면 해당 궁합만 열린다', async extra => {
    const { id,token } = await saveReport({ birth: '1980-02-12', ...extra });
    expect((await order(id, 'full', 'ijeon')).status).toBe(400);
    const response = await order(id, 'full', 'gunghap',token);
    expect(response.status).toBe(200);
    const { paymentId, amount } = await response.json();
    await confirmOrder(paymentId, amount);
    expect(await getReport(id)).toMatchObject({ cat: 'gunghap', ...extra });
  });
});

describe('카드 승인 이후 주문 복구', () => {
  it('기존 5,900원 동업자 주문은 원래 금액으로 승인하고, 새 3,900원 주문 및 대운 상품과 구분한다', async () => {
    const input = { birth: '1980-02-12', partner: '1979-07-08', cat: 'duo' };
    const { id } = await saveReport(input);
    const old = await createOrder(id, 5900, 2, null, '동업자 심층 궁합');
    vi.mocked(kcpApprove).mockResolvedValueOnce({ ...accepted, amount: 5900 });
    expect(await kcpReturnUrl(origin, fields(old.paymentId))).toContain('paid=1');
    expect(kcpApprove).toHaveBeenCalledWith(expect.objectContaining({ ordr_mony: 5900 }));
    expect(await getOrder(old.paymentId)).toMatchObject({ amount: 5900, status: 'paid' });
    expect(await getReport(id)).toMatchObject(input);
    expect(await unlockLevel(id)).toBe(2);
    expect(await (await order(id)).json()).toEqual({ error: 'already_paid' });
    expect(await kcpReturnUrl(origin, fields(old.paymentId))).toContain('paid=1');
    expect(kcpApprove).toHaveBeenCalledOnce();
    const other = await saveReport({ ...input, partner: '1979-07-09' });
    expect(await (await order(other.id,'full',undefined,other.token)).json()).toMatchObject({ amount: 3900, orderName: '낙찰사주 동업 심층' });
    const decade = await saveReport({ birth: input.birth, gender: 'F', cat: 'decade' });
    expect(await (await order(decade.id,'full',undefined,decade.token)).json()).toMatchObject({ amount: 4900, orderName: '낙찰사주 대표 사주 10년' });
  });

  it('저장 결과가 없거나 오류가 나면 승인 요청 없이 주문 저장만 재시도한다', async () => {
    const { id, token, paymentId } = await sample();
    vi.useFakeTimers();
    vi.mocked(confirmOrder).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('temporary'));
    const result = kcpReturnUrl(origin, fields(paymentId));
    await vi.runAllTimersAsync();
    expect(await result).toContain('paid=1');
    expect(confirmOrder).toHaveBeenCalledTimes(3);
    expect(kcpApprove).toHaveBeenCalledTimes(1);
    expect(await unlockLevel(id)).toBe(2);
    expect(notifyPayment).toHaveBeenCalledWith({ kind: 'paid', paymentId });
    await failOrder(paymentId, 'auth:3001');
    expect((await getOrder(paymentId))?.status).toBe('paid');
    expect(await (await order(id)).json()).toEqual({ error: 'already_paid' });
  });

  it.each(['저장 실패', '금액 불일치', '승인 응답 유실'])('%s는 새 청구와 중복 콜백을 막는다', async reason => {
    const { id, token, paymentId } = await sample();
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    if (reason === '저장 실패') vi.mocked(confirmOrder).mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    if (reason === '금액 불일치') vi.mocked(kcpApprove).mockResolvedValueOnce({ ...accepted, amount: amount + 1 });
    if (reason === '승인 응답 유실') vi.mocked(kcpApprove).mockResolvedValueOnce({ ...accepted, ok: false, unknown: true, res_msg: 'timeout' });
    const result = kcpReturnUrl(origin, fields(paymentId));
    await vi.runAllTimersAsync();
    const params = new URL(await result).searchParams;
    expect(paymentReturnState(params.get('paid'), params.get('why'))).toBe('pending');
    if (reason === '금액 불일치') expect(recordTno).toHaveBeenCalledWith(paymentId, accepted.tno);
    expect(confirmOrder).toHaveBeenCalledTimes(reason === '저장 실패' ? 3 : 0);
    expect(notifyPayment).toHaveBeenCalledTimes(1);
    expect(notifyPayment).toHaveBeenCalledWith(expect.objectContaining({ kind: 'check', paymentId }));
    expect(await unlockLevel(id)).toBe(0);
    await failOrder(paymentId, 'auth:3001');
    expect(await getOrder(paymentId)).toMatchObject({ status: 'pending', needsReview: true });
    expect(await reportHasPayment(id)).toBe(true);
    expect(await kcpReturnUrl(origin, fields(paymentId))).toContain('why=payment_pending');
    expect(kcpApprove).toHaveBeenCalledTimes(1);
    const retry = await order(id);
    expect(retry.status).toBe(409);
    expect(await retry.json()).toEqual({ error: 'payment_pending' });
  });

  it('사용자가 카드 승인 전에 닫은 주문은 다시 시도할 수 있다', async () => {
    const { id, token, paymentId } = await sample();
    await kcpReturnUrl(origin, { ...fields(paymentId), res_cd: '3001' });
    expect(kcpApprove).not.toHaveBeenCalled();
    expect(await reportHasPayment(id)).toBe(false);
    expect((await order(id,'full',undefined,token)).status).toBe(200);
  });

  it('패스는 로그인 상태가 바뀌어도 승인 보류를 확인하고, 과거 주문과 이용권을 구분한다', async () => {
    const key = buyerKey(buyer.buyerName, buyer.buyerPhone);
    const passKey = BALJU_PASS_BUYER_KEY(key);
    const { paymentId, amount } = await (await order('', 'baljuPass')).json();
    await failOrder(paymentId, 'approve_unknown:timeout');
    vi.mocked(requireUser).mockResolvedValueOnce({ id: 'test-user' } as any);
    expect(await (await order('', 'baljuPass')).json()).toEqual({ error: 'payment_pending' });
    await confirmOrder(paymentId, amount);
    expect(await paymentBlock({ passKey, buyerKey: key })).toBeNull();
    expect(await (await order('', 'baljuPass')).json()).toEqual({ error: 'already_paid' });
    // 패스를 활성화하기 전에 열어 둔 다른 기관의 단건 주문도 막는다.
    const saved=await saveReport({cat:'balju',birth:'1972-10-08',client:'2004-04-21'});
    const duplicate=await order(saved.id);
    expect(duplicate.status).toBe(409);
    expect(await duplicate.json()).toEqual({error:'already_paid'});
  });
});
