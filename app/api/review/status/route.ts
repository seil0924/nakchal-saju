import {NextResponse} from 'next/server';
import {buyerKeyFromCookie} from '@/lib/buyer';
import {purchasesOf} from '@/lib/store';
import {adminEnabled,supabaseAdmin} from '@/lib/supabase/admin';
import {fingerprint,stepOf} from '@/lib/visit-server';
import {LIFE,VISIT_KIND} from '@/lib/visit';
import {cleanJourney} from '@/lib/funnel';
import {listings} from '@/lib/offer-menu';
import {reviewProducts,type ReviewProduct} from '@/lib/reviews';

export const dynamic='force-dynamic';
export const fetchCache='force-no-store';

// 고객이 이미 남긴 후기를 다시 권하지 않기 위한 조회다. 후기와 주문을 연결해 저장하지 않는다.
// 구매 확인에 쓰는 쿠키로 본인 결제만 확인하며 URL이나 요청에서 리포트 번호를 받지 않는다.
export async function GET() {
  const send=(products:ReviewProduct[],status=200)=>NextResponse.json({products},{
    status,headers:{'Cache-Control':'private, no-store'},
  });
  const key=buyerKeyFromCookie();
  if(!key || !adminEnabled())return send([]);
  try {
    const purchased=new Map<string,ReviewProduct>();
    for(const p of await purchasesOf(key)) {
      const product=reviewProducts.find(k=>listings[k].name===p.item);
      if(product && p.amount>0 && p.reportId && !purchased.has(p.reportId))purchased.set(p.reportId,product);
    }
    if(!purchased.size)return send([]);
    const db=supabaseAdmin();
    const reports=await db.from('reports').select('id,journey:input->journey').in('id',[...purchased.keys()]);
    if(reports.error)return send([],503);
    const products=new Map<string,ReviewProduct>();
    for(const row of reports.data??[]) {
      const journey=cleanJourney(row.journey);
      const product=purchased.get(row.id);
      if(journey && product)products.set(fingerprint(journey.id),product);
    }
    if(!products.size)return send([]);
    // 기존 익명 완료 기록의 보관 기간 안에서만 확인한다. 공개 승인이나 구매 배지 판단에는 쓰지 않는다.
    const events=await db.from('page_views').select('slug,created_at').eq('kind',VISIT_KIND)
      .gte('created_at',new Date(Date.now()-LIFE).toISOString()).like('slug','%"action":"review_done"%')
      .or([...products.keys()].map(hash=>'slug.like.*'+hash+'*').join(','));
    if(events.error)return send([],503);
    const completed=new Set<ReviewProduct>();
    for(const event of events.data??[]) {
      const step=stepOf(event);
      if(!step || !('screen' in step) || step.screen.action!=='review_done')continue;
      const product=products.get(step.screen.reading);
      if(product)completed.add(product);
    }
    return send([...completed]);
  } catch {return send([],503);}
}
