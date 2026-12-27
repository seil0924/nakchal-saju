'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import SavedBirth from '@/app/_components/SavedBirth';
import ReadingOffer from '@/app/_components/ReadingOffer';
import type { OrderInput } from '@/app/_components/DirectOrder';
import { chartFromInput } from '@/lib/preview';
import type { zodiacDay } from '@/lib/zodiac';

const yy = (y: number) => String(y % 100).padStart(2, '0');
type Rows=ReturnType<typeof zodiacDay>;

export default function ZodiacMine({rows,next,nextLabel}:{rows:Rows;next:Rows;nextLabel:string}) {
  const [saved,setSaved]=useState<{idx:number;input:OrderInput}|null>(null);
  const [selected,setSelected]=useState<number|null>(null);
  useEffect(()=>{
    const sync=()=>{
      const match=location.hash.match(/^#zd-([0-9]|1[01])$/);
      setSelected(match?Number(match[1]):null);
      if(match) requestAnimationFrame(()=>document.getElementById('zd-'+match[1])?.scrollIntoView({block:'start'}));
    };
    sync();
    window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[]);
  return <>
      <section className="il-sec" aria-labelledby="zd-pick-h">
        <h2 id="zd-pick-h" className="il-h">내 띠 고르기</h2>
        {!saved ? <SavedBirth action="내 띠 확인" alternative="건너뛰기" onUse={p => {
          const c = chartFromInput(p.birth, p.time || null, p.cal, p.leap, p.city);
          if (c) {
            setSaved({idx:c.yZhi,input:{...p,time:p.time||undefined}});
            location.hash='zd-'+c.yZhi;
          }
        }} /> : <p className="zd-mine">저장한 생년월일로 보면 <b>{rows[saved.idx].animal}띠</b>입니다.</p>}

        <nav className="zd-nav" aria-label="열두 띠">
          {rows.map(r => <a key={r.idx} aria-current={(selected??0)===r.idx ? "true" : undefined} href={`#zd-${r.idx}`}>{r.animal}띠</a>)}
        </nav>
        <p className="ft-cap">띠는 입춘(양력 2월 4일쯤)에 바뀝니다. 그 전에 태어났다면 앞 해의 띠입니다. <Link href="/manse">무료 만세력</Link>의 년주에서 확인할 수 있습니다.</p>
      </section>
      <section className="il-sec" aria-labelledby="zd-list-h">
        <h2 id="zd-list-h" className="il-h">{rows[selected??0].animal}띠의 오늘</h2>
        <ul className="ft-list zd-list">
          {rows.map(r => (
            <li key={r.idx} hidden={r.idx!==(selected??0)} id={`zd-${r.idx}`}>
              <span className="n">{r.animal}띠 {r.zhi} · {r.years.map(yy).join(', ')}년생</span>
              <b>{r.head}</b>
              <p>{r.line}</p>
              <p className="zd-sky">{r.sky}</p>
              <p className="zd-ask">{r.ask}</p>
              <p className="zd-next">내일 {nextLabel} · {next[r.idx].head}</p>
            </li>
          ))}
        </ul>
        <ReadingOffer kind="dates" input={saved?.idx===selected?saved?.input:undefined} />
      </section>
  </>;
}
