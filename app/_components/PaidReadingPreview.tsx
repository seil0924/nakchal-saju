'use client';
import { TigerGlyph } from '@/app/_components/TigerMotion';
import FunnelObserver from './FunnelObserver';
import type { Journey } from '@/lib/funnel';
import { useId } from 'react';
import type { PaidPreview } from '@/lib/paid-preview';
import { CAT_INFO } from '@/lib/report-categories';
import { won } from '@/lib/constants';

export default function PaidReadingPreview({ preview, onOpen, busy = false, journey, admin, excerptShown = false }: {
  journey?: Journey | null; admin?: boolean; excerptShown?: boolean;
  preview: PaidPreview; onOpen: () => void; busy?: boolean;
}) {
  const id = useId();
  const product = CAT_INFO[preview.cat];
  const action = preview.action ?? (preview.cat === 'sajeong' ? '30일 날짜와 시간대 전체 보기'
    : preview.sectionMk === '人' ? '내가 맡을 일과 넘길 일 보기' : '내 적용 방법과 전체 풀이 보기');
  return <FunnelObserver journey={journey} event="preview_view" admin={admin}><section id="paid-reading-preview" className="paid-reading-preview no-print" aria-labelledby={id}>
    <p className="prp-eyebrow">선택 구매 · {product.name}</p>
    <h2 id={id}>{preview.question}</h2>
    <p className="prp-reason">{preview.reason}</p>
    {excerptShown ? <details className="prp-excerpt">
      <summary>앞에서 읽은 예시 다시 보기</summary>
      <h3>{preview.excerptTitle}</h3>
      <blockquote>{preview.excerpt}</blockquote>
    </details> : <div className="prp-excerpt">
      <span className="prp-label">결제 전 미리보기</span>
      <h3>{preview.excerptTitle}</h3>
      <blockquote>{preview.excerpt}</blockquote>
    </div>}
    <h3 className="prp-next-title">구매하면 추가로 읽는 내용</h3>
    <ul>{preview.cat==='daepyo' && <li>열두 달 사업 수첩 · 내 일정으로 찾고 두 달을 비교하는 풀이</li>}{preview.next.map(item => <li key={item}>{item}</li>)}</ul>
    <button type="button" className="prp-open" aria-label={`구매 내용 확인 · ${won(product.price)} · ${action}`} onClick={onOpen} disabled={busy}>
      {busy && <TigerGlyph />}
      구매 내용 확인 · {won(product.price)}
    </button>
    <p className="prp-scope">{preview.cat === 'daepyo' ? '사업운·금전운·계약운·동업운 모두 포함 · 1회 결제' : product.name + ' 한 리포트 · 1회 결제'}<br />구매 내용을 확인한 뒤 결제합니다.</p>
    {preview.cat==='sajeong' && <p className="prp-scope">명리 기준 참고 시간대입니다. 실제 제출은 공고 마감 시각과 참가 조건을 우선합니다.</p>}
  </section></FunnelObserver>;
}
