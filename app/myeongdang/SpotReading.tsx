'use client';
import React,{useEffect,useRef,useState} from 'react';
import {GAN,ZHI,GAN_EL,ZHI_EL} from '@/lib/manse-core';
import type {PChart} from '@/lib/preview';
import {wishLabel,type Wish} from '@/lib/lucky-guides';
import {wishTiming} from '@/lib/lucky-timing';
import {elements,type Reading} from '@/lib/lucky-visit';
import type {Place} from '@/lib/lucky-places';
import {placePlan} from '@/lib/lucky-personal';
import {readingStory} from '@/lib/lucky-reading';
import type {TopData} from './TopPick';

const stems='갑을병정무기경신임계',branches='자축인묘진사오미신유술해';
export function Pillars({chart,r}:{chart:PChart;r:Reading}){
  const pairs=[
    ['태어난 해',chart.yGan,chart.yZhi],['달',chart.mGan,chart.mZhi],
    ['날',chart.dGan,chart.dZhi],['시간',chart.hGan,chart.hZhi],
  ] as const;
  return <div className="md-chart">
    <div className="md-pillars">{pairs.map(([label,g,z])=><div key={label}>
      <span>{label}</span>{g==null||z==null?<><b>―</b>모름</>:<>
        <b><i style={{color:elements[GAN_EL[g]].color}}>{GAN[g]}</i><i style={{color:elements[ZHI_EL[z]].color}}>{ZHI[z]}</i></b>
        {stems[g]}{branches[z]}</>}
    </div>)}</div>
    <div className="md-counts">{elements.map((e,i)=><span key={e.name} style={{color:e.color}} data-low={r.tied.includes(i)}>
      {e.name} <b>{r.counts[i]}</b></span>)}</div>
  </div>;
}

function Selection({top,r,wish}:{top:TopData;r:Reading;wish:Wish}){
  const box=useRef<HTMLDivElement>(null);
  const [run,setRun]=useState(false);
  useEffect(()=>{
    const el=box.current;
    if(!el || typeof IntersectionObserver==='undefined')return;
    const io=new IntersectionObserver(items=>{
      if(items.some(i=>i.isIntersecting)){setRun(true);io.disconnect();}
    },{threshold:0.24});
    io.observe(el);return ()=>io.disconnect();
  },[]);
  const {total,clash,avoided,eligible,months}=top.tease.selection;
  return <div ref={box} className={'md-dates'+(run?' md-run':'')}>
    <h3>{top.year}년, 내게 맞는 날을 골랐어요</h3>
    <div className="md-sift">{[[total,'한 해 전체'],[eligible,'후보일'],[months,'월별 추천일']].map(([count,title])=>
      <div key={title}><b>{count}<em>일</em></b><span>{title}</span></div>)}</div>
    <p>태어난 날의 아래 글자 <b>{branches[r.branch]}({ZHI[r.branch]})</b>와 충을 이루는 {branches[(r.branch+6)%12]}({ZHI[(r.branch+6)%12]})에 해당하는 날 {clash}일을 뺐어요. 남은 날 중 전통 택일에서 피하는 파·위·폐일 {avoided}일도 제외했어요.</p>
    <p><b>{wishLabel(wish)}</b>에서 주목한 건 ‘{wishTiming[wish].focus}’이에요. 남은 날마다 내게 필요한 <b>{top.tease.element} 기운</b>과 다른 오행의 분포, 태어난 날과 첫 글자가 같은지 살폈어요. 그날의 의미가 내 소원과 1위 명당의 풍경에 얼마나 잘 어울리는지도 비교했어요. 조건이 같으면 주말을 먼저 골랐어요.</p>
  </div>;
}
export function SpotReading({chart,r,top,wish}:{chart:PChart;r:Reading;top:TopData;wish:Wish}){
  const t=top.tease;
  const i=elements.findIndex(e=>e.name===t.element);
  const story=readingStory(r,wish,i,t.terrain);
  const letterCount=r.counts.reduce((sum,v)=>sum+v,0);
  return <>
    <section className="md-letter">
      <div><span className="md-kicker">내 사주에 담긴 다섯 기운</span>
        <Pillars chart={chart} r={r}/>
        <small>{letterCount===6?'태어난 시간을 몰라 여섯 글자로 봤어요.':'태어난 시간까지 여덟 글자로 봤어요.'} 겉에 드러난 오행의 개수예요.</small>
      </div>
      <div><h2>{story.focus}</h2>
        <p>{story.lead}</p><p>{story.head} <strong>{story.missing}</strong></p>
        <p>{r.tied.length>1?'적게 나타난 기운을 모두 살핀 뒤, 이번 소원에 맞는 첫 번째 장소에서는 ':'이번 소원에는 '}<strong>{t.element}({elements[i].hanja}) 기운</strong>에 주목했어요. {story.meaning}을 떠올려 보세요.</p>
      </div>
    </section>
    <Selection top={top} r={r} wish={wish}/>
  </>;
}

export function VisitPlan({top,r,wish,place,children}:{top:TopData;r:Reading;wish:Wish;place?:Place;children?:React.ReactNode}){
  const t=top.tease;
  const i=elements.findIndex(e=>e.name===t.element);
  const s=readingStory(r,wish,i,t.terrain);
  const plan=place?placePlan(place,wish,r,i):null;
  const text=plan??t.preview??{...s,ritual:'풍경을 떠올리고 소원을 마음속으로 조용히 빌어 보세요.'};
  return <div className="md-plan">
    <h3>{place?place.name+'에 깃든 이야기':'이곳에 전해 오는 이야기'}</h3>
    <p>{t.background}</p>
    {top.first?.source&&<a href={top.first.source} target="_blank" rel="noreferrer">장소 이야기 출처 ↗</a>}
    <h3>왜 내게 1위일까요?</h3>
    {plan&&<p><strong>{plan.heading}</strong></p>}
    <p className="md-local-why">{text.why}</p>
    <p className="md-rankwhy">{t.reason}</p>
    {children}
    {top.first&&plan&&<><h3>도착하면 여기서 잠시 멈춰 보세요</h3>
      <p>{plan.own?top.first.onsite:plan.onsite}</p>
      <p className="md-wish-question">{plan.question}</p></>}
    <h3>소원은 이렇게 빌어 보세요</h3>
    <p className="md-ritual">{text.ritual}</p>
    <blockquote>“{text.prayer}”</blockquote>
    <h3>어떤 옷을 입고 갈까요?</h3>
    <p>{plan?.outfit??s.outfit} {t.element} 기운을 떠올리고 싶다면 <b>{s.color}</b> 손수건이나 양말 하나면 충분해요. 색은 취향대로 고르셔도 돼요.</p>
    <h3>{plan?'돌아와서 기억할 풍경':'다녀온 뒤 한 가지'}</h3>{plan&&<p><strong>{plan.image}</strong></p>}<p className="md-afterword">{text.after}</p>
    <small>전통 오행의 상징에서 얻은 나들이 제안이에요. 소원이 이뤄질 가능성을 나타내는 순위는 아니에요.</small>
  </div>;
}
