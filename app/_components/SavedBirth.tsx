'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { displayBirth, relatedSolarDate } from '@/lib/reading-input';
import { recentBirth, type RecentBirth } from '@/lib/recent-birth';
import './saved-birth.css';

export default function SavedBirth({ onUse, other = false, solarOnly, children, skip, alternative = '직접 입력', action = '이 정보 사용', onEdit, onNew }: {
  onUse: (p: RecentBirth) => void; onEdit?: (p: RecentBirth) => void;
  other?: boolean; alternative?: string; solarOnly?: boolean; children?: ReactNode; skip?: boolean; action?: string; onNew?: () => void;
}) {
  const [saved, setSaved] = useState<RecentBirth | null>(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (skip || dismissed) return;
    function refresh() { setSaved(recentBirth(other)); }
    refresh();
    window.addEventListener('storage', refresh);
    window.addEventListener('nv:people', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('nv:people', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [other, skip, dismissed]);
  if (!saved || skip || dismissed) return <>{children}</>;
  const converted = solarOnly && saved.cal === 'lunar' ? relatedSolarDate(saved.birth, saved.cal, saved.leap) : '';
  return <div className="saved-birth" role="group" aria-label="저장한 생년월일">
    <div className="saved-birth-top"><strong>이 정보로 볼까요?</strong>
      <a href="/manse#saved">저장 정보 관리</a></div>
    <div className="saved-birth-date">{other ? '우리 대표님' : '본인'} · {displayBirth(saved.birth, saved.cal, saved.leap)}</div>
    <div className="saved-birth-note">{converted ? '양력 ' + converted + '로 변환해요' :
      [saved.time || '시간 미입력', saved.city, saved.gender === 'M' ? '남' : saved.gender === 'F' ? '여' : ''].filter(Boolean).join(' · ')}</div>
    <div className="saved-birth-actions">
      <button type="button" onClick={() => {
        setDismissed(true);
        onUse(saved);
      }}>{action}</button>
      <button type="button" onClick={() => { setDismissed(true); onNew?.(); }}>{alternative}</button>
    </div>
    {onEdit && <button className="saved-birth-edit" type="button" onClick={() => { setDismissed(true); onEdit(saved); }}>시간·출생지 등 수정하기</button>}
  </div>;
}

// 양력만 입력받는 도구의 표시용 날짜와 다음 화면으로 보낼 원래 음력 생일을 구분한다.
export function useSolarBirth() {
  const [date, setDate] = useState('');
  const [selected, setSelected] = useState<RecentBirth | null>(null);
  const choose = (p: RecentBirth) => {
    setSelected(p);
    setDate(relatedSolarDate(p.birth, p.cal, p.leap));
  };
  const change = (v: string) => {
    setSelected(null);
    setDate(v);
  };
  return { date, selected, choose, change };
}

export function RememberChoice({ checked, change }: { checked: boolean; change: (v: boolean) => void }) {
  return <label className="remember-choice">
    <input type="checkbox" checked={checked} onChange={e => change(e.target.checked)} />
    <span>이 브라우저에 생일 저장하기</span>
  </label>;
}
