'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Checkout from './Checkout';
import FunnelObserver from './FunnelObserver';
import type { BuyerState } from './BuyerFields';
import type { Journey } from '@/lib/funnel';
import { trackFunnel } from '@/lib/funnel-client';
import { ENTRY_QUESTIONS } from '@/lib/reading-focus';
import type { PaidPreview } from '@/lib/paid-preview';
import { CAT_INFO } from '@/lib/report-categories';
import { displayBirth } from '@/lib/reading-input';
import { won } from '@/lib/constants';
import { setTok, getTok } from '@/lib/rtok';
import { recordReport } from '@/lib/vault';
import { requestJSON, startPurchase, PurchaseError } from '@/lib/purchase-client';
import { gaEvent } from '@/lib/ga';

const product = CAT_INFO.daepyo;
const price = won(product.price);
type Order = { reportId: string; token: string; label: string; key: string };
type Props = {
  id: string; journey: Journey | null; boss: boolean; topic: string;
  focusId: keyof typeof ENTRY_QUESTIONS; preview: PaidPreview;
  input: { birth:string; cal:'solar'|'lunar'; leap:boolean; time?:string; gender?:'M'|'F'; city?:string };
  onReturn: () => void; onEdit?: () => void;
};

// 무료 결과나 예시 열람만으로 주문용 사주를 만들지 않는다.
// 구매자가 직접 카드 결제창을 요청한 뒤에만 기존 리포트·결제 경로를 사용한다.
export default function HomePurchase({ id, journey, input, boss, topic, focusId, preview, onReturn, onEdit }: Props) {
  const [buyer,setBuyer] = useState<BuyerState>({name:'',phone:'',agree:false});
  const [consent,setConsent] = useState(false);
  const [open,setOpen] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [pending,setPending] = useState(false);
  const submitting = useRef(false);
  const saved = useRef<Order|null>(null);
  const question = ENTRY_QUESTIONS[focusId];
  const subject = [boss ? '우리 대표님' : '', displayBirth(input.birth,input.cal,input.leap),input.time,input.city,
    input.gender==='M'?'남성':input.gender==='F'?'여성':''].filter(Boolean).join(' · ');
  useEffect(()=>{ trackFunnel(journey,'free_result'); },[journey]);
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
  async function pay() {
    if(submitting.current || pending || !buyer.agree || !consent) return;
    submitting.current=true; setBusy(true); setError('');
    let navigating=false;
    try {
      const name=boss ? '우리 회사' : buyer.name.trim();
      const key=JSON.stringify([name,focusId]);
      let order=saved.current;
      if(!order || order.key!==key){
        const {ok,data}=await requestJSON('/api/report',{...input,name,cat:'daepyo',focusId,journey});
        if(!ok || !data.reportId || !data.token) throw new Error();
        order={reportId:data.reportId,token:data.token,label:data.label || product.name,key};
        saved.current=order;
        setTok(order.reportId,order.token);
        recordReport({id:order.reportId,label:order.label,when:Date.now(),unlocked:!!data.level});
        if(data.level>=2) {view(order); navigating=true; return;}
      }
      const result=await startPurchase({reportId:order.reportId,sku:'full',buyerName:buyer.name,buyerPhone:buyer.phone,agree:buyer.agree},journey,product.price);
      if(result==='cancelled') {setError('카드 결제창을 닫았습니다. 무료 풀이는 그대로 볼 수 있습니다.');return;}
      if(result==='confirmed') {
        setPending(true);
        view(order);
      }
      navigating=true;
    } catch(e) {
      if(e instanceof PurchaseError) {setError(e.message);setPending(e.recover);}
      else setError('사주를 여는 중 문제가 생겼습니다. 구매 내역을 먼저 확인해 주세요.');
    } finally {
      if(!navigating){setBusy(false);submitting.current=false;}
    }
  }
  return <FunnelObserver journey={journey} event="preview_view">
    <section id={id} tabIndex={-1} className="simple-owner" aria-label="대표 사주 상세 풀이">
      <p className="simple-stop">지금 읽은 기본 풀이는 무료입니다.</p>
      <div className="tiger-next simple-paid">
        <header><span>선택 구매 · 대표 사주</span><strong>{price} 한 번만</strong></header>
        <h2>{question.question}</h2>
        <p className="simple-first"><b>{topic}</b>부터 시작해 네 가지 운세를 모두 볼 수 있어요.</p>
        <ul>
          <li>내 강점에 맞는 업종과 첫 상품</li>
          <li>놓치기 쉬운 비용과 견적 계산표</li>
          <li>계약 전 확인할 조건과 정산 예시</li>
          <li>동업할 때 역할과 책임을 나누는 법</li>
          <li>앞으로 12개월의 사업 수첩</li>
          <li>3년간 사업 확장과 채용 시 고려할 점</li>
        </ul>
        <details key={focusId}>
          <summary>{topic} 일부 무료로 미리 보기</summary>
          <b>{preview.excerptTitle}</b>
          <p>{preview.excerpt}</p>
          <p>이어서 {preview.next.slice(0,2).join(', ')} 등을 살펴봅니다.</p>
        </details>
        <p>한 분의 사주입니다. 두 사람의 궁합은 별도 상품입니다.</p>
        <p className="simple-terms"><b>카드 승인 즉시 전체 풀이가 열립니다.</b><br/>자동 결제 없이 <Link href="/vault">내 사주 보관함</Link>에서 다시 볼 수 있어요.</p>
        <button type="button" className="tiger-follow" onClick={()=>{
          trackFunnel(journey,'bridge_click');
          gaEvent('card_bridge',{place:journey?.source ?? 'home',who:boss?'boss':'me',topic:focusId});
          if(!pending) setError('');
          setOpen(true);
        }}>{pending?'결제 상태 확인하기':price+' 결제 전 확인하기'} →</button>
        <small>누르면 주문 내용만 보여요. 바로 결제되지 않아요.</small>
        <Link className="simple-find" href="/find">이미 결제한 사주 다시 찾기</Link>
      </div>
      <button type="button" className="simple-return" onClick={onReturn}>무료 결과 계속 보기 ↑</button>
      {open && <Checkout journey={journey} name={product.name} price={product.price} subject={subject} details={product.gives}
        focus={{...question,id:focusId,open:false}} buyer={buyer} setBuyer={v=>setBuyer(b=>({...b,...v}))}
        consent={consent} setConsent={setConsent} busy={busy} error={error} recovery={pending} reportId={saved.current?.reportId}
        onPay={pay} onClose={()=>setOpen(false)} onCheck={()=>{if(saved.current)view(saved.current);}}
        onEdit={pending ? undefined : onEdit}/>}
    </section>
  </FunnelObserver>;
}
