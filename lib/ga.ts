// lib/ga.ts — 구글 애널리틱스에 '무엇을 했는가'를 남긴다(2026-11-30).
// 그때까지 GA 에는 page_view·scroll 같은 기본 이벤트뿐이라, 카드를 뽑았는지 리포트로 넘어갔는지 결제창을 열었는지가 하나도 안 보였다.
// 28일 동안 주요 이벤트 0, 수익 0 으로 찍힌 이유다. 태그는 GTM 으로 싣고 있어서 같은 dataLayer 에 gtag 명령을 넣는다.
// 이름·생년월일 같은 개인 정보는 보내지 않는다. 어디서(place) 무엇을(event) 했는지만 보낸다.
'use client';
import {isCatKey, type CatKey} from './report-categories';
import { SKIP_KEY, visitSrc } from './track';

type Params = Record<string, unknown>;

// GA4 측정 ID(공개 값). 태그를 GTM 이 싣기 때문에 gtag('config') 가 불린 적이 없어서, 받는 곳을 적지 않은 이벤트는 아무 데도 안 간다.
// 처음엔 send_to 없이 넣었다가 dataLayer 에만 쌓이고 전송이 0건이었다(2026-11-30 네트워크로 확인).
const GA_ID = 'G-F4LMTCDCRX';

export function gaEvent(name: string, params: Params = {}) {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(SKIP_KEY)) return;   // 운영자 기기는 세지 않는다
  } catch { /* 저장소가 막혀도 보낸다 */ }
  try {
    const host = window.location?.hostname ?? '';
    if (host === 'localhost' || host === '127.0.0.1') return;   // 개발 화면에서 누른 것은 보내지 않는다
    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer || [];
    // gtag 는 배열이 아니라 arguments 객체를 넣어야 알아듣는다.
    (function gtag(..._a: unknown[]) { w.dataLayer!.push(arguments); })('event', name, { ...params, traffic_source: visitSrc(), send_to: GA_ID });
  } catch { /* 계측 실패는 화면에 영향을 주지 않는다 */ }
}

// ── 결제 완료(purchase) ──
// GA 에는 purchase 가 주요 이벤트로 잡혀 있었는데 사이트가 한 번도 보낸 적이 없어 28일 수익이 0원으로 찍혔다(2026-11-30).
// 휴대폰 결제는 카드사 화면으로 넘어갔다가 ?paid=1 로 돌아온다. 그래서 결제창을 열 때 주문을 적어 두고, 승인되거나 돌아온 자리에서 보낸다.
// 주문번호(transaction_id)가 같으면 GA 가 한 번만 센다. 여기서도 보낸 뒤 바로 지워 두 번 보내지 않는다.
const PAY_KEY = 'nv:ga:pay';

export type Continuation={source_product:CatKey;next_product:CatKey};
function continuation(value?:Continuation) {
  // 승인 후에도 두 상품 종류만 연결한다. 원 리포트의 주소나 ID는 전송하지 않는다.
  if (!value || !isCatKey(value.source_product) || !isCatKey(value.next_product)) return;
  return {source_product:value.source_product,next_product:value.next_product};
}
export function gaPurchaseStart(id: string, amount: number, name: string, via?:Continuation) {
  try { localStorage.setItem(PAY_KEY, JSON.stringify({ id, amount, name, at: Date.now(), via:continuation(via) })); } catch { /* 저장이 막히면 이번 결제는 GA 에 안 남는다 */ }
}

export function gaPurchaseClear() {
  try { localStorage.removeItem(PAY_KEY); } catch { /* 없음 */ }
}

export function gaPurchaseDone(id?: string) {
  try {
    const p = JSON.parse(localStorage.getItem(PAY_KEY) || 'null');
    if (!p || typeof p.id !== 'string' || (id && p.id !== id)) return;
    localStorage.removeItem(PAY_KEY);
    if (Date.now() - Number(p.at) > 30 * 60 * 1000) return;   // 30분 넘은 주문은 끝내지 않고 떠난 결제일 수 있다
    gaEvent('purchase', { ...continuation(p.via), transaction_id: p.id, value: Number(p.amount) || 0, currency: 'KRW', items: [{ item_name: String(p.name || '낙찰사주 리포트'), price: Number(p.amount) || 0, quantity: 1 }] });
  } catch { /* 계측 실패는 결제 흐름에 영향을 주지 않는다 */ }
}
