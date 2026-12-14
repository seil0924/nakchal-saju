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
        <b>{preview.excerptTitle}</b>
        <p>{preview.excerpt}</p>
      </div>
      <p className="simple-stop">여기까지 무료 풀이입니다.</p>
      <div className="tiger-next simple-paid">
        <header><span>유료 · 대표 사주</span><strong>{price} 한 번만</strong></header>
        <h2>{question.question}</h2>
        <p className="simple-first"><b>{topic}</b>부터 시작해 네 가지 운세를 한 번에 읽을 수 있어요.</p>
        <ul>
          <li>{preview.next.slice(0,2).join(' · ')}</li>
          <li>사업운과 금전운 · 업종과 첫 상품, 견적 계산표</li>
          <li>계약운과 동업운 · 정산 예시와 역할 분담</li>
          <li>12개월 사업 수첩과 3년간 확장·채용 시 고려할 점</li>
        </ul>
        <p>한 분의 사주입니다. 두 사람의 궁합은 별도 상품입니다.</p>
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
