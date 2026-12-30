'use client';
import {attachMonth} from '@/lib/book-position';
import { useEffect, useRef, useState } from 'react';
import {concernQuestion,type OwnerConcern} from '@/lib/owner-concern';
import {stageNames,stageQuestion,type OwnerStage} from '@/lib/owner-stage';
import Checkout from './Checkout';
import {requestQuote,type CheckoutQuote} from './useStrategyQuote';
import type { BuyerState } from './BuyerFields';
import type { Journey } from '@/lib/funnel';
import { trackFunnel } from '@/lib/funnel-client';
import { ENTRY_QUESTIONS } from '@/lib/reading-focus';
import { CAT_INFO } from '@/lib/report-categories';
import { displayBirth } from '@/lib/reading-input';
import { setTok, getTok } from '@/lib/rtok';
import { recordReport } from '@/lib/vault';
import { requestJSON, startPurchase, PurchaseError } from '@/lib/purchase-client';
import { gaEvent } from '@/lib/ga';

export type OrderInput = { concern?:OwnerConcern; ownerStage?:OwnerStage; birth:string; cal:'solar'|'lunar'; leap:boolean; time?:string; gender?:'M'|'F'; city?:string };
type Order = { reportId: string; token: string; label: string; key: string };
type Props = {
  cat: 'daepyo'|'newyear'|'annual'|'duo'|'calendar'; input: OrderInput; partner?:string; boss?:boolean;
  journey?: Journey | null; focusId?: keyof typeof ENTRY_QUESTIONS; adviceQuestion?: string; onEdit?:()=>void;
  onGenderChange?:(gender:'M'|'F')=>void;
  children:(openOrder:()=>void,pending:boolean)=>React.ReactNode;
};

// 무료 결과와 주문 확인은 기기 안에서 처리한다. 동의 후 결제창을 요청할 때만 리포트를 생성한다.
export default function DirectOrder({journey=null,input,cat,partner,boss,focusId,adviceQuestion,onEdit,onGenderChange,children}: Props) {
  const product = CAT_INFO[cat];
  const [buyer,setBuyer] = useState<BuyerState>({name:'',phone:'',agree:false});
  const [consent,setConsent] = useState(false);
  const [open,setOpen] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [pending,setPending] = useState(false);
  const [directQuote,setDirectQuote]=useState<CheckoutQuote>();
  // 주문서를 닫아도 같은 무료 풀이에서 선택한 성별은 남긴다. 동의는 다시 받는다.
  const [orderGender,setOrderGender]=useState<'M'|'F'>();
  const submitting = useRef(false);
  const saved = useRef<Order|null>(null);
  const question = focusId && ENTRY_QUESTIONS[focusId];
  const subject = [input.ownerStage && stageNames[input.ownerStage],boss ? '우리 대표님' : '', displayBirth(input.birth,input.cal,input.leap),input.time,input.city,
    orderGender?'':input.gender==='M'?'남성':input.gender==='F'?'여성':''].filter(Boolean).join(' · ') + (partner ? ' / 동업 상대 '+displayBirth(partner,'solar',false) : '');
  useEffect(()=>{ if(journey?.source!=='tool')trackFunnel(journey,'free_result'); },[journey]);
  useEffect(()=>{
    // When the mobile card page returns through browser history, check the old order first.
    function restored(e: PageTransitionEvent) {
      if(!e.persisted || !submitting.current || !saved.current) return;
      submitting.current=false;
      setBusy(false);setPending(true);setError('');
    }
    window.addEventListener('pageshow',restored);
    return ()=>window.removeEventListener('pageshow',restored);
  },[]);
  function view(order:Order) {
    const {reportId,token} = order;
    const fallback = getTok(reportId) === token ? '' : '&t='+encodeURIComponent(token);
    location.replace('/report/'+encodeURIComponent(reportId)+'?paid=1'+fallback);
  }
  async function pay(differentSubject:boolean, strategyAmount?:number, gender?:'M'|'F') {
    if(submitting.current || pending || !buyer.agree || !consent) return;
    submitting.current=true; setBusy(true); setError('');
    let navigating=false;
    try {
      const name=boss ? '우리 회사' : buyer.name.trim();
      const target={...input,gender:gender??input.gender};
      const key=JSON.stringify([name,focusId,cat,target,partner]);
      let order=saved.current;
      if(!order || order.key!==key){
        const {ok,data}=await requestJSON('/api/report',{...target,name,cat,focusId,journey,partner});
        if(!ok || !data.reportId || !data.token) throw new Error();
        order={reportId:data.reportId,token:data.token,label:data.label || product.name,key};
        saved.current=order;
        setTok(order.reportId,order.token);
        if(cat==='newyear')attachMonth(order.reportId);
        recordReport({cat,id:order.reportId,label:order.label,when:Date.now(),unlocked:!!data.level});
        if(data.level>=2) {view(order); navigating=true; return;}
      }
      // 홈과 진단 도구에서는 개인정보 동의 후 처음으로 리포트가 생긴다.
      // 표시한 금액과 달라지면 주문을 만들지 않고 바뀐 금액으로 다시 확인받는다.
      let quote:CheckoutQuote;
      try {
        quote=await requestQuote({reportId:order.reportId,reportToken:order.token,cat,price:product.price,gender:target.gender});
      } catch (e) {
        if (e instanceof Error && e.message==='already_paid') {view(order); navigating=true; return;}
        throw new PurchaseError('기존 구매액을 확인할 수 없어 주문을 멈췄습니다. 구매 기록을 확인하거나 잠시 후 다시 시도해 주세요.');
      }
      setDirectQuote(quote);
      if(quote.price!==(strategyAmount??product.price)) {
        setError(quote.price===0?'이미 낸 금액으로 열 수 있어요. 구매자 정보와 열람 조건을 확인해 주세요.':'구매 기록을 반영해 금액이 바뀌었습니다. 이번에 낼 금액을 다시 확인해 주세요.');
        return;
      }
      const result=await startPurchase({reportId:order.reportId,t:order.token,sku:'full',cat,buyerName:buyer.name,buyerPhone:buyer.phone,agree:buyer.agree,differentSubject,strategyAmount:quote.price,gender:target.gender},journey,quote.price);
      if(result==='cancelled') {setError('카드 결제창을 닫았습니다. 무료 풀이는 그대로 볼 수 있습니다.');return;}
      if(result==='confirmed') {
        setPending(true);
        view(order);
      }
      navigating=true;
    } catch(e) {
      if(e instanceof PurchaseError) {setError(e.message);setPending(e.recover);}
      else {
        trackFunnel(journey,'report_error');
        setError('사주를 여는 중 문제가 생겼습니다. 구매 내역을 먼저 확인해 주세요.');
      }
    } finally {
      if(!navigating){setBusy(false);submitting.current=false;}
    }
  }
  function openOrder() {
    trackFunnel(journey,'bridge_click');
    gaEvent('card_bridge',{place:journey?.source ?? 'tool',who:boss?'boss':'me',topic:focusId ?? cat});
    if(!pending){setError('');setDirectQuote(undefined);}
    setOpen(true);
  }
  return <>
    {children(openOrder,pending)}
      {open && <Checkout journey={journey} adviceQuestion={adviceQuestion} name={product.name} price={product.price} subject={subject} details={product.gives}
        cat={cat} deferred directQuote={directQuote} needsGender={cat==='daepyo'&&(!input.gender||!!orderGender)}
        initialGender={orderGender} onGenderChange={g=>{setDirectQuote(undefined);setOrderGender(g);onGenderChange?.(g);}}
        ownerStage={input.ownerStage} selectedConcern={input.concern?concernQuestion(input.concern,input.ownerStage):undefined}
        focus={question && focusId ? {...question,question:input.concern?concernQuestion(input.concern,input.ownerStage):stageQuestion(input.ownerStage,focusId,question.question),id:focusId,open:false} : null} buyer={buyer} setBuyer={v=>{if(v.name!==undefined||v.phone!==undefined)setDirectQuote(undefined);setBuyer(b=>({...b,...v}));}}
        consent={consent} setConsent={setConsent} busy={busy} error={error} recovery={pending} reportId={saved.current?.reportId}
        onPay={pay} onClose={()=>setOpen(false)} onCheck={()=>{if(saved.current)view(saved.current);}}
        onEdit={pending ? undefined : onEdit}/>}
  </>;
}
