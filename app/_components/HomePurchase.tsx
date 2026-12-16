'use client';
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
  id: string; journey: Journey | null; boss: boolean; topic: string;
  focusId: keyof typeof ENTRY_QUESTIONS; preview: PaidPreview;
  input: OrderInput;
  onReturn: () => void; onEdit?: () => void;
};

const continuations: Partial<Record<Props['focusId'], string>> = {
  'card-business': '거래처에 건넬 제안 한마디와 다음 일감으로 이어질 신호를 짚어요. 창업 전이라면 작게 시험해 볼 일도 알려 드려요.',
  'card-money': '내 몫이 줄어드는 거래를 예로 들어 다음 견적에서 무엇을 바꿀지 짚어 드려요.',
  'card-contract': '거래처에 바로 건넬 질문과 일이 끝날 때까지 챙길 기록을 보여 드려요.',
  'card-partner': '동업자에게 먼저 꺼낼 말과 의견이 다를 때 둘이 맞춰 볼 기준을 담았어요.',
  'ceo-role': '담당자에게 일을 넘기는 방법과 대표님이 다시 나설 순간을 짚어 드려요.',
};

export default function HomePurchase({ id, journey, input, boss, topic, focusId, preview, onReturn, onEdit }: Props) {
  const question = ENTRY_QUESTIONS[focusId];
  const starting=input.ownerStage==='starting';
  const continuation = starting ? preview.next.slice(0,2).join(' · ') : focusId==='card-business' && input.ownerStage==='running'
    ? '기존 거래처에 건넬 제안과 다음 일감으로 이어질 신호를 짚어요.' : continuations[focusId];
  return <DirectOrder journey={journey} cat="daepyo" input={input} boss={boss} focusId={focusId} adviceQuestion={preview.advice?.question} onEdit={onEdit}>
    {(openOrder,pending) => <FunnelObserver journey={journey} event="preview_view">
    <section id={id} tabIndex={-1} className="simple-owner" aria-label="대표 사주 상세 풀이">
      <div className="simple-taste" aria-live="polite" aria-atomic="true">
        <b>{preview.advice ? topic + ' · 이렇게 해보세요' : preview.excerptTitle}</b>
        <p>{preview.advice?.first ?? preview.excerpt}</p>
      </div>
      <p className="simple-stop">여기까지 무료 풀이입니다.</p>
      <div className="tiger-next simple-paid">
        <header><span>유료 · 대표 사주</span><strong>{price} 한 번만</strong></header>
        <h2>{preview.advice?.question ?? question.question}</h2>
        <p className="simple-first">{preview.advice && continuation
          ? continuation
          : <><b>{topic}</b> 질문에 먼저 답하고, 내 사주를 여덟 장으로 이어서 풀어드려요.</>}</p>
        <ul>
          <li>{starting?'첫 상품을 시험하는 법과 창업 자금 계획':'사업을 키울 때 살릴 강점과 돈이 움직이는 해'}</li>
          <li>{input.gender?'지난 대운부터 앞으로의 변화':'올해부터 3년의 사업 흐름'} · {starting?'준비와 첫 주문':'확장과 내실의 시기'}</li>
          <li>{starting?'첫 계약과 동업자 선택':'재계약과 역할 분담'}, 나와 닮은 사업가</li>
          <li>12개월 사업 수첩과 전체 풀이 PDF</li>
        </ul>
        <p>한 분의 사주입니다. {!input.gender && '성별을 선택해야 개인 대운을 계산할 수 있어요.'}</p>
        <p className="simple-terms"><b>카드 승인 즉시 전체 풀이가 열립니다.</b><br/>자동 결제 없이 <Link href="/vault">내 사주 보관함</Link>에서 다시 볼 수 있어요.</p>
        <button type="button" className="tiger-follow" onClick={openOrder}>{pending?'결제 상태 확인하기':price+' 결제 전 확인하기'} →</button>
        <small>누르면 주문 내용만 보여요. 바로 결제되지 않아요.</small>
        <Link className="simple-find" href="/find">이미 결제한 사주 다시 찾기</Link>
      </div>
      <button type="button" className="simple-return" onClick={onReturn}>무료 결과 계속 보기 ↑</button>
    </section>
  </FunnelObserver>}
  </DirectOrder>;
}
