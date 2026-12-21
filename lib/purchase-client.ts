import { trackFunnel } from './funnel-client';
import { type Continuation, gaPurchaseStart, gaPurchaseDone, gaPurchaseClear } from './ga';
import type { Journey } from './funnel';
import { openKcpPay, KCP_CLIENT_ENABLED } from '@/app/_components/kcpPay';
import { PaymentWindowError, PURCHASE_PENDING } from './payment-status';
export { PURCHASE_PENDING } from './payment-status';

export const MATCHING_PURCHASE='같은 정보로 이미 구매한 풀이가 있어요. 이번 주문은 결제되지 않았습니다. 보관함에서 기존 풀이를 열어 주세요.';
export const POSSIBLE_PURCHASE='구매한 풀이와 정보가 비슷해요. 아직 결제되지 않았습니다. 같은 분의 같은 풀이인지 먼저 확인해 주세요.';

export class PurchaseError extends Error {
  constructor(message: string, public recover = false) { super(message); }
}

export async function requestJSON(url: string, body?: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const r = await fetch(url, { signal: controller.signal, cache: 'no-store', ...(body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
    const data = await r.json();
    return { ok: r.ok, data };
  } finally { clearTimeout(timer); }
}

// Never suggest another charge after authorization might have occurred.
export async function startPurchase(body: unknown, journey?: Journey | null, displayedPrice?: number, via?:Continuation): Promise<'confirmed' | 'cancelled' | 'redirect'> {
  trackFunnel(journey, 'payment_start');
  let mayHaveCharged = false;
  try {
    const { ok, data: prep } = await requestJSON('/api/payment/prepare', body);
    if (prep?.error === 'matching_purchase') throw new PurchaseError(MATCHING_PURCHASE,true);
    if (prep?.error === 'possible_purchase') throw new PurchaseError(POSSIBLE_PURCHASE);
    if (prep?.error === 'payment_pending') throw new PurchaseError(PURCHASE_PENDING, true);
    if (ok && prep?.unlocked===true && prep.amount===0 && displayedPrice===0) return 'confirmed';
    if (!ok || !prep.paymentId) throw new PurchaseError(prep.error === 'already_paid'
      ? '이미 구매한 항목입니다. 결제 상태 확인 또는 구매 기록 찾기로 열어주세요.'
      : prep.message || '결제를 준비하지 못했습니다. 입력 내용을 확인하고 다시 시도해주세요.', prep.error === 'already_paid');
    // A tab can stay open across a price change. Never ask the buyer to approve an unseen total.
    if (displayedPrice !== undefined && (prep.amount !== displayedPrice || !Number.isSafeInteger(displayedPrice) || displayedPrice <= 0)) {
      throw new PurchaseError('화면에 표시된 가격과 주문 금액이 달라 결제를 중단했습니다. 새로고침 후 금액을 확인해 주세요.');
    }
    if (KCP_CLIENT_ENABLED) {
      mayHaveCharged = true;
      gaPurchaseStart(prep.paymentId, prep.amount, prep.orderName ?? '낙찰사주 리포트',via);
      const auth = await openKcpPay({ paymentId: prep.paymentId, amount: prep.amount, goodName: prep.orderName ?? '낙찰사주 리포트' }).catch(error => {
        // 준비 단계에서 멈춘 경우만 다시 시도할 수 있다. 다른 예외는 기존 승인 확인 절차를 유지한다.
        if (!(error instanceof PaymentWindowError)) throw error;
        gaPurchaseClear();
        throw new PurchaseError(error.message);
      });
      if (auth === 'redirect') return 'redirect';
      if (!auth) { gaPurchaseClear(); trackFunnel(journey, 'payment_cancel'); return 'cancelled'; }
      const approval = await requestJSON('/api/payment/kcp/approve', { paymentId: prep.paymentId, ...auth });
      if (!approval.ok || !approval.data.ok) throw new PurchaseError(PURCHASE_PENDING, true);
      gaPurchaseDone(prep.paymentId);
    } else {
      const demo = await requestJSON('/api/payment/mock-confirm', { paymentId: prep.paymentId });
      if (!demo.ok || !demo.data.ok) throw new PurchaseError('결제창을 열 수 없습니다. 잠시 후 다시 시도하거나 문의해주세요.');
    }
    return 'confirmed';
  } catch (e) {
    trackFunnel(journey, (e instanceof PurchaseError ? e.recover : mayHaveCharged) ? 'payment_pending' : 'payment_error');
    if (e instanceof PurchaseError) throw e;
    throw new PurchaseError(mayHaveCharged ? PURCHASE_PENDING : '연결이 지연되어 결제를 준비하지 못했습니다. 잠시 후 다시 시도해주세요.', mayHaveCharged);
  }
}
