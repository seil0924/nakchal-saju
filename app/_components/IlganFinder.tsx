'use client';
import SavedBirth, { useSolarBirth } from '@/app/_components/SavedBirth';
import { rememberBirth } from '@/lib/recent-birth';
// 내 일간을 모르는 대표님용. 생년월일 한 칸 → 일간 → 그 일간 페이지로.
import { useMemo } from 'react';
import Link from 'next/link';
import { chartFromInput } from '@/lib/preview';
import { kstYmd } from '@/lib/kst';
import { ILGAN } from '@/lib/ilgan';

export default function IlganFinder({ base }: { base: string }) {
  const { date, selected, choose, change } = useSolarBirth();
  const il = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const y = Number(date.slice(0, 4));
    if (y < 1900 || y > 2100) return null;
    if(date>kstYmd()) return null;
    const c = chartFromInput(date, selected?.time || null, 'solar', false, selected?.city);
    return c ? ILGAN[c.dGan] : null;
  }, [date,selected]);
  return (
    <div className="il-find">
      <SavedBirth solarOnly skip={!!date} onUse={choose} />
      <label htmlFor="il-find-date">양력 생일로 일간 찾기 · 이 기기에 저장</label>
      <input id="il-find-date" type="date" min="1900-01-01" max={kstYmd()} value={date} onChange={e => change(e.target.value)} onBlur={() => { if (il && !selected) rememberBirth({ birth: date, cal: 'solar', leap: false }, true); }} />
      {date && !il && <p role="alert">1900년부터 오늘 사이의 생일을 입력하세요.</p>}
      {il && <p role="status">대표님 일간은 <b>{il.ko}{il.el}({il.hanja})</b>입니다. <Link href={`${base}/${encodeURIComponent(il.slug)}`}>{il.ko}{il.el} {base==='/today'?'오늘의 투찰 운세':'사업운'} 보기 →</Link></p>}
    </div>
  );
}
