import { payerOf, type PayRow } from './admin-format';
import { isNamelessSetupOrder, isTestName } from './admin-test';

type Order = PayRow & {
  buyer_name?: string | null;
  paid_at?: string | null;
};
export type SettledOrder = Order & { payment_id: string; amount: number };
export type LedgerContext = {
  owner: Record<string, string | null>;
  nameOf: Record<string, string | undefined>;
  operators: Set<string>;
};

// 주문 목록과 누적 통계에서 같은 사람과 같은 날짜 기준으로 점검 결제를 가린다.
export function isOperatorOrder(p: Order, context: LedgerContext) {
  const who = payerOf(p, context.owner);
  const subject = p.report_id ? context.nameOf[p.report_id]?.trim() : '';
  return (!!who && context.operators.has(who)) || isTestName(p.buyer_name) || isTestName(subject)
    || isNamelessSetupOrder(p, !!(who || p.buyer_name?.trim() || subject));
}

// payments에서 status=paid로 조회한 전 행을 독립적으로 센 DB 건수와 대조한다.
// 0원 열람은 주문 내역에 보존하되 결제 건수에는 포함하지 않는다.
export function reconcileLedger(rows: SettledOrder[], expected: number | null, context: LedgerContext) {
  if (expected === null || rows.length !== expected || new Set(rows.map(p => p.payment_id)).size !== expected) {
    throw new Error('payment_count_mismatch');
  }
  let zero = 0, testPaid = 0;
  const customers: SettledOrder[] = [];
  for (const p of rows) {
    if (!p.payment_id || !Number.isSafeInteger(p.amount) || p.amount < 0) throw new Error('invalid_payment');
    if (p.amount === 0) zero++;
    else if (isOperatorOrder(p, context)) testPaid++;
    else customers.push(p);
  }
  return { rows: expected, zero, testPaid, customers };
}
