import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { reconcileLedger, type SettledOrder } from '../admin-ledger';
import { testIdsOf } from '../admin-test';
import { getStats, listPayments } from '../admin-data';

const mocks = vi.hoisted(() => ({ from: vi.fn(), noStore: vi.fn() }));
vi.mock('../supabase/admin', () => ({ adminEnabled: () => true, supabaseAdmin: () => ({ from: mocks.from }) }));
vi.mock('next/cache', () => ({ unstable_noStore: mocks.noStore }));

const profiles = [
  { id: 'admin', role: 'admin', email: 'ab_cd@one.kr' },
  { id: 'alt', email: 'abcd@two.kr' }, { id: 'blank' },
  { id: 'member', name: '일반 회원' },
];
const context = { owner: { r: 'admin' }, nameOf: { t: '점검용' }, operators: testIdsOf(profiles) };
const paidAt = '2026-12-29T07:45:00Z';
function paid(id: string, extra: Partial<SettledOrder> = {}): SettledOrder {
  return { payment_id: id, amount: 9900, paid_at: paidAt, created_at: paidAt, ...extra };
}
const customers = [paid('1', { user_id: 'member' }), paid('2', { user_id: 'member' }),
  paid('3'), paid('4'), paid('5'), paid('6')];
const checks = [paid('a', { user_id: 'alt' }), paid('b', { user_id: 'blank' }),
  paid('c', { report_id: 'r' }), paid('d', { report_id: 't' }), paid('e', { buyer_name: '점검용' }),
  paid('f', { created_at: '2026-10-23T14:59:59Z', buyer_name: '  ' })];

describe('누적 결제 원장', () => {
  it('동일 회원의 별도 주문과 비회원 결제는 각각 세고 점검 주문과 0원은 분리한다', () => {
    const rows = [...customers, ...checks];
    expect(reconcileLedger(rows, 12, context)).toEqual({ rows: 12, customers, testPaid: 6, zero: 0 });
    expect(reconcileLedger([...rows, paid('free', { amount: 0 })], 13, context))
      .toEqual({ rows: 13, customers, testPaid: 6, zero: 1 });
    expect(reconcileLedger([], 0, context).customers).toHaveLength(0);
  });
  it('원장의 일부만 조회되거나 중복·누락된 주문번호, 잘못된 금액은 집계하지 않는다', () => {
    expect(() => reconcileLedger(customers, 7, context)).toThrow('payment_count_mismatch');
    expect(() => reconcileLedger(customers, null, context)).toThrow('payment_count_mismatch');
    expect(() => reconcileLedger([paid('a'), paid('a')], 2, context)).toThrow('payment_count_mismatch');
    expect(() => reconcileLedger([paid('')], 1, context)).toThrow('invalid_payment');
    expect(() => reconcileLedger([paid('x', { amount: -1 })], 1, context)).toThrow('invalid_payment');
  });
  it('관리자 메뉴 진입과 서버 조회에서 이전 화면·데이터를 재사용하지 않는다', () => {
    const read = (file: string) => readFileSync('app/' + file, 'utf8');
    for (const file of ['admin/layout.tsx', 'admin/page.tsx']) {
      expect(read(file)).toContain("export const fetchCache = 'force-no-store'");
    }
    expect(read('admin/AdminSidebar.tsx')).toMatch(/<a\s[^>]*href=\{n.href\}/);
    expect(read('mypage/page.tsx')).toContain('<a href="/admin"');
  });
});

// 실제 쿼리의 상태 조건, 분할 조회, 건수 대조를 검사한다. 외부 연결은 없다.
function mockLedger(rows: SettledOrder[], delta = 0, failProfile = false) {
  mocks.from.mockImplementation((table: string) => {
    let head = false, status = '', first = 0, last = Infinity;
    const query = {
      select(_fields: string, opts?: { head: boolean }) { head = !!opts?.head; return this; },
      eq(key: string, v: string) { if (key === 'status') status = v; return this; },
      order() { return this; }, gte() { return this; }, in() { return this; },
      range(a: number, b: number) { first = a; last = b; return this; },
      limit(n: number) { last = n - 1; return this; },
      then(resolve: (v: unknown) => void) {
        if (table === 'profiles' && failProfile) return resolve({ error: 'offline' });
        const data = table === 'profiles' ? profiles : table === 'reports'
          ? [{ id: 'r', user_id: 'admin' }, { id: 't', subject: '점검용' }]
          : [...rows.map(p => ({ ...p, status: 'paid' })),
            ...['cancelled', 'failed', 'pending'].map(s => ({ ...paid(s), status: s }))]
            .filter(r => !status || status === r.status);
        resolve({ data: head ? null : data.slice(first, last + 1), error: null,
          count: data.length + (head && status === 'paid' ? delta : 0) });
      },
    };
    return query;
  });
}

describe('관리자 결제 조회', () => {
  it('5건에서 6건으로 바뀌면 즉시 반영하고 최근 주문 목록과 같은 기준으로 점검을 가린다', async () => {
    mocks.noStore.mockClear();
    const rows = [...checks, ...customers.slice(0, 5)];
    mockLedger(rows);
    expect(await getStats()).toMatchObject({ ledgerCount: 11, paid: 5, testPaid: 6, refunded: 1 });
    rows.push(customers[5]);
    expect(await getStats()).toMatchObject({ ledgerCount: 12, paid: 6, testPaid: 6, refunded: 1, subs: 1, guestPaid: 4 });
    const recent = await listPayments();
    expect(recent.filter(p => !p.test && p.status === '완료')).toHaveLength(6);
    expect(recent.filter(p => p.test)).toHaveLength(6);
    expect(mocks.noStore).toHaveBeenCalledTimes(3);
  });
  it('최근 주문 100건 및 DB 페이지 1,000건을 넘어도 모든 완료 건을 대조한다', async () => {
    mockLedger(Array.from({ length: 1001 }, (_, i) => paid(String(i))));
    expect(await getStats()).toMatchObject({ paid: 1001, ledgerCount: 1001 });
  });
  it('일시적 불일치·회원 조회 실패와 실제 결제 0건을 구분한다', async () => {
    mockLedger(customers, 1);
    expect((await getStats()).ledgerCount).toBeNull();
    mockLedger(customers, 0, true);
    expect((await getStats()).ledgerCount).toBeNull();
    mockLedger([]);
    expect((await getStats()).ledgerCount).toBe(0);
  });
});
