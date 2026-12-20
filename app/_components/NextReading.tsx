'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {CAT_INFO,type CatKey} from '@/lib/report-categories';
import {nextChoices,nextOffer,type NextProduct,type NextTip} from '@/lib/next-reading';
import {won} from '@/lib/constants';
import {requestJSON} from '@/lib/purchase-client';
import {gaEvent} from '@/lib/ga';
import {setTok,getTok,tokParam} from '@/lib/rtok';
import {recordReport} from '@/lib/vault';
import {birthDateError,readNumericBirth} from '@/lib/reading-input';
import {kstYmd} from '@/lib/kst';
import {useReports} from './ReadingHistory';
import {useOwnerStage} from './OwnerStagePicker';
import './next-reading.css';

type Props={id:string;source:CatKey;token?:string;focus?:string;tip?:NextTip};
export default function NextReading({source,id,token,focus,tip}:Props) {
  const list=useReports();
  const [choice,setChoice]=useState<NextProduct>();
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState('');
  const [failed,setFailed]=useState(false);
  const [digits,setDigits]=useState('');
  const [agreed,setAgreed]=useState(false);
  const target=useRef<HTMLInputElement>(null);
  const consent=useRef<HTMLInputElement>(null);
  const aside=useRef<HTMLElement>(null);
  const submitting=useRef(false);
  const mode=useOwnerStage();
  const options=list && nextChoices(source,focus,list);
  const cat=choice && options?.includes(choice)?choice:options?.[0];
  useEffect(()=>{
    if (!cat || !aside.current || typeof IntersectionObserver==='undefined') return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){
        gaEvent('next_offer_view',{source_product:source,next_product:cat});
        observer.disconnect();
      }
    });
    observer.observe(aside.current);
    return ()=>observer.disconnect();
  },[cat,source]);
  useEffect(()=>{
    function returned(e:PageTransitionEvent) {
      if(!e.persisted)return;
      submitting.current=false;setBusy(false);setDigits('');setAgreed(false);setErr('');
    }
    window.addEventListener('pageshow',returned);
    return ()=>window.removeEventListener('pageshow',returned);
  },[]);
  if (!cat || !options?.length) return null;
  const offer=nextOffer(source,cat,focus);
  const sample=tip?.[cat];
  const product=CAT_INFO[cat];

  async function read(next:NextProduct) {
    if(submitting.current)return;
    setErr('');setFailed(false);
    if(next==='daepyo'&&!mode.requireStage())return;
    const partner=readNumericBirth(digits).date;
    if(next==='duo') {
      if(!partner || birthDateError(partner) || partner>kstYmd()){
        setErr('동업자의 양력 생년월일을 숫자 8자리로 확인해 주세요.');
        target.current?.focus();return;
      }
      if(!agreed) {setErr('상대방의 동의를 확인해 주세요.');consent.current?.focus();return;}
    }
    submitting.current=true;setBusy(true);
    try {
      const t=tokParam(id,token || (location.pathname.startsWith('/report/')?new URLSearchParams(location.search).get('t'):null));
      const {ok,data}=await requestJSON('/api/report/next',{
        id,t,cat:next,reuse:true,
        ...(next==='duo'?{partner,partnerAgrees:agreed}:{}),
        ...(next==='daepyo'?{stage:mode.stage}:{}),
      });
      if(!ok || !data.reportId || !data.token)throw new Error();
      setTok(data.reportId,data.token);
      recordReport({id:data.reportId,label:data.label,cat:next,when:Date.now(),unlocked:false});
      gaEvent('next_free_reading',{source_product:source,next_product:next});
      const fallback=getTok(data.reportId)===data.token?'':'?t='+encodeURIComponent(data.token);
      location.assign('/report/'+encodeURIComponent(data.reportId)+fallback);
    } catch {
      submitting.current=false; setBusy(false);setFailed(true);
      setErr('이 사주를 이어서 열지 못했어요. 결제된 금액은 없습니다.');
    }
  }

  return <aside className="after-book no-print" aria-label="다른 풀이 미리 보기" ref={aside}>
    <div className="after-label">다른 풀이 · 선택 사항</div>
    <h2>{offer.question}</h2>
    <p>{offer.difference}</p>
    {sample && <blockquote><strong>{sample.label}</strong>{sample.body}</blockquote>}
    {cat==='daepyo' && mode.picker(undefined,busy)}
    {cat==='duo' && <>
      <label htmlFor="next-partner">동업자의 양력 생년월일</label>
      <input id="next-partner" type="text" ref={target} inputMode="numeric" autoComplete="off" placeholder="예) 19740516"
        disabled={busy} value={digits} onChange={e=>{setDigits(readNumericBirth(e.target.value).digits);setAgreed(false);setErr('');}}/>
      <label className="after-consent">
        <input type="checkbox" ref={consent} checked={agreed} onChange={e=>{setAgreed(e.target.checked);setErr('');}} disabled={busy}/>
        두 사람의 궁합 풀이에 생년월일을 쓰는 데 동업자의 동의를 받았습니다.
      </label>
    </>}
    <div className="after-start">
      <p>방금 읽은 대표님의 출생 정보로 볼까요?</p>
      <button className="after-go" type="button" disabled={busy} onClick={()=>read(cat)}>{busy?'기본 풀이를 준비하고 있어요':offer.action+' →'}</button>
      <small>기본 풀이가 보관함에 추가됩니다. 결제는 없어요.</small>
    </div>
    {err && <p role="alert">{err}</p>}
    {failed && <Link href={'/reading?cat='+cat}>생년월일을 입력해 무료로 보기 →</Link>}
    <div className="after-extra">
      <strong>상세 풀이 선택 구매 · {won(product.price)} 1회</strong>
      <p>{product.name}</p>
      <p>{offer.extra}</p>
    </div>
    {options.length>1 && <div className="after-options">
      <span>다른 고민</span>
      {options.filter(k=>k!==cat).map(k=>
        <button type="button" key={k} disabled={busy} onClick={()=>{
          setChoice(k);setErr('');setFailed(false);setDigits('');setAgreed(false);
          gaEvent('next_topic',{source_product:source,next_product:k});
          requestAnimationFrame(()=>{
            const heading=aside.current?.querySelector('h2');
            if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
          });
        }}>{nextOffer(source,k).option}</button>
      )}
    </div>}
  </aside>;
}
