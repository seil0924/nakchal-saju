// POST /api/payment/mock-confirm — [데모 전용] 결제 완료 시뮬레이션
// 실서비스에서는 이 라우트 대신 KCP 승인(/api/payment/kcp/approve)이
// KCP 승인응답의 금액을 재검증한 뒤 confirmOrder를 호출합니다.
import { NextResponse } from 'next/server';
import { confirmOrder, getOrder, buyerKeyOfPayment } from '@/lib/store';
import { BUYER_COOKIE, BUYER_COOKIE_OPTS } from '@/lib/buyer';
import { KCP_ENABLED } from '@/lib/kcp';

export async function POST(req: Request) {
  // ★보안: 운영 환경 또는 KCP 실결제 구성 시 데모 언락 전면 차단(무결제 언락 방지)
  if (process.env.NODE_ENV === 'production' || KCP_ENABLED) {
    return NextResponse.json({ error: 'not_available' }, { status: 403 });
  }
  const { paymentId } = await req.json();
  const order = await getOrder(paymentId);
  if (!order) return NextResponse.json({ error: 'order_not_found' }, { status: 400 });
  // 데모에서는 저장된 주문 금액으로 승인 결과를 재현한다.
  const o = await confirmOrder(paymentId, order.amount);
  if (!o) return NextResponse.json({ error: 'confirm_failed' }, { status: 400 });
  const res = NextResponse.json({ ok: true, reportId: o.reportId, level: o.level });
  const bk = await buyerKeyOfPayment(paymentId);   // 운영 결제와 같게, 산 사람 열쇠를 이 브라우저에
  if (bk) res.cookies.set(BUYER_COOKIE, bk, { ...BUYER_COOKIE_OPTS, secure: false });
  return res;
}
