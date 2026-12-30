'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {CAT_INFO,type CatKey} from '@/lib/report-categories';
import {nextChoices,nextOffer,nextTurningPoint,type NextProduct,type NextTip} from '@/lib/next-reading';
import type {OwnerCycle} from '@/lib/owner-cycle';
import type {ConcernPreview,OwnerConcern} from '@/lib/owner-concern';
import {won} from '@/lib/constants';
import {requestJSON} from '@/lib/purchase-client';
import {rememberSoloSource} from '@/lib/visit-client';
import {gaEvent} from '@/lib/ga';
import {setTok,getTok,tokParam} from '@/lib/rtok';
import {recordReport} from '@/lib/vault';
import {birthDateError,readNumericBirth} from '@/lib/reading-input';
import {kstYmd} from '@/lib/kst';
import {useReports} from './ReadingHistory';
import {productChoice} from '@/lib/product-choice';
import {coverKey,listings} from '@/lib/offer-menu';
import {yearOffer} from '@/lib/offers';
import NextReview from './NextReview';
import {useStrategyQuote} from './useStrategyQuote';
import type {VaultItem} from '@/lib/vault';
import {useOwnerStage} from './OwnerStagePicker';
import {TigerBusy} from './TigerMotion';
import CashRunwaySample from './CashRunwaySample';
import './next-reading.css';

type Props={sourceReading?:string;solo?:boolean;catalogVersion?:2;dates?:ConcernPreview["dates"];id:string;source:CatKey;token?:string;focus?:string;tip?:NextTip;rhythm?:OwnerCycle;chosenGender?:'M'|'F';concern?:OwnerConcern;continuedFrom?:CatKey};
type Issue={message:string;field?:'partner'|'gender'|'consent';recover?:'owned'|'access'|'input'};

function OwnerOptions({annual,sourceReading,items,id,token,current,choices,choose,busy}:{
  annual:boolean;
  sourceReading?:string;items:VaultItem[];id:string;token?:string;current?:NextProduct;choices:NextProduct[];choose:(k:NextProduct)=>void;busy:boolean;
}){
  const solo=productChoice('solo',items);
  // 같은 기기에 저장된 세트의 주인과 이 책의 대표가 다를 수 있다.
  const {quote,failed}=useStrategyQuote(true,false,{
    cat:'strategy',price:solo.price,reportId:id,soloUpgrade:true,
    reportToken:typeof window!=='undefined'?tokParam(id,token??new URLSearchParams(location.search).get('t')):undefined,
  });
  const topics=[annual?'daepyo':'annual','calendar','balju','duo'] as const;
  const hasSet=quote?.price===0 && quote.hasSet===true;
  const showOffer=!hasSet && (!solo.reopen || !!quote?.credit);
  return <nav className="owner-options" aria-label="상황별 다음 풀이">
    <h3>지금 필요한 풀이를 찾아보세요</h3>
    <p>{annual?listings.annual.name:listings.daepyo.name} · 보유 중</p>
    {topics.map(key=>{
      const next=key==='annual'&&choices.includes('newyear')?'newyear':key;
      if(current===next)return null;
      const {label,name,price,href,reopen}=productChoice(key,items);
      const content=<><span>{label}</span><b>{name} · {reopen?'보유 중 · 다시 보기':won(price)} →</b></>;
      if(!reopen && next!=='balju'&&choices.includes(next)){
        return <button key={key} type="button" disabled={busy} onClick={()=>choose(next)}>{content}</button>;
      }
      return <Link key={key} prefetch={false} href={reopen??href}>{content}</Link>;
    })}
    {(solo.reopen || hasSet) && <Link href={solo.reopen??'/vault'} prefetch={false}>
      <b>대표 세트 1인 · 보유 중 · 다시 보기 →</b>
    </Link>}
    {hasSet && <p>같은 대표의 세트가 있어 추가 결제가 필요 없어요. 다른 기기라면 <Link href="/find">구매 기록 찾기</Link>에서 다시 여세요.</p>}
    {showOffer && <>
      <p><b>{solo.name}</b> · {solo.detail}</p>
      <CashRunwaySample/>
      <NextReview product="solo"/>
    </>}
    {!hasSet && <p aria-live="polite">
      {quote?.credit?<>
        {solo.reopen && '보관함의 세트가 다른 분의 것이라면 이 대표의 금액을 확인해 주세요. '}
        {quote.price===0
          ? <>기존 구매액이 세트 가격 {won(quote.base)}을 모두 채워 <b>추가 0원</b>입니다. 기존 책도 계속 읽을 수 있어요. 카드 승인은 없습니다.</>
          : <>{solo.name} {won(quote.base)}에서 기존 구매액 {won(quote.credit)}을 뺀 추가 {won(quote.price)}입니다.</>}
        {' '}같은 대표의 출생 정보로 신청하고 주문 확인에서 최종 금액을 확인하세요.
      </>:failed || quote?<>차감할 구매 기록이 확인되지 않았어요. 다른 기기에서 샀다면 먼저 <Link href="/find">구매 기록 찾기</Link>에서 결제한 성함과 휴대폰 번호로 복원하세요.</>:
       !solo.reopen && '기존 구매액을 확인하는 중입니다.'}
    </p>}
    {showOffer && <Link prefetch={false} href={solo.href} onClick={()=>rememberSoloSource(sourceReading)}>
      <span>{solo.label}</span><b>{solo.name} · {quote?.credit?'추가 '+won(quote.price):'기본 '+won(solo.price)} →</b>
    </Link>}
    <p>보유 중인 풀이의 대상이 같은지 먼저 확인하세요. <Link href="/vault">보관함 →</Link></p>
  </nav>;
}
export default function NextReading({sourceReading,dates,source,id,token,focus,tip,rhythm,chosenGender,concern,continuedFrom,solo,catalogVersion}:Props) {
  const list=useReports();
  const [choice,setChoice]=useState<NextProduct>();
  const [busy,setBusy]=useState(false);
  const [issue,setIssue]=useState<Issue>();
  const [digits,setDigits]=useState('');
  const [gender,setGender]=useState<'M'|'F'>(chosenGender);
  const [requestGender,setRequestGender]=useState(false);
  const [agreed,setAgreed]=useState(false);
  const [opened,setOpened]=useState(false);
  const target=useRef<HTMLInputElement>(null);
  const genderField=useRef<HTMLInputElement>(null);
  const consent=useRef<HTMLInputElement>(null);
  const aside=useRef<HTMLElement>(null);
  const submitting=useRef(false);
  const mode=useOwnerStage();
  const options=list && nextChoices(source,focus,list,concern,{continuedFrom,today:kstYmd(),solo,catalogVersion});
  const cat=choice && options?.includes(choice)?choice:options?.[0];
  const needsGender=cat==='decade' && (requestGender || !!tip?.decade?.needsGender);
  const pause=source==='daepyo' && concern==='relief' && !opened;
  const recover=issue?.recover==='owned'||issue?.recover==='access';

  useEffect(()=>{
    if (!cat || pause || !aside.current || typeof IntersectionObserver==='undefined') return;
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){
        gaEvent('next_offer_view',{source_product:source,next_product:cat});
        observer.disconnect();
      }
    });
    observer.observe(aside.current);
    return ()=>observer.disconnect();
  },[cat,source,pause]);
  useEffect(()=>{
    // 동업자와 대운은 동의 대상이 다르다. 뒤로 돌아오거나 상품이 바뀌면 다시 확인한다.
    function reset() {
      setDigits('');setGender(chosenGender);setAgreed(false);setIssue(undefined);
    }
    function returned(e:PageTransitionEvent) {
      if(!e.persisted)return;
      submitting.current=false;setBusy(false);reset();
    }
    reset();
    window.addEventListener('pageshow',returned);
    return ()=>window.removeEventListener('pageshow',returned);
  },[cat,chosenGender]);
  function choose(k:NextProduct){
    setChoice(k);mode.select();
    gaEvent('next_topic',{source_product:source,next_product:k});
    focusHeading();
  }
  const ownerOptions=list && options && !pause && (yearOffer(source)||source==='decade'||(source==='daepyo'&&catalogVersion===2)) && concern!=='relief'
    ?<OwnerOptions annual={yearOffer(source)} sourceReading={sourceReading} items={list} id={id} token={token} current={cat} choices={options} choose={choose} busy={busy}/>:null;
  if (!cat || !options?.length) return ownerOptions?<aside className="after-book no-print">{ownerOptions}</aside>:null;
  const offer=nextOffer(source,cat,focus,concern);
  const sample=tip?.[cat];
  const product=CAT_INFO[cat];
  const turning=cat==='decade'?nextTurningPoint(rhythm):undefined;

  const first=dates?.[0];
  const reference=first && concern && cat==='calendar' && (concern==='income'||concern==='contracts')
    ? '앞서 '+Number(first.from.slice(5,7))+'월 '+first.term+'부터는 '+(first.star==='정관'?'서명할 조건을':first.star==='정재'?'받기로 한 대금을':'새 거래를')+' 살폈어요. 당장 일정이 잡혀 있다면 오늘부터 30일 동안의 날짜도 비교해 보세요.'
    : undefined;

  function focusHeading(){
    requestAnimationFrame(()=>{
      const heading=aside.current?.querySelector('h2');
      if(heading){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
    });
  }
  async function read(next:NextProduct) {
    if(submitting.current || recover)return;
    setIssue(undefined);
    if(next==='daepyo'&&!mode.requireStage())return;
    const partner=readNumericBirth(digits).date;
    if(next==='duo' && (!partner || birthDateError(partner) || partner>kstYmd())){
      setIssue({field:'partner',message:'동업자의 양력 생년월일을 숫자 8자리로 확인해 주세요.'});
      target.current?.focus();return;
    }
    if(needsGender&&!gender) {
      setIssue({field:'gender',message:'개인 대운에 사용할 성별을 선택해 주세요.'});
      genderField.current?.focus();return;
    }
    if((next==='duo'||needsGender)&&!agreed) {
      setIssue({field:'consent',message:needsGender?'성별 사용에 동의하시면 확인란에 표시해 주세요.':'상대방의 동의를 확인해 주세요.'});
      consent.current?.focus();return;
    }
    submitting.current=true;setBusy(true);
    try {
      const t=tokParam(id,token || (location.pathname.startsWith('/report/')?new URLSearchParams(location.search).get('t'):null));
      const {ok,data}=await requestJSON('/api/report/next',{
        id,t,cat:next,reuse:true,
        ...(next==='duo'?{partner,partnerAgrees:agreed}:{}),
        ...(needsGender?{gender,genderAgrees:agreed}:{}),
        ...(next==='daepyo'?{stage:mode.stage}:{}),
      });
      if(!ok) {
        if(data?.error==='matching_purchase')setIssue({recover:'owned',message:'같은 정보로 구매한 풀이가 있어요. 다시 결제하지 않고 열어 보세요.'});
        else if(data?.error==='forbidden')setIssue({recover:'access',message:'이전에 구매한 사주를 먼저 확인해 주세요. 추가 결제가 필요하지 않습니다.'});
        else if(data?.error==='gender_required' && next==='decade') {
          setRequestGender(true);
          setIssue({field:'gender',message:'개인 대운에 사용할 성별을 선택해 주세요.'});
        }
        else if(data?.error==='invalid_request')setIssue({recover:'input',message:'저장한 정보로는 이 풀이를 이어 볼 수 없어요. 새로 입력하면 기본 풀이를 무료로 볼 수 있습니다.'});
        else throw new Error();
        submitting.current=false;setBusy(false);
        requestAnimationFrame(()=>aside.current?.querySelector<HTMLElement>('[role=alert]')?.focus());
        return;
      }
      if(!data?.reportId || !data.token)throw new Error();
      setTok(data.reportId,data.token);
      recordReport({id:data.reportId,label:data.label,cat:next,catalogVersion:2,when:Date.now(),unlocked:false});
      gaEvent('next_free_reading',{source_product:source,next_product:next});
      const fallback=getTok(data.reportId)===data.token?'':'?t='+encodeURIComponent(data.token);
      location.assign('/report/'+encodeURIComponent(data.reportId)+fallback);
    } catch {
      submitting.current=false;setBusy(false);
      setIssue({message:'기본 풀이를 불러오지 못했어요. 추가 결제는 없으니 잠시 후 다시 시도해 주세요.'});
    }
  }

  if(pause)return <aside className="after-book no-print" aria-label="이번 주에 먼저 챙길 일">
    <h2>이번 주는 한 가지만 짚고 가세요</h2>
    <p>가장 먼저 받을 돈 한 건과 꼭 내야 할 돈 한 건의 날짜를 적어 보세요. 입금이 늦어지면 어느 쪽에 먼저 연락할지 정해 두셔도 좋습니다.</p>
    <button type="button" className="after-open" onClick={()=>{setOpened(true);focusHeading();}}>일주일 무료 풀이가 궁금해요 →</button>
  </aside>;
  return <aside className="after-book no-print" aria-label="다른 풀이 미리 보기" ref={aside}>
    <div className="after-label">이어서 읽을 질문</div>
    <h2 tabIndex={-1}>{sample?.question??offer.question}</h2>
    {(reference||turning||sample?.lead) && <p className="after-why">{reference??turning??sample?.lead}</p>}
    {sample && <blockquote><strong>{sample.label}</strong>{sample.body}</blockquote>}
    <div className="after-title"><strong>{product.name}</strong><span>무료 미리보기</span></div>
    <p className="after-scope">{offer.difference}</p>
    <NextReview product={coverKey(cat)}/>
    {!issue?.recover && <form className="after-start" method="post" autoComplete="off"
      aria-busy={busy} onSubmit={event=>{event.preventDefault();void read(cat);}}>
      <h3>이 책에 입력한 생년월일로 볼까요?</h3>
      {cat==='daepyo' && mode.picker(undefined,busy)}
      {cat==='duo' && <>
        <label htmlFor="next-partner">동업자의 양력 생년월일</label>
        <input id="next-partner" type="text" ref={target} inputMode="numeric" autoComplete="off" placeholder="예) 19740516"
          disabled={busy} aria-invalid={issue?.field==='partner'} aria-describedby={issue?.field==='partner'?'next-error':undefined}
          value={digits} onChange={e=>{setDigits(readNumericBirth(e.target.value).digits);setAgreed(false);setIssue(undefined);}}/>
      </>}
      {needsGender && <fieldset className="after-gender" disabled={busy} aria-describedby={issue?.field==='gender'?'next-error':undefined}>
        <legend>개인 대운 계산에 필요한 성별</legend>
        <div>{(['M','F'] as const).map(g=><label key={g}>
          <input type="radio" id={'next-gender-'+g} ref={g==='M'?genderField:undefined}
            name="next-gender" value={g} checked={gender===g} onChange={()=>{setGender(g);setAgreed(false);setIssue(undefined);}}/>
          {g==='M'?'남성':'여성'}
        </label>)}</div>
      </fieldset>}
      {(cat==='duo'||needsGender) && <label className="after-consent">
        <input type="checkbox" ref={consent} checked={agreed} disabled={busy} aria-invalid={issue?.field==='consent'}
          aria-describedby={issue?.field==='consent'?'next-error':undefined} onChange={e=>{setAgreed(e.target.checked);setIssue(undefined);}}/>
        {needsGender?'선택한 성별을 새 대운 풀이에 저장하고 계산에 쓰는 데 동의합니다. 이전 사주는 바뀌지 않습니다.':
          '두 사람의 궁합 풀이에 생년월일을 쓰는 데 동업자의 동의를 받았습니다.'}
      </label>}
      <button className="after-go" type="submit" disabled={busy} aria-describedby="after-free">
        {busy?<TigerBusy>기본 풀이를 준비하고 있어요</TigerBusy>:offer.action+' →'}
      </button>
      <small id="after-free">지금은 기본 풀이만 열려요. 결제되는 금액은 0원입니다.</small>
    </form>}
    {issue && <p role="alert" id="next-error" tabIndex={-1}>{issue.message}</p>}
    {recover?<div className="after-recover">
      <Link href="/vault">내 사주 보관함 →</Link>
      <Link href="/find">결제한 사주 다시 찾기 →</Link>
    </div>:issue?.recover==='input'?<Link href={'/reading?cat='+cat}>생년월일을 입력해 무료로 보기 →</Link>:
    <details className="after-extra">
      <summary>선택 구매 · 상세 풀이 {won(product.price)} 1회</summary>
      {source==='daepyo' && catalogVersion!==2 && cat==='decade' && <p>기존 대표 사주는 계속 읽을 수 있어요. 같은 분의 3,900원 구매가 확인되면 10년판은 차액 1,000원만 더 내면 돼요. 주문 전에 차감액을 확인하세요.</p>}
      <p>{offer.extra}</p>
    </details>}
    {ownerOptions ?? (options.length>1 && <div className="after-options">
      <span>다른 주제로 보기</span>
      {options.filter(k=>k!==cat).map(k=>
        <button type="button" key={k} disabled={busy} onClick={()=>choose(k)}>{nextOffer(source,k).option}</button>
      )}
    </div>)}
  </aside>;
}
