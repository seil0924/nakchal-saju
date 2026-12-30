import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// 모든 통신과 DOM을 대체한다. 스크립트를 실행하거나 실제 폼을 제출하지 않는다.
vi.mock('../funnel-client', () => ({ trackFunnel: vi.fn() }));
vi.mock('../ga', () => ({ gaPurchaseStart: vi.fn(), gaPurchaseClear: vi.fn(), gaPurchaseDone: vi.fn() }));
const network = vi.fn<typeof fetch>();
const submit = vi.fn();
const execute = vi.fn();
const scripts: HTMLScriptElement[] = [];
const prepared = () => Response.json({ paymentId: 'local-order', amount: 990, orderName: '예시' });
const registered = () => Response.json({ approvalKey: 'local-key', PayUrl: 'https://example.invalid/test' });
const pc = () => vi.stubGlobal('navigator', { userAgent: 'Desktop' });
const mobile = () => vi.stubGlobal('navigator', { userAgent: 'Mobile' });
let preload: typeof import('../../app/_components/kcpPay').preloadKcp;
let purchase: typeof import('../purchase-client').startPurchase;
let clear: typeof import('../ga').gaPurchaseClear;
beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.clearAllMocks();
  network.mockReset();
  scripts.length = 0;
  vi.stubEnv('NEXT_PUBLIC_KCP_SITE_CD', 'LOCAL');
  vi.stubGlobal('fetch', network);
  vi.stubGlobal('location', { origin: 'https://example.invalid' });
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', {
    createElement: () => ({ setAttribute: vi.fn(), appendChild: vi.fn(), remove: vi.fn(), style: {}, submit }),
    head: { appendChild: (script: HTMLScriptElement) => scripts.push(script) },
    body: { appendChild: vi.fn() },
  });
  pc();
  preload = (await import('../../app/_components/kcpPay')).preloadKcp;
  purchase = (await import('../purchase-client')).startPurchase;
  clear = (await import('../ga')).gaPurchaseClear;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('PC 카드 결제창을 열기 전의 오류', () => {
  it('미리 읽기에 실패한 뒤 처음 누른 주문에서도 스크립트를 새로 불러온다', async () => {
    preload();
    scripts[0].onerror!('offline');
    await vi.advanceTimersByTimeAsync(30_000);
    expect(scripts[0].remove).toHaveBeenCalledOnce();
    expect(network).not.toHaveBeenCalled();
    expect(scripts).toHaveLength(1);
    network.mockResolvedValueOnce(prepared());
    const result = purchase({});
    await vi.advanceTimersByTimeAsync(0);
    expect(scripts).toHaveLength(2);
    execute.mockImplementationOnce(() => (window as any).m_Cancelpayment());
    (window as any).KCP_Pay_Execute_Web = execute;
    scripts[1].onload!(new Event('load'));
    expect(await result).toBe('cancelled');
    expect((await import('../funnel-client')).trackFunnel).toHaveBeenCalledWith(undefined,'card_window');
    expect(execute).toHaveBeenCalledOnce();
    expect(network).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();
  });
  it.each(['error','missing','timeout'])('%s 후 스크립트를 정리하고 직접 다시 누른 경우에만 새로 연다', async reason => {
    preload(); preload();
    network.mockResolvedValueOnce(prepared());
    const first = expect(purchase({})).rejects.toMatchObject({
      recover: false, message: expect.stringContaining('승인을 요청하지 않았습니다'),
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(scripts).toHaveLength(1);
    if (reason === 'error') scripts[0].onerror!('offline');
    if (reason === 'missing') scripts[0].onload!(new Event('load'));
    await vi.advanceTimersByTimeAsync(30_000);
    await first;
    expect((await import('../funnel-client')).trackFunnel).not.toHaveBeenCalledWith(undefined,'card_window');
    expect(scripts[0].remove).toHaveBeenCalledOnce();
    expect(scripts[0].onload).toBeNull();
    expect(scripts).toHaveLength(1);
    expect(network).toHaveBeenCalledTimes(1);
    expect(submit).not.toHaveBeenCalled();
    expect(clear).toHaveBeenCalledOnce();

    network.mockResolvedValueOnce(prepared());
    const second = purchase({});
    await vi.advanceTimersByTimeAsync(0);
    expect(scripts).toHaveLength(2);
    execute.mockImplementationOnce(() => (window as any).m_Cancelpayment());
    (window as any).KCP_Pay_Execute_Web = execute;
    scripts[1].onload!(new Event('load'));
    expect(await second).toBe('cancelled');
    expect(execute).toHaveBeenCalledOnce();
    expect(network).toHaveBeenCalledTimes(2);
    expect(submit).not.toHaveBeenCalled();
  });
});

describe('모바일 거래 등록은 카드 승인 전 단계다', () => {
  it('기한이 지난 성공 응답으로 이동하지 않고 새로 요청한 경우에만 한 번 이동한다', async () => {
    mobile();
    let finish!: (response: Response) => void;
    network.mockResolvedValueOnce(prepared()).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const first = expect(purchase({})).rejects.toMatchObject({
      recover: false, message: expect.stringContaining('준비가 길어져'),
    });
    await vi.advanceTimersByTimeAsync(20_000);
    await first;
    expect(network.mock.calls[1][1]?.signal?.aborted).toBe(true);
    finish(registered());
    await vi.advanceTimersByTimeAsync(60_000);
    expect(network).toHaveBeenCalledTimes(2);
    expect(submit).not.toHaveBeenCalled();
    expect(clear).toHaveBeenCalledOnce();
    network.mockResolvedValueOnce(prepared()).mockResolvedValueOnce(registered());
    expect(await purchase({})).toBe('redirect');
    expect((await import('../funnel-client')).trackFunnel).toHaveBeenCalledWith(undefined,'card_window');
    expect(submit).toHaveBeenCalledOnce();
    expect(network.mock.calls.map(([url]) => url)).toEqual([
      '/api/payment/prepare', '/api/payment/kcp/register',
      '/api/payment/prepare', '/api/payment/kcp/register',
    ]);
    expect(vi.getTimerCount()).toBe(0);
  });
  it.each(['invalid','missing','offline','timeout'])('%s 는 취소나 승인 확인으로 오인하지 않는다', async reason => {
    mobile();
    network.mockResolvedValueOnce(prepared());
    if (reason === 'offline') network.mockRejectedValueOnce(new Error('offline'));
    if (reason === 'invalid') network.mockResolvedValueOnce(new Response('unavailable', { status: 502 }));
    if (reason === 'missing') network.mockResolvedValueOnce(Response.json({ approvalKey: 'key' }));
    if (reason === 'timeout') network.mockResolvedValueOnce(Response.json({ error: 'register_timeout' }, { status: 504 }));
    await expect(purchase({})).rejects.toMatchObject({
      recover: false, message: expect.stringContaining('승인을 요청하지 않았습니다'),
    });
    expect(clear).toHaveBeenCalledOnce();
    expect(submit).not.toHaveBeenCalled();
    expect((await import('../funnel-client')).trackFunnel).not.toHaveBeenCalledWith(undefined,'card_window');
    expect(network).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('이미 닫힌 주문에는 결제 재시도를 안내하지 않는다', async () => {
    mobile();
    network.mockResolvedValueOnce(prepared()).mockResolvedValueOnce(Response.json({ error: 'order_closed' }, { status: 409 }));
    await expect(purchase({})).rejects.toMatchObject({ recover: true, message: expect.stringContaining('다시 결제하지 말고') });
    expect(clear).not.toHaveBeenCalled();
    expect(submit).not.toHaveBeenCalled();
    expect(network).toHaveBeenCalledTimes(2);
  });
});
