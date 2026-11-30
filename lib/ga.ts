// lib/ga.ts — 구글 애널리틱스에 '무엇을 했는가'를 남긴다(2026-11-30).
// 그때까지 GA 에는 page_view·scroll 같은 기본 이벤트뿐이라, 카드를 뽑았는지 리포트로 넘어갔는지 결제창을 열었는지가 하나도 안 보였다.
// 28일 동안 주요 이벤트 0, 수익 0 으로 찍힌 이유다. 태그는 GTM 으로 싣고 있어서 같은 dataLayer 에 gtag 명령을 넣는다.
// 이름·생년월일 같은 개인 정보는 보내지 않는다. 어디서(place) 무엇을(event) 했는지만 보낸다.
'use client';
import { SKIP_KEY } from './track';

type Params = Record<string, string | number | boolean | undefined>;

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
    (function gtag(..._a: unknown[]) { w.dataLayer!.push(arguments); })('event', name, { ...params, send_to: GA_ID });
  } catch { /* 계측 실패는 화면에 영향을 주지 않는다 */ }
}
