import { NextResponse } from 'next/server';
import { checkoutReport } from '@/lib/store';
import { strategyQuote } from '@/lib/strategy-price';
import { requireUser } from '@/lib/supabase/server';
import { ownerOffer } from '@/lib/offers';

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request) {
  try {
    const {reportId,t,cat,sku,gender,soloUpgrade}=await req.json();
    const report=typeof reportId==='string'&&reportId?await checkoutReport(reportId):null;
    const uid=(await requireUser())?.id??null;
    if(reportId&&!report)return reply({error:'invalid_report'},403);
    if(soloUpgrade===true){
      // 구매한 대표 사주에서 보는 1인 세트 예상액. 본인 확인과 차감 조건은
      // 주문과 같으며 원본, 열람 권한, 결제 기록을 변경하지 않는다.
      if(!report || report.level<2 || !ownerOffer(report.input.cat) || sku || cat!=='strategy'){
        return reply({error:'invalid_report'},403);
      }
      const target={...report,input:{...report.input,cat:'strategy',solo:true}};
      const upgrade=await strategyQuote(target,uid,t);
      return upgrade?reply(upgrade):reply({error:'invalid_report'},403);
    }
    const quote=await strategyQuote(report,uid,t,undefined,{cat,sku,gender});
    if(!quote)return reply({error:'invalid_report'},403);
    if(sku!=='baljuPass'&&report&&report.level>=2)return reply({error:'already_paid'},409);
    return reply(quote);
  }catch{
    return reply({error:'quote_unavailable'},503);
  }
}
