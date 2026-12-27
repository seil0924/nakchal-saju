import 'server-only';
import { createHash } from 'node:crypto';
import { adminEnabled, supabaseAdmin } from './supabase/admin';
import { cleanJourney, decodeEvent, encodeEvent, FUNNEL_KIND, type FunnelRow, type Journey } from './funnel';

// 이용권과 복채에는 report_id가 없다. 서버가 발급한 주문의 지문만 남기고
// 브라우저에서 이 연결이나 승인 이벤트를 쓰는 경로는 열지 않는다.
const fingerprint=(paymentId:string)=>createHash('sha256').update(paymentId).digest('hex').slice(0,32);
export function orderLink(paymentId:string, journey:Journey) {
  return 'order.'+fingerprint(paymentId)+'.'+encodeEvent(journey,'payment_start');
}
export async function linkPassOrder(paymentId:string,cat:string,raw:unknown) {
  try {
    const j=cleanJourney(raw);
    if(!j || j.cat!==cat || !adminEnabled()) return;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),500);
    try {
      await supabaseAdmin().from('page_views').insert({kind:FUNNEL_KIND,slug:orderLink(paymentId,j)}).abortSignal(controller.signal);
    } finally {clearTimeout(timer);}
  } catch { /* 계측 오류로 주문을 막지 않는다. */ }
}
export function passOrderIndex(rows:FunnelRow[]) {
  const links=new Map<string,Journey>();
  for(const {slug} of rows) {
    if(!slug?.startsWith('order.'))continue;
    const [,key,...event]=slug.split('.');
    const parsed=decodeEvent(event.join('.'));
    if(parsed?.event==='payment_start')links.set(key,parsed.journey);
  }
  return (paymentId:string)=>links.get(fingerprint(paymentId));
}
