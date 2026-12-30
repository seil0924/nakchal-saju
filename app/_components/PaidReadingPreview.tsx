'use client';
import dynamic from 'next/dynamic';
import {ownerOffers} from '@/lib/owner-offer';
import './owner-offer.css';
import {purchaseStory} from '@/lib/purchase-story';
import {ReadingDates,ReadingOffer} from './ReadingPath';
import type {ConcernPreview,OwnerConcern} from '@/lib/owner-concern';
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
import { purchaseGuide,soloGuide } from '@/lib/purchase-guide';
import { PRICE_SOLO, won } from '@/lib/constants';
import {coverKey} from '@/lib/offer-menu';
import NextReview from './NextReview';
import './purchase-guide.css';
const OwnerSample=dynamic(()=>import('./OwnerSample'));

export default function PaidReadingPreview({ reading,quote,solo=false, needsGender, pillars, focusId, concern, contextTiming, starting, preview, question, benefit, cat, chapters=[], onOpen, busy=false, journey, admin, excerptShown=false, hasFree=true }: {
  needsGender?:boolean;
  reading?:ConcernPreview; quote?:import('./useStrategyQuote').CheckoutQuote; solo?:boolean; focusId?:string; concern?:OwnerConcern; contextTiming?:PaidPreview['timing']; starting?:boolean;
  pillars?: Pillar[]; journey?: Journey | null; admin?: boolean; excerptShown?: boolean; hasFree?: boolean;
  benefit?:string; question?:string; preview?: PaidPreview | null; cat?: CatKey; chapters?:string[]; onOpen:()=>void; busy?:boolean;
}) {
  const id=useId();
  const key=cat ?? preview?.cat;
  if(!key) return null;
  const example=preview || concern ? null : readingExample(solo?'annual':key,pillars);
  const story=purchaseStory(solo?'annual':key,pillars,{concern,starting,focusId,timing:contextTiming??preview?.timing});
  const contents=key==='daepyo'?ownerContents:chapters;
  const product=solo?{name:'대표 세트 1인',price:PRICE_SOLO}:CAT_INFO[key];
  const guide=solo?soloGuide:purchaseGuide[key], price=won(quote?.price??product.price);
  const covered=quote?.price===0;
  if(solo && covered && quote?.hasSet)return <section id="paid-reading-preview" className="unlock-guide no-print" aria-labelledby={id}>
    <div id="reading-price" tabIndex={-1} className="unlock-box">
      <h2 id={id}>이미 구매한 대표 세트가 있어요</h2>
      <p>같은 대표의 1인 세트 내용이 모두 포함되어 있어요. 추가 결제 없이 기존 풀이를 다시 여세요.</p>
      <a className="unlock-return" href="/vault">내 사주 보관함에서 다시 보기 →</a>
      <a className="unlock-return" href="/find">다른 기기에서 구매한 사주 찾기 →</a>
    </div>
  </section>;
  const offer=key==='daepyo' && concern ? ownerOffers[concern] : undefined;
  return <>
    <section id="paid-reading-preview" className="unlock-guide no-print" aria-labelledby={id}>
      {preview?.advice && !excerptShown && <div className="unlock-advice">
        <b>내 사주에 맞는 제안 · 무료</b>
        <p>{preview.advice.first}</p>
      </div>}
      {preview && !excerptShown && !preview.advice && <div className="unlock-advice"><b>{preview.excerptTitle}</b><p>{preview.excerpt}</p></div>}
      {example && <div className="unlock-advice" data-personal-example>
        <b>내 사주로 먼저 보기 · 무료</b>
        <h3>{example.title}</h3>
        <p>{example.scene}</p>
        <p>{example.basis}</p>
      </div>}
      {(preview?.timing || (excerptShown && preview?.advice && (preview.fortune || preview.excerpt !== preview.advice.first))) &&
        <details className="basic-note free-sample">
          <summary>무료 사례와 시기 더 읽기</summary>
          {excerptShown && preview.advice && (preview.fortune || preview.excerpt !== preview.advice.first) && <p>{preview.advice.first}</p>}
          {preview.timing && <ReadingClue timing={preview.timing}/>}
        </details>}
      {(hasFree || example) && <div className="free-stop"><b>여기까지 무료</b></div>}
      <FunnelObserver journey={journey} event="preview_view" admin={admin}>
      <div id="reading-price" tabIndex={-1} className="unlock-box">
        <div className="unlock-heading chapter-locked">
          <ReportCover item={key}/>
          <div><small>유료 상세 풀이 · 선택 구매</small><h2 id={id}>{product.name}</h2></div>
          <div><strong>{price}</strong><small>{covered?'추가 결제 없음':quote?.credit?'차감 후 금액':'1회 결제'}</small></div>
        </div>
        {!!quote?.credit && <p className="unlock-credit">기본 금액 {won(product.price)}에서 기존 구매액 {won(quote.credit)}을 뺐습니다.</p>}
        {offer && reading && <p><b>선택한 고민</b> · {reading.question}</p>}
        <h3>{offer ? (story?.dayName?story.dayName+' 일주 · ':'')+offer[0] : benefit ? '이어서 읽을 내 사주' : preview?.advice?.question || question || preview?.question || guide.question}</h3>
        {reading?.personal && <p>{reading.personal.nextQuestion}</p>}
        {reading?.bridge?<ReadingOffer reading={reading} starting={starting}/>:<>
        <p>{benefit??guide.benefit}</p>
        {reading?.dates && <>
          <ReadingDates reading={reading}/>
          <small>절기 시작일을 기준으로 두 시기의 의미를 비교해요.</small>
        </>}
        </>}
        {offer && concern && <OwnerSample key={concern} concern={concern} journey={admin?null:journey??null}/>}
        {key==='daepyo' && !reading?.bridge && <p><b>한 번에 일곱 고민 전체</b> · 첫 3년의 사업 흐름과 이후 7년의 재물운, 12개월 사업 수첩과 견적 계산기, PDF 저장</p>}
        {needsGender && <p>태어난 해의 음양과 성별에 따라 대운을 읽는 방향이 달라져요. 주문 확인에서 성별을 선택해 주세요.</p>}
        {!quote?.credit && <ReadingHistory cat={key} solo={solo}/>}
        <button type="button" className="prp-open rd-purchase-action" onClick={onOpen} disabled={busy}>
          {offer&&!covered?<>{offer[1]} <span>{price}</span></>:<>{price} {covered?'열람 조건 확인하기':'· 주문 확인하기'} →</>}
        </button>
        <small className="unlock-note">{covered?'구매자 정보를 확인하면 카드 결제 없이 열려요.':'다음 화면에서 확인 후 결제해요. 자동 갱신은 없어요.'}</small>
        {!covered && !admin && <NextReview product={solo?'solo':coverKey(key)}/>}
        <details className="included-preview"><summary>이 책에 담긴 내용과 예시</summary>
        {story?<PersonalQuestions story={story}/>:preview && key==='daepyo' && <ul className="unlock-points">{preview.next.slice(0,2).map(x=><li key={x}>{x}</li>)}</ul>}
        {benefit && <p>선택한 고민과 나머지 여섯 고민의 답을 한 권에 담았어요.</p>}
        {key==='daepyo' && (benefit||reading?.bridge) && <p>{guide.benefit}</p>}
        {key!=='daepyo' && <p>{guide.sample}</p>}
        {guide.limit && <p className="unlock-limit">{guide.limit}</p>}
        {preview && <p>{preview.reason}</p>}
        {!solo && !!contents.length && <ol>{contents.map((t,i)=><li key={i}>{t}</li>)}</ol>}
        </details>
        <p className="unlock-note">{!covered && '카드 승인 즉시 열려요. '}<a href="/vault">내 사주 보관함</a>에서 다시 읽거나 PDF로 저장하세요.</p>
        <a className="unlock-return"  href="/find">결제한 사주 다시 찾기</a>
      </div>
      </FunnelObserver>
      {(hasFree || example) && <button type="button" className="simple-return" onClick={()=>{
        const top=document.querySelector<HTMLElement>('#owner-answer,#rd-result-title,.rhero');
        if(top){top.tabIndex=-1;top.focus({preventScroll:true});top.scrollIntoView({block:'start'});}
        else window.scrollTo(0,0);
      }}>무료 결과 계속 보기 ↑</button>}
    </section>
  </>;
}
