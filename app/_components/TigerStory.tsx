'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { OwnerConcern } from '@/lib/owner-concern';
import { stories } from '@/lib/tiger-stories';
import './tiger-story.css';

const interval=6800;

// 산과 물결은 고정하고 앞쪽의 구름, 별자리와 매화 잎을 서로 다른 속도로 움직인다.
function Sky(){
  return <div className="ts-sky" aria-hidden="true">
    <div className="ts-peaks"/>
    <svg className="ts-stars" viewBox="0 0 400 290" fill="#ffda90" preserveAspectRatio="xMidYMid slice">
      <path d="M16 72 31 39 67 30 87 47 65 62 31 39M317 50 335 24 366 31 373 62 348 82 332 108" stroke="currentColor" strokeWidth=".7" fill="none"/>
      {[[16,72],[31,39],[67,30],[87,47],[65,62],[317,50],[335,24],[366,31],[373,62],[348,82],[332,108]].map(([x,y])=><circle key={x} cx={x} cy={y} r="1.6"/>)}
    </svg>
    <div className="ts-comet"/>
    {[['8%','36%'],['84%','26%'],['72%','9%'],['18%','18%'],['91%','57%'],['12%','71%']].map(([left,top],i)=>
      <i className="ts-glint" key={left} style={{left,top,animationDelay:-i*.64+'s'}}/>)}
    <div className="ts-wind">
      {[0,1].map(i=><svg viewBox="0 0 154 78" key={i} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M-4 73C35 74 44 43 85 47Q130 52 149 21C128 35 110 32 92 25C74 15 73 0 47 4C32 7 31 21 43 26C59 31 65 15 54 13Q45 12 47 19M-6 41C34 42 40 25 62 31Q82 39 102 39M-7 15C14 11 30 16 26 30M-1 61C37 62 58 29 81 41M81 48Q66 58 82 64C108 70 118 44 145 46M-4 69Q35 67 48 53"/>
        <path d="M-5 23Q12 19 15 26C18 34 6 37-4 34M70 29Q55 11 78 11M81 17Q93 36 126 36M-3 48Q12 50 28 44"/>
      </svg>)}
    </div>
    <div className="ts-tide"/>
    {[0,1,2,3,4,5,6].map(i=><i key={i} className="ts-petal" style={{left:(i%2?79+i*2.5:4+i*3.5)+'%',animationDelay:-i*1.27+'s'}}/>)}
  </div>;
}

type Props={landing?:OwnerConcern; blocked:boolean; onStory:(id:OwnerConcern)=>void; onChoose:(id:OwnerConcern)=>void};
export default function TigerStory({landing,blocked,onStory,onChoose}:Props){
  const [index,setIndex]=useState(()=>Math.max(0,stories.findIndex(s=>s.topic===landing)));
  const [paused,setPaused]=useState(false);
  const [visible,setVisible]=useState(false);
  const [hover,setHover]=useState(false);
  const [reduce,setReduce]=useState(false);
  const region=useRef<HTMLDivElement>(null);
  const touch=useRef<{x:number;y:number}|null>(null);
  const swipe=useRef(false);
  const count=stories.length;
  const current=stories[index];
  const topic=current.topic;
  useEffect(()=>{onStory(topic??'contracts');},[topic,onStory]);
  const moving=visible&&!blocked&&!paused&&!hover;
  const playing=moving&&!landing;
  useEffect(()=>{
    const el=region.current!;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    function preference(){
      setReduce(motion.matches);
      if(motion.matches)setPaused(true);
    }
    preference();
    motion.addEventListener('change',preference);
    let inView=true;
    const update=()=>setVisible(inView&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{
      inView=entry.intersectionRatio>=.35;
      update();
    },{threshold:[0,.35]});
    observer.observe(el);
    document.addEventListener('visibilitychange',update);
    return ()=>{
      observer.disconnect();
      document.removeEventListener('visibilitychange',update);
      motion.removeEventListener('change',preference);
    };
  },[]);
  useEffect(()=>{
    if(!playing)return;
    const preload=new Image();
    preload.src='/tiger/'+stories[(index+1)%count].image+'.webp';
    const timer=setTimeout(()=>setIndex(i=>(i+1)%count),interval);
    return ()=>clearTimeout(timer);
  },[index,playing,count]);
  function go(next:number){
    setPaused(true);
    setIndex((next+count)%count);
  }
  const prev=(index+count-1)%count;
  const next=(index+1)%count;
  const url=(i:number)=>stories[i].topic?'/landing/'+stories[i].topic:'/';
  const arrow=(i:number,name:string)=>{
    const icon=<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d={i===prev?'M15 5l-7 7 7 7':'M9 5l7 7-7 7'}/>
    </svg>;
    return landing ? <Link className="ts-step" href={url(i)} aria-label={name+' · '+stories[i].headline}>{icon}</Link>
      : <button type="button" className="ts-step" onClick={()=>go(i)} aria-label={name}>{icon}</button>;
  };

  return <div className="tiger-greeting ts-stage" ref={region} data-topic={topic??'intro'}
    data-motion={moving&&!reduce?'on':'off'}
    role="region" aria-label="복호랑이의 사업 사주" aria-roledescription="슬라이드"
    onMouseEnter={()=>{if(matchMedia('(hover: hover)').matches)setHover(true);}}
    onMouseLeave={()=>setHover(false)}
    onKeyDown={e=>{
      if(!landing && (e.key==='ArrowLeft'||e.key==='ArrowRight')){
        e.preventDefault();go(e.key==='ArrowLeft'?prev:next);
      }
    }}
    onFocusCapture={e=>{if(!landing&&e.target.matches(':focus-visible')&&!e.target.closest('.ts-play'))setPaused(true);}}
    onPointerDown={()=>{swipe.current=false;}}
    onTouchStart={e=>{
      swipe.current=false;
      const p=e.touches[0];
      touch.current=!landing&&e.touches.length===1?{x:p.clientX,y:p.clientY}:null;
    }}
    onTouchEnd={e=>{
      if(!touch.current)return;
      const p=e.changedTouches[0];
      const dx=p.clientX-touch.current.x;
      const dy=p.clientY-touch.current.y;
      touch.current=null;
      if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.5){
        swipe.current=true;
        go(dx<0?next:prev);
      }
    }}
    onClickCapture={e=>{if(swipe.current&&e.detail){e.preventDefault();e.stopPropagation();swipe.current=false;}}}>
    <Sky/>
    <div className="ts-caption" aria-live={paused?'polite':'off'} aria-atomic="true">
      <div key={index} className="ts-writing">
        <span className="ts-sub">{current.label}</span>
        <strong>{current.headline}</strong>
      </div>
    </div>
    <div className="ts-canvas">
      <div className="ts-scene" key={current.image}>
        <div className="ts-frame">
          <img className="tiger-poster" src={'/tiger/'+current.image+'.webp'} alt={current.alt} width="1536" height="1024" fetchPriority="high"/>
        </div>
        {topic&&<div className="ts-flourish" aria-hidden="true"/>}
      </div>
      {topic&&!landing&&<button type="button" className="ts-read" data-concern={topic} onClick={()=>{setPaused(true);onChoose(topic);}}>{current.label} 무료로 보기 <span aria-hidden="true">→</span></button>}
    </div>
    <div className="ts-nav">
      {arrow(prev,'이전 이야기')}
      <div className="ts-points" aria-hidden="true">{stories.map((s,i)=><i key={s.image} className={i===index?'current':''}/>)}</div>
      <span className="ts-hidden">{index+1} / {count}</span>
      {arrow(next,'다음 이야기')}
      {!reduce&&<button className="ts-play" type="button" aria-label={paused?'애니메이션 재생':'애니메이션 일시정지'}
        onClick={()=>{setHover(false);setPaused(!paused);}}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={paused?'M4 2L14 8L4 14Z':'M3 2H6V14H3ZM10 2H13V14H10Z'}/></svg>
      </button>}
    </div>
  </div>;
}
