import 'server-only';
import {unstable_noStore as noStore} from 'next/cache';
import {adminEnabled,supabaseAdmin} from './supabase/admin';
import {cleanJourney, type Journey, type FunnelRow} from './funnel';
import {testIdsOf} from './admin-test';
import {isOperatorOrder} from './admin-ledger';
import {fetchAll} from './sb-page';
import {VISIT_KIND, LIFE, IDLE} from './visit';
import {comparisonWindow, comparePaths, MEASURED_FROM, ownerPaths, type Period, type ComparisonOrder} from './owner-comparison';

type DB=ReturnType<typeof supabaseAdmin>;
type Payment = Omit<ComparisonOrder,'test'|'journey'> & {
  buyer_name:string|null; pass_key:string|null; report_id:string|null; item:string|null; user_id:string|null; created_at:string;
};

// 대기·실패·취소까지 읽어 점검 주문이 연결된 무료 방문도 양쪽 분모에서 제거한다.
export async function readFunnelOrders(db:DB, since:string, until?:string) {
  const rows = await fetchAll<Payment>((a,b)=>{
    const query=db.from('payments')
      .select('payment_id,status,amount,created_at,paid_at,report_id,user_id,pass_key,buyer_name,item')
      .order('payment_id');
    // 첫 방문은 기간 안에 만든 주문만, 일반 상품 통계는 기간 안에 뒤늦게 승인된 주문도 읽는다.
    const filtered=until ? query.gte('created_at',since).lt('created_at',until)
      : query.or('created_at.gte.'+since+',paid_at.gte.'+since);
    return filtered.range(a,b);
  });
  if (!rows.length) return [];
  if (rows.length>=200000) throw Error('order_range');
  const owner: Record<string,string|null>={}, nameOf:Record<string,string>={};
  const journeys = new Map<string,Journey>();
  const ids = Array.from(new Set(rows.flatMap(r=>r.report_id?[r.report_id]:[])));
  for(let i=0;i<ids.length;i+=100){
    const {data,error}=await db.from('reports').select('id,user_id,subject:input->>name,journey:input->journey').in('id',ids.slice(i,i+100));
    if(error)throw error;
    for(const r of data??[]){
      owner[r.id]=r.user_id;
      if(typeof r.subject==='string')nameOf[r.id]=r.subject;
      const j=cleanJourney(r.journey);
      if(j)journeys.set(r.id,j);
    }
  }
  const profiles=await fetchAll<{id:string;role:string;name:string;email:string}>((a,b)=>
    db.from('profiles').select('id,name,email,role').order('id').range(a,b));
  if(profiles.length>=200000)throw Error('profiles_range');
  const context={owner,nameOf,operators:testIdsOf(profiles)};
  return rows.map(p=>({
    payment_id:p.payment_id,amount:p.amount,status:p.status,paid_at:p.paid_at,
    test:isOperatorOrder(p,context),
    journey:p.item==='복채'||!p.report_id ? null : journeys.get(p.report_id)??null,
  }));
}

export async function getOwnerComparison(period:Period='release',now=Date.now()){
  noStore();
  const window=comparisonWindow(now,period);
  const full=window.start>=MEASURED_FROM && window.start>=now-LIFE && window.duration>0;
  if(!full || !adminEnabled())return {window,full,summary:null};
  try {
    const db=supabaseAdmin();
    const start=new Date(window.start).toISOString();
    const stop=new Date(Math.min(now,window.end+IDLE)).toISOString();
    const [rows,orders]=await Promise.all([
      fetchAll<FunnelRow>((a,b)=>db.from('page_views').select('slug,created_at').eq('kind',VISIT_KIND)
        .gte('created_at',start).lt('created_at',stop).order('id').range(a,b)),
      readFunnelOrders(db,start,stop),
    ]);
    if(rows.length>=200000)throw Error('visit_range');
    const {paths,excluded,mixed}=ownerPaths(rows,orders,now,window.end);
    return {window,full,summary:{...comparePaths(paths,window,now),excluded,mixed}};
  }catch{return {window,full,summary:null};}
}

// 첫 방문 표시와 기기 구분이 도입되기 전의 화면 조회는 첫 방문으로 추정하지 않는다.
export async function getFirstSteps(days:7|28,now=Date.now()){
  noStore();
  if(!adminEnabled())return null;
  try {
    const db=supabaseAdmin();
    const start=new Date(Math.max(MEASURED_FROM,now-days*86400000)).toISOString();
    const stop=new Date(now).toISOString();
    const [rows,orders]=await Promise.all([
      fetchAll<FunnelRow>((a,b)=>db.from('page_views').select('slug,created_at').eq('kind',VISIT_KIND)
        .gte('created_at',start).lt('created_at',stop).order('id').range(a,b)),
      readFunnelOrders(db,start,stop)
    ]);
    if(rows.length>=200000)throw Error('visit_range');
    return {...ownerPaths(rows,orders,now),start,now};
  }catch{return null;}
}
