'use client';
import {insideConcern, type ConcernPreview} from '@/lib/owner-concern';
import {orderStory} from '@/lib/purchase-story';
import ReadingHistory from './ReadingHistory';
import ReadingClue from './ReadingClue';
import type {Review} from '@/lib/reviews';
import {ReadingDates,ReadingOffer} from './ReadingPath';
import Link from 'next/link';
import FunnelObserver from './FunnelObserver';
import type { Journey } from '@/lib/funnel';
import { ENTRY_QUESTIONS } from '@/lib/reading-focus';
import type { PaidPreview } from '@/lib/paid-preview';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';
import DirectOrder, { type OrderInput } from './DirectOrder';

const price = won(CAT_INFO.daepyo.price);
type Props = {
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

export default function HomePurchase({ review,reading,founderSample,founderName,id, journey, input, boss, topic, focusId, preview, onReturn, onEdit }: Props) {
  const question = ENTRY_QUESTIONS[focusId];
  const starting=input.ownerStage==='starting';
  const story=orderStory('daepyo',input,{starting,concern:reading?.id,focusId,timing:preview.timing});
  const continuation = starting ? preview.next.slice(0,2).join(' · ') : focusId==='card-business' && input.ownerStage==='running'
    ? '기존 거래처에 건넬 제안과 다음 일감으로 이어질 신호를 짚어요.' : continuations[focusId];
  return <DirectOrder journey={journey} cat="daepyo" input={input} boss={boss} focusId={focusId} adviceQuestion={reading?.bridge?.issue ?? reading?.paidTitle ?? preview.advice?.question} onEdit={onEdit}>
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
      <p className="simple-stop">여기까지 무료 풀이입니다.</p>
      <FunnelObserver journey={journey} event="preview_view">
      <div className="tiger-next simple-paid" tabIndex={-1} id={id+"-price"}>
        <header><span>유료 · 대표 사주</span><strong>{price} 한 번만</strong></header>
        <h2>{reading ? (story?.dayName ? story.dayName+' 일주, ' : '')+({
          contracts:'계약과 수금의 시기',income:'매출이 내 몫으로 남는 조건',
          continue:'계속할 일과 덜어낼 일',trust:'믿고 맡길 일과 직접 챙길 일',
          expand:'규모를 키우기 전에 볼 신호',relief:'숨을 돌릴 수 있는 시기',start:'첫 손님에게 내놓을 일',
        })[reading.id] : preview.advice?.question ?? question.question}</h2>
        {reading?.bridge?<ReadingOffer reading={reading} starting={starting}/>:<>
        <p className="simple-first">{reading ? (reading.id==='contracts' && !starting
          ? '견적 후 답이 없을 때 건넬 말, 서명과 수금에 해당하는 달, 내년 재계약 흐름까지 이어서 읽어요.'
          : starting && reading.id==='contracts'
          ? '첫 계약과 첫 입금에 해당하는 달을 비교하고, 다음 주문을 위해 손님에게 건넬 말까지 읽어요.'
          : insideConcern[reading.id]) : continuation ?? preview.next.slice(0,2).join(' · ')}</p>
        {reading?.dates && <>
          <ReadingDates reading={reading}/>
          <small>두 절기의 차이를 해석해 드려요. 표시한 날은 절기가 시작되는 날입니다.</small>
        </>}
        </>}
        <ReadingHistory cat="daepyo"/>
        <button type="button" className="tiger-follow" onClick={openOrder}>{pending?'결제 상태 확인하기':price+' · 주문 확인하기'} →</button>
        <small>카드 승인 후 전체 풀이가 열려요. 자동 결제는 없어요.</small>
        <details className="demo-toggle">
          <summary>한 번에 받는 풀이와 PDF 안내</summary>
          <p>일곱 고민과 올해부터 3년의 사업 흐름, {founderName?'나와 닮은 '+founderName+'의 사례':'닮은 사업가의 사례'}까지 한 권에 담았어요.{!input.gender && ' 성별을 선택하면 대운도 추가 비용 없이 볼 수 있어요.'}</p>
          <p>12개월 사업 수첩과 PDF는 <Link href="/vault">내 사주 보관함</Link>에서 다시 볼 수 있어요.</p>
        </details>
        {review?.verifiedOwner && <aside className="verified-note">
          <b>대표 사주 구매 확인 · {review.nickname}</b>
          <p>{review.body}</p>
          <Link href="/review">전체 이용 후기 보기 →</Link>
        </aside>}
        <Link className="simple-find" href="/find">이미 결제한 사주 다시 찾기</Link>
      </div>
      </FunnelObserver>
      <button type="button" className="simple-return" onClick={onReturn}>무료 결과 계속 보기 ↑</button>
    </section>
  )}
  </DirectOrder>;
}
