import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as prepare } from '@/app/api/payment/prepare/route';
import { POST as top } from '@/app/api/myeongdang/top/route';
import { forVisit } from '../lucky-calendar';
import { places } from '../lucky-places';
import { yearSelection, topThree } from '../lucky-top';
import { balance } from '../lucky-visit';
import { chartFromInput } from '../preview';
import { wishes } from '../lucky-guides';
import { requireUser, isAdmin } from '../supabase/server';
import { buyerKey } from '../buyer';
import { payReturnDest } from '../pay-return';
import { payItemName } from '../admin-format';
import { PRICE_MYEONGDANG_TOP } from '../constants';
import { confirmOrder, failOrder, hasTop1Pass, hasBaljuPass, paymentBlock, TOP1_PASS_BUYER_KEY, TOP1_PASS_KEY, BALJU_PASS_BUYER_KEY, top1BirthTag } from '../store';

vi.mock('../supabase/server', () => ({
  requireUser: vi.fn(async () => null), isAdmin: vi.fn(async () => false), authEnabled: () => true,
}));

const origin = 'https://test.invalid';
const birth = { birth: '1980-08-04', cal: 'solar', leap: false };
const ask = (body: unknown) => top(new Request(origin + '/api/myeongdang/top', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
const order = (buyer: object) => prepare(new Request(origin + '/api/payment/prepare', { method: 'POST', body: JSON.stringify({ sku: 'myeongdangTop', agree: true, birth: '1980-08-04', cal: 'solar', leap: false, ...buyer }) }));
const TAG = top1BirthTag('1980-08-04', 'solar', false);

beforeEach(() => { vi.mocked(requireUser).mockResolvedValue(null as any); vi.mocked(isAdmin).mockResolvedValue(false); });

describe('yearSelection', () => {
  const yearDays=(branch:number,el:number)=>yearSelection(2027,forVisit({
    branch,first:el,tied:[el],counts:[0,1,2,3,4].map(i=>i===el?0:2),
  },places[0],'가족운',el)).days;
  it('열두 달에서 달마다 하루씩, 날짜순으로 고른다', () => {
    const days = yearDays(0, 1);
    expect(days).toHaveLength(12);
    days.forEach((d, i) => expect(d.ymd.slice(0, 7)).toBe('2027-' + String(i + 1).padStart(2, '0')));
    expect(days.every(d => d.ganji.length === 2 && d.reason)).toBe(true);
  });
  it('소원과 풍경도 반영하면서 보완할 오행이 있거나 이를 돕는 날을 우선한다', () => {
    for (let el = 0; el < 5; el++) expect(yearDays(3, el).filter(d => !d.reason.includes('충이 없어요')).length).toBeGreaterThanOrEqual(10);
  });
});

describe('topThree 순서', () => {
  it('1위는 2위와 3위보다 등급이 낮지 않다', () => {
    const order = 'SABL';
    for (let y = 1950; y < 2010; y += 2) for (const md of ['-01-20', '-04-09', '-08-04', '-10-30']) for (const w of wishes) {
      const t = topThree(balance(chartFromInput(y + md, null, 'solar', false)!), w);
      expect(t).toHaveLength(3);
      expect(order.indexOf(t[0].grade)).toBeLessThanOrEqual(order.indexOf(t[1].grade));
      expect(order.indexOf(t[1].grade)).toBeLessThanOrEqual(order.indexOf(t[2].grade));
    }
  });
});

describe('POST /api/myeongdang/top', () => {
  it('열람권이 없으면 1위의 이름을 싣지 않고 2위와 3위만 준다', async () => {
    const res = await ask({ ...birth, wish: '재물운' });
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    const data = await res.json();
    const reading = balance(chartFromInput(birth.birth, null, 'solar', false)!);
    const [first, second, third] = topThree(reading, '재물운');
    expect(data.open).toBe(false);
    expect(data.first).toBeUndefined();
    expect(data.tease.selection.months).toBe(12);
    expect(data.tease.background).toBeTruthy();
    expect(data.tease.reason).toBeTruthy();
    expect(JSON.stringify(data)).not.toMatch(/https:|2027-\d\d-\d\d|onsite|source/);
    expect(data.rest.map((p: any) => p.name)).toEqual([second.name, third.name]);
    expect(data.price).toBe(PRICE_MYEONGDANG_TOP);
    expect(JSON.stringify(data)).not.toContain(first.name);
    expect(JSON.stringify(data)).not.toContain(first.area);
  });

  it('입력이 잘못되면 순위를 계산하지 않는다', async () => {
    for (const body of ['{', { ...birth }, { ...birth, wish: '없는소원' }, { birth: '19800804', wish: '재물운' }, { birth: '2999-01-01', wish: '재물운' }, { ...birth, wish: '재물운', time: '25:00' }]) {
      const res = await ask(body);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe('bad_input');
    }
  });

  it('회원이 열람권을 사면 1위와 2027년 방문일이 함께 열린다', async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: 'top-member' } as any);
    const { paymentId, amount, orderName } = await (await order({ buyerName: '명당회원', buyerPhone: '01011112222' })).json();
    expect(amount).toBe(PRICE_MYEONGDANG_TOP);
    expect(orderName).toContain('개운 명당 1위');
    expect((await (await ask({ ...birth, wish: '합격운' })).json()).open).toBe(false);
    await confirmOrder(paymentId, amount);
    expect(await hasTop1Pass('top-member', null, TAG)).toBe(true);
    expect(await hasBaljuPass('top-member')).toBe(false);
    for (const wish of ['합격운', '재물운']) {
      const data = await (await ask({ ...birth, wish, time: '07:30', city: '서울' })).json();
      expect(data.open).toBe(true);
      expect(data.first.days).toHaveLength(12);
      const r=balance(chartFromInput(birth.birth,'07:30','solar',false,'서울')!);
      const [first]=topThree(r,wish as typeof wishes[number]);
      expect(data.first.days).toEqual(yearSelection(2027,forVisit(r,first,wish as typeof wishes[number],first.primary)).days);
      expect(data.first.onsite).toBeTruthy();
      expect(data.first.source).toMatch(/^https:/);
      expect(data.rest.some((p: any) => p.name === data.first.name)).toBe(false);
    }
    expect(await (await order({ buyerName: '명당회원', buyerPhone: '01011112222' })).json()).toEqual({ error: 'already_paid' });
    // 열람권은 사주 한 명분이다. 생년월일을 바꾸면 1위가 다시 잠기고, 새로 결제할 수 있다.
    const other = await (await ask({ birth: '1975-03-02', wish: '재물운' })).json();
    expect(other.open).toBe(false);
    expect(other.first).toBeUndefined();
    expect((await (await order({ buyerName: '명당회원', buyerPhone: '01011112222', birth: '1975-03-02' })).json()).amount).toBe(PRICE_MYEONGDANG_TOP);
    expect((await order({ buyerName: '명당회원', buyerPhone: '01011112222', birth: '1980-13-40' })).status).toBe(400);
  });

  it('관리자는 결제 없이 열리고 그 사실이 응답에 실린다', async () => {
    vi.mocked(isAdmin).mockResolvedValue(true);
    const data = await (await ask({ ...birth, cal: 'lunar', wish: '가족운' })).json();
    expect(data).toMatchObject({ open: true, admin: true });
  });

  it('권한 확인이 실패하면 잠긴 채로 사유를 알린다', async () => {
    vi.mocked(isAdmin).mockRejectedValue(new Error('down'));
    const res = await ask({ ...birth, wish: '재물운' });
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe('check_failed');
  });
});

describe('개운 명당 1위 열람권 결제', () => {
  it('비회원 열람권은 구매자 열쇠에 붙고, 보류 주문은 같은 이용권 안에서만 막는다', async () => {
    const buyer = { buyerName: '명당손님', buyerPhone: '01033334444' };
    const key = buyerKey(buyer.buyerName, buyer.buyerPhone);
    const { paymentId, amount } = await (await order(buyer)).json();
    await failOrder(paymentId, 'approve_unknown:timeout');
    expect(await (await order(buyer)).json()).toEqual({ error: 'payment_pending' });
    // 명당 열람권의 보류가 발주처 패스 결제를 막지 않는다.
    expect(await paymentBlock({ passKey: BALJU_PASS_BUYER_KEY(key), buyerKey: key })).toBeNull();
    await confirmOrder(paymentId, amount);
    expect(await hasTop1Pass(null, key, TAG)).toBe(true);
    expect(await hasTop1Pass(null, key, top1BirthTag('1980-08-05', 'solar', false))).toBe(false);
    expect(await (await order(buyer)).json()).toEqual({ error: 'already_paid' });
    expect(TOP1_PASS_BUYER_KEY(key, TAG)).not.toBe(TOP1_PASS_KEY(key, TAG));
    expect(TOP1_PASS_BUYER_KEY(key, TAG)).not.toContain('1980');
  });

  it('구매자 정보가 없으면 주문을 만들지 않는다', async () => {
    expect((await order({ buyerName: '', buyerPhone: '01033334444' })).status).toBe(400);
  });

  it('결제 뒤에는 명당 화면으로 돌아오고 관리자 화면에 상품 이름이 보인다', () => {
    expect(payReturnDest(origin, true, 'pass:top1:b:abc')).toBe(origin + '/myeongdang');
    expect(payReturnDest(origin, false, 'pass:top1:b:abc')).toBe(origin + '/myeongdang');
    expect(payReturnDest(origin, true, 'pass:balju:b:abc')).toBe(origin + '/thanks');
    expect(payItemName({ pass_key: 'pass:top1:b:abc' })).toBe('개운 명당 1위 열람권');
    expect(payItemName({ pass_key: 'pass:balju:b:abc' })).toBe('발주처 프리미엄 패스');
  });
});
