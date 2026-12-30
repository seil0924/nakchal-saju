import 'server-only';
import {unstable_noStore as noStore} from 'next/cache';
import {adminEnabled,supabaseAdmin} from './supabase/admin';
import {fetchAll} from './sb-page';
import {VISIT_KIND} from './visit';
import {fingerprint} from './visit-server';
import {cleanJourney,type FunnelRow} from './funnel';
import {isOperatorOrder} from './admin-ledger';
import {testIdsOf} from './admin-test';
import {payerOf} from './admin-format';
import {receiptProduct} from './product-access';
import {isCatKey} from './report-categories';
import {coverKey} from './offer-menu';
import {purchaseInsights, type Segment} from './purchase-insights';
import {reviewProof} from './reviews-db';
import {repeatMetrics,visitIndex,type RepeatOrder} from './repeat-metrics';

type DB=ReturnType<typeof supabaseAdmin>;
type Payment={
  payment_id:string;status:string;amount:number;created_at:string;paid_at:string|null;
  buyer_key:string|null;buyer_name:string|null;user_id:string|null;report_id:string|null;
  item:string|null;pass_key:string|null;level:number;
};
type Report={id:string;user_id:string|null;subject?:string;cat?:string;solo?:string;journey?:unknown};
const day=86400000;

// 상품명은 등록된 목록에 한정한다. 자유 입력 문자열이나 패스 키를 집계 결과로 내보내지 않는다.
function product(p:Payment,r?:Report):RepeatOrder['product']{
  if(p.item==='복채'||p.level===0)return null;
  if(p.pass_key?.startsWith('pass:top1:'))return 'top1';
  if(p.pass_key?.startsWith('pass:balju:'))return 'pass';
  if(p.item==='대표 사주')return 'legacyOwner';
  const receipt=receiptProduct(p.item??'');
  const cat=receipt.cat??r?.cat;
  if(cat==='strategy'&&(receipt.solo || r?.solo==='true'))return 'solo';
  return isCatKey(cat)?coverKey(cat):'other';
}

async function readOrders(db:DB,since:string):Promise<RepeatOrder[]>{
  // 미완료 주문도 읽어 점검용 세션을 찾고 차액 주문 시도를 승인과 구별한다.
  const payments=await fetchAll<Payment>((a,b)=>db.from('payments')
    .select('payment_id,status,amount,created_at,paid_at,buyer_key,buyer_name,user_id,report_id,item,pass_key,level')
    .or('created_at.gte.'+since+',paid_at.gte.'+since+',status.eq.paid').order('payment_id').range(a,b));
  if(payments.length>=200000)throw Error('order_range');
  if(!payments.length)return [];
  const ids=Array.from(new Set(payments.flatMap(p=>p.report_id?[p.report_id]:[])));
  const reports=new Map<string,Report>();
  const owner:Record<string,string|null>={},nameOf:Record<string,string>={};
  for(let i=0;i<ids.length;i+=100){
    const {data,error}=await db.from('reports')
      .select('id,user_id,subject:input->>name,cat:input->>cat,solo:input->>solo,journey:input->journey')
      .in('id',ids.slice(i,i+100));
    if(error)throw error;
    for(const r of data??[]){
      owner[r.id]=r.user_id;
      if(typeof r.subject==='string')nameOf[r.id]=r.subject;
      reports.set(r.id,r);
    }
  }
  const profiles=await fetchAll<{id:string;role:string;name:string;email:string}>((a,b)=>
    db.from('profiles').select('id,name,email,role').order('id').range(a,b));
  if(profiles.length>=200000)throw Error('profiles_range');
  const context={owner,nameOf,operators:testIdsOf(profiles)};
  // 여러 계정에서 같은 구매 키를 사용했다면 서로 다른 회원을 하나로 합치지 않는다.
  const accountByKey=new Map<string,string|null>();
  for(const p of payments){
    const id=payerOf(p,owner);
    if(!id || !p.buyer_key || p.status!=='paid' || !(p.amount>0) || isOperatorOrder(p,context))continue;
    const prior=accountByKey.get(p.buyer_key);
    accountByKey.set(p.buyer_key,prior===undefined||prior===id?id:null);
  }
  return payments.map(p=>{
    const r=p.report_id?reports.get(p.report_id):undefined;
    const account=payerOf(p,owner) || (p.buyer_key && accountByKey.get(p.buyer_key));
    const customer=account?fingerprint('account:'+account):p.buyer_key?fingerprint('buyer:'+p.buyer_key):null;
    return {
      payment_id:p.payment_id,status:p.status,amount:p.amount,created_at:p.created_at,paid_at:p.paid_at,
      customer,test:isOperatorOrder(p,context),product:product(p,r),reading:cleanJourney(r?.journey)?.id,
    };
  });
}

// 후기 원문, 별명, 별점 없이 승인 상태와 상품 소개 공개 동의만 대조한다.
async function readReviews(db:DB,since:string){
  try{
    const rows=await fetchAll<{source:string|null;approved:boolean}>((a,b)=>db.from('reviews')
      .select('source,approved').gte('created_at',since).order('id').range(a,b));
    if(rows.length>=200000)return null;
    let verified=0,publicCases=0;
    for(const r of rows){
      const proof=reviewProof(r.source);
      if(!proof.verifiedBuyer)continue;
      verified++;
      if(r.approved && (proof.caseConsent || proof.answersConsent))publicCases++;
    }
    return {verified,publicCases};
  }catch{return null;}
}

export async function getRepeatMetrics(days:7|28,now=Date.now(),events:Promise<FunnelRow[]|null>=Promise.resolve(null),filter:Segment={}){
  noStore();
  if(!adminEnabled())return null;
  try{
    const db=supabaseAdmin();
    const since=now-days*day;
    // 자정이나 조회 기간 경계 전에 시작한 방문의 유입처와 기기도 함께 찾는다.
    const [rows,orders,reviews,free]=await Promise.all([
      fetchAll<FunnelRow>((a,b)=>db.from('page_views').select('slug,created_at')
        .eq('kind',VISIT_KIND).gte('created_at',new Date(since-day).toISOString()).order('id').range(a,b)),
      // 이전 승인도 읽어 재구매를 처음부터 세트를 산 고객으로 오인하지 않는다.
      readOrders(db,new Date(since).toISOString()),readReviews(db,new Date(since).toISOString()),events,
    ]);
    if(rows.length>=200000)throw Error('visit_range');
    const index=visitIndex(rows,orders,now);
    return {...repeatMetrics(rows,orders,since,now,index),
      insights:purchaseInsights(index,orders,free,since,now,filter),reviews};
  }catch{return null;}
}
