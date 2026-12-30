'use client';
import {useState,useEffect} from 'react';
import {isCatKey,type CatKey} from '@/lib/report-categories';
import {requestJSON} from '@/lib/purchase-client';

export type CheckoutQuote = import('@/lib/strategy-price').StrategyQuote & {hasSet?:true};
type Selection = {
  reportId?:string;reportToken?:string;price:number;cat?:CatKey;
  sku?:'baljuPass';gender?:'M'|'F';soloUpgrade?:boolean;
};

// 주문 화면에서 동의한 금액과 서버 견적이 다르면 결제를 진행하지 않는다.
export async function requestQuote(p:Selection):Promise<CheckoutQuote> {
  const {ok,data}=await requestJSON('/api/payment/strategy-quote',{
    reportId:p.reportId,t:p.reportToken,cat:p.cat,sku:p.sku,gender:p.gender,soloUpgrade:p.soloUpgrade,
  });
  if(!ok || !data || !Number.isSafeInteger(p.price) || p.price<=0 ||
     data.base!==p.price || typeof data.name!=='string' || !data.name.trim() ||
     !Number.isSafeInteger(data.price) || data.price<0 || data.price>p.price ||
     data.credit!==p.price-data.price || !Array.isArray(data.parts) ||
     !data.parts.every((row:any)=>row && (isCatKey(row.cat)||row.cat==='solo') &&
       Number.isSafeInteger(row.amount) && row.amount>0) ||
     data.parts.reduce((sum:number,part:CheckoutQuote['parts'][number])=>sum+part.amount,0)!==data.credit) {
    throw new Error(data?.error==='already_paid'?'already_paid':'quote_unavailable');
  }
  return data;
}

export function useStrategyQuote(enabled:boolean,recovery:boolean,p:Selection){
  const [attempt,retry]=useState(0);
  const [estimate,setEstimate]=useState<{key:string;quote?:CheckoutQuote;owned?:boolean}>();
  // 같은 보고서에서 단건과 전체권을 바꿔 눌러도 앞선 응답을 재사용하지 않는다.
  const key=JSON.stringify([p.reportId,p.reportToken,p.cat,p.sku,p.price,p.gender,p.soloUpgrade,attempt]);
  useEffect(()=>{
    if(!enabled||recovery||(!p.reportId&&!p.sku))return;
    let cancelled=false;
    requestQuote(p).then(quote=>{
      if(!cancelled)setEstimate({key,quote});
    }).catch(e=>{if(!cancelled)setEstimate({key,owned:e?.message==='already_paid'});});
    return ()=>{cancelled=true;};
  },[enabled,recovery,key]);
  const current=enabled&&estimate?.key===key?estimate:null;
  return {quote:current?.quote,failed:!!current&&!current.quote,owned:current?.owned,retry:()=>retry(n=>n+1)};
}
