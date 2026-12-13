import type { Access } from '@/lib/reading-order';

// 제목은 열람 가능한 장만 펼친다. 결제 창은 금액이 적힌 구매 버튼에서만 연다.
export default function ReadingSectionTitle({ title, index, access, days, expanded, onToggle }: {
  title: string; index: number; access: Access; days?: 7 | 30; expanded: boolean; onToggle: () => void;
}) {
  const id = 'report-heading-' + index;
  if (access === 'locked' || access === 'pending') return <div className="hd" id={id}>
    <span className="ti">{title}</span>
    {access === 'locked' ? <span className="lb lk">유료</span> : <span className="lb">준비 중</span>}
  </div>;
  return <button type="button" className="hd" id={id} aria-expanded={expanded}
    aria-controls={'report-content-' + index} onClick={onToggle}>
    <span className="ti">{title}</span>
    <span className="lb free">{days === 7 ? '7일 무료' : days === 30 ? '30일 열림' : access === 'free' ? '무료' : '열림'}</span>
    <span className="cv" aria-hidden="true">▾</span>
  </button>;
}
