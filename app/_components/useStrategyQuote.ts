'use client';
import {useState,useEffect} from 'react';
import type {StrategyQuote} from '@/lib/strategy-price';
import {requestJSON} from '@/lib/purchase-client';

export function useStrategyQuote(bundle:boolean,recovery:boolean,p:{reportId?:string;reportToken?:string;price:number}){
  const [attempt,retry]=useState(0);
  const [estimate,setEstimate]=useState<{id:string;attempt:number;quote?:StrategyQuote}>();
  useEffect(()=>{
    const id=p.reportId;
    if(!bundle||recovery||!id)return;
    let cancelled=false;
    requestJSON('/api/payment/strategy-quote',{reportId:id,t:p.reportToken}).then(({ok,data})=>{
      if(cancelled)return;
      const valid=ok && Array.isArray(data?.parts) && Number.isSafeInteger(data.price) &&
        data.price>=0 && data.price<=p.price && data.credit===p.price-data.price;
      setEstimate({id,attempt,quote:valid?data:undefined});
    }).catch(()=>{if(!cancelled)setEstimate({id,attempt});});
    return ()=>{cancelled=true;};
  },[bundle,recovery,p.reportId,p.reportToken,p.price,attempt]);
  const current=bundle&&estimate&&estimate.id===p.reportId&&estimate.attempt===attempt?estimate:null;
  return {quote:current?.quote,failed:!!current&&!current.quote,retry:()=>retry(n=>n+1)};
}
