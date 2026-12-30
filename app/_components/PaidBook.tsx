'use client';
import {consultChapters} from '@/lib/consult-chapters';
import {concernRecap,type Consultation} from '@/lib/owner-concern';
import BookReview from './BookReview';
import useReviewedProducts from './useReviewedProducts';
import {enoughReading,finishedReview,rememberReview} from '@/lib/review-progress';
import {publicPartTitles as partTitles} from '@/lib/reviews';
import BookPages from './BookPages';
import BookContents,{BookReturn} from './BookContents';
import {jumpTo} from './ContinueBook';
import NextReading from './NextReading';
import type {NextTip} from '@/lib/next-reading';
import Link from 'next/link';
import InviteShare from '@/app/_components/InviteShare';
import type {Invitation} from '@/lib/invitation';
import {memo,useCallback,useEffect,useState} from 'react';
import {tokParam} from '@/lib/rtok';
import ReportDownload from './ReportDownload';
import {bookOrder} from '@/lib/book-order';
import {CAT_INFO, catUI, isCatKey,type CatKey} from '@/lib/report-categories';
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
import {appointmentLine,saveContractCalendar,type Appointment} from '@/lib/contract-calendar';
import './book.css';
import AnnualReader,{FeaturedMonth} from './AnnualReader';

type Report = {
  journey?:import('@/lib/funnel').Journey|null;
  productLabel?:string; solo?:boolean; catalogVersion?:2;
  continuedFrom?:CatKey; consultation?:Consultation; included?:Consultation['others'];
  asOf?:string; appointments?:Appointment[];
  invite?:Invitation; nextTip?:NextTip;
  reportId:string;title:string; book?:OwnerBook; rhythm?:OwnerCycle; months?:DecisionMonths; quote?:QuoteExample;
  focus?:Focus|null; hero?:Hero; sections:Section[]; wonguk?:Pillar[]; admin?:boolean; selYear?:number;
  seun?:{hanja:string}; token?:string;
};

function AnswerToPreview({reading,reply,resume=false}:{resume?:boolean;reading:Consultation['current'];reply?:string[]}){
  if(!reading.bridge||!reply?.length)return null;
  return <div className="bk-part bk-reply">
    <h2>{reading.bridge.issue}</h2>
    {resume?<details className="basic-note"><summary>무료로 읽은 첫 문단 다시 보기</summary><p>{reading.bridge.hint}</p></details>:<p>{reading.bridge.hint}</p>}
    {reply.map(p=><p key={p}>{p}</p>)}
  </div>;
}

function ConsultationText({id,lines,resume=false}:{resume?:boolean;id:Consultation['current']['id'];lines:string[]}) {
  return consultChapters(id,lines).map(({title,paragraphs},part)=>
    <div className="bk-part" key={part}>
      {title && <h3>{title}</h3>}
      {paragraphs.map((p,i)=>resume && !part && !i
        ? <details key={i} className="basic-note"><summary>무료로 읽은 첫 문단 다시 보기</summary><p>{p}</p></details>
        : <p key={i}>{p}</p>)}
    </div>);
}

// 결제 안내·공유 상태가 갱신되어도 목차에서 참조하는 소제목을 교체하지 않는다.
const ChapterBody=memo(function ChapterBody({html}:{html:string}){
  return <div className="bk-original" dangerouslySetInnerHTML={{__html:html}}/>;
});

// 진입 경로에 따라 첫 장이 달라지므로, 실제로 열린 장의 번호로 연결한다.
function IncludedChapters({chapters,offset}:{chapters:Section[];offset:number}){
  const links=offset?[{index:0,text:'대표 사주'}]:[];
  chapters.forEach((chapter,i)=>{
    const text=partTitles[chapter.mk];
    if(text)links.push({index:offset+i,text});
  });
  if(links.length<2)return null;
  return <nav aria-label="구매한 풀이 바로가기" className="bk-parts no-print">
    {links.map(link=><button type="button" key={link.index} onClick={()=>{
      const target=document.getElementById('bk-section-'+link.index);
      if(target)jumpTo(target);
    }}>{link.text}</button>)}
  </nav>;
}

export default function PaidBook({data,cat,level,justPaid,busy,switchYear,noticeId}:{
  data:Report; cat?:string|null; level:number; justPaid?:boolean; busy:boolean;
  switchYear:(year:number)=>void; noticeId:'purchase-status'|'purchase-success';
}) {
  const {reportId:id,hero,quote,months,wonguk,appointments}=data;
  const [chosen,setChosen]=useState<{id:string;gender:'M'|'F';book:OwnerBook;rhythm:OwnerCycle;sections:Section[];consultation?:Consultation;included?:Consultation['others']}>();
  const [downloadHelp,setDownloadHelp]=useState<string>();
  const [calculating,setCalculating]=useState(false);
  const [error,setError]=useState(false);
  const active=chosen?.id===id?chosen:undefined;
  const consultation=active?.consultation??data.consultation;
  const included=consultation?.others??active?.included??data.included;
  const book=active?.book??data.book, rhythm=active?.rhythm??data.rhythm;
  async function calculate(gender:'M'|'F'){
    if(calculating)return;
    setCalculating(true);setError(false);
    try{
      const t=tokParam(id,data.token || (location.pathname.startsWith('/report/')?new URLSearchParams(location.search).get('t'):null));
      const response=await fetch('/api/report/get',{method:'POST',body:new URLSearchParams({id,t,gender,asOf:data.asOf??'',year:String(data.selYear??'')})});
      if(!response.ok) throw new Error();
      const result=await response.json();
      if(!result.book || !result.rhythm?.cycle || !Array.isArray(result.sections)) throw new Error();
      setChosen({id,gender,book:result.book,rhythm:result.rhythm,sections:result.sections,consultation:result.consultation,included:result.included});
    }catch{setError(true);}
    finally{setCalculating(false);}
  }
  const product=data.productLabel??(isCatKey(cat) ? CAT_INFO[cat].name : '사주 리포트');
  const [readId,setReadId]=useState<string>();
  const [sentId,setSentId]=useState<string>();
  const onRead=useCallback(()=>setReadId(id),[id]);
  useEffect(()=>{if(enoughReading(id))setReadId(id);},[id]);
  const eligible=!data.admin && level>0 && readId===id && !finishedReview(id,product);
  const reviewed=useReviewedProducts(eligible);
  const showReview=!!(eligible && reviewed && !finishedReview(id,product,reviewed));
  const {chapters,more}=bookOrder(active?.sections ?? data.sections,level,!!book);
  // 무료 참고 자료는 선택지에서 빼되, 뒤에 오는 유료 장의 실제 번호는 그대로 둔다.
  const chapterNames=[...(book?.chapters.map(c=>c.label)??[]),...chapters.map(s=>s.free?'':partTitles[s.mk]??s.t)];
  const annual=cat==='newyear' && level>=2;
  const combinedDates=level>=2 && chapters.some(s=>s.mk==='曆年') && chapters.some(s=>s.mk==='擇');
  const hasMenu=!annual && (chapterNames.length>=4 || !!included?.length);
  const extras:Record<string,string>={};
  if(consultation)extras['bk-first']='처음 읽은 기본 풀이';
  if(months)extras['bk-months']='12개월 사업 수첩과 두 달 비교';
  if(rhythm)extras['bk-cycle']='대운과 연도별 사업운';
  if(wonguk?.length)extras['bk-chart']='내 사주 원국';
  const pdf={id,asOf:data.asOf,year:data.selYear,token:data.token,gender:active?.gender};
  const status=data.admin?'관리자 열람':justPaid?'결제 완료':'구매한 풀이';
  const label=(i:number)=>String(i+1).padStart(2,'0');
  return <main className="paid-book" id="main-content">
    <header className="bk-top no-print">
      <Link href="/" aria-label="낙찰사주 홈"><img src="/brand/pwa-192.png" width="34" height="34" alt=""/>낙찰사주</Link>
      <ReportDownload {...pdf} onRequest={()=>setDownloadHelp(id)}/>
    </header>
    {downloadHelp===id && <aside className="bk-help no-print" aria-label="PDF 저장 도움말">
      <p role="status">파일 앱의 다운로드 폴더에서 ‘낙찰사주’를 찾아보세요.</p>
      <details>
        <summary>PDF가 보이지 않나요?</summary>
        <p>아래에서 PDF를 열고 휴대폰 공유 메뉴의 ‘파일에 저장’이나 다운로드를 선택하세요.</p>
        <ReportDownload {...pdf} inline/>
        <p>앱에서 새 창이 열리지 않으면 크롬이나 사파리에서 낙찰사주를 열고 ‘결제한 사주 다시 찾기’를 이용하세요. 다시 결제할 필요는 없어요.</p>
      </details>
    </aside>}
    {annual && <AnnualReader key={id} id={id} sections={data.sections} firstVisit={justPaid} admin={data.admin} hasChart={!!wonguk?.length} />}
    <article id="rep">
      {!annual && <BookContents key={id} id={id} firstVisit={justPaid} admin={data.admin} sections={active?.sections??data.sections}/>}
      <header className="bk-intro" tabIndex={-1} id={noticeId}>
        <div className="iv-status-line">
          <p className="bk-status" role="status">{status}{book?' · '+product:''}</p>
          <InviteShare place="paid" compact invite={data.invite}/>
        </div>
        <h1>{consultation?.current.question || book?.title || product}</h1>
        <p className="bk-by">{book && !consultation ? data.title.replace(/ · [가-힣]{2} 일주$/, '') : data.title}</p>
        {data.catalogVersion===2 && level>=2 && <IncludedChapters chapters={chapters} offset={book?.chapters.length??0}/>}
        {consultation?.answer ? <div className="bk-answer bk-consult">
          <AnswerToPreview reading={consultation.current} reply={consultation.reply} resume={justPaid}/>
          <h2>{consultation.current.paidTitle}</h2>
          <ConsultationText id={consultation.current.id} lines={consultation.answer} resume={!!justPaid && !consultation.current.bridge && consultation.current.excerpt===consultation.answer[0]}/>
          {consultation.depth && <div className="bk-part">
            <h3>내 사주에서 올해가 다르게 느껴지는 이유</h3>
            {consultation.depth.map(p=><p key={p}>{p}</p>)}
          </div>}
        </div> : book ? <div className="bk-answer">
          {book.question && <h2>{book.question}</h2>}
          <p>{book.answer}</p>
          {book.advice && <section className="bk-advice">
            <h3>{book.advice.preview.question}</h3>
            {book.advice.steps.map(step => <p key={step}>{step}</p>)}
          </section>}
        </div> : hero && cat!=='ijeon' && <div className="bk-answer">
          {cat==='calendar' && appointments?.length===3
            ? <><h2>계약을 앞두고 표시할 세 날짜</h2><dl className="bk-dates">
              {appointments.map(item=>{
                const {action,when,note}=appointmentLine(item);
                return <div key={item.purpose}><dt>{action}</dt><dd><time dateTime={item.ymd}>{when}</time>{note && <span>{note}</span>}</dd></div>;
              })}
            </dl></>
            : <h2 dangerouslySetInnerHTML={{__html:hero.headline}} />}
          {cat!=='calendar' && <p><b>{hero.label}{!annual && <> · {hero.big ?? hero.score}{hero.unit ?? '점'}</>}</b></p>}
          <p>{hero.sub}</p>
          {combinedDates && !chapters.some(s=>s.mk==='較詳') && <p className="no-print">
            비교할 날짜가 있나요? <Link href="/taekil" style={{textDecoration:'underline'}}>후보일 2~3개 고르기</Link><br/>
            같은 생년월일과 구매 기록으로 조회하고, 추가 결제 금액이 0원인지 확인하세요.
          </p>}
          {annual && wonguk && <FeaturedMonth pillars={wonguk}/>}
        </div>}
      </header>
      {catUI(cat ?? undefined).yearBar && data.selYear && <YearBar year={data.selYear} hanja={data.seun?.hanja} busy={busy} onChange={switchYear} />}
      {book?.chapters.map((chapter,i)=><section className="bk-chapter" key={chapter.label} id={'bk-section-'+i}>
        <div className="bk-index"><span>{label(i)}　{chapter.label}</span>{hasMenu && <BookReturn/>}</div>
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
      {chapters.map((s,i)=><section key={i} className="bk-chapter" data-place={s.mk==='宅'?true:undefined} data-year-topics={annual && s.mk==='丁結' ? true : undefined} id={'bk-section-'+((book?.chapters.length??0)+i)}>
        <div className="bk-index"><span>{s.free && ['伴序','年序','曆'].includes(s.mk)?(s.mk==='曆'?'참고 · 날짜별 달력':'참고 · 기본 풀이'):label((book?.chapters.length??0)+i)}</span>{hasMenu && <BookReturn/>}</div>
        <h2>{s.t}</h2>
        <ChapterBody html={s.html}/>
      </section>)}
      {book && <section className="bk-closing">
        <h2>대표님 사주에 오래 남는 힘</h2>
        <p>{book.closing}</p>
      </section>}
      {!!included?.length && <section className="bk-questions bk-included" aria-label="함께 읽는 고민">
        <h2>{consultation?'나머지 여섯 고민':'일곱 가지 사업 고민'}</h2>
        <p>대표님 사주로 풀었습니다. 모두 이번 구매에 포함돼요.</p>
        {included.map(row=><details key={row.id} id={'bk-topic-'+row.id}>
          <summary>{row.question}</summary>
          {[row.opening,row.basis,row.past,row.now,row.clue].map((line,i)=><p key={i}>{line}</p>)}
          <AnswerToPreview reading={row} reply={row.reply}/>
          <h3>{row.paidTitle}</h3>
          <ConsultationText id={row.id} lines={row.answer}/>
          <BookReturn/>
        </details>)}
      </section>}
      {!!book?.extraAnswers?.length && <section className="bk-questions bk-cases" aria-label="구매에 포함된 실전 사례">
        <h2>내 일에 대입해 보는 사례</h2>
        <p>이미 구매하신 풀이에 포함돼요. PDF에도 함께 담았습니다.</p>
        {consultation && book.advice && <details>
          <summary>{book.advice.preview.question}</summary>
          <p>{book.answer}</p>
          {book.advice.steps.map((line,i)=><p key={i}>{line}</p>)}
        </details>}
        {book.extraAnswers.map(q=><details key={q.topic}>
          <summary><b>{q.topic}</b>{q.question}</summary>
          <p>{q.answer}</p>
          <h3>{q.caseQuestion}</h3>
          {q.steps.map(line=><p key={line}>{line}</p>)}
        </details>)}
      </section>}
      <div data-book-block="" aria-label="저장과 부록">
      {showReview && <BookReview key={id} id={id} product={product} chapters={chapterNames} reading={data.journey?.id}
        onSent={()=>{rememberReview(id,product);setSentId(id);}}/>}
      {sentId===id && <p className="no-print" role="status">후기를 받았습니다. 관리자가 확인한 뒤 공개됩니다.</p>}
      <InviteShare place="finish" invite={data.invite}/>
      <div className="bk-save no-print">
        <ReportDownload {...pdf} />
        <p>앱에서 다운로드가 안 되면 아래에서 PDF를 열어 공유 메뉴로 저장하세요.</p>
        <ReportDownload {...pdf} inline />
        {level>=2 && appointments?.length===3 && <>
          <button type="button" className="bk-calendar" onClick={()=>saveContractCalendar(appointments)}>계약 핵심 3일 달력 파일 받기 (.ics)</button>
          <p>받은 파일을 달력 앱에서 열면 견적·서명·수금 일정을 한 건씩 추가할 수 있어요. 이름과 생년월일은 들어가지 않아요.</p>
        </>}
      </div>
      {!data.admin && level>0 && isCatKey(cat) &&
        <NextReading sourceReading={!data.admin && cat==='daepyo'?data.journey?.id:undefined} dates={consultation?.current.dates} key={id} id={id} source={cat} solo={data.solo} catalogVersion={data.catalogVersion} continuedFrom={data.continuedFrom} token={data.token} focus={data.focus?.id} tip={data.nextTip} rhythm={rhythm} chosenGender={active?.gender} concern={consultation?.current.id}/>}
      {(consultation || quote || months || rhythm || more.length>0 || wonguk?.length || chapters.some(s=>s.mk==='策')) && <section className="bk-extra app">
        <h2>부록</h2>
        {consultation && <details id="bk-first"><summary>{extras['bk-first']}</summary>
          <h3>{consultation.current.question}</h3>
          <p><b>{consultation.current.personal?.question??consultation.current.opening}</b></p>
          {concernRecap(consultation.current).map((line,index)=><p key={index}>{line}</p>)}
        </details>}
        {quote && <details><summary>내 금액으로 견적 계산하기</summary><QuotePractice key={id} example={quote}/></details>}
        {months && <details id="bk-months"><summary>{extras['bk-months']}</summary><DecisionCalendar key={id} months={months} focus={data.focus?.id} /></details>}
        {chapters.some(s=>s.mk==='策') && <details><summary>운영 자금 계산하기</summary><CashRunway key={id}/></details>}
        {rhythm && <details id="bk-cycle"><summary>{extras['bk-cycle']}</summary><OwnerRhythm rhythm={rhythm} focus={data.focus?.id}/></details>}
        {!!wonguk?.length && <details id="bk-chart"><summary>{extras['bk-chart']}</summary><WonGuk p={wonguk}/></details>}
        {more.length>0 && <details><summary>주제별 원문과 명리 해설</summary>
          <p>본문에서 읽은 사례도 함께 실었어요. 궁금한 부분만 골라 보세요.</p>
          {more.map(s=><details key={s.mk} className="bk-source">
            <summary>{s.t}</summary>
            <div className="bk-original" dangerouslySetInnerHTML={{__html:s.html}}/>
          </details>)}
        </details>}
        {hasMenu && <BookReturn/>}
      </section>}
      <footer className="bk-end">
        <p>전통 명리로 풀어 본 참고 자료입니다. 계약과 투자 전에는 실제 조건과 비용을 확인하세요.</p>
        <Link href="/vault">내 사주 보관함</Link>
        <Link prefetch={false} href={supportHref('pay',id)}>구매 문의</Link>
      </footer>
      </div>
    </article>
    <BookPages key={'pages-'+id} id={id} annual={annual} sections={active?.sections??data.sections} admin={data.admin} firstVisit={justPaid}
      showReview={showReview} onRead={!data.admin && level>0 ? onRead : undefined}/>
  </main>;
}
