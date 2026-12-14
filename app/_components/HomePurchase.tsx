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

export default function HomePurchase({ id, journey, input, boss, topic, focusId, preview, onReturn, onEdit }: Props) {
  const question = ENTRY_QUESTIONS[focusId];
  return <DirectOrder journey={journey} cat="daepyo" input={input} boss={boss} focusId={focusId} onEdit={onEdit}>
    {(openOrder,pending) => <FunnelObserver journey={journey} event="preview_view">
    <section id={id} tabIndex={-1} className="simple-owner" aria-label="대표 사주 상세 풀이">
      <div className="simple-taste">
        <b>{preview.fortune ? '내 이야기와 닮았나요?' : preview.excerptTitle}</b>
        <p>{preview.fortune?.hook ?? preview.excerpt}</p>
      </div>
      <p className="simple-stop">여기까지 무료 풀이입니다.</p>
      <div className="tiger-next simple-paid">
        <header><span>유료 · 대표 사주</span><strong>{price} 한 번만</strong></header>
        <h2>{question.question}</h2>
        <p className="simple-first"><b>{topic}</b> 질문에 먼저 답하고, 내 사주를 여덟 장으로 이어서 풀어드려요.</p>
        <ul>
          <li>내게 맞는 업종과 돈이 움직이는 해</li>
          <li>{input.gender?'지난 대운부터 앞으로의 변화':'올해부터 3년의 사업 흐름'} · 확장과 내실의 시기</li>
          <li>계약운과 동업운, 나와 닮은 사업가</li>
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
