'use client';
import Link from 'next/link';
import {purchaseStory} from '@/lib/purchase-story';
import type {Invitation} from '@/lib/invitation';
import type {Hero,Section} from '@/lib/report-copy';
import type {Focus} from '@/lib/reading-focus';
import type {OwnerCycle} from '@/lib/owner-cycle';
import type {Journey} from '@/lib/funnel';
import type {PaidPreview} from '@/lib/paid-preview';
import {CAT_INFO,isCatKey,type CatKey} from '@/lib/report-categories';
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

type BasicKey = 'daepyo'|'calendar'|'calendar_year'|'decade'|'newyear'|'annual'|'duo'|'strategy';
export function hasBasicReading(cat:unknown):cat is BasicKey {
  return cat==='daepyo'||cat==='calendar'||cat==='calendar_year'||cat==='decade'||cat==='newyear'||cat==='annual'||cat==='duo'||cat==='strategy';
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
  consultation?:Consultation; asOf?:string; calendarQuestion?:string;invite?:Invitation; hero?:Hero; sections:Section[]; reportId:string;token?:string; wonguk?:Pillar[]; rhythm?:OwnerCycle;
  focus?:Focus|null; purchasePreview?:PaidPreview|null; journey?:Journey|null; admin?:boolean;selYear?:number;continuedFrom?:CatKey;
};

export default function BasicReading({cat,data,subject,onEdit,onOpen,busy,other}:{cat:BasicKey;data:Result;
  subject?:string;onEdit?:()=>void;onOpen:()=>void;busy:boolean;other?:boolean}) {
  const {invite,hero,sections,focus,purchasePreview:preview}=data;
  const {quote}=useStrategyQuote(cat==='strategy',false,{
    reportId:data.reportId,price:CAT_INFO.strategy.price,
    reportToken:cat==='strategy'&&typeof window!=='undefined'?tokParam(data.reportId,data.token??new URLSearchParams(location.search).get('t')):undefined,
  });
  const free=sections.filter(s=>s.free&&s.html);
  const reading=data.consultation?.current;
  const answer=firstAnswer(preview,focus);
  const from=isCatKey(data.continuedFrom)?CAT_INFO[data.continuedFrom].name:'';
  return <article className="basic-reading" id="rep">
    <header className="basic-head">
      <h2 id="rd-result-title" tabIndex={-1}>무료 기본 풀이</h2>
      <InviteShare compact invite={invite} place={onEdit?'reading':'report'} other={other}/>
    </header>
    {subject && <p className="basic-by">{subject} {onEdit && <button className="no-print" type="button" onClick={onEdit}>입력 내용 수정</button>}</p>}
    {from && <p className="basic-by">{from}에서 사용한 대표님의 출생 정보로 봤어요.</p>}
    {!reading && <ReadingOpening cat={cat} pillars={data.wonguk} starting={preview?.ownerStage==='starting'} focusId={focus?.id}/>}
    {reading?<ConcernAnswer reading={reading}/>:answer?<OwnerAnswer preview={answer} focus={focus}/>:hero && <div className="basic-lead rhero-text">
      <h2 dangerouslySetInnerHTML={{__html:hero.headline}}/>
      <p>{hero.sub}</p>
    </div>}
    {free.map((s,i)=>{
      const text=<div className="basic-text" dangerouslySetInnerHTML={{__html:s.html}}/>;
      return answer || (cat==='strategy' && i>0)
        ? <details key={s.mk} className="basic-note"><summary>{s.t}</summary>{text}</details>
        : <section key={s.mk} className="basic-article"><h3>{s.t}</h3>{text}</section>;
    })}
    {data.wonguk?.length ? <details className="basic-note"><summary>사주 원국과 풀이 근거</summary><WonGuk p={data.wonguk}/></details> : null}
    {data.rhythm && <details className="basic-note"><summary>대운과 해마다 달라지는 사업 흐름</summary>
      <OwnerRhythm rhythm={data.rhythm} focus={focus?.id}/>
    </details>}
    {sections.some(s=>!s.free && !s.html) && <PaidReadingPreview quote={quote} cat={cat} pillars={data.wonguk} focusId={focus?.id} concern={reading?.id} contextTiming={preview?.timing} starting={preview?.ownerStage==='starting'} excerptShown={!!answer}
      benefit={reading?insideConcern[reading.id]:undefined} question={reading?.paidTitle ?? data.calendarQuestion ?? (focus?.open ? undefined : focus?.question)} hasFree={free.length>0 || !!answer}
      chapters={sections.filter(s=>!s.free && !s.html).map(s=>s.t)}
      journey={data.journey} admin={data.admin} preview={reading?null:preview} busy={busy} onOpen={onOpen}/>}
    <footer className="basic-save">
      <ReportDownload asOf={data.asOf} id={data.reportId} token={data.token} year={data.selYear} paid={false}/>
      <p>전통 명리에 따른 참고 풀이입니다. 계약과 투자 전에는 실제 조건을 확인하세요.</p>
      <Link href="/vault">내 사주 보관함</Link>
    </footer>
  </article>;
}
