import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startPurchase, requestJSON, PURCHASE_PENDING, POSSIBLE_PURCHASE } from '../purchase-client';
import { requestQuote } from '@/app/_components/useStrategyQuote';
import { openKcpPay } from '@/app/_components/kcpPay';

const flags = vi.hoisted(() => ({ enabled: true }));
vi.mock('@/app/_components/kcpPay', () => ({ get KCP_CLIENT_ENABLED() { return flags.enabled; }, openKcpPay: vi.fn() }));
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
const prep = () => json({ paymentId: 'test', amount: 990, orderName: 'test report' });
beforeEach(() => { vi.clearAllMocks(); flags.enabled = true; vi.stubGlobal('fetch', vi.fn()); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('결제 취소·확인 지연·재결제 방지 안내', () => {
  it('서버가 0원으로 확정한 종합은 결제창·모의 승인 없이 바로 열고, 다른 표시 가격이면 열지 않는다',async()=>{
    vi.mocked(fetch).mockResolvedValueOnce(json({amount:0,unlocked:true,sku:'full'})).mockResolvedValueOnce(json({amount:0,unlocked:true,sku:'full'}));
    await expect(startPurchase({strategyAmount:0},null,0)).resolves.toBe('confirmed');
    await expect(startPurchase({},null,14900)).rejects.toThrow();
    expect(openKcpPay).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('전체권 차감 견적을 주문 전에 확인하고 0원이면 카드창을 열지 않는다',async()=>{
    const target={reportId:'sample',reportToken:'one',sku:'baljuPass' as const,price:6900};
    const quote={name:'발주처 궁합 전체',base:6900,price:0,credit:6900,parts:[{cat:'balju',amount:6900}]};
    vi.mocked(fetch).mockResolvedValueOnce(json(quote)).mockResolvedValueOnce(json({amount:0,unlocked:true,sku:'baljuPass'}));
    expect(await requestQuote(target)).toEqual(quote);
    const request=JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(request).toEqual({reportId:'sample',t:'one',sku:'baljuPass'});
    expect(await startPurchase({...request,strategyAmount:0},null,0)).toBe('confirmed');
    expect(openKcpPay).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it.each([{base:14900},{credit:-10},{price:700},{parts:[{cat:'bad',amount:3900}]},{parts:[{cat:'daepyo',amount:1000}]},{price:1000.1}])('잘못되거나 변경된 차감 견적은 결제를 중단한다 %o',async delta=>{
    vi.mocked(fetch).mockResolvedValueOnce(json({name:'대표 사주 10년',base:4900,price:1000,credit:3900,parts:[{cat:'daepyo',amount:3900}],...delta}));
    await expect(requestQuote({reportId:'sample',cat:'daepyo',gender:'F',price:4900})).rejects.toThrow('quote_unavailable');
    expect(openKcpPay).not.toHaveBeenCalled();
  });
  it('이미 구매했으면 결제창을 열지 않고 복구 안내를 반환한다', async () => {
    vi.mocked(fetch).mockResolvedValue(json({ error: 'already_paid' }, 409));
    await expect(startPurchase({})).rejects.toMatchObject({ recover: true });
    expect(openKcpPay).not.toHaveBeenCalled();
  });
  it('승인 보류 중이면 새 결제창을 열거나 구매가 끝났다고 안내하지 않는다', async () => {
    vi.mocked(fetch).mockResolvedValue(json({ error: 'payment_pending' }, 409));
    await expect(startPurchase({})).rejects.toMatchObject({ recover: true, message: PURCHASE_PENDING });
    expect(openKcpPay).not.toHaveBeenCalled();
  });
  it('결제창 취소 시 승인 요청을 보내지 않는다', async () => {
    vi.mocked(fetch).mockResolvedValue(prep()); vi.mocked(openKcpPay).mockResolvedValue(null);
    expect(await startPurchase({})).toBe('cancelled'); expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('모바일 이동 시 승인을 중복 요청하지 않는다', async () => {
    vi.mocked(fetch).mockResolvedValue(prep()); vi.mocked(openKcpPay).mockResolvedValue('redirect');
    expect(await startPurchase({})).toBe('redirect'); expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('승인 응답을 잃으면 재결제 대신 상태 확인을 요구한다', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(prep()).mockRejectedValueOnce(new Error('offline'));
    vi.mocked(openKcpPay).mockResolvedValue({ enc_data: 'test', enc_info: 'test', tran_cd: 'test' });
    await expect(startPurchase({})).rejects.toMatchObject({ recover: true, message: PURCHASE_PENDING });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('복채도 승인 응답이 불확실하면 자동 재결제하지 않는다', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(prep()).mockResolvedValueOnce(json({ ok: false, error: 'approve_unknown' }, 502));
    vi.mocked(openKcpPay).mockResolvedValue({ enc_data: 'test', enc_info: 'test', tran_cd: 'test' });
    await expect(startPurchase({ bokchae: true, amount: 50000 })).rejects.toMatchObject({ recover: true, message: PURCHASE_PENDING });
    expect(openKcpPay).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('결제 준비 실패는 승인 불명 상태와 구분한다', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('offline'));
    await expect(startPurchase({})).rejects.toMatchObject({ recover: false }); expect(openKcpPay).not.toHaveBeenCalled();
  });
  it('결제창 준비 이후 알 수 없는 오류에는 재결제를 허용하지 않는다',async()=>{
    vi.mocked(fetch).mockResolvedValueOnce(prep());
    vi.mocked(openKcpPay).mockRejectedValueOnce(new Error('unknown'));
    await expect(startPurchase({})).rejects.toMatchObject({recover:true,message:PURCHASE_PENDING});
    expect(openKcpPay).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledOnce();
  });
  it('운영 환경에서 모의 결제가 거절되면 성공으로 표시하지 않는다', async () => {
    flags.enabled = false; vi.mocked(fetch).mockResolvedValueOnce(prep()).mockResolvedValueOnce(json({ error: 'not_available' }, 403));
    await expect(startPurchase({})).rejects.toMatchObject({ recover: false });
  });
  it('서버 승인 성공을 확인해야 confirmed를 반환한다', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(prep()).mockResolvedValueOnce(json({ ok: true }));
    vi.mocked(openKcpPay).mockResolvedValue({ enc_data: 'test', enc_info: 'test', tran_cd: 'test' });
    expect(await startPurchase({})).toBe('confirmed');
  });
  it('응답 없는 조회를 끝내고 재시도할 수 있게 한다', async () => {
    vi.useFakeTimers(); vi.mocked(fetch).mockImplementation((_url, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('timeout')))));
    const response = expect(requestJSON('/test')).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(20000); await response;
  });
});

describe('주문 확인 금액과 결제창 금액 일치',()=>{
  it.each([3900, 0, -1, NaN])('표시 가격 %s원이 990원과 다르면 결제창을 열지 않는다', async displayed=>{
    vi.mocked(fetch).mockResolvedValue(prep());
    await expect(startPurchase({},null,displayed)).rejects.toMatchObject({recover:false,message:expect.stringContaining('금액이 달라')});
    expect(openKcpPay).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('일치하면 확인한 금액을 그대로 전달한다',async()=>{
    vi.mocked(fetch).mockResolvedValue(prep());vi.mocked(openKcpPay).mockResolvedValue(null);
    expect(await startPurchase({},null,990)).toBe('cancelled');
    expect(openKcpPay).toHaveBeenCalledWith(expect.objectContaining({amount:990}));
  });
});

it('같은 명식의 기존 구매가 발견되면 주문과 결제창을 더 진행하지 않는다', async () => {
  vi.mocked(fetch).mockResolvedValue(json({error:'matching_purchase'},409));
  await expect(startPurchase({})).rejects.toMatchObject({recover:true,message:expect.stringContaining('보관함')});
  expect(openKcpPay).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('기존 구매와 일부 정보만 일치할 때는 카드창을 열지 않고 고객의 확인을 기다린다',async()=>{
  vi.mocked(fetch).mockResolvedValueOnce(json({error:'possible_purchase'},409));
  await expect(startPurchase({reportId:'example'})).rejects.toMatchObject({recover:false,message:POSSIBLE_PURCHASE});
  expect(openKcpPay).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledTimes(1);
  vi.mocked(fetch).mockResolvedValueOnce(prep());
  vi.mocked(openKcpPay).mockResolvedValueOnce(null);
  expect(await startPurchase({reportId:'example',differentSubject:true},null,990)).toBe('cancelled');
  expect(openKcpPay).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body))).toEqual({reportId:'example',differentSubject:true});
});
