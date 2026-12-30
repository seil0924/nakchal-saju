'use client';
import dynamic from 'next/dynamic';
import {usePathname} from 'next/navigation';
import {purchasesFor} from '@/lib/product-access';
import {ownerOffers} from '@/lib/owner-offer';
import {type ConcernPreview} from '@/lib/owner-concern';
import {orderStory} from '@/lib/purchase-story';
import {ReadingDates} from './ReadingPath';
import {ReadingHistoryNotice,useReports} from './ReadingHistory';
import HomeSetOffer from './HomeSetOffer';
import ReadingClue from './ReadingClue';
import type {Review} from '@/lib/reviews';
import ReviewCase from './ReviewCase';
import './owner-offer.css';
import Link from 'next/link';
import FunnelObserver from './FunnelObserver';
import type { Journey } from '@/lib/funnel';
import { ENTRY_QUESTIONS } from '@/lib/reading-focus';
import type { PaidPreview } from '@/lib/paid-preview';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import DirectOrder, { type OrderInput } from './DirectOrder';

const OwnerSample=dynamic(()=>import('./OwnerSample'));
const price = won(CAT_INFO.daepyo.price);
type Props = {
  typeName?:string; onGenderChange?:(g:'M'|'F')=>void;
  review?:Review; founderSample?:React.ReactNode; founderName?:string; id: string; journey: Journey | null; boss: boolean; topic: string;
  focusId: keyof typeof ENTRY_QUESTIONS; preview: PaidPreview;
  input: OrderInput; reading?:ConcernPreview;
  onReturn: () => void; onEdit?: () => void;
};

const continuations: Partial<Record<Props['focusId'], string>> = {
  'card-business': '거래처에 건넬 제안 한마디와 다음 일감으로 이어질 신호를 짚어요. 창업 전이라면 작게 시험해 볼 일도 알려 드려요.',
  'card-money': '내 몫이 줄어드는 거래를 예로 들어 다음 견적에서 무엇을 바꿀지 짚어 드려요.',
  'card-contract': '거래처에 바로 건넬 질문과 일이 끝날 때까지 챙길 기록을 보여 드려요.',
  'card-partner': '동업자에게 먼저 꺼낼 말과 의견이 다를 때 둘이 맞춰 볼 기준을 담았어요.',
  'ceo-role': '담당자에게 일을 넘기는 방법과 대표님이 다시 나설 순간을 짚어 드려요.',
};

export default function HomePurchase({ typeName,onGenderChange,review,reading,founderSample,founderName,id, journey, input, boss, topic, focusId, preview, onReturn, onEdit }: Props) {
  const path=usePathname();
  const reports=useReports();
  // 같은 결과 카드를 쓰는 다른 페이지는 제외한다. 조회 중이거나 이미 세트를 보유하면 권하지 않는다.
  const showSet=path==='/' && reading && reports && !purchasesFor('strategy',reports,true).length;
  const question = ENTRY_QUESTIONS[focusId];
  const starting=input.ownerStage==='starting';
  const story=orderStory('daepyo',input,{starting,concern:reading?.id,focusId,timing:preview.timing});
  const offer=reading && ownerOffers[reading.id];
  const questions=reading && offer ? [
    reading.personal?.nextQuestion ?? story?.topics[0],
    starting && reading.id==='contracts'?'첫 계약에서 정할 조건과 다음 주문을 위해 남겨 둘 말은 어떻게 다를까요?':offer[2],
    story?.topics[2] ?? '10년 동안 내 재물운은 해마다 어떻게 달라질까요?',
  ].filter(Boolean) : [];
  const continuation = starting ? preview.next.slice(0,2).join(' · ') : focusId==='card-business' && input.ownerStage==='running'
    ? '기존 거래처에 건넬 제안과 다음 일감으로 이어질 신호를 짚어요.' : continuations[focusId];
  return <DirectOrder onGenderChange={onGenderChange} journey={journey} cat="daepyo" input={input} boss={boss} focusId={focusId} adviceQuestion={reading?.personal?.nextQuestion ?? reading?.bridge?.issue ?? reading?.paidTitle ?? preview.advice?.question} onEdit={onEdit}>
    {(openOrder,pending) => (
    <section id={id} tabIndex={-1} className="simple-owner" aria-label="대표 사주 상세 풀이">
      {!reading && <>
      <div className="simple-taste" aria-live="polite" aria-atomic="true">
        <b>{preview.advice ? topic + ' · 이렇게 해보세요' : preview.excerptTitle}</b>
        <p>{preview.advice?.first ?? preview.excerpt}</p>
      </div>
      <ReadingClue timing={preview.timing} />
      </>}
      {founderSample}
      <p className="simple-stop" tabIndex={-1} id={id+"-price"}>여기까지 무료 풀이입니다.{!input.gender && <span>개인 대운은 태어난 해의 음양과 성별에 따라 흐름을 읽는 방향이 달라요. 10년 풀이를 주문할 때 성별을 선택해 주세요.</span>}</p>
      <FunnelObserver journey={journey} event="preview_view">
      <div className="tiger-next simple-paid owner-offer">
        <header><span>대표 사주 10년</span><strong>{price}</strong></header>
        {reading && offer ? <>
          <p className="oo-concern">선택한 고민 · {reading.question}</p>
          <h2><span>{[story?.dayName && story.dayName+' 일주',typeName].filter(Boolean).join(' · ')}</span>{offer[0]}</h2>
          <h3>내 사주에서 더 확인할 내용</h3>
          <ol>{questions.map(q=><li key={q}>{q}</li>)}</ol>
          {!!reading.dates?.length && <>
            <ReadingDates reading={reading}/>
            <small>상세 풀이에서 비교할 두 달입니다. 날짜는 각 절기의 시작일입니다.</small>
          </>}
          <OwnerSample key={reading.id} concern={reading.id} journey={journey}/>
        </> : <>
          <h2>{preview.advice?.question ?? question.question}</h2>
          <p className="simple-first">{continuation ?? preview.next.slice(0,2).join(' · ')}</p>
        </>}
        <h3>한 번 결제로 일곱 고민을 모두 읽어요</h3>
        <ul>
          <li>{reading?'선택한 고민과 나머지 여섯 고민':'일곱 가지 사업 고민'}의 상세 풀이</li>
          <li>사업운·금전운·계약운·동업운과 {founderName?'나와 닮은 '+founderName+'의 사례':'닮은 사업가 사례'}</li>
          <li>첫 3년의 사업 과제와 이후 7년까지 이어지는 재물운·사업 대운</li>
          <li>12개월 사업 수첩과 두 달 비교, 견적 계산기</li>
          <li>PDF 저장과 보관함 다시 보기</li>
        </ul>
        <ReadingHistoryNotice cat="daepyo" items={reports}/>
        <button type="button" className="tiger-follow" onClick={openOrder}>
          {pending?'결제 상태 확인하기':<>{offer?.[1]??'상세 풀이 주문 확인하기'} <strong>{price}</strong></>}
        </button>
        <small>주문 확인 후 결제 · 자동결제 없음<br/><Link href="/vault">내 사주 보관함</Link>에서 다시 읽을 수 있어요.</small>
        <ReviewCase product="daepyo" review={review}/>
        <Link className="simple-find" href="/find">이미 결제한 사주 다시 찾기</Link>
        {showSet && !pending && <HomeSetOffer journey={journey}/>}
      </div>
      </FunnelObserver>
      <button type="button" className="simple-return" onClick={onReturn}>무료 결과 계속 보기 ↑</button>
    </section>
  )}
  </DirectOrder>;
}
