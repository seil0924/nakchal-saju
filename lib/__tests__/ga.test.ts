import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

function storage() { const v = new Map<string, string>(); return { getItem: (k: string) => v.get(k) ?? null, setItem: (k: string, x: string) => void v.set(k, x), removeItem: (k: string) => void v.delete(k) }; }
let layer: any[];
beforeEach(() => {
  vi.resetModules(); layer = [];
  vi.stubGlobal('window', { dataLayer: layer, location: { hostname: 'nakchalsaju.com', search: '' } });
  vi.stubGlobal('document', { referrer: 'https://chatgpt.com/' });
  vi.stubGlobal('sessionStorage', storage());
  vi.stubGlobal('localStorage', storage());
});
afterEach(() => vi.unstubAllGlobals());
const events = () => layer.map(a => [a[1], a[2]]);

describe('GA 이벤트', () => {
  it('받는 곳(send_to)을 적어 보낸다', async () => {
    const { gaEvent } = await import('../ga');
    gaEvent('card_generate', { place: 'home' });
    expect(events()).toEqual([['card_generate', { place: 'home', traffic_source: 'chatgpt', send_to: 'G-F4LMTCDCRX' }]]);
  });
  it('다음 화면에서도 첫 AI 유입원을 유지하고 원문 URL은 보내지 않는다', async () => {
    const { gaEvent } = await import('../ga');
    gaEvent('card_generate');
    (document as any).referrer = 'https://nakchalsaju.com/';
    gaEvent('view_item');
    expect(events().map(e => e[1].traffic_source)).toEqual(['chatgpt', 'chatgpt']);
    expect(JSON.stringify(events())).not.toContain('https://');
  });
  it('운영자 기기와 개발 화면에서는 보내지 않는다', async () => {
    const { gaEvent } = await import('../ga');
    localStorage.setItem('nv:skip', '1'); gaEvent('card_generate'); expect(layer).toHaveLength(0);
    localStorage.removeItem('nv:skip'); (window as any).location.hostname = 'localhost'; gaEvent('card_generate'); expect(layer).toHaveLength(0);
  });
  it('결제 완료는 적어 둔 주문으로 한 번만 보낸다', async () => {
    const { gaPurchaseStart, gaPurchaseDone } = await import('../ga');
    gaPurchaseDone(); expect(layer).toHaveLength(0);                       // 적어 둔 주문이 없으면 안 보낸다
    gaPurchaseStart('pay_abc123', 990, '대표 사주');
    gaPurchaseDone('pay_other'); expect(layer).toHaveLength(0);            // 다른 주문번호
    gaPurchaseDone('pay_abc123'); gaPurchaseDone('pay_abc123'); gaPurchaseDone();
    expect(events()).toHaveLength(1);
    expect(events()[0][0]).toBe('purchase');
    expect(events()[0][1]).toMatchObject({ transaction_id: 'pay_abc123', value: 990, currency: 'KRW' });
  });
  it('결제창을 닫으면 적어 둔 주문을 지운다', async () => {
    const { gaPurchaseStart, gaPurchaseClear, gaPurchaseDone } = await import('../ga');
    gaPurchaseStart('pay_abc123', 990, '대표 사주'); gaPurchaseClear(); gaPurchaseDone();
    expect(layer).toHaveLength(0);
  });
});

it('후속 구매는 두 상품명만 연결하고 주문에 붙은 원본 정보는 남기지 않는다',async()=>{
  const {gaPurchaseStart,gaPurchaseDone}=await import('../ga');
  const via = {source_product:'daepyo',next_product:'calendar',birth:'가상 출생일',reportId:'원본주소',name:'구매자'} as const;
  gaPurchaseStart('purchase_2',990,'캘린더',via);
  expect(localStorage.getItem('nv:ga:pay')).not.toMatch(/출생일|원본주소|구매자/);
  gaPurchaseDone('purchase_2');
  gaPurchaseDone('purchase_2');
  expect(events()).toHaveLength(1);
  expect(events()[0][1]).toMatchObject({source_product:'daepyo',next_product:'calendar',value:990});
  expect(JSON.stringify(events())).not.toMatch(/출생일|원본주소|구매자/);
});
