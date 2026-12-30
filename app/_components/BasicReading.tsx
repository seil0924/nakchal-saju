'use client';
import Link from 'next/link';
import {purchaseStory} from '@/lib/purchase-story';
import type {Invitation} from '@/lib/invitation';
import type {Hero,Section} from '@/lib/report-copy';
import type {Focus} from '@/lib/reading-focus';
import type {OwnerCycle} from '@/lib/owner-cycle';
import type {Journey} from '@/lib/funnel';
import {trackFunnel} from '@/lib/funnel-client';
import type {PaidPreview} from '@/lib/paid-preview';
import {CAT_INFO,isCatKey,type CatKey} from '@/lib/report-categories';
import {PRICE_SOLO} from '@/lib/constants';
import {useRef,useState} from 'react';
import {selectedMonth} from '@/lib/book-position';
import ReadingFocus from './ReadingFocus';
import YearBar from './YearBar';
import TaekilAccess from './TaekilAccess';
import {ReadingPath} from './ReadingPath';
import ConcernAnswer from './ConcernAnswer';
import {insideConcern,type Consultation} from '@/lib/owner-concern';
import InviteShare from './InviteShare';
import WonGuk, {type Pillar} from './WonGuk';
import OwnerRhythm from './OwnerRhythm';
import OwnerAnswer,{firstAnswer} from './OwnerAnswer';
import {useStrategyQuote} from './useStrategyQuote';
import {tokParam} from '@/lib/rtok';
import PaidReadingPreview from './PaidReadingPreview';
import ReportDownload from './ReportDownload';
import './basic-reading.css';

type BasicKey = CatKey;
export function hasBasicReading(cat:unknown):cat is BasicKey {
  return typeof cat==='string' && isCatKey(cat);
}
export function ReadingOpening({cat,pillars,starting,focusId}:{cat:CatKey;pillars?:Pillar[];starting?:boolean;focusId?:string}) {
  const opening=purchaseStory(cat,pillars,{starting,focusId});
  if(!opening)return null;
  return <section className="personal-opening" data-personal-opening>
    <h2>{opening.heading}</h2>
    <p><b>{opening.dayName} 일주</b> · {opening.basis}</p>
    <p>{opening.story}</p>
  </section>;
}
type Result = {
  solo?:boolean;hasGender?:boolean;
  consultation?:Consultation; asOf?:string; calendarQuestion?:string;invite?:Invitation; hero?:Hero; sections:Section[]; reportId:string;token?:string; wonguk?:Pillar[]; rhythm?:OwnerCycle;
  focus?:Focus|null; purchasePreview?:PaidPreview|null; journey?:Journey|null; admin?:boolean;seun?:{hanja:string};selYear?:number;continuedFrom?:CatKey;
};

function FreeMonths({html,id}:{html:string;id:string}) {
  const [month,setMonth]=useState(()=>selectedMonth(id,false)==='2'?2:1);
  return <section className="free-months" aria-label="2027년 무료 풀이">
    <div role="group" aria-label="무료 풀이 선택">
      {['한 해의 변화','1월','2월'].map((label,n)=>
        <button key={label} type="button" aria-pressed={month===n} onClick={()=>setMonth(n)}>{label}</button>)}
    </div>
    <div className="basic-text" data-month={month} dangerouslySetInnerHTML={{__html:html}}/>
  </section>;
}

export default function BasicReading({cat,data,subject,onEdit,onOpen,busy,other,switchYear,bidCheck,agency}:{cat:BasicKey;data:Result;
  switchYear?:(y:number)=>void;bidCheck?:boolean;agency?:React.ReactNode;subject?:string;onEdit?:()=>void;onOpen:()=>void;busy:boolean;other?:boolean}) {
  const {invite,hero,sections,focus,purchasePreview:preview}=data;
  const solo=cat==='strategy'&&data.solo===true;
  const storyCat=solo?'annual':cat;
  const needsGender=data.hasGender===false && (cat==='daepyo'||cat==='decade'||cat==='strategy');
  const {quote}=useStrategyQuote(!agency&&!needsGender&&sections.some(s=>!s.free&&!s.html),false,{
    cat,reportId:data.reportId,price:solo?PRICE_SOLO:CAT_INFO[cat].price,
    reportToken:typeof window!=='undefined'?tokParam(data.reportId,data.token??new URLSearchParams(location.search).get('t')):undefined,
  });
  const full=useRef<HTMLDetailsElement>(null);
  const free=sections.filter(s=>s.free&&s.html);
  const chosen=focus?.open?free.find(s=>s.mk===focus.mk):undefined;
  if(chosen)free.unshift(...free.splice(free.indexOf(chosen),1));
  // Older reports with a different layout keep their complete original text.
  const months=cat==='newyear' && free.find(s=>s.mk==='丁序' &&
    s.html.split('<div class="interpretation-cards">').length===4 &&
    s.html.includes('<h3>1월 ·') && s.html.includes('<h3>2월 ·'));
  const remaining=free.filter(s=>s!==months);
  const reading=data.consultation?.current;
  const answer=firstAnswer(preview,focus);
  const from=isCatKey(data.continuedFrom)?CAT_INFO[data.continuedFrom].name:'';
  return <article className="basic-reading" id="rep">
    <header className="basic-head">
      <h2 id="rd-result-title" tabIndex={-1}>무료 기본 풀이</h2>
      <InviteShare compact invite={invite} place={onEdit?'reading':'report'} other={other}/>
    </header>
    {!agency && sections.some(s=>!s.free && !s.html) && <ReadingPath target="reading-price" cat={cat} price={quote?.price} onJump={()=>trackFunnel(data.journey,'offer_jump',data.admin)}/>}
    {subject && <p className="basic-by">{subject} {onEdit && <button className="no-print" type="button" onClick={onEdit}>입력 내용 수정</button>}</p>}
    {from && <p className="basic-by">{from}에서 사용한 대표님의 출생 정보로 봤어요.</p>}
    {data.selYear && switchYear && ['balju','gunghap','daeun'].includes(cat) && <YearBar year={data.selYear} hanja={data.seun?.hanja} busy={busy} onChange={switchYear}/>}
    {!reading && !answer && !hero?.headline && <ReadingOpening cat={storyCat} pillars={data.wonguk} starting={preview?.ownerStage==='starting'} focusId={focus?.id}/>}
    {reading?<ConcernAnswer reading={reading} onTraitOpen={()=>trackFunnel(data.journey,'trait_open',data.admin)}/>:answer?<OwnerAnswer preview={answer} focus={focus}/>:hero && <div className="basic-lead rhero-text">
      <h2 dangerouslySetInnerHTML={{__html:hero.headline}}/>
      {['gunghap','bigyo','balju','sajeong','daeun','ijeon'].includes(cat)&&<p><b>{hero.label} · {hero.big??hero.score}{hero.unit??'점'}</b></p>}
      <p>{hero.sub}</p>
    </div>}
    {focus&&!answer&&!reading&&<ReadingFocus focus={focus} onRead={()=>{if(full.current){full.current.open=true;full.current.scrollIntoView({block:'start'});}}}/>}
    {months && <FreeMonths key={data.reportId} html={months.html} id={data.reportId}/>}
    {!!(remaining.length||data.wonguk?.length||data.rhythm) && <details className="basic-note basic-more" ref={full} open={!!chosen}>
      <summary>{months?'내 사주 원국과 풀이 근거':cat==='newyear'?'1·2월 무료 풀이와 내 원국':cat==='sajeong'?'오늘의 해석과 7일 흐름 무료로 보기':answer||reading?'내 사주 원국과 나머지 무료 풀이':'무료 풀이 전문과 사주 원국'}</summary>
    {!reading && hero?.headline && <ReadingOpening cat={storyCat} pillars={data.wonguk} starting={preview?.ownerStage==='starting'} focusId={focus?.id}/>}
    {cat==='sajeong' && <TaekilAccess bidCheck={bidCheck}/>}
    {remaining.map((s,i)=>{
      const text=<div className="basic-text" dangerouslySetInnerHTML={{__html:s.html}}/>;
      return i>0
        ? <details key={s.mk} className="basic-note"><summary>{s.t}</summary>{text}</details>
        : <section key={s.mk} className="basic-article"><h3>{s.t}</h3>{text}</section>;
    })}
    {data.wonguk?.length ? <details className="basic-note"><summary>사주 원국과 풀이 근거</summary><WonGuk p={data.wonguk}/></details> : null}
    {data.rhythm && <details className="basic-note"><summary>대운과 해마다 달라지는 사업 흐름</summary>
      <OwnerRhythm rhythm={data.rhythm} focus={focus?.id}/>
    </details>}
    </details>}
    {agency ?? ((cat==='balju'||sections.some(s=>!s.free && !s.html)) && <PaidReadingPreview solo={solo} quote={quote} cat={cat} pillars={data.wonguk} focusId={focus?.id} reading={reading} concern={reading?.id} contextTiming={preview?.timing} starting={preview?.ownerStage==='starting'} excerptShown={!!answer}
      needsGender={needsGender} benefit={reading?insideConcern[reading.id]:undefined} question={reading?.paidTitle ?? data.calendarQuestion ?? (focus?.open ? undefined : focus?.question)} hasFree={free.length>0 || !!answer}
      chapters={sections.filter(s=>!s.free && !s.html).map(s=>s.t)}
      journey={data.journey} admin={data.admin} preview={reading?null:preview} busy={busy} onOpen={onOpen}/>)}
    <footer className="basic-save">
      <ReportDownload asOf={data.asOf} id={data.reportId} token={data.token} year={data.selYear} paid={false}/>
      <p>전통 명리에 따른 참고 풀이입니다. 계약과 투자 전에는 실제 조건을 확인하세요.</p>
      <Link href="/vault">내 사주 보관함</Link>
    </footer>
  </article>;
}
