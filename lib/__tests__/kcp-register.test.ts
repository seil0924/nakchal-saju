import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/payment/kcp/register/route';

// 외부 주문과 통신 없이 등록 응답 처리만 확인한다.
vi.mock('../store', () => ({ getOrder: vi.fn(async () => ({ status: 'pending', amount: 990 })) }));
const network = vi.fn<typeof fetch>();
function register() {
  return POST(new Request('https://example.invalid/api/payment/kcp/register', {
    method: 'POST', body: JSON.stringify({ paymentId: 'local-order', goodName: '시험' }),
  }));
}
beforeEach(() => {
  vi.useFakeTimers();
  network.mockReset();
  vi.stubGlobal('fetch', network);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('모바일 결제창 등록 API', () => {
  it('응답이 늦으면 카드창 등록만 중단하고 재요청하지 않는다', async () => {
    network.mockImplementationOnce((_, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('timeout')));
    }));
    const result = register();
    await vi.advanceTimersByTimeAsync(15_000);
    const response = await result;
    expect(response.status).toBe(504);
    expect(await response.json()).toEqual({ error: 'register_timeout' });
    expect(network.mock.calls[0][1]?.signal?.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(network).toHaveBeenCalledOnce();
  });
  it.each(['offline', 'failed', 'invalid'])('%s 오류 시 원문이나 등록 키를 포함하지 않는다', async reason => {
    if (reason === 'offline') network.mockRejectedValueOnce(new Error('private'));
    if (reason === 'failed') network.mockResolvedValueOnce(Response.json({ Code: '9999', approvalKey: 'private' }));
    if (reason === 'invalid') network.mockResolvedValueOnce(new Response('private'));
    const response = await register();
    expect(response.status).toBe(400);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.json()).toEqual({ error: 'register_failed' });
    expect(network).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('정상 응답에는 등록용 정보만 전달한다', async () => {
    const valid = { Code: '0000', approvalKey: 'key', PayUrl: 'https://pay.invalid/test', raw: 'private' };
    network.mockResolvedValueOnce(Response.json(valid));
    const response = await register();
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toMatchObject({ approvalKey: valid.approvalKey, PayUrl: valid.PayUrl });
    expect(data.raw).toBeUndefined();
    expect(network).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});
