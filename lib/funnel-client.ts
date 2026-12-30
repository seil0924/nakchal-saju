'use client';
import { cleanJourney, PRODUCTS, encodeEvent, type Journey, type FunnelEvent } from './funnel';
import { skipTraffic } from './track';
import { isClick } from './blog-events';
import { recordAction, OPT_OUT } from './visit-client';
import { gaEvent } from './ga';
const sent = new Set<string>();
export function newJourney(source: Journey['source'], cat: string, ownerStage?:Journey['ownerStage']): Journey | null {
  if (typeof window === 'undefined' || !PRODUCTS.includes(cat)) return null;
  // 분석이 지원되지 않는 브라우저에서도 주문 자체는 계속할 수 있다.
  try {
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
    return { id, edition:2, source, cat, ...(cat==='daepyo' && ownerStage && {ownerStage}) };
  } catch { return null; }
}
export function trackFunnel(j: Journey | null | undefined, event: FunnelEvent, admin = false) {
  if (!j || admin || typeof window === 'undefined' || skipTraffic()) return;
  j=cleanJourney(j);
  if(!j || (typeof navigator!=='undefined' && (navigator.doNotTrack==='1' || (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl)))return;
  try {if(localStorage.getItem(OPT_OUT))return;}catch { /* 저장소 미지원 */ }
  const owner = j.source==='home' && j.cat==='daepyo' ? {reading:j.id,stage:j.ownerStage} : undefined;
  if (isClick(event)) recordAction(event,owner);
  const key = encodeEvent(j, event);
  try { if (sessionStorage.getItem('nf:' + key)) return; } catch { /* 메모리 중복 방지 유지 */ }
  if (sent.has(key)) return;
  if (!isClick(event)) recordAction(event,owner);
  sent.add(key);
  gaEvent('funnel_' + event, { source: j.source, cat: j.cat });
  void fetch('/api/funnel', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ journey: j, event }), keepalive: true, referrerPolicy:'no-referrer', credentials:'omit' }).then(r => {
      if (!r.ok) { sent.delete(key); return; }
      try { sessionStorage.setItem('nf:' + key, '1'); } catch { /* optional */ }
    }).catch(() => sent.delete(key));
}

// 리포트가 없는 이용권은 카드사로 떠난 탭에만 여정을 남긴다.
// 돌아온 쿼리는 안내용이고, 열람 기록은 서버에서 이용권을 확인한 뒤에만 남긴다.
export function trackPassReturn(cat:string,event:FunnelEvent) {
  try {
    const key='nf:return:'+cat;
    const j=cleanJourney(JSON.parse(sessionStorage.getItem(key)||'null'));
    if(j?.cat===cat){
      trackFunnel(j,event);
      if(event!=='payment_pending')sessionStorage.removeItem(key);
    }
  } catch { /* 저장소 차단 시 생략 */ }
}
