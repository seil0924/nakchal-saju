'use client';
import {purchaseStory} from '@/lib/purchase-story';
import type {OwnerConcern} from '@/lib/owner-concern';
import ReportCover from './ReportCover';
import PersonalQuestions from './PersonalQuestions';
import {readingExample} from '@/lib/reading-example';
import type {Pillar} from './WonGuk';
import ReadingClue from './ReadingClue';
import ReadingHistory from './ReadingHistory';
import FunnelObserver from './FunnelObserver';
import type { Journey } from '@/lib/funnel';
import { useId } from 'react';
import {ownerContents} from '@/lib/owner-topics';
import type { PaidPreview } from '@/lib/paid-preview';
import { CAT_INFO, type CatKey } from '@/lib/report-categories';
import { purchaseGuide } from '@/lib/purchase-guide';
import { won } from '@/lib/constants';
import './purchase-guide.css';

export default function PaidReadingPreview({ quote, pillars, focusId, concern, contextTiming, starting, preview, question, benefit, cat, chapters=[], onOpen, busy=false, journey, admin, excerptShown=false, hasFree=true }: {
  quote?:import('@/lib/strategy-price').StrategyQuote; focusId?:string; concern?:OwnerConcern; contextTiming?:PaidPreview['timing']; starting?:boolean;
  pillars?: Pillar[]; journey?: Journey | null; admin?: boolean; excerptShown?: boolean; hasFree?: boolean;
  benefit?:string; question?:string; preview?: PaidPreview | null; cat?: CatKey; chapters?:string[]; onOpen:()=>void; busy?:boolean;
}) {
  const id=useId();
  const key=cat ?? preview?.cat;
  if(!key) return null;
  const example=preview ? null : readingExample(key,pillars);
  const story=purchaseStory(key,pillars,{concern,starting,focusId,timing:contextTiming??preview?.timing});
  const contents=key==='daepyo'?ownerContents:chapters;
  const product=CAT_INFO[key], guide=purchaseGuide[key], price=won(quote?.price??product.price);
  const covered=quote?.price===0;
  return <FunnelObserver journey={journey} event="preview_view" admin={admin}>
    <section id="paid-reading-preview" className="unlock-guide no-print" aria-labelledby={id}>
      {(preview?.advice && (!excerptShown || preview.fortune || preview.excerpt !== preview.advice.first) || preview?.timing || (preview && !excerptShown && !preview.advice) || (example && hasFree)) && <details className="basic-note free-sample">
        <summary>무료 사례와 시기 더 읽기</summary>
      {preview?.advice && (!excerptShown || preview.fortune || preview.excerpt !== preview.advice.first) && <div className="unlock-advice">
        <b>내 사주에 맞는 제안 · 무료 미리보기</b>
        <p>{preview.advice.first}</p>
      </div>}
      {preview?.timing && <ReadingClue timing={preview.timing}/>}
      {preview && !excerptShown && !preview.advice && <div className="unlock-advice"><b>{preview.excerptTitle}</b><p>{preview.excerpt}</p></div>}
      {example && hasFree && <div className="unlock-advice" data-personal-example>
        <b>내 사주로 먼저 보기 · 무료</b>
        <h3>{example.title}</h3>
        <p>{example.scene}</p>
        <p>{example.basis}</p>
      </div>}
      </details>}
      {example && !hasFree && <div className="unlock-advice"><h3>{example.title}</h3><p>{example.scene}</p><p>{example.basis}</p></div>}
      {(hasFree || example) && <div className="free-stop"><b>여기까지 무료</b></div>}
      <div className="unlock-box">
        <div className="unlock-heading chapter-locked">
          <ReportCover item={key}/>
          <div><small>유료 상세 풀이 · 선택 구매</small><h2 id={id}>{product.name}</h2></div>
          <div><strong>{price}</strong><small>{covered?'추가 결제 없음':quote?.credit?'차감 후 금액':'1회 결제'}</small></div>
        </div>
        {!!quote?.credit && <p className="unlock-credit">종합 {won(product.price)}에서 기존 구매액 {won(quote.credit)}을 뺐습니다.</p>}
        <h3>{preview?.advice?.question || question || preview?.question || guide.question}</h3>
        <p>{benefit?'이 질문과 다른 여섯 고민의 답을 한 권에 담았어요.':key==='newyear'?'3~12월의 월별 풀이와 계약·수금 시기, 네 분기 흐름을 읽어요.':key==='daepyo'?'사업·금전·계약·동업운과 3년의 흐름을 한 권에 담았어요.':guide.benefit}</p>
        {!quote?.credit && <ReadingHistory cat={key}/>}
        <button type="button" className="prp-open rd-purchase-action" onClick={onOpen} disabled={busy}>{price} {covered?'열람 조건 확인하기':'결제 전 확인하기'} →</button>
        <small className="unlock-note">{covered?'구매자 정보를 확인하면 카드 결제 없이 열려요.':'다음 화면에서 확인 후 결제해요. 자동 갱신은 없어요.'}</small>
        <details className="included-preview"><summary>이 책에 담긴 내용과 예시</summary>
        {story?<PersonalQuestions story={story}/>:preview && key==='daepyo' && <ul className="unlock-points">{preview.next.slice(0,2).map(x=><li key={x}>{x}</li>)}</ul>}
        {benefit && <p>{benefit}</p>}
        {key==='daepyo' && <p>{guide.benefit}</p>}
        {key!=='daepyo' && <p>{guide.sample}</p>}
        {guide.limit && <p className="unlock-limit">{guide.limit}</p>}
        {preview && <p>{preview.reason}</p>}
        {!!contents.length && <ol>{contents.map((t,i)=><li key={i}>{t}</li>)}</ol>}
        </details>
        <p className="unlock-note">{!covered && '카드 승인 즉시 열려요. '}<a href="/vault">내 사주 보관함</a>에서 다시 읽거나 PDF로 저장하세요.</p>
        <a className="unlock-return"  href="/find">결제한 사주 다시 찾기</a>
      </div>
      {(hasFree || example) && <button type="button" className="simple-return" onClick={()=>{
        const top=document.querySelector<HTMLElement>('#owner-answer,#rd-result-title,.rhero');
        if(top){top.tabIndex=-1;top.focus({preventScroll:true});top.scrollIntoView({block:'start'});}
        else window.scrollTo(0,0);
      }}>무료 결과 계속 보기 ↑</button>}
    </section>
  </FunnelObserver>;
}
