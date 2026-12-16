'use client';
import Link from 'next/link';
import InviteShare from '@/app/_components/InviteShare';
import type {Invitation} from '@/lib/invitation';
import {useState} from 'react';
import {tokParam} from '@/lib/rtok';
import ReportDownload from './ReportDownload';
import {bookOrder} from '@/lib/book-order';
import {CAT_INFO, catUI, isCatKey} from '@/lib/report-categories';
import type {OwnerBook} from '@/lib/owner-book';
import type {OwnerCycle} from '@/lib/owner-cycle';
import type {DecisionMonths} from '@/lib/decision-months';
import type {QuoteExample} from '@/lib/quote-example';
import type {Section, Hero} from '@/lib/report-copy';
import type {Focus} from '@/lib/reading-focus';
import {supportHref} from '@/lib/support';
import DecisionCalendar from './DecisionCalendar';
import OwnerRhythm from './OwnerRhythm';
import QuotePractice from './QuotePractice';
import CashRunway from './CashRunway';
import WonGuk, {type Pillar} from './WonGuk';
import YearBar from './YearBar';
import './book.css';

type Report = {
  invite?:Invitation;
  reportId:string;title:string; book?:OwnerBook; rhythm?:OwnerCycle; months?:DecisionMonths; quote?:QuoteExample;
  focus?:Focus|null; hero?:Hero; sections:Section[]; wonguk?:Pillar[]; admin?:boolean; selYear?:number;
  seun?:{hanja:string}; token?:string;
};

export default function PaidBook({data,cat,level,justPaid,busy,switchYear,noticeId,onCalendar}:{
  data:Report; cat?:string|null; level:number; justPaid?:boolean; busy:boolean;
  onCalendar?:()=>void; switchYear:(year:number)=>void; noticeId:'purchase-status'|'purchase-success';
}) {
  const {reportId:id,hero,quote,months,wonguk}=data;
  const [chosen,setChosen]=useState<{id:string;gender:'M'|'F';book:OwnerBook;rhythm:OwnerCycle}>();
  const [calculating,setCalculating]=useState(false);
  const [error,setError]=useState(false);
  const active=chosen?.id===id?chosen:undefined;
  const book=active?.book??data.book, rhythm=active?.rhythm??data.rhythm;
  async function calculate(gender:'M'|'F'){
    if(calculating)return;
    setCalculating(true);setError(false);
    try{
      const t=tokParam(id,data.token || (location.pathname.startsWith('/report/')?new URLSearchParams(location.search).get('t'):null));
      const response=await fetch('/api/report/get',{method:'POST',body:new URLSearchParams({id,t,gender})});
      if(!response.ok) throw new Error();
      const result=await response.json();
      if(!result.book || !result.rhythm?.cycle) throw new Error();
      setChosen({id,gender,book:result.book,rhythm:result.rhythm});
    }catch{setError(true);}
    finally{setCalculating(false);}
  }
  const product=isCatKey(cat) ? CAT_INFO[cat].name : '사주 리포트';
  const {chapters,more}=bookOrder(data.sections,level,!!book);
  const pdf={id,year:data.selYear,token:data.token,gender:active?.gender};
  const status=data.admin?'관리자 열람':justPaid?'결제 완료':'구매한 풀이';
  const label=(i:number)=>String(i+1).padStart(2,'0');
  return <main className="paid-book" id="main-content">
    <header className="bk-top no-print">
      <Link href="/" aria-label="낙찰사주 홈"><img src="/brand/pwa-192.png" width="34" height="34" alt=""/>낙찰사주</Link>
      <ReportDownload {...pdf}/>
    </header>
    <article id="rep">
      <header className="bk-intro" tabIndex={-1} id={noticeId}>
        <div className="iv-status-line">
          <p className="bk-status" role="status">{status}{book?' · '+product:''}</p>
          <InviteShare place="paid" compact invite={data.invite}/>
        </div>
        <h1>{book?.title || product}</h1>
        <p className="bk-by">{data.title}</p>
        {book ? <div className="bk-answer">
          {book.question && <h2>{book.question}</h2>}
          <p>{book.answer}</p>
          {book.advice && <section className="bk-advice">
            <h3>{book.advice.preview.question}</h3>
            <p>{book.advice.preview.first}</p>
            {book.advice.steps.map(step => <p key={step}>{step}</p>)}
          </section>}
        </div> : hero && cat!=='ijeon' && <div className="bk-answer">
          <h2 dangerouslySetInnerHTML={{__html:hero.headline}} />
          {cat!=='calendar' && <p><b>{hero.label} · {hero.big ?? hero.score}{hero.unit ?? '점'}</b></p>}
          <p>{hero.sub}</p>
        </div>}
      </header>
      {catUI(cat ?? undefined).yearBar && data.selYear && <YearBar year={data.selYear} hanja={data.seun?.hanja} busy={busy} onChange={switchYear} />}
      {book?.chapters.map((chapter,i)=><section className="bk-chapter" key={chapter.label}>
        <div className="bk-index">{label(i)}　{chapter.label}</div>
        <h2>{chapter.title}</h2>
        {chapter.label==='대운과 재물의 시기' && !data.rhythm?.cycle && <div className="bk-gender no-print" role="group" aria-label="개인 대운 계산">
          <b>대운을 보려면 성별을 선택하세요</b>
          <p>지금 보는 풀이와 PDF에만 반영합니다. 추가 비용은 없어요.</p>
          {(['M','F'] as const).map(g=><button type="button" key={g} aria-pressed={active?.gender===g} disabled={calculating} onClick={()=>calculate(g)}>{g==='M'?'남성':'여성'}</button>)}
          <div role="status">{calculating?'대운을 계산하고 있어요.':error?'계산하지 못했어요. 잠시 후 다시 선택해 주세요.':active?'대운 풀이를 아래에 반영했습니다.':''}</div>
        </div>}
        {chapter.paragraphs.map((line,j)=>line.startsWith('“') && line.endsWith('”')
          ? <blockquote key={j}>{line}</blockquote> : <p key={j}>{line}</p>)}
        {chapter.years?.map(y=><section className="bk-year" key={y.title}><h3>{y.title}</h3>
          {y.body.map((p,j)=><p key={j}>{p}</p>)}</section>)}
      </section>)}
      {chapters.map((s,i)=><section key={i} className="bk-chapter">
        <div className="bk-index">{label((book?.chapters.length??0)+i)}</div>
        <h2>{s.t}</h2>
        <div className="bk-original" dangerouslySetInnerHTML={{__html:s.html}} />
      </section>)}
      {book && <section className="bk-closing">
        <h2>대표님 사주에 오래 남는 힘</h2>
        <p>{book.closing}</p>
      </section>}
      <InviteShare place="finish" invite={data.invite}/>
      <div className="bk-save no-print">
        <ReportDownload {...pdf} />
        <p>앱에서 다운로드가 안 되면 아래에서 PDF를 열어 공유 메뉴로 저장하세요.</p>
        <ReportDownload {...pdf} inline />
        {onCalendar && <button type="button" className="bk-calendar" onClick={onCalendar}>30일 길일을 달력에 저장하기 (.ics)</button>}
      </div>
      {(quote || months || rhythm || more.length>0 || wonguk?.length || chapters.some(s=>s.mk==='策')) && <section className="bk-extra app">
        <h2>부록</h2>
        {quote && <details><summary>내 금액으로 견적 계산하기</summary><QuotePractice key={id} example={quote}/></details>}
        {months && <details><summary>12개월 사업 수첩과 두 달 비교</summary><DecisionCalendar key={id} months={months} focus={data.focus?.id} /></details>}
        {chapters.some(s=>s.mk==='策') && <details><summary>운영 자금 계산하기</summary><CashRunway key={id}/></details>}
        {rhythm && <details><summary>대운과 연도별 사업운</summary><OwnerRhythm rhythm={rhythm} focus={data.focus?.id}/></details>}
        {!!wonguk?.length && <details><summary>내 사주 원국</summary><WonGuk p={wonguk}/></details>}
        {more.length>0 && <details><summary>명리 해설과 거래 사례 더 읽기</summary>
          {more.map((s,i)=><section key={i} className="bk-chapter">
            <h2>{s.t}</h2>
            <div className="bk-original" dangerouslySetInnerHTML={{__html:s.html}}/>
          </section>)}
        </details>}
      </section>}
      <footer className="bk-end">
        <p>전통 명리로 풀어 본 참고 자료입니다. 계약과 투자 전에는 실제 조건과 비용을 확인하세요.</p>
        <Link href="/vault">내 사주 보관함</Link>
        <Link prefetch={false} href={supportHref('pay',id)}>구매 문의</Link>
      </footer>
    </article>
  </main>;
}
