'use client';
import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import './owner-shortcuts.css';

const titles = { '方':'사업운', '財':'금전운', '決':'계약운', '人':'동업·협업', '士':'확장·채용', '五':'오행 상세', '伴役':'역할 분담', '伴財':'수익 분배', '伴決':'갈등 조율', '伴時':'두 사람의 3년', '年一':'1~3개월', '年二':'4~6개월', '年三':'7~9개월', '年四':'10~12개월', '年策':'재계약', '策':'90일 실행안' };

export default function OwnerShortcuts({ sections, setExpanded }: {
  sections:{ mk:string; html:string }[]; setExpanded: Dispatch<SetStateAction<number[]>>;
}) {
  const available = (mk:string) => sections.findIndex(s => s.mk===mk && s.html);
  // 장을 펼친 렌더가 끝난 뒤에만 이동한다. 이미 열린 장을 다시 선택해도 이동할 수 있다.
  const [destination, setDestination] = useState<{ id:string } | null>(null);
  useEffect(() => {
    if (!destination) return;
    const target = document.getElementById(destination.id);
    target?.focus({ preventScroll:true });
    target?.scrollIntoView({ block:'start' });
  }, [destination]);
  function go(mk:string, calculator=false) {
    const index=available(mk);
    if(index<0) return;
    setExpanded(prev=>prev.includes(index)?prev:[...prev,index]);
    setDestination({ id:calculator ? (mk==='策' ? 'cash-runway' : 'quote-practice') : 'report-heading-'+index });
  }
  return <nav className="owner-shortcuts no-print" aria-label="구매한 풀이 바로가기">
    <h2>어디부터 읽을까요?</h2>
    <div>{Object.entries(titles).map(([mk,title])=>available(mk)>=0 &&
      <button key={mk} type="button" onClick={()=>go(mk)}>{title}</button>)}</div>
    {available('財')>=0 && <div className="owner-tool-links">
      <a href="#decision-calendar">열두 달 비교 ↓</a>
      {available('財')>=0 && <button type="button" onClick={()=>go('財',true)}>견적 계산하기 ↓</button>}
      {available('策')>=0 && <button type="button" onClick={()=>go('策',true)}>90일 자금 계산하기 ↓</button>}
    </div>}
  </nav>;
}
