'use client';
// 띠별 운세의 내 띠 짚어 주기(2026-12-08). 무료 만세력에서 이 기기에 저장해 둔 생년월일이 있을 때만 나온다.
// 띠는 입춘 기준 년주의 지지로 본다. 이 화면에서만 읽고 서버로 보내지 않는다.
import { useEffect, useState } from 'react';
import { peopleOf, migrateLegacy } from '@/lib/people';
import { birthDateError } from '@/lib/reading-input';
import { chartFromInput } from '@/lib/preview';
import { ANIMALS } from '@/lib/zodiac';

export default function ZodiacMine() {
  const [me, setMe] = useState<number | null>(null);
  useEffect(() => {
    try {
      migrateLegacy();
      const p = peopleOf('self')[0];
      const cal = p?.cal === 'lunar' ? 'lunar' : 'solar';
      if (p?.date && !birthDateError(p.date, cal, !!p.leap)) {
        const c = chartFromInput(p.date, p.timeMode !== 'N' && p.time ? p.time : null, cal, !!p.leap);
        if (c) setMe(c.yZhi);
      }
    } catch { /* 저장소를 못 읽으면 아무것도 보이지 않는다 */ }
  }, []);
  if (me === null) return null;
  return <p className="zd-mine">이 기기에 저장한 생년월일로 보면 <b>{ANIMALS[me]}띠</b>입니다. <a href={`#zd-${me}`}>{ANIMALS[me]}띠 오늘 보기</a></p>;
}
