import 'server-only';
import {passOrderIndex} from './funnel-order';
import {readFunnelOrders} from './admin-owner-comparison';
import { adminEnabled, supabaseAdmin } from './supabase/admin';
import { fetchAll } from './sb-page';
import { ownerConversions, aggregateFunnel, decodeEvent, FUNNEL_KIND, type FunnelRow, type Journey } from './funnel';

export async function readFunnelEvents(days:7|28,now:number){
  if(!adminEnabled())return null;
  try{
    const db=supabaseAdmin();
    const since=new Date(now-days*86400000).toISOString();
    const events=await fetchAll<FunnelRow>((a,b)=>db.from('page_views').select('slug,created_at')
      .eq('kind',FUNNEL_KIND).gte('created_at',since).order('id').range(a,b));
    return events.length<200000?events:null;
  }catch{return null;}
}

export async function getFunnelStats(days:7|28=7,now=Date.now(),source=readFunnelEvents(days,now)) {
  if (!adminEnabled()) return { ready: false, paidReady: false, cohorts: [], rows: aggregateFunnel([], []), first: null as string | null };
  const sb = supabaseAdmin();
  const since = new Date(now - days * 86400000).toISOString();
  let events=await source;
  if(!events)return {ready:false,paidReady:false,cohorts:[],rows:aggregateFunnel([],[]),first:null};
  let paidReady = true;
  const paid: Journey[] = [];
  try {
    // 결제 상태를 브라우저에서 받지 않는다. 실제 결제 원장과 저장한 여정만 연결한다.
    const orders=await readFunnelOrders(sb,since);
    const pass=passOrderIndex(events);
    const tests=new Set<string>();
    for(const order of orders){
      const j=pass(order.payment_id) ?? order.journey;
      if(!j)continue;
      if(order.test){tests.add(j.id);continue;}
      if(order.status==='paid' && order.amount>0 && order.paid_at && Date.parse(order.paid_at)>=Date.parse(since))paid.push(j);
    }
    // 점검 주문은 완료 수뿐 아니라 앞서 관찰한 무료·예시·주문 단계에서도 제외한다.
    events=events.filter(r=>!tests.has(decodeEvent(r.slug)?.journey.id??''));
  } catch { paidReady = false; }
  return { ready: true, paidReady, cohorts: ownerConversions(events,paid), rows: aggregateFunnel(events, paid), first: events.reduce<string|null>((first,r)=>!first || r.created_at < first ? r.created_at : first,null) };
}
