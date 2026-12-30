'use client';
import {useId, useState} from 'react';
import sample from '@/lib/data/owner-sample.json';
import {concernOf, type OwnerConcern} from '@/lib/owner-concern';
import {compareQuote} from '@/lib/quote-math';
import {trackFunnel} from '@/lib/funnel-client';
import type {Journey} from '@/lib/funnel';
import FunnelObserver from './FunnelObserver';

const options=['고민 풀이','대표 성향','10년 대운표','사업 수첩','견적 계산기','전체 목차'] as const;
function SampleQuote(){
  const [extra,setExtra]=useState(3);
  const {planned,actual}=compareQuote({fee:300000,cost:0,hours:2,extra})!;
  return <>
    <h4>30만 원 견적에 수정 시간이 늘어난다면?</h4>
    <p>첫 시안에 2시간이 걸린 거래입니다. 추가 작업 시간을 바꿔 보세요.</p>
    <div className="os-times" role="group" aria-label="수정에 더 쓴 시간">{[1,2,3,4].map(t=>
      <button type="button" key={t} aria-pressed={extra===t} onClick={()=>setExtra(t)}>+{t}시간</button>)}</div>
    <dl aria-live="polite">
      <div><dt>처음 예상 · 2시간</dt><dd>시간당 {planned/10000}만 원</dd></div>
      <div><dt>수정 포함 · {2+extra}시간</dt><dd>시간당 {actual/10000}만 원</dd></div>
    </dl>
    <p>직접비를 빼기 전 시간당 매출입니다. 구매한 책에서는 금액과 직접비, 기본·추가 시간을 모두 바꿀 수 있어요.</p>
  </>;
}
export default function OwnerSample({concern,journey}:{concern:OwnerConcern;journey:Journey|null}){
  const id=useId();
  const [page,setPage]=useState<number|null>(null);
  const active=concernOf(concern)!;
  const entry=sample.examples[concern];
  const passage=page===1?sample.trait:entry;
  const open=()=>trackFunnel(journey,'sample_open');
  const pdf='/owner-sample.pdf';
  return <section className="owner-sample" aria-label="유료 리포트 미리보기">
    <FunnelObserver journey={journey} event="sample_view">
      <div className="os-index">
        <a href={pdf} onClick={open} target="_blank" rel="noopener" aria-label="가상 사례 PDF 표지 크게 보기 · 새 창">
          <img src="/owner-sample.png" width="708" height="1000" alt="대표 사주 10년 가상 사례 PDF 표지"/>
        </a>
        <div>
          <span>가상 사례 · 기유 일주</span>
          <h3>유료 풀이 미리보기</h3>
          <a href={pdf} onClick={open} target="_blank" rel="noopener">예시 PDF {sample.pages}쪽 열기 ↗</a>
        </div>
      </div>
      <p className="os-note">가상 대표의 {sample.date.split('-').join('. ')} 기준 보고서입니다. 분량과 내용은 사주에 따라 달라집니다.</p>
      <div className="os-passage"><b>‘{active.brief}’ 편에서</b><h4>{entry.title}</h4><p>{entry.lines[0]}</p></div>
    </FunnelObserver>
    <div className="os-tabs" role="group" aria-label="가상 사례 목차와 본문">
      {options.map((label,i)=><button key={label} type="button" aria-expanded={page===i} aria-controls={id}
        onClick={()=>{if(page!==i)open();setPage(page===i?null:i);}}>{label}{i===0?' 더 읽기':''}</button>)}
    </div>
    <div hidden={page===null} id={id} className="os-page">
      {page!==null && page<2 && <>
        {page===1 && <h4>{passage.title}</h4>}
        {passage.lines.slice(page===0?1:0).map(line=><p key={line}>{line}</p>)}
      </>}
      {page===2 && <>
        <h4>약 10년마다 바뀌는 큰 흐름, 대운</h4>
        {sample.cycles.map(b=><p key={b.ganjiKo}><b>{b.from.y}년 {b.from.m}월경 · {b.ganjiKo} 대운</b><br/>{b.star} · {b.title}</p>)}
        <h4>그 안에서 해마다 살펴볼 재물운</h4>
        <dl>{sample.years.map(y=>{const [year,title]=y.split(' · ');return <div key={year}><dt>{year}</dt><dd>{title}</dd></div>;})}</dl>
      </>}
      {page===3 && <>
        <h4>12개월 사업 수첩에서 두 달 비교</h4>
        {sample.months.map(m=><article key={m.from}>
          <b>{m.term} · {m.from} ~ {m.to}</b>
          <p>{m.star} · {m.meaning}</p><p>{m.actions[active.topic]}</p>
          <p>확인할 점 · {m.check}</p>
        </article>)}
      </>}
      {page===4 && <SampleQuote/>}
      {page===5 && sample.contents.map(([group,lines])=><article key={String(group)}>
        <h4>{group}</h4>{Array.isArray(lines) && lines.map(line=><p key={line}>{line}</p>)}
      </article>)}
      {page!==null && <button type="button" className="os-close" onClick={e=>{
        const button=e.currentTarget.closest('section')?.querySelector<HTMLButtonElement>('[aria-expanded=true]');
        setPage(null);button?.focus();
      }}>예시 접기 ↑</button>}
    </div>
  </section>;
}
