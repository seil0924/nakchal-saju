'use client';
import {useEffect,useRef,useState} from 'react';
import {recentBirth} from '@/lib/recent-birth';
import {kstYmd} from '@/lib/kst';
import {returnMonth} from '@/lib/return-month';
import {concernOf,type OwnerConcern} from '@/lib/owner-concern';

export default function ReturnMonth({choose}:{choose:(id:OwnerConcern)=>void}){
  const [available,setAvailable]=useState(false);
  const [reading,setReading]=useState<ReturnType<typeof returnMonth>>(null);
  const box=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    function reset(event?:Event){
      if(event instanceof StorageEvent && event.key && !event.key.includes('nakchal_people_v1'))return;
      if(box.current)box.current.open=false;
      setReading(null);
      setAvailable(!!recentBirth());
    }
    reset();
    const events=['nv:people','storage','pageshow'];
    events.forEach(e=>window.addEventListener(e,reset));
    return ()=>events.forEach(e=>window.removeEventListener(e,reset));
  },[]);
  if(!available)return null;
  return <details className="return-month" ref={box} onToggle={e=>{
    const me=e.currentTarget.open?recentBirth():null;
    try {setReading(me?returnMonth(me,kstYmd()):null);}catch{setReading(null);}
  }}>
    <summary>저장한 내 사주로 이번 달 보기 <small>무료</small></summary>
    {reading?<div>
      <h3>{reading.day} 일주 · 지금은 {reading.current.month}월</h3>
      {[reading.current,reading.next].map((m,i)=>{
        const [year,month,day]=m.from.split('-').map(Number);
        return <div key={m.from}>
          <b>{i?'다음':'이번'} 절기 · {m.term} · {m.star}</b>
          <time dateTime={m.from}>{year}년 {month}월 {day}일부터</time>
          <p>{m.body}</p>
        </div>;
      })}
      <button type="button" data-concern={reading.current.concern} onClick={()=>choose(reading.current.concern)}>{concernOf(reading.current.concern)?.brief} · 무료 풀이 보기 →</button>
    </div>:<p>저장한 본인 정보를 확인해 주세요.</p>}
  </details>;
}
