'use client';
import { useState } from 'react';
import { kstYmd } from '@/lib/kst';
import { TigerBusy } from "./TigerMotion";
// 연도별 세운(歲運) 선택 — 대표·회사·발주처 궁합을 그 해 기준으로 다시 본다.
export default function YearBar({ year, onChange, hanja, busy }: { year: number; onChange: (y: number) => void; hanja?: string; busy?: boolean }) {
  const [failed,setFailed]=useState<number>();
  async function choose(y:number){
    if(y===year || busy)return;
    setFailed(undefined);
    try { await onChange(y); } catch { setFailed(y); }
  }
  const now = Number(kstYmd().slice(0,4));
  const years: number[] = [];
  for (let y = now - 1; y <= now + 6; y++) years.push(y);
  return (
    <div className="yearbar">
      {busy && <TigerBusy>연도별 풀이 준비 중</TigerBusy>}
      <div className="ybhd" aria-live="polite"><span className="ybt"><b>{year}년{hanja ? ` (${hanja})` : ''}</b> 기준입니다. 다른 해도 선택해 보세요.</span></div>
      <div className="ybrow" role="group" aria-label="풀이 연도 선택">
        {years.map(y => (
          <button type="button" key={y} aria-pressed={y === year} aria-label={y + '년' + (y === now ? ' 올해' : '')} className={'ybchip' + (y === year ? ' on' : '')} disabled={busy} onClick={() => choose(y)}>
            {y}{y === now ? <em>올해</em> : null}
          </button>
        ))}
      </div>
      {failed && <p role="alert">{failed}년을 불러오지 못해 {year}년 풀이를 그대로 두었습니다. 잠시 후 연도를 다시 선택해 주세요.</p>}
    </div>
  );
}
