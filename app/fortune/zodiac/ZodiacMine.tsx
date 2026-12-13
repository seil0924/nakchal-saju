'use client';
import SavedBirth from '@/app/_components/SavedBirth';
// 띠별 운세의 내 띠 짚어 주기(2026-12-08). 무료 만세력에서 이 기기에 저장해 둔 생년월일이 있을 때만 나온다.
// 띠는 입춘 기준 년주의 지지로 본다. 이 화면에서만 읽고 서버로 보내지 않는다.
import { useState } from 'react';
import { chartFromInput } from '@/lib/preview';
import { ANIMALS } from '@/lib/zodiac';

export default function ZodiacMine() {
  const [me, setMe] = useState<number | null>(null);
  if (me === null) return <SavedBirth action="내 띠 확인" alternative="건너뛰기" onUse={p => {
    const c = chartFromInput(p.birth, p.time || null, p.cal, p.leap, p.city);
    if (c) setMe(c.yZhi);
  }} />;
  return <p className="zd-mine">이 기기에 저장한 생년월일로 보면 <b>{ANIMALS[me]}띠</b>입니다. <a href={`#zd-${me}`}>{ANIMALS[me]}띠 오늘 보기</a></p>;
}
