'use client';
import {orderStory} from '@/lib/purchase-story';
import PersonalQuestions from './PersonalQuestions';
import SamplePassage from './SamplePassage';
import {insideConcern,type ConcernPreview,type DemoPassage} from '@/lib/owner-concern';
import ReadingHistory from './ReadingHistory';
import ReadingClue from './ReadingClue';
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
  founderSample?:React.ReactNode; founderName?:string; id: string; journey: Journey | null; boss: boolean; topic: string;
  focusId: keyof typeof ENTRY_QUESTIONS; preview: PaidPreview;
  input: OrderInput; reading?:ConcernPreview; passage?:DemoPassage;
  onReturn: () => void; onEdit?: () => void;
};

const continuations: Partial<Record<Props['focusId'], string>> = {
  'card-business': '거래처에 건넬 제안 한마디와 다음 일감으로 이어질 신호를 짚어요. 창업 전이라면 작게 시험해 볼 일도 알려 드려요.',
  'card-money': '내 몫이 줄어드는 거래를 예로 들어 다음 견적에서 무엇을 바꿀지 짚어 드려요.',
  'card-contract': '거래처에 바로 건넬 질문과 일이 끝날 때까지 챙길 기록을 보여 드려요.',
  'card-partner': '동업자에게 먼저 꺼낼 말과 의견이 다를 때 둘이 맞춰 볼 기준을 담았어요.',
  'ceo-role': '담당자에게 일을 넘기는 방법과 대표님이 다시 나설 순간을 짚어 드려요.',
};

export default function HomePurchase({ reading,passage,founderSample,founderName,id, journey, input, boss, topic, focusId, preview, onReturn, onEdit }: Props) {
  const question = ENTRY_QUESTIONS[focusId];
  const starting=input.ownerStage==='starting';
  const story=orderStory('daepyo',input,{starting,concern:reading?.id,focusId,timing:preview.timing});
  const continuation = starting ? preview.next.slice(0,2).join(' · ') : focusId==='card-business' && input.ownerStage==='running'
    ? '기존 거래처에 건넬 제안과 다음 일감으로 이어질 신호를 짚어요.' : continuations[focusId];
  return <DirectOrder journey={journey} cat="daepyo" input={input} boss={boss} focusId={focusId} adviceQuestion={reading?.paidTitle ?? preview.advice?.question} onEdit={onEdit}>
    {(openOrder,pending) => <FunnelObserver journey={journey} event="preview_view">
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
      <div className="tiger-next simple-paid">
        <header><span>유료 · 대표 사주</span><strong>{price} 한 번만</strong></header>
        <h2>{reading?.paidTitle ?? preview.advice?.question ?? question.question}</h2>
        {story?<PersonalQuestions story={story}/>:<p className="simple-first">{reading?insideConcern[reading.id]:preview.advice && continuation
          ? continuation
          : <><b>{topic}</b> 질문에 먼저 답하고, 내 사주를 여덟 장으로 이어서 풀어드려요.</>}</p>}
        {reading ? <p><b>일곱 고민 모두 한 권에</b><br/>
          다른 여섯 고민의 답과 올해부터 3년의 흐름, {founderName?'나와 닮은 '+founderName+'의 사례':'닮은 사업가의 사례'}까지 한 번에 읽어요.</p>
          : <p><b>네 가지 질문을 한 번에</b><br/>
          사업·금전·계약·동업운을 따로 살 필요 없어요. {founderName?'나와 닮은 '+founderName+'의 사업 사례':'닮은 사업가의 사례'}와 올해부터 3년의 흐름까지 여덟 장에 담았어요.</p>}
        {reading && passage && <details key={reading.id} className="demo-toggle">
          <summary>결제 전, 상세 풀이 예시 읽기</summary>
          <SamplePassage passage={passage}/>
        </details>}
        <ReadingHistory cat="daepyo"/>
        <button type="button" className="tiger-follow" onClick={openOrder}>{pending?'결제 상태 확인하기':price+' 결제 전 확인하기'} →</button>
        <small>다음 화면은 주문 확인입니다. 자동 결제는 없어요.</small>
        <p className="simple-terms">카드 승인 즉시 열려요. 12개월 사업 수첩과 PDF도 <Link href="/vault">내 사주 보관함</Link>에서 다시 볼 수 있어요.{!input.gender && ' 개인 대운은 성별을 선택하면 추가 비용 없이 볼 수 있어요.'}</p>
        <Link className="simple-find" href="/find">이미 결제한 사주 다시 찾기</Link>
      </div>
      <button type="button" className="simple-return" onClick={onReturn}>무료 결과 계속 보기 ↑</button>
    </section>
  </FunnelObserver>}
  </DirectOrder>;
}
