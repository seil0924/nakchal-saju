import { NextResponse } from 'next/server';
import { checkoutReport } from '@/lib/store';
import { selection, strategyQuote, type StrategyQuote } from '@/lib/strategy-price';
import { requireUser } from '@/lib/supabase/server';
import { ownerOffer, yearOffer } from '@/lib/offers';
import { hasOwnedReading } from '@/lib/matching-purchase';
import type { ReportInput } from '@/lib/report';

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});

// 0원 중에서도 이미 세트가 있는 경우에만 다시 읽기를 안내한다.
// 두 단품의 차감액으로 처음 0원 열람을 신청하는 경우에는 주문 확인을 유지한다.
async function displayQuote(quote:StrategyQuote,input:ReportInput|null,account:string|null){
  if(quote.price===0 && input?.cat==='strategy' && input.solo &&
    (quote.parts.some(p=>p.cat==='solo'||p.cat==='strategy') || await hasOwnedReading(input,account))){
    return reply({...quote,hasSet:true});
  }
  return reply(quote);
}
export async function POST(req:Request) {
  try {
    const {reportId,t,cat,sku,gender,soloUpgrade}=await req.json();
    const report=typeof reportId==='string'&&reportId?await checkoutReport(reportId):null;
    const uid=(await requireUser())?.id??null;
    if(reportId&&!report)return reply({error:'invalid_report'},403);
    if(soloUpgrade===true){
      // 구매한 대표 사주와 한 해 사업운에서 보는 1인 세트 예상액. 본인 확인과 차감 조건은
      // 주문과 같으며 원본, 열람 권한, 결제 기록을 변경하지 않는다.
      if(!report || report.level<2 || !(ownerOffer(report.input.cat)||yearOffer(report.input.cat)) || sku || cat!=='strategy'){
        return reply({error:'invalid_report'},403);
      }
      const target={...report,input:{...report.input,cat:'strategy',solo:true}};
      const upgrade=await strategyQuote(target,uid,t);
      return upgrade?await displayQuote(upgrade,target.input,report.owner):reply({error:'invalid_report'},403);
    }
    const quote=await strategyQuote(report,uid,t,undefined,{cat,sku,gender});
    if(!quote)return reply({error:'invalid_report'},403);
    if(sku!=='baljuPass'&&report&&report.level>=2)return reply({error:'already_paid'},409);
    if(sku!=='baljuPass' && report?.input.solo && quote.price===0){
      return await displayQuote(quote,selection(report,cat,gender),report.owner);
    }
    return reply(quote);
  }catch{
    return reply({error:'quote_unavailable'},503);
  }
}
