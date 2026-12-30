import 'server-only';
import {passOrderIndex} from './funnel-order';
import {isTestName,isTestProfile} from './admin-test';
import { adminEnabled, supabaseAdmin } from './supabase/admin';
import { fetchAll } from './sb-page';
import { ownerConversions, aggregateFunnel, cleanJourney, FUNNEL_KIND, type FunnelRow, type Journey } from './funnel';

export async function getFunnelStats(days:7|28=7) {
  if (!adminEnabled()) return { ready: false, paidReady: false, cohorts: [], rows: aggregateFunnel([], []), first: null as string | null };
  const sb = supabaseAdmin();
  const since = new Date(Date.now() - days * 86400000).toISOString();
  let events: FunnelRow[];
  try {
    events = await fetchAll<FunnelRow>((a,b) => sb.from('page_views').select('slug,created_at').eq('kind', FUNNEL_KIND)
      .gte('created_at', since).order('id').range(a,b));
  } catch { return { ready: false, paidReady: false, cohorts: [], rows: aggregateFunnel([], []), first: null }; }
  let paidReady = true;
  const paid: Journey[] = [];
  try {
    // 결제 상태를 브라우저에서 받지 않는다. 실제 결제 원장과 저장한 여정만 연결한다.
    const payments = await fetchAll<{payment_id:string;item:string|null;report_id:string|null;user_id:string|null;buyer_name:string|null}>((a,b) =>
      sb.from('payments').select('payment_id,item,report_id,user_id,buyer_name')
      .eq('status', 'paid').gt('amount',0).gte('paid_at', since).order('payment_id').range(a,b));
    const ids = [...new Set(payments.flatMap(p=>p.report_id?[p.report_id]:[]))];
    const reports=new Map<string,Journey>();
    for (let i=0;i<ids.length;i+=200) {
      const { data, error } = await sb.from('reports').select('id,journey:input->journey,subject:input->>name').in('id', ids.slice(i,i+200));
      if (error) throw error;
      for (const record of data ?? []) {
        const j = cleanJourney(record.journey);
        if(j && !isTestName(record.subject)) reports.set(record.id,j);
      }
    }
    const users=[...new Set(payments.flatMap(p=>p.user_id?[p.user_id]:[]))];
    const staff=new Set<string>();
    for(let i=0;i<users.length;i+=200){
      const {data,error}=await sb.from('profiles').select('id,name,email,role').in('id',users.slice(i,i+200));
      if(error)throw error;
      for(const user of data??[])if(isTestProfile(user))staff.add(user.id);
    }
    const pass=passOrderIndex(events);
    for(const payment of payments){
      if(isTestName(payment.buyer_name)||staff.has(payment.user_id??''))continue;
      const j=pass(payment.payment_id) ?? (payment.item!=='복채' && payment.report_id && reports.get(payment.report_id));
      if(j)paid.push(j);
    }
  } catch { paidReady = false; }
  return { ready: true, paidReady, cohorts: ownerConversions(events,paid), rows: aggregateFunnel(events, paid), first: events.reduce<string|null>((first,r)=>!first || r.created_at < first ? r.created_at : first,null) };
}
