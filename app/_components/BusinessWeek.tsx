'use client';
import { useState } from 'react';
import type { Brief } from '@/lib/weekly-brief';
import './business-week.css';

export default function BusinessWeek({days,initial}:{days:Brief;initial:number}) {
  const [day,setDay]=useState(0);
  const [topic,setTopic]=useState(initial);
  const item=days[day];
  const names=['사업운','금전운','계약운','동업운'];
  return <section aria-label="이번 주 사업 브리핑" className="biz-week">
    <header><h3>오늘부터 일주일</h3><img key={topic} alt="" src={'/tiger/'+['growth','luck','consult','team'][topic]+'.webp'} width="88" height="64"/></header>
    <div role="group" aria-label="브리핑 주제">{names.map((n,i)=><button key={n} type="button" aria-pressed={i===topic} onClick={()=>setTopic(i)}>{n}</button>)}</div>
    <div className="bw-days" role="group" aria-label="브리핑 날짜">{days.map((d,i)=>
      <button key={d.ymd} aria-label={(i?'':'오늘 ')+d.label} type="button" aria-pressed={i===day} onClick={()=>setDay(i)}>
        <span>{!i?'오늘':'일월화수목금토'[new Date(d.ymd).getUTCDay()]}</span>{Number(d.ymd.slice(-2))}
      </button>)}</div>
    <article aria-live="polite">
      <b>{item.label} · {names[topic]}</b>
      <p>{item.actions[topic]}</p>
      <small>{item.ganji}일 · {item.star} {item.holiday && '· '+item.holiday}</small>
    </article>
    <details><summary>매일 무엇이 달라지나요?</summary>내 일간과 그날의 천간을 대조해 십성을 읽고, 주제마다 다른 업무 질문을 골랐어요. 한국 날짜가 바뀐 뒤 다시 조회하면 새 하루가 추가됩니다. 날짜별 성패를 예측하지 않아요.</details>
  </section>;
}
